import React, { useEffect, useState } from "react";
import PageBreadcrumb from "../../components/common/PageBreadCrumb";
import PageMeta from "../../components/common/PageMeta";
import packageService, { STANDARD_POST_LIMIT, UpsertPackagePayload } from "../../services/packageService";
import type { PackageItem } from "../../types/api";
import { formatCurrency } from "../../utils/formatters";

interface ParsedPackageFeatures {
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

const comparisonRows = (packages: PackageItem[]) => {
  const priceFor = (name: string) => {
    const match = packages.find(pkg => pkg.name.trim().toLowerCase() === name);
    return match ? Number(match.price).toLocaleString("vi-VN") + "đ" : "—";
  };
  return [
  {
    group: "I. QUYỀN LỢI CƠ BẢN & HIỂN THỊ",
    items: [
      {
        label: "Mức giá niêm yết",
        standard: "Miễn phí (0đ)",
        plus: priceFor("plus"),
        pro: priceFor("pro"),
        ultra: priceFor("ultra"),
      },
      {
        label: "Giới hạn số bài đăng",
        standard: "Tối đa 15 bài đăng",
        plus: "Theo gói đã đăng ký",
        pro: "Theo gói đã đăng ký",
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
        ultra: "Nền xanh toàn bộ 4 vị trí ưu tiên (Đề xuất phù hợp, Đề xuất theo CV, Việc làm liên quan, Kết quả tìm kiếm)",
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
};

const parseFeatures = (raw?: string): ParsedPackageFeatures => {
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return { highlights: parsed.map(String) };
    }
    if (parsed && typeof parsed === "object") {
      return parsed as ParsedPackageFeatures;
    }
  } catch {
    return {};
  }
  return {};
};

const AdminPackageManagement: React.FC = () => {
  const [packages, setPackages] = useState<PackageItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [standardizing, setStandardizing] = useState<boolean>(false);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; message: string } | null>(null);

  const [editingPackage, setEditingPackage] = useState<PackageItem | null>(null);
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [name, setName] = useState<string>("");
  const [description, setDescription] = useState<string>("");
  const [price, setPrice] = useState<number>(0);
  const [durationDays, setDurationDays] = useState<number>(30);
  const [highlightsText, setHighlightsText] = useState<string>("");
  const [saving, setSaving] = useState<boolean>(false);

  const fetchPackages = async () => {
    setLoading(true);
    try {
      const res = await packageService.getPackages();
      if (res.data?.success && Array.isArray(res.data.data)) {
        setPackages(res.data.data);
      }
    } catch (error) {
      console.error("Lỗi tải danh sách gói dịch vụ:", error);
      setFeedback({ type: "error", message: "Không thể tải danh sách gói dịch vụ." });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPackages();
  }, []);

  const handleStandardizeFourPackages = async () => {
    setStandardizing(true);
    setFeedback(null);
    try {
      const res = await packageService.standardizePackages();
      if (res.data?.data) {
        setPackages(res.data.data);
      } else {
        await fetchPackages();
      }
      setFeedback({
        type: "success",
        message:
          res.data?.message ||
          "Đã chuẩn hóa bảng giá 4 gói dịch vụ (Standard 0đ, Plus 10.000đ, Pro 12.000đ, Ultra 14.000đ) và giới hạn 15 bài đăng.",
      });
    } catch (err: any) {
      setFeedback({
        type: "error",
        message: err?.response?.data?.message || "Không thể chuẩn hóa bảng giá 4 gói.",
      });
    } finally {
      setStandardizing(false);
    }
  };

  const openCreateModal = () => {
    setEditingPackage(null);
    setName("");
    setDescription("");
    setPrice(10000);
    setDurationDays(14);
    setHighlightsText(
      "Thời gian hiển thị 30 ngày/tin\nHiệu lực dịch vụ 02 tuần\nTích hợp CV đề xuất bởi AI"
    );
    setIsModalOpen(true);
  };

  const openEditModal = (pkg: PackageItem) => {
    const parsed = parseFeatures(pkg.features);
    setEditingPackage(pkg);
    setName(pkg.name);
    setDescription(pkg.description || "");
    setPrice(Number(pkg.price) || 0);
    setDurationDays(pkg.duration_days || 30);
    setHighlightsText((parsed.highlights || []).join("\n"));
    setIsModalOpen(true);
  };

  const handleSavePackage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    setFeedback(null);

    try {
      const existingParsed = editingPackage ? parseFeatures(editingPackage.features) : {};
      const highlights = highlightsText
        .split("\n")
        .map((line) => line.trim())
        .filter(Boolean);

      const payload: UpsertPackagePayload = {
        name: name.trim(),
        description: description.trim(),
        price: Number(price) || 0,
        durationDays: Number(durationDays) || 30,
        features: {
          ...existingParsed,
          postLimit: Number(price) === 0 ? STANDARD_POST_LIMIT : (existingParsed.postLimit ?? 9999),
          displayDays: existingParsed.displayDays ?? 30,
          highlights,
        },
      };

      if (editingPackage) {
        const res = await packageService.updatePackage(editingPackage.package_id, payload);
        setFeedback({
          type: "success",
          message: res.data?.message || `Đã cập nhật gói dịch vụ "${name}".`,
        });
      } else {
        const res = await packageService.createPackage(payload);
        setFeedback({
          type: "success",
          message: res.data?.message || `Đã tạo gói dịch vụ "${name}" thành công.`,
        });
      }

      setIsModalOpen(false);
      await fetchPackages();
    } catch (err: any) {
      setFeedback({
        type: "error",
        message: err?.response?.data?.message || "Không thể lưu gói dịch vụ.",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDeletePackage = async (pkg: PackageItem) => {
    if (!window.confirm(`Bạn có chắc chắn muốn xóa gói dịch vụ "${pkg.name}"?`)) return;
    setFeedback(null);
    try {
      const res = await packageService.deletePackage(pkg.package_id);
      setFeedback({
        type: "success",
        message: res.data?.message || `Đã xóa gói dịch vụ "${pkg.name}".`,
      });
      await fetchPackages();
    } catch (err: any) {
      setFeedback({
        type: "error",
        message: err?.response?.data?.message || "Không thể xóa gói dịch vụ này.",
      });
    }
  };

  return (
    <div>
      <PageMeta
        title="Quản lý gói dịch vụ Tuyển dụng | Admin"
        description="Chuẩn hóa bảng giá 4 gói Standard, Plus, Pro, Ultra và tạo gói dịch vụ cho Nhà tuyển dụng"
      />
      <PageBreadcrumb pageTitle="Quản lý gói dịch vụ (Standard, Plus, Pro, Ultra)" />

      {/* Header Action Banner */}
      <div className="mb-6 rounded-2xl border border-emerald-200 bg-gradient-to-r from-emerald-50 via-white to-teal-50 p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <span className="inline-flex items-center rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800">
              Chuẩn hóa Bảng giá 4 gói & Giới hạn 15 bài đăng
            </span>
            <h2 className="mt-2 text-lg font-bold text-gray-900">
              Hệ thống gói dịch vụ Tuyển dụng (Standard • Plus • Pro • Ultra)
            </h2>
            <p className="mt-1 text-sm text-gray-600">
              Gói <strong>Standard (0đ)</strong> giới hạn tối đa <strong>15 bài đăng</strong>, hiển thị 30 ngày/tin.
              Các gói trả phí <strong>Plus</strong>, <strong>Pro</strong>,{" "}
              <strong>Ultra</strong> bổ sung đẩy top, nền vàng/nền xanh, AI đề xuất CV và bảo hành CV.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={handleStandardizeFourPackages}
              disabled={standardizing}
              className="rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-emerald-700 disabled:opacity-60"
            >
              {standardizing
                ? "Đang chuẩn hóa..."
                : "Chuẩn hóa 4 gói (Standard, Plus, Pro, Ultra)"}
            </button>
            <button
              type="button"
              onClick={openCreateModal}
              className="rounded-xl border border-blue-600 bg-blue-600 px-4 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-blue-700"
            >
              + Tạo gói dịch vụ mới
            </button>
          </div>
        </div>
      </div>

      {feedback && (
        <div
          className={`mb-5 flex items-center justify-between rounded-xl border px-4 py-3 text-sm font-medium ${
            feedback.type === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-rose-200 bg-rose-50 text-rose-800"
          }`}
        >
          <span>{feedback.message}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="ml-4 text-xs font-bold underline"
          >
            Đóng
          </button>
        </div>
      )}

      {/* Danh sách Card các gói hiện có */}
      {loading ? (
        <div className="rounded-2xl border border-gray-200 bg-white p-8 text-center text-sm text-gray-500">
          Đang tải danh sách gói dịch vụ...
        </div>
      ) : (
        <div className="mb-8 grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-4">
          {packages.map((pkg) => {
            const parsed = parseFeatures(pkg.features);
            const numericPrice = Number(pkg.price) || 0;
            const isUltra = pkg.name.toLowerCase().includes("ultra");
            const isPro = pkg.name.toLowerCase().includes("pro");
            const isPlus = pkg.name.toLowerCase().includes("plus");

            return (
              <div
                key={pkg.package_id}
                className={`flex flex-col justify-between rounded-2xl border p-5 shadow-sm transition ${
                  isUltra
                    ? "border-purple-300 bg-gradient-to-b from-purple-50/60 to-white"
                    : isPro
                    ? "border-emerald-300 bg-gradient-to-b from-emerald-50/60 to-white"
                    : isPlus
                    ? "border-amber-300 bg-gradient-to-b from-amber-50/60 to-white"
                    : "border-gray-200 bg-white"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-lg font-extrabold text-gray-900">{pkg.name}</span>
                    {parsed.badge && (
                      <span className="rounded-full bg-emerald-600 px-2.5 py-0.5 text-[11px] font-bold text-white">
                        {parsed.badge}
                      </span>
                    )}
                  </div>

                  <div className="mt-2 flex items-baseline gap-1.5">
                    <span className="text-2xl font-extrabold text-emerald-700">
                      {numericPrice === 0 ? "Miễn phí (0đ)" : formatCurrency(numericPrice)}
                    </span>
                  </div>

                  <div className="mt-1 text-xs text-gray-500">
                    Hiển thị: <strong>{parsed.displayDays ?? 30} ngày/tin</strong> • Hiệu lực:{" "}
                    <strong>{parsed.serviceValidity || `${pkg.duration_days} ngày`}</strong>
                  </div>

                  <p className="mt-3 text-xs leading-relaxed text-gray-600">{pkg.description}</p>

                  {parsed.highlights && parsed.highlights.length > 0 && (
                    <ul className="mt-4 space-y-2 border-t border-gray-100 pt-3 text-xs text-gray-700">
                      {parsed.highlights.map((item, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <span className="mt-0.5 text-emerald-600">✓</span>
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div className="mt-5 flex items-center justify-end gap-2 border-t border-gray-100 pt-3">
                  <button
                    type="button"
                    onClick={() => openEditModal(pkg)}
                    className="rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-100"
                  >
                    Chỉnh sửa
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeletePackage(pkg)}
                    className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                  >
                    Xóa
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Bảng đối chiếu tiêu chuẩn 4 gói */}
      <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
        <div className="border-b border-gray-200 bg-gray-50 px-5 py-4">
          <h3 className="text-base font-bold text-gray-900">
            Bảng quy chuẩn quyền lợi chi tiết 4 gói (Standard • Plus • Pro • Ultra)
          </h3>
          <p className="mt-0.5 text-xs text-gray-500">
            Bảng đối chiếu chuẩn hóa đang áp dụng cho giao diện Nhà tuyển dụng và hệ thống kiểm soát hạn mức đăng tin.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-gray-200 bg-gray-100/80 text-xs font-bold uppercase text-gray-700">
                <th className="w-1/4 px-4 py-3.5">Danh mục quyền lợi</th>
                <th className="px-4 py-3.5 text-gray-800">Standard (0đ)</th>
                <th className="px-4 py-3.5 text-amber-800">Plus</th>
                <th className="px-4 py-3.5 text-emerald-800">Pro</th>
                <th className="px-4 py-3.5 text-purple-800">Ultra</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {comparisonRows(packages).map((section) => (
                <React.Fragment key={section.group}>
                  <tr className="bg-emerald-50/60">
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
                      <td className="px-4 py-3 text-xs font-semibold text-purple-900">{row.ultra}</td>
                    </tr>
                  ))}
                </React.Fragment>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal tạo / chỉnh sửa gói dịch vụ */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <form
            onSubmit={handleSavePackage}
            className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl"
          >
            <h3 className="text-lg font-bold text-gray-900">
              {editingPackage ? `Chỉnh sửa gói "${editingPackage.name}"` : "Tạo gói dịch vụ mới"}
            </h3>

            <div className="mt-4 space-y-4">
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase text-gray-600">
                  Tên gói dịch vụ
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="VD: Standard, Plus, Pro, Ultra..."
                  className="w-full rounded-xl border border-gray-300 px-3.5 py-2 text-sm focus:border-blue-500 focus:outline-none"
                  required
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase text-gray-600">
                    Giá gói (VNĐ)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step={1000}
                    value={price}
                    onChange={(e) => setPrice(Number(e.target.value))}
                    className="w-full rounded-xl border border-gray-300 px-3.5 py-2 text-sm focus:border-blue-500 focus:outline-none"
                    required
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase text-gray-600">
                    Thời hạn hiệu lực (Ngày)
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={durationDays}
                    onChange={(e) => setDurationDays(Number(e.target.value))}
                    className="w-full rounded-xl border border-gray-300 px-3.5 py-2 text-sm focus:border-blue-500 focus:outline-none"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold uppercase text-gray-600">
                  Mô tả tổng quan
                </label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Nhập mô tả quyền lợi chính của gói..."
                  className="w-full rounded-xl border border-gray-300 p-3 text-sm focus:border-blue-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold uppercase text-gray-600">
                  Các quyền lợi nổi bật (Mỗi dòng 1 quyền lợi)
                </label>
                <textarea
                  rows={5}
                  value={highlightsText}
                  onChange={(e) => setHighlightsText(e.target.value)}
                  placeholder="Thời gian hiển thị 30 ngày&#10;Hiệu lực dịch vụ 02 tuần..."
                  className="w-full rounded-xl border border-gray-300 p-3 text-sm focus:border-blue-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                disabled={saving}
                className="rounded-xl border border-gray-300 bg-white px-4 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
              >
                {saving ? "Đang lưu..." : editingPackage ? "Lưu cập nhật" : "Tạo gói dịch vụ"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export default AdminPackageManagement;
