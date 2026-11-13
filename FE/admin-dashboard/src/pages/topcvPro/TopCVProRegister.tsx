import React, { useState, useEffect, useCallback } from "react";
import { FaCrown, FaCheck, FaTimes, FaCheckCircle, FaExchangeAlt } from "react-icons/fa";
import { useAuth } from "../../context/AuthContext";
import packageService from "../../services/packageService";
import type {
  CurrentSubscriptionInfo,
  MySubscriptionData,
  PackageItem,
  PendingSubscriptionInfo,
} from "../../types/api";

interface ParsedFeatures {
  tier?: string;
  tagline?: string;
  badge?: string | null;
  postLimit?: number;
  displayDays?: number;
  serviceValidity?: string;
  freeCredits?: string;
  featuredBox?: string;
  greenHighlightPlacements?: string[];
  yellowHighlightPlacements?: string[];
  goldenHourReTop?: string;
  regularHourReTop?: string;
  jobAlert?: boolean;
  smartFeatures?: string[];
  warrantyPolicy?: string[];
  highlights?: string[];
}

const parseFeatures = (raw?: string): ParsedFeatures => {
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return { highlights: parsed.map(String) };
    }
    if (parsed && typeof parsed === "object") {
      return parsed as ParsedFeatures;
    }
  } catch {
    return {};
  }
  return {};
};

const COMPARISON_ROWS = [
  {
    group: "I. QUYỀN LỢI CƠ BẢN & HIỂN THỊ",
    items: [
      {
        label: "Mức giá niêm yết",
        standard: "Miễn phí (0đ)",
        plus: "500.000đ",
        pro: "1.125.000đ",
        ultra: "2.250.000đ",
      },
      {
        label: "Giới hạn số bài đăng",
        standard: "Tối đa 30 bài đăng",
        plus: "30 bài + Mở rộng theo gói",
        pro: "30 bài + Mở rộng theo gói",
        ultra: "Không giới hạn / Ưu tiên tối đa",
      },
      {
        label: "Thời gian hiển thị tin",
        standard: "30 ngày / tin",
        plus: "30 ngày / tin",
        pro: "30 ngày / tin",
        ultra: "30 ngày / tin",
      },
      {
        label: "Thời hạn hiệu lực dịch vụ",
        standard: "Cơ bản",
        plus: "02 tuần (14 ngày)",
        pro: "02 tuần (14 ngày)",
        ultra: "02 tuần (14 ngày)",
      },
      {
        label: "Tặng Top Credit sử dụng dịch vụ khác",
        standard: "--",
        plus: "60 Credits / 3 tin",
        pro: "200 Credits",
        ultra: "500 Credits",
      },
      {
        label: "Hiển thị trong Box Việc làm tốt nhất",
        standard: "--",
        plus: "--",
        pro: "--",
        ultra: "Có (Box Việc làm tốt nhất)",
      },
    ],
  },
  {
    group: "II. ƯU TIÊN HIỂN THỊ & ĐẨY TOP",
    items: [
      {
        label: "Hiển thị TOP việc làm liên quan & tìm kiếm",
        standard: "Hiển thị cơ bản (--)",
        plus: "Nền vàng (Dưới nền xanh)",
        pro: "Nền xanh (Việc làm liên quan & Tìm kiếm)",
        ultra:
          "Nền xanh toàn bộ 4 vị trí ưu tiên (Đề xuất phù hợp, Đề xuất theo CV, Việc làm liên quan, Kết quả tìm kiếm)",
      },
      {
        label: "Đẩy top khung giờ vàng",
        standard: "--",
        plus: "--",
        pro: "1 lần",
        ultra: "14 lần",
      },
      {
        label: "Đẩy top khung giờ thường",
        standard: "--",
        plus: "2 lần (Trong các tin nền vàng)",
        pro: "3 lần",
        ultra: "14 lần",
      },
      {
        label: "Thông báo việc làm (Top Job Alert)",
        standard: "--",
        plus: "--",
        pro: "Có (Top Job Alert)",
        ultra: "Có (Top Job Alert ưu tiên cao)",
      },
    ],
  },
  {
    group: "III. TÍNH NĂNG AI, VISUAL & BẢO HÀNH DỊCH VỤ",
    items: [
      {
        label: "Tính năng AI & Visual nâng cao",
        standard: "--",
        plus: "Tích hợp CV đề xuất bởi AI, Top Add-ons, Tiêu đề tin nâng cao",
        pro: "4 tính năng nâng cao (bao gồm Add-on visual)",
        ultra: "Đầy đủ tính năng AI & Visual",
      },
      {
        label: "Chính sách bảo hành dịch vụ",
        standard: "--",
        plus: "--",
        pro: "Bảo hành Dưới 15 CV + Gói An tâm tuyển dụng",
        ultra: "Bảo hành Dưới 30 CV + Gói An tâm tuyển dụng",
      },
    ],
  },
];

export default function TopCVProRegister() {
  const [packages, setPackages] = useState<PackageItem[]>([]);
  const [subscription, setSubscription] = useState<MySubscriptionData | null>(null);
  const [selectedPackage, setSelectedPackage] = useState<PackageItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [isProcessing, setIsProcessing] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState("momo");
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");
  const [statusBanner, setStatusBanner] = useState<{ type: "success" | "error"; text: string } | null>(
    null
  );

  const { user } = useAuth();
  const userId = user?.userId || "";
  const userEmail = user?.email || "";
  const userName = user?.fullName || "Nhà tuyển dụng";

  const fetchPackagesAndSubscription = useCallback(async () => {
    try {
      const [pkgRes, subRes] = await Promise.all([
        packageService.getPackages(),
        userId
          ? packageService.getMySubscription().catch(() => ({ data: null }))
          : Promise.resolve({ data: null }),
      ]);

      if (pkgRes.data?.success && Array.isArray(pkgRes.data.data)) {
        setPackages(pkgRes.data.data);
      }
      if (subRes?.data?.success && subRes.data.data) {
        setSubscription(subRes.data.data);
      }
    } catch (error) {
      console.error("Lỗi khi lấy danh sách gói:", error);
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    fetchPackagesAndSubscription();
  }, [fetchPackagesAndSubscription]);

  // Hỗ trợ bấm phím Escape để đóng modal chọn gói bất kỳ lúc nào
  useEffect(() => {
    if (!showPaymentModal && !showSuccessModal) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !isProcessing) {
        setShowPaymentModal(false);
        setShowSuccessModal(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [showPaymentModal, showSuccessModal, isProcessing]);

  const handleSelectPackage = (pkg: PackageItem) => {
    if (!userId) {
      alert("⚠️ Vui lòng đăng nhập bằng tài khoản Nhà tuyển dụng để đăng ký gói!");
      return;
    }
    setStatusBanner(null);
    setSelectedPackage(pkg);
    setShowPaymentModal(true);
  };

  const handleCloseSelectionModal = () => {
    if (isProcessing) return;
    setShowPaymentModal(false);
    setSelectedPackage(null);
  };

  const handlePayment = async () => {
    if (!selectedPackage) return;
    if (!userId) {
      alert("⚠️ Vui lòng đăng nhập để đăng ký gói!");
      return;
    }

    const numericPrice = Number(selectedPackage.price) || 0;
    setIsProcessing(true);
    setStatusBanner(null);

    try {
      const { data } = await packageService.registerPackage({
        user_id: parseInt(userId),
        package_id: selectedPackage.package_id,
        payment_method: numericPrice === 0 ? "free" : paymentMethod,
        amount: numericPrice === 0 ? "0" : String(selectedPackage.price),
      });

      if (data.success) {
        setShowPaymentModal(false);
        setSuccessMessage(
          data.message ||
            (numericPrice === 0
              ? "Đã kích hoạt gói Standard (Miễn phí - 0đ) thành công! Giới hạn tối đa 30 bài đăng, hiển thị 30 ngày/tin."
              : `Thanh toán thành công! Đã kích hoạt tự động gói ${selectedPackage.name} cho tài khoản của bạn mà không cần chờ Admin duyệt.`)
        );
        setShowSuccessModal(true);
        await fetchPackagesAndSubscription();
      } else {
        alert(`⚠️ ${data.message}`);
      }
    } catch (error: any) {
      console.error("Lỗi thanh toán:", error);
      alert(error?.response?.data?.message || "⚠️ Có lỗi xảy ra. Vui lòng thử lại!");
    } finally {
      setIsProcessing(false);
    }
  };

  const handleCancelPending = async (pending: PendingSubscriptionInfo) => {
    if (
      !window.confirm(
        `Bạn có chắc chắn muốn hủy yêu cầu đăng ký gói ${pending.packageName || "dịch vụ"} đang chờ xác nhận để chọn gói khác?`
      )
    ) {
      return;
    }
    setIsProcessing(true);
    setStatusBanner(null);
    try {
      const { data } = await packageService.cancelPendingSubscription(pending.transactionId);
      setStatusBanner({
        type: "success",
        text:
          data?.message ||
          `Đã hủy yêu cầu đăng ký gói ${pending.packageName}. Bạn có thể chọn gói khác ngay bên dưới!`,
      });
      await fetchPackagesAndSubscription();
    } catch (err: any) {
      setStatusBanner({
        type: "error",
        text: err?.response?.data?.message || "Không thể hủy yêu cầu đăng ký gói.",
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const handleCancelActive = async (current: CurrentSubscriptionInfo) => {
    if (
      !window.confirm(
        `Bạn có chắc chắn muốn hủy gói ${current.packageName || "hiện tại"} và chuyển về gói Standard (Miễn phí - tối đa 30 bài đăng)?`
      )
    ) {
      return;
    }
    setIsProcessing(true);
    setStatusBanner(null);
    try {
      const { data } = await packageService.cancelActiveSubscription();
      setStatusBanner({
        type: "success",
        text:
          data?.message ||
          "Đã hủy gói trả phí hiện tại và chuyển về gói Standard (Miễn phí - tối đa 30 bài đăng).",
      });
      await fetchPackagesAndSubscription();
    } catch (err: any) {
      setStatusBanner({
        type: "error",
        text: err?.response?.data?.message || "Không thể hủy gói dịch vụ đang sử dụng.",
      });
    } finally {
      setIsProcessing(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-emerald-50 to-teal-100 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-emerald-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Đang tải bảng giá 4 gói dịch vụ...</p>
        </div>
      </div>
    );
  }

  const currentPkg: CurrentSubscriptionInfo = subscription?.currentPackage ?? {
    packageId: 0,
    packageName: "Standard",
    price: 0,
    durationDays: 30,
    remainingDays: 30,
    status: "active",
    isPaid: false,
    maxJobPosts: 30,
    usedJobPosts: 0,
    remainingJobPosts: 30,
  };
  const pendingPkg = subscription?.pendingPackage ?? null;
  const activePkgName = currentPkg.packageName || "Standard";
  const isPaidActive =
    Boolean(currentPkg.isPaid) ||
    (currentPkg.price ?? 0) > 0 ||
    !["standard", ""].includes(activePkgName.toLowerCase());
  const usedPosts = currentPkg.usedJobPosts ?? 0;
  const maxPosts = currentPkg.maxJobPosts ?? 30;
  const remainingPosts = currentPkg.remainingJobPosts ?? Math.max(0, maxPosts - usedPosts);

  const selectedNumericPrice = Number(selectedPackage?.price) || 0;

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-emerald-50/40 to-teal-50/40 py-8 px-4">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-2 bg-gradient-to-r from-emerald-600 to-teal-600 text-white px-4 py-1.5 rounded-full mb-3 shadow-sm text-sm">
            <FaCrown className="text-yellow-300" />
            <span className="font-semibold">Quản lý & Đăng ký 4 Gói Tuyển dụng</span>
          </div>
          <h1 className="text-3xl md:text-4xl font-extrabold text-gray-900 mb-3">
            Bảng Giá & Kiểm Soát Gói Dịch Vụ Tuyển Dụng
          </h1>
          <p className="text-base text-gray-600 max-w-3xl mx-auto">
            Kiểm tra gói dịch vụ bạn đang sử dụng, hạn mức bài đăng còn lại, đổi gói hoặc hủy gói bất kỳ lúc nào.
          </p>
        </div>

        {statusBanner && (
          <div
            role="status"
            className={`mb-6 rounded-2xl border px-5 py-4 text-sm font-medium flex items-center justify-between gap-4 ${
              statusBanner.type === "success"
                ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                : "border-rose-200 bg-rose-50 text-rose-700"
            }`}
          >
            <span>{statusBanner.text}</span>
            <button
              type="button"
              onClick={() => setStatusBanner(null)}
              className="text-xs font-bold underline"
            >
              Đóng
            </button>
          </div>
        )}

        {/* Khối kiểm soát Gói hiện tại của Nhà tuyển dụng */}
        {userId && (
          <div className="bg-white rounded-2xl shadow-md p-6 mb-8 border border-emerald-200">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 bg-gradient-to-br from-emerald-500 to-teal-600 rounded-2xl flex items-center justify-center text-white font-bold text-xl flex-shrink-0 shadow-sm">
                  {userName?.charAt(0) || "E"}
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-gray-500">
                      Tài khoản: {userName} ({userEmail || "Nhà tuyển dụng"})
                    </span>
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-2.5">
                    <span className="text-sm font-semibold text-gray-700">Gói đang sử dụng:</span>
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-sm font-extrabold ${
                        activePkgName.toLowerCase().includes("ultra")
                          ? "bg-purple-100 text-purple-800"
                          : activePkgName.toLowerCase().includes("pro")
                          ? "bg-emerald-100 text-emerald-800"
                          : activePkgName.toLowerCase().includes("plus")
                          ? "bg-amber-100 text-amber-800"
                          : "bg-slate-100 text-slate-800"
                      }`}
                    >
                      <FaCrown className="text-amber-500" />
                      Gói {activePkgName}{" "}
                      {isPaidActive
                        ? `(${Number(currentPkg.price || 0).toLocaleString("vi-VN")}đ)`
                        : "(Miễn phí - 0đ)"}
                    </span>
                    <span className="inline-flex items-center rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-emerald-700">
                      ● Đang kích hoạt
                    </span>
                  </div>
                </div>
              </div>

              {/* Chỉ số hạn mức & thời hạn còn lại */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 flex-1 max-w-2xl">
                <div className="rounded-xl bg-gray-50 border border-gray-100 p-3">
                  <span className="block text-xs text-gray-500">Số bài đã đăng / Giới hạn</span>
                  <strong className="text-base text-gray-900">
                    {usedPosts} / {maxPosts >= 9999 ? "Không giới hạn" : `${maxPosts} bài`}
                  </strong>
                  <span className="block text-xs text-emerald-700 font-semibold mt-0.5">
                    {maxPosts >= 9999
                      ? "Đăng tin ưu tiên không giới hạn"
                      : `Còn lại ${remainingPosts} bài đăng`}
                  </span>
                </div>

                <div className="rounded-xl bg-gray-50 border border-gray-100 p-3">
                  <span className="block text-xs text-gray-500">Thời hạn gói còn lại</span>
                  <strong className="text-base text-gray-900">
                    {isPaidActive
                      ? `Còn ${currentPkg.remainingDays ?? 14} ngày`
                      : "30 ngày / tin"}
                  </strong>
                  <span className="block text-xs text-gray-500 mt-0.5">
                    {currentPkg.endDate
                      ? `Hết hạn: ${new Date(currentPkg.endDate).toLocaleDateString("vi-VN")}`
                      : "Gói miễn phí mặc định"}
                  </span>
                </div>

                <div className="rounded-xl bg-gray-50 border border-gray-100 p-3 flex flex-col justify-center">
                  {isPaidActive ? (
                    <button
                      type="button"
                      disabled={isProcessing}
                      onClick={() => handleCancelActive(currentPkg)}
                      className="w-full rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 px-3 py-2 text-xs font-bold text-rose-700 transition disabled:opacity-50"
                    >
                      ✕ Hủy gói {activePkgName} (Về Standard)
                    </button>
                  ) : (
                    <div className="text-xs text-gray-600">
                      <span className="font-semibold text-gray-800 block">Gói mặc định</span>
                      Chọn Plus / Pro / Ultra bên dưới để nâng cấp
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Nếu có gói đang chờ xác nhận thanh toán */}
            {pendingPkg && (
              <div className="mt-4 rounded-xl border border-amber-300 bg-amber-50 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="text-xs text-amber-900">
                  <span className="font-bold text-sm block mb-0.5">
                    ⏳ Bạn đang có yêu cầu đăng ký gói {pendingPkg.packageName} (
                    {Number(pendingPkg.amount || 0).toLocaleString("vi-VN")}đ) chờ xác nhận thanh toán
                  </span>
                  Nếu bạn bấm nhầm hoặc đổi ý muốn chọn gói khác, hãy bấm{" "}
                  <strong>"Hủy yêu cầu đăng ký này"</strong> hoặc chọn trực tiếp một gói khác ở bên dưới (hệ thống sẽ tự động thay thế yêu cầu cũ).
                </div>
                <div className="flex flex-wrap items-center gap-2 flex-shrink-0">
                  <button
                    type="button"
                    disabled={isProcessing}
                    onClick={() => handleCancelPending(pendingPkg)}
                    className="rounded-xl bg-rose-600 hover:bg-rose-700 px-4 py-2 text-xs font-bold text-white shadow-sm transition disabled:opacity-50"
                  >
                    ✕ Hủy yêu cầu đăng ký gói {pendingPkg.packageName}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* 4 Packages Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6 mb-12">
          {packages.map((pkg) => {
            const features = parseFeatures(pkg.features);
            const numericPrice = Number(pkg.price) || 0;
            const isUltra = pkg.name.toLowerCase().includes("ultra");
            const isPro = pkg.name.toLowerCase().includes("pro");
            const isPlus = pkg.name.toLowerCase().includes("plus");

            const isCurrentActive =
              activePkgName.toLowerCase() === pkg.name.trim().toLowerCase();
            const isCurrentPending =
              pendingPkg &&
              (pendingPkg.packageId === pkg.package_id ||
                (pendingPkg.packageName || "").toLowerCase() === pkg.name.trim().toLowerCase());

            const headerGradient = isUltra
              ? "from-purple-700 to-indigo-700"
              : isPro
              ? "from-emerald-600 to-teal-700"
              : isPlus
              ? "from-amber-500 to-orange-600"
              : "from-slate-700 to-slate-800";

            const highlights =
              features.highlights && features.highlights.length > 0
                ? features.highlights
                : [
                    `Thời gian hiển thị ${features.displayDays ?? 30} ngày/tin`,
                    `Hiệu lực dịch vụ: ${features.serviceValidity || `${pkg.duration_days} ngày`}`,
                    `Giới hạn tối đa ${features.postLimit ?? 30} bài đăng`,
                  ];

            return (
              <div
                key={pkg.package_id}
                className={`bg-white rounded-2xl shadow-lg overflow-hidden flex flex-col justify-between border-2 transition-all duration-200 ${
                  isCurrentActive
                    ? "border-emerald-600 ring-4 ring-emerald-500/20"
                    : isCurrentPending
                    ? "border-amber-500 ring-2 ring-amber-400/30"
                    : isPro
                    ? "border-emerald-500"
                    : isUltra
                    ? "border-purple-500"
                    : "border-gray-200 hover:border-emerald-400"
                }`}
              >
                <div>
                  {/* Package Header */}
                  <div className={`bg-gradient-to-r ${headerGradient} p-5 text-white`}>
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <div className="flex items-center gap-2">
                        <FaCrown className="text-yellow-300" />
                        <h3 className="text-xl font-extrabold">{pkg.name}</h3>
                      </div>
                      {isCurrentActive ? (
                        <span className="rounded-full bg-white text-emerald-800 px-2.5 py-0.5 text-[11px] font-extrabold shadow-sm">
                          ✓ ĐANG DÙNG
                        </span>
                      ) : isCurrentPending ? (
                        <span className="rounded-full bg-amber-300 text-amber-950 px-2.5 py-0.5 text-[11px] font-extrabold">
                          ⏳ CHỜ DUYỆT
                        </span>
                      ) : (
                        features.badge && (
                          <span className="rounded-full bg-white/20 px-2.5 py-0.5 text-[11px] font-bold">
                            {features.badge}
                          </span>
                        )
                      )}
                    </div>
                    <p className="text-white/90 text-xs leading-relaxed">{pkg.description}</p>
                  </div>

                  {/* Price */}
                  <div className="p-5 text-center border-b border-gray-100 bg-gray-50/50">
                    <div className="text-2xl font-extrabold text-gray-900">
                      {numericPrice === 0
                        ? "Miễn phí (0đ)"
                        : `${numericPrice.toLocaleString("vi-VN")}đ`}
                    </div>
                    <div className="text-gray-500 text-xs mt-1">
                      Hiển thị <strong>{features.displayDays ?? 30} ngày/tin</strong> • Hiệu lực:{" "}
                      <strong>{features.serviceValidity || `${pkg.duration_days} ngày`}</strong>
                    </div>
                  </div>

                  {/* Features */}
                  <div className="p-5 space-y-2.5 text-xs text-gray-700">
                    {highlights.map((item, idx) => (
                      <div key={idx} className="flex items-start gap-2.5">
                        <FaCheck className="text-emerald-600 mt-0.5 flex-shrink-0" />
                        <span className="leading-relaxed">{item}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Action Button */}
                <div className="p-5 pt-0 space-y-2">
                  {isCurrentPending && pendingPkg ? (
                    <div className="space-y-2">
                      <button
                        type="button"
                        disabled={isProcessing}
                        onClick={() => handleCancelPending(pendingPkg)}
                        className="w-full font-bold py-2.5 px-4 rounded-xl text-xs bg-rose-600 hover:bg-rose-700 text-white shadow-sm transition"
                      >
                        ✕ Hủy chọn gói {pkg.name}
                      </button>
                      <button
                        type="button"
                        disabled={isProcessing}
                        onClick={() => handleSelectPackage(pkg)}
                        className="w-full font-semibold py-2 px-4 rounded-xl text-xs border border-gray-300 text-gray-700 hover:bg-gray-50 transition"
                      >
                        Xem lại thông tin thanh toán
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      disabled={isProcessing}
                      onClick={() => handleSelectPackage(pkg)}
                      className={`w-full font-bold py-3 px-4 rounded-xl text-sm shadow-sm transition ${
                        isCurrentActive
                          ? "bg-emerald-100 text-emerald-900 hover:bg-emerald-200 border border-emerald-300"
                          : numericPrice === 0
                          ? "bg-slate-800 hover:bg-slate-900 text-white"
                          : isUltra
                          ? "bg-purple-600 hover:bg-purple-700 text-white"
                          : isPro
                          ? "bg-emerald-600 hover:bg-emerald-700 text-white"
                          : "bg-amber-500 hover:bg-amber-600 text-white"
                      }`}
                    >
                      {isCurrentActive
                        ? `Đang dùng gói ${pkg.name} (Xem / Gia hạn)`
                        : numericPrice === 0
                        ? "Chọn gói Standard (0đ)"
                        : `Chọn gói ${pkg.name}`}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Full 4-Tier Comparison Table */}
        <div className="bg-white rounded-2xl shadow-lg border border-gray-200 overflow-hidden mb-10">
          <div className="p-6 border-b border-gray-200 bg-gray-50">
            <h2 className="text-xl font-bold text-gray-900">
              Bảng So Sánh Chi Tiết 4 Gói Dịch Vụ (Standard • Plus • Pro • Ultra)
            </h2>
            <p className="text-xs text-gray-500 mt-1">
              Tất cả các gói đều có thời gian hiển thị 30 ngày/tin. Gói Standard miễn phí hỗ trợ tối đa 30 bài đăng.
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-gray-200 bg-gray-100 text-xs font-bold uppercase text-gray-700">
                  <th className="w-1/4 px-4 py-3.5">Quyền lợi dịch vụ</th>
                  <th className="px-4 py-3.5 text-slate-800">Standard (0đ)</th>
                  <th className="px-4 py-3.5 text-amber-800">Plus (500.000đ)</th>
                  <th className="px-4 py-3.5 text-emerald-800">Pro (1.125.000đ)</th>
                  <th className="px-4 py-3.5 text-purple-800">Ultra (2.250.000đ)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {COMPARISON_ROWS.map((section) => (
                  <React.Fragment key={section.group}>
                    <tr className="bg-emerald-50/70">
                      <td colSpan={5} className="px-4 py-2.5 text-xs font-bold text-emerald-900">
                        {section.group}
                      </td>
                    </tr>
                    {section.items.map((row) => (
                      <tr key={row.label} className="hover:bg-gray-50">
                        <td className="px-4 py-3 font-medium text-gray-800">{row.label}</td>
                        <td className="px-4 py-3 text-xs text-gray-600">{row.standard}</td>
                        <td className="px-4 py-3 text-xs font-medium text-amber-900">{row.plus}</td>
                        <td className="px-4 py-3 text-xs font-medium text-emerald-900">{row.pro}</td>
                        <td className="px-4 py-3 text-xs font-semibold text-purple-900">
                          {row.ultra}
                        </td>
                      </tr>
                    ))}
                  </React.Fragment>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Modal Xác nhận / Đổi gói / Thanh toán (z-[100000] cao hơn AppHeader z-99999) */}
        {showPaymentModal && selectedPackage && (
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center z-[100000] p-4 overflow-y-auto"
            onClick={handleCloseSelectionModal}
          >
            <div
              className="bg-white rounded-2xl shadow-2xl max-w-lg w-full p-6 relative my-auto"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Nút đóng góc trên bên phải */}
              <button
                type="button"
                onClick={handleCloseSelectionModal}
                title="Đóng và chọn gói khác"
                className="absolute top-4 right-4 inline-flex items-center gap-1 rounded-lg bg-gray-100 hover:bg-gray-200 px-2.5 py-1.5 text-xs font-semibold text-gray-700 transition"
              >
                <FaTimes size={14} />
                <span>Đóng</span>
              </button>

              <div className="text-center mb-4">
                <div className="w-12 h-12 bg-gradient-to-br from-emerald-500 to-teal-600 rounded-full flex items-center justify-center mx-auto mb-2.5">
                  <FaCrown className="text-white text-lg" />
                </div>
                <h3 className="text-xl font-bold text-gray-800">
                  Xác nhận lựa chọn gói dịch vụ
                </h3>
                <p className="text-xs text-gray-500 mt-1">
                  Bạn có thể đổi sang gói khác ngay bên dưới hoặc bấm <strong>"Hủy / Chọn gói khác"</strong> để quay lại.
                </p>
              </div>

              {/* Thanh chuyển đổi nhanh giữa 4 gói ngay trong Modal */}
              <div className="mb-4 rounded-xl border border-gray-200 bg-gray-50 p-3">
                <div className="flex items-center gap-1.5 text-xs font-bold text-gray-700 mb-2">
                  <FaExchangeAlt className="text-emerald-600" />
                  <span>Đổi nhanh sang gói khác:</span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {packages.map((pkgOption) => {
                    const isSelected = pkgOption.package_id === selectedPackage.package_id;
                    const optPrice = Number(pkgOption.price) || 0;
                    return (
                      <button
                        key={pkgOption.package_id}
                        type="button"
                        onClick={() => setSelectedPackage(pkgOption)}
                        className={`rounded-lg px-2.5 py-2 text-xs font-bold border transition text-center ${
                          isSelected
                            ? "border-emerald-600 bg-emerald-600 text-white shadow-xs"
                            : "border-gray-200 bg-white text-gray-700 hover:border-emerald-400"
                        }`}
                      >
                        <div className="truncate">{pkgOption.name}</div>
                        <div
                          className={`text-[10px] font-normal ${
                            isSelected ? "text-emerald-100" : "text-gray-500"
                          }`}
                        >
                          {optPrice === 0 ? "0đ" : `${optPrice.toLocaleString("vi-VN")}đ`}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Chi tiết gói đang chọn */}
              <div className="bg-emerald-50/60 border border-emerald-200 rounded-xl p-4 mb-4 text-sm">
                <div className="flex justify-between mb-2">
                  <span className="text-gray-600">Gói đang chọn:</span>
                  <span className="font-bold text-gray-900">{selectedPackage.name}</span>
                </div>
                <div className="flex justify-between mb-2">
                  <span className="text-gray-600">Thời hạn hiệu lực:</span>
                  <span className="font-semibold">
                    {selectedNumericPrice === 0
                      ? "Miễn phí (30 ngày hiển thị/tin - Tối đa 30 tin)"
                      : `${selectedPackage.duration_days} ngày`}
                  </span>
                </div>
                <div className="flex justify-between text-base font-bold text-emerald-700 pt-2 border-t border-emerald-200">
                  <span>Tổng thanh toán:</span>
                  <span>
                    {selectedNumericPrice === 0
                      ? "Miễn phí (0đ)"
                      : `${selectedNumericPrice.toLocaleString("vi-VN")}đ`}
                  </span>
                </div>
              </div>

              {selectedNumericPrice > 0 ? (
                <div className="mb-5">
                  <div className="mb-2.5 flex items-center justify-between">
                    <label className="block text-gray-700 text-sm font-semibold">
                      Chọn phương thức thanh toán (Giả lập):
                    </label>
                    <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800">
                      ⚡ Kích hoạt tự động ngay
                    </span>
                  </div>
                  <div className="space-y-2 text-sm">
                    {[
                      {
                        value: "momo",
                        title: "Ví MoMo",
                        desc: "Thanh toán nhanh qua ví điện tử MoMo",
                      },
                      {
                        value: "bank",
                        title: "Chuyển khoản ngân hàng",
                        desc: "Chuyển khoản VietQR / Ngân hàng nội địa",
                      },
                      { value: "vnpay", title: "VNPay QR", desc: "Thanh toán qua cổng VNPay" },
                    ].map((opt) => (
                      <label
                        key={opt.value}
                        className={`flex items-center gap-3 p-3 border rounded-xl cursor-pointer transition-colors ${
                          paymentMethod === opt.value
                            ? "border-emerald-600 bg-emerald-50/40"
                            : "border-gray-200 hover:border-emerald-400"
                        }`}
                      >
                        <input
                          type="radio"
                          name="payment"
                          value={opt.value}
                          checked={paymentMethod === opt.value}
                          onChange={(e) => setPaymentMethod(e.target.value)}
                          className="w-4 h-4 text-emerald-600"
                        />
                        <div className="flex-1">
                          <p className="font-semibold text-gray-800">{opt.title}</p>
                          <p className="text-xs text-gray-500">{opt.desc}</p>
                        </div>
                      </label>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="mb-5 rounded-xl bg-slate-50 border border-slate-200 p-3.5 text-xs text-slate-700">
                  Gói <strong>Standard (0đ)</strong> là gói miễn phí với hạn mức tối đa{" "}
                  <strong>30 bài đăng</strong> và thời gian hiển thị <strong>30 ngày/tin</strong>. Nếu bạn đang có yêu cầu nâng cấp gói chờ duyệt khác, hệ thống sẽ tự động hủy yêu cầu chờ đó.
                </div>
              )}

              {/* Hai nút rõ ràng: Hủy / Chọn gói khác & Xác nhận đăng ký */}
              <div className="flex flex-col-reverse sm:flex-row gap-3">
                <button
                  type="button"
                  onClick={handleCloseSelectionModal}
                  disabled={isProcessing}
                  className="w-full sm:w-1/2 border border-gray-300 bg-white hover:bg-gray-100 text-gray-700 font-semibold py-3 px-4 rounded-xl text-sm transition"
                >
                  ← Hủy / Chọn gói khác
                </button>
                <button
                  type="button"
                  onClick={handlePayment}
                  disabled={isProcessing}
                  className="w-full sm:w-1/2 bg-emerald-600 hover:bg-emerald-700 disabled:bg-gray-400 text-white font-semibold py-3 px-4 rounded-xl text-sm shadow-md transition"
                >
                  {isProcessing
                    ? "Đang thanh toán & kích hoạt..."
                    : selectedNumericPrice === 0
                    ? "Kích hoạt gói Standard ngay"
                    : `Thanh toán & Kích hoạt gói ${selectedPackage.name}`}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Success Modal */}
        {showSuccessModal && (
          <div
            className="fixed inset-0 bg-black/60 flex items-center justify-center z-[100000] p-4"
            onClick={() => setShowSuccessModal(false)}
          >
            <div
              className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6 text-center"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="w-16 h-16 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <FaCheckCircle className="text-emerald-600 text-3xl" />
              </div>
              <h3 className="text-xl font-bold text-gray-800 mb-2">Thành công!</h3>
              <p className="text-sm text-gray-600 mb-5">{successMessage}</p>
              <button
                type="button"
                onClick={() => setShowSuccessModal(false)}
                className="rounded-xl bg-emerald-600 px-6 py-2.5 text-xs font-bold text-white hover:bg-emerald-700"
              >
                Đóng
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
