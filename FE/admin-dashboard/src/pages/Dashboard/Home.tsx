import { useEffect, useState, useCallback, useRef } from "react";
import { Link } from "react-router-dom";
import PageMeta from "../../components/common/PageMeta";
import dashboardService from "../../services/dashboardService";
import packageService from "../../services/packageService";
import api from "../../services/apiConfig";
import { useAuth } from "../../context/AuthContext";
import CompanyOnboardingModal from "../../components/UserProfile/CompanyOnboardingModal";
import type {
  CurrentSubscriptionInfo,
  DashboardStats,
  EmployerProfileData,
  PendingEmployerItem,
} from "../../types/api";

type Recent = {
  application_id: number;
  full_name: string;
  job_title: string;
  status: string;
};
type Post = {
  jobId: number;
  title: string;
  isApproved: number;
  status: string;
  location?: string;
  deadline?: string;
  companyName?: string;
  createdAt?: string;
};
type Payment = { transactionId: number; userId: number; amount: number };

export default function Home() {
  const { user } = useAuth();
  return <Dashboard key={`${user?.role}:${user?.userId}`} />;
}

function Dashboard() {
  const { user, updateUser } = useAuth();
  const isEmployer = (user?.role || "").toLowerCase() === "employer";
  const isAdmin = user?.role.toLowerCase() === "admin";

  // Admin state
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [sales, setSales] = useState<{ month: number; amount: number }[] | null>(null);
  const [recent, setRecent] = useState<Recent[] | null>(null);
  const [posts, setPosts] = useState<Post[] | null>(null);
  const [payments, setPayments] = useState<Payment[] | null>(null);
  const [pendingEmployers, setPendingEmployers] = useState<PendingEmployerItem[] | null>(null);
  const [failedSections, setFailedSections] = useState<string[]>([]);
  const loadVersion = useRef(0);

  // Employer state
  const [employerProfile, setEmployerProfile] = useState<EmployerProfileData | null>(null);
  const [employerJobs, setEmployerJobs] = useState<Post[] | null>(null);
  const [employerApps, setEmployerApps] = useState<Recent[] | null>(null);
  const [showOnboardingModal, setShowOnboardingModal] = useState(false);

  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);

  const loadDashboard = useCallback(async () => {
    const version = ++loadVersion.current;
    setFailedSections([]);
    async function loadSection<T>(label: string, request: Promise<T>, update: (value: T | null) => void) {
      try {
        const value = await request;
        if (loadVersion.current === version) update(value);
      } catch {
        if (loadVersion.current !== version) return;
        update(null);
        setFailedSections(previous => [...previous, label]);
      }
    }

    if (isEmployer) {
      await Promise.all([
        loadSection("hồ sơ công ty", api.get<EmployerProfileData>("/api/employer/profile").then(r => r.data), profile => {
          setEmployerProfile(profile);
          if (profile?.isProfileCompleted === false) setShowOnboardingModal(true);
        }),
        loadSection("tin tuyển dụng", api.get<{ data: Post[] }>("/api/admin/job-posts").then(r => r.data.data), setEmployerJobs),
        loadSection("hồ sơ ứng tuyển", api.get<{ data: Recent[] }>("/api/admin/applications").then(r => r.data.data), setEmployerApps),
      ]);
      return;
    }
    await Promise.all([
      loadSection("thống kê hệ thống", dashboardService.getStats().then(r => r.data), setStats),
      loadSection("doanh thu", dashboardService.getMonthlySales().then(r => r.data.data), setSales),
      loadSection("hồ sơ gần đây", dashboardService.getRecentApplications().then(r => r.data.data), setRecent),
      loadSection("tin tuyển dụng", api.get<{ data: Post[] }>("/api/admin/job-posts")
        .then(r => r.data.data.slice(0, 8)), setPosts),
      loadSection("nhà tuyển dụng chờ duyệt", api.get<{ data: PendingEmployerItem[] }>("/api/admin/employers/pending")
        .then(r => r.data.data), setPendingEmployers),
      isAdmin && loadSection("giao dịch chờ xác nhận", api.get<Payment[]>("/api/admin/transactions")
        .then(r => r.data), setPayments),
    ]);
  }, [isAdmin, isEmployer]);

  useEffect(() => { void loadDashboard(); }, [loadDashboard]);

  const approve = async (url: string, fallbackSuccessMsg = "Đã cập nhật trạng thái thành công!") => {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const { data } = await api.put(url);
      setNotice(data?.message || fallbackSuccessMsg);
      await loadDashboard();
    } catch (err: any) {
      setError(
        err?.response?.data?.message || "Không thể cập nhật. Kiểm tra trạng thái và thử lại."
      );
    } finally {
      setBusy(false);
    }
  };

  const handleCancelPendingPackage = async (transactionId: number, pkgName?: string | null) => {
    if (
      !window.confirm(
        `Bạn có chắc chắn muốn hủy yêu cầu đăng ký gói ${pkgName || "dịch vụ"} đang chờ thanh toán để chọn gói khác?`
      )
    ) {
      return;
    }
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const { data } = await packageService.cancelPendingSubscription(transactionId);
      setNotice(data?.message || "Đã hủy yêu cầu đăng ký gói đang chờ thanh toán.");
      await loadDashboard();
    } catch (err: any) {
      setError(err?.response?.data?.message || "Không thể hủy yêu cầu đăng ký gói.");
    } finally {
      setBusy(false);
    }
  };

  const handleCancelActivePackage = async (pkgName?: string | null) => {
    if (
      !window.confirm(
        `Bạn có chắc chắn muốn hủy gói ${pkgName || "trả phí"} đang sử dụng và chuyển về gói Standard (Miễn phí - tối đa 30 bài đăng)?`
      )
    ) {
      return;
    }
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const { data } = await packageService.cancelActiveSubscription();
      setNotice(
        data?.message ||
          "Đã hủy gói dịch vụ trả phí hiện tại và chuyển về gói Standard (Miễn phí - tối đa 30 bài đăng)."
      );
      await loadDashboard();
    } catch (err: any) {
      setError(err?.response?.data?.message || "Không thể hủy gói dịch vụ hiện tại.");
    } finally {
      setBusy(false);
    }
  };

  const today = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Ho_Chi_Minh" }).format(new Date());
  const jobLabel = (job: Post) => {
    if (job.isApproved === 0 || job.status === "violated") return "Đã gỡ (Vi phạm)";
    if (job.deadline && job.deadline.slice(0, 10) < today) return "Hết hạn";
    return job.isApproved === 1 && job.status === "active" ? "Đang hiển thị" : "Đã đóng";
  };
  const loadError = failedSections.length > 0 && (
        <p role="alert" className="mb-4 rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-700">
          Không thể tải {failedSections.join(", ")}.{" "}
          <button type="button" className="font-semibold underline" onClick={loadDashboard}>Thử lại</button>
        </p>
      );

  if (isEmployer) {
    const approvedJobsCount = employerJobs?.filter(j => jobLabel(j) === "Đang hiển thị").length;
    const violatedJobsCount = employerJobs?.filter(j => j.isApproved === 0 || j.status === "violated").length;

    const currentPkgObj: CurrentSubscriptionInfo =
      typeof employerProfile?.currentPackage === "object" && employerProfile?.currentPackage !== null
        ? employerProfile.currentPackage
        : {
            packageId: 0,
            packageName:
              typeof employerProfile?.currentPackage === "string"
                ? employerProfile.currentPackage
                : employerProfile?.currentPackageName || "Standard",
            price: 0,
            durationDays: 30,
            remainingDays: 30,
            status: "active",
            isPaid: false,
            maxJobPosts: employerProfile?.maxJobPosts ?? 30,
            usedJobPosts: (employerJobs?.length ?? 0),
            remainingJobPosts: Math.max(0, (employerProfile?.maxJobPosts ?? 30) - (employerJobs?.length ?? 0)),
          };

    const activePkgName = currentPkgObj.packageName || "Standard";
    const isPaidPkg =
      Boolean(currentPkgObj.isPaid) ||
      (currentPkgObj.price ?? 0) > 0 ||
      !["standard", ""].includes(activePkgName.toLowerCase());
    const maxPosts = currentPkgObj.maxJobPosts ?? employerProfile?.maxJobPosts ?? 30;
    const usedPosts = (employerJobs?.length ?? 0);
    const remainingPosts = Math.max(0, maxPosts - usedPosts);
    const pendingPkg = employerProfile?.pendingPackage ?? null;
    const quotaPercent = Math.min(100, Math.round((usedPosts / Math.max(1, maxPosts >= 9999 ? 100 : maxPosts)) * 100));

    return (
      <>
        <PageMeta
          title="Bảng điều khiển Nhà tuyển dụng | Dashboard"
          description="Quản lý tin tuyển dụng, hồ sơ ứng viên và thông tin công ty"
        />
        {loadError}
        {error && (
          <p role="alert" className="mb-4 rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-700">
            {error}
          </p>
        )}
        {notice && (
          <p role="status" className="mb-4 rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm text-emerald-800">
            {notice}
          </p>
        )}

        {employerProfile && employerJobs && <>
        {/* Banner chào mừng & nhắc cập nhật hồ sơ công ty */}
        <div className="mb-6 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 p-6 text-white shadow-md flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <span className="inline-block px-3 py-1 rounded-full bg-white/20 text-xs font-semibold mb-2">
              🏢 Workspace Nhà tuyển dụng • Đang dùng:{" "}
              {isPaidPkg
                ? `Gói ${activePkgName} (Còn ${currentPkgObj.remainingDays ?? 14} ngày)`
                : `Gói ${activePkgName} (Miễn phí - Còn ${remainingPosts}/${maxPosts} tin)`}
            </span>
            <h1 className="text-2xl font-bold">
              Xin chào, {employerProfile?.companyName || user?.fullName || "Nhà tuyển dụng"}!
            </h1>
            <p className="text-sm text-emerald-50 mt-1">
              {employerProfile?.isProfileCompleted
                ? "Đăng tin tuyển dụng hiển thị ngay lập tức (không cần chờ Admin duyệt), quản lý ứng viên và kiểm soát gói dịch vụ đang đăng ký."
                : "Bạn chưa hoàn thiện thông tin giới thiệu công ty (Website, Tầm nhìn, Sứ mệnh, Ghim Map, Phúc lợi & Hình ảnh). Hãy cập nhật để thu hút ứng viên!"}
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => setShowOnboardingModal(true)}
              className="px-4 py-2.5 rounded-xl bg-white text-emerald-700 font-semibold text-sm hover:bg-emerald-50 transition shadow-sm"
            >
              ✏️ {employerProfile?.isProfileCompleted ? "Cập nhật hồ sơ công ty" : "Viết giới thiệu công ty ngay"}
            </button>
            <Link
              to="/form-elements"
              className="px-4 py-2.5 rounded-xl bg-emerald-800/80 hover:bg-emerald-900 text-white font-semibold text-sm transition"
            >
              ➕ Tạo bài tuyển dụng
            </Link>
          </div>
        </div>

        {/* Khối kiểm soát Gói dịch vụ hiện tại của Nhà tuyển dụng */}
        <section className="mb-6 rounded-2xl border border-emerald-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="text-xs font-bold uppercase tracking-wider text-gray-500">
                  Gói dịch vụ đang sử dụng:
                </span>
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-extrabold ${
                    activePkgName.toLowerCase().includes("ultra")
                      ? "bg-purple-100 text-purple-800"
                      : activePkgName.toLowerCase().includes("pro")
                      ? "bg-emerald-100 text-emerald-800"
                      : activePkgName.toLowerCase().includes("plus")
                      ? "bg-amber-100 text-amber-800"
                      : "bg-slate-100 text-slate-800"
                  }`}
                >
                  👑 Gói {activePkgName} {isPaidPkg ? "(Trả phí)" : "(Miễn phí - 0đ)"}
                </span>
                <span className="inline-flex items-center rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                  ● Đang kích hoạt
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 text-xs text-gray-600 dark:text-gray-300">
                <div className="rounded-xl bg-gray-50 p-3 dark:bg-gray-800">
                  <span className="block text-gray-500">Số tin đã đăng / Hạn mức</span>
                  <strong className="text-sm text-gray-900 dark:text-white">
                    {usedPosts} / {maxPosts >= 9999 ? "Không giới hạn" : `${maxPosts} tin`}
                  </strong>
                  <span className="block text-[11px] text-emerald-700 font-medium mt-0.5">
                    {maxPosts >= 9999
                      ? "Đăng tin ưu tiên không giới hạn"
                      : `Còn lại ${remainingPosts} bài đăng khả dụng`}
                  </span>
                </div>

                <div className="rounded-xl bg-gray-50 p-3 dark:bg-gray-800">
                  <span className="block text-gray-500">Thời hạn gói & Hiển thị</span>
                  <strong className="text-sm text-gray-900 dark:text-white">
                    {isPaidPkg
                      ? `Còn ${currentPkgObj.remainingDays ?? 14} ngày hiệu lực`
                      : "Hiển thị 30 ngày / tin"}
                  </strong>
                  <span className="block text-[11px] text-gray-500 mt-0.5">
                    {currentPkgObj.endDate
                      ? `Hết hạn: ${new Date(currentPkgObj.endDate).toLocaleDateString("vi-VN")}`
                      : "Gói cơ bản miễn phí duy trì liên tục"}
                  </span>
                </div>

                <div className="rounded-xl bg-gray-50 p-3 dark:bg-gray-800">
                  <span className="block text-gray-500">Tiến độ sử dụng hạn mức</span>
                  <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-gray-200">
                    <div
                      className="h-full rounded-full bg-emerald-600 transition-all"
                      style={{ width: `${quotaPercent}%` }}
                    />
                  </div>
                  <span className="block text-[11px] text-gray-500 mt-1">
                    {maxPosts >= 9999
                      ? `Đã đăng ${usedPosts} tin ưu tiên`
                      : `Đã dùng ${usedPosts}/${maxPosts} tin (${quotaPercent}%)`}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <Link
                to="/topcvpro-registration"
                className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition shadow-sm"
              >
                🔄 Xem bảng giá / Đổi gói dịch vụ
              </Link>
              {isPaidPkg && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleCancelActivePackage(activePkgName)}
                  className="px-3.5 py-2.5 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold transition disabled:opacity-50"
                >
                  ✕ Hủy gói {activePkgName} (Về Standard)
                </button>
              )}
            </div>
          </div>

          {/* Nếu có yêu cầu đăng ký gói đang chờ xác nhận thanh toán */}
          {pendingPkg && (
            <div className="mt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50/80 px-4 py-3 text-xs text-amber-900">
              <div>
                <strong>⏳ Yêu cầu đăng ký đang chờ xác nhận:</strong> Bạn đã chọn gói{" "}
                <strong>{pendingPkg.packageName}</strong> (
                {Number(pendingPkg.amount || 0).toLocaleString("vi-VN")}đ). Nếu bạn đổi ý, bạn có thể hủy yêu cầu này hoặc chọn gói khác ngay.
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Link
                  to="/topcvpro-registration"
                  className="rounded-lg bg-amber-600 px-3 py-1.5 font-semibold text-white hover:bg-amber-700"
                >
                  Chọn gói khác
                </Link>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    handleCancelPendingPackage(pendingPkg.transactionId, pendingPkg.packageName)
                  }
                  className="rounded-lg border border-rose-300 bg-white px-3 py-1.5 font-semibold text-rose-700 hover:bg-rose-50 disabled:opacity-50"
                >
                  Hủy yêu cầu đăng ký này
                </button>
              </div>
            </div>
          )}
        </section>

        </>}

        {/* Thống kê của Nhà tuyển dụng */}
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <article className="rounded-xl border bg-white p-5 dark:bg-gray-900">
            <p className="text-sm text-gray-500">Tổng tin đã đăng (Hạn mức)</p>
            <strong className="text-2xl">
              {employerJobs?.length ?? "—"} / {employerProfile ? (maxPosts >= 9999 ? "∞" : maxPosts) : "—"}
            </strong>
            <p className="text-xs text-emerald-600 mt-1">
              {employerProfile && employerJobs && (maxPosts >= 9999 ? "Không giới hạn số tin" : `Còn lại ${remainingPosts} tin`)}
            </p>
          </article>
          <article className="rounded-xl border bg-white p-5 dark:bg-gray-900">
            <p className="text-sm text-gray-500">Tin đang hiển thị công khai</p>
            <strong className="text-2xl text-emerald-600">{approvedJobsCount ?? "—"}</strong>
          </article>
          <article className="rounded-xl border bg-white p-5 dark:bg-gray-900">
            <p className="text-sm text-gray-500">Tin bị gỡ / Vi phạm</p>
            <strong className="text-2xl text-rose-600">{violatedJobsCount ?? "—"}</strong>
          </article>
          <article className="rounded-xl border bg-white p-5 dark:bg-gray-900">
            <p className="text-sm text-gray-500">Hồ sơ ứng tuyển nhận được</p>
            <strong className="text-2xl text-blue-600">{employerApps?.length ?? "—"}</strong>
          </article>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-6">
          {/* Danh sách tin tuyển dụng của công ty */}
          <section className="rounded-xl border bg-white p-5 dark:bg-gray-900">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-semibold text-gray-800 dark:text-white">
                Tin tuyển dụng của công ty
              </h2>
              <Link to="/form-elements" className="text-sm text-emerald-600 hover:underline font-medium">
                + Đăng tin mới
              </Link>
            </div>
            {employerJobs?.slice(0, 6).map((job) => (
              <div
                key={job.jobId}
                className="flex items-center justify-between border-b py-3 last:border-b-0 text-sm"
              >
                <div>
                  <p className="font-medium text-gray-800 dark:text-white">{job.title}</p>
                  <p className="text-xs text-gray-500">{job.location || "Toàn quốc"}</p>
                </div>
                <span
                  className={`px-2.5 py-1 rounded-full text-xs font-medium ${
                    jobLabel(job) === "Đang hiển thị"
                      ? "bg-emerald-50 text-emerald-700"
                      : "bg-rose-50 text-rose-700"
                  }`}
                >
                  {jobLabel(job)}
                </span>
              </div>
            ))}
            {employerJobs?.length === 0 && (
              <p className="text-sm text-gray-500 py-4">
                Bạn chưa đăng tin tuyển dụng nào. Hãy bấm "Tạo bài tuyển dụng" để bắt đầu!
              </p>
            )}
          </section>

          {/* Ứng viên mới ứng tuyển */}
          <section className="rounded-xl border bg-white p-5 dark:bg-gray-900">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-semibold text-gray-800 dark:text-white">
                Ứng viên ứng tuyển gần đây
              </h2>
              <Link to="/application" className="text-sm text-emerald-600 hover:underline font-medium">
                Xem tất cả
              </Link>
            </div>
            {employerApps?.slice(0, 6).map((a) => (
              <p key={a.application_id} className="border-b py-3 last:border-b-0 text-sm">
                <strong>{a.full_name}</strong> · {a.job_title} ·{" "}
                <span className="text-gray-500">{a.status}</span>
              </p>
            ))}
            {employerApps?.length === 0 && (
              <p className="text-sm text-gray-500 py-4">Chưa có hồ sơ ứng tuyển nào.</p>
            )}
          </section>
        </div>

        {/* Modal giới thiệu công ty lần đầu (hoặc khi bấm nút chỉnh sửa) */}
        <CompanyOnboardingModal
          isOpen={showOnboardingModal}
          onClose={() => setShowOnboardingModal(false)}
          initialData={employerProfile}
          isFirstTimeOnboarding={!employerProfile?.isProfileCompleted}
          onSaved={(updated) => {
            setEmployerProfile(updated);
            updateUser({ isProfileCompleted: true });
          }}
        />
      </>
    );
  }

  // Giao diện dành cho Admin
  const cards = [
    ["Tài khoản hoạt động", stats?.totalUsers],
    ["Tin tuyển dụng", stats?.totalJobPosts],
    ["Hồ sơ ứng tuyển", stats?.totalApplications],
    ["Nhà tuyển dụng", stats?.totalEmployers],
  ];

  return (
    <>
      <PageMeta title="Tổng quan | Admin Dashboard" description="Thống kê và quản lý tuyển dụng" />
      {loadError}
      {error && (
        <p role="alert" className="mb-4 rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-700">
          {error}
        </p>
      )}
      {notice && (
        <p role="status" className="mb-4 rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm text-emerald-800">
          {notice}
        </p>
      )}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map(([label, value]) => (
          <article key={label} className="rounded-xl border bg-white p-5 dark:bg-gray-900">
            <p>{label}</p>
            <strong className="text-2xl">{value ?? "—"}</strong>
          </article>
        ))}
      </div>

      {/* Yêu cầu Nhà tuyển dụng chờ Admin duyệt */}
      <section className="mt-6 rounded-xl border bg-white p-5 dark:bg-gray-900">
        <div className="flex items-center justify-between mb-2">
          <h2 className="font-semibold text-gray-900 dark:text-white">
            Yêu cầu đăng ký Nhà tuyển dụng chờ duyệt {pendingEmployers && `(${pendingEmployers.length})`}
          </h2>
        </div>
        {pendingEmployers?.map((emp) => (
          <div
            key={emp.employerId}
            className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b py-3 last:border-b-0"
          >
            <div>
              <p className="font-medium text-gray-900 dark:text-white">
                🏢 {emp.companyName}{" "}
                <span className="text-xs font-normal text-gray-500">
                  ({emp.position || "Đại diện"}: {emp.fullName})
                </span>
              </p>
              <p className="text-xs text-gray-500">
                Email: {emp.email} · SĐT: {emp.phone || "N/A"} · Địa chỉ: {emp.address || "N/A"}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  approve(
                    `/api/admin/employers/${emp.employerId}/approve?userId=${emp.userId}`,
                    `Đã phê duyệt Nhà tuyển dụng cho công ty "${emp.companyName}" thành công!`
                  )
                }
                className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold disabled:opacity-50"
              >
                ✓ Duyệt NTD
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  approve(
                    `/api/admin/employers/${emp.employerId}/reject?userId=${emp.userId}`,
                    `Đã từ chối yêu cầu Nhà tuyển dụng của công ty "${emp.companyName}".`
                  )
                }
                className="px-3 py-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 text-xs font-medium disabled:opacity-50"
              >
                Từ chối
              </button>
            </div>
          </div>
        ))}
        {pendingEmployers?.length === 0 && (
          <p className="text-sm text-gray-500">Không có yêu cầu Nhà tuyển dụng nào đang chờ duyệt.</p>
        )}
      </section>

      <section className="mt-6 rounded-xl border bg-white p-5 dark:bg-gray-900">
        <h2 className="font-semibold">Doanh thu đã xác nhận năm {new Date().getFullYear()}</h2>
        <div className="mt-4 grid grid-cols-3 gap-3 sm:grid-cols-6">
          {sales?.map((s) => (
            <div key={s.month}>
              <p>Tháng {s.month}</p>
              <strong>{s.amount.toLocaleString("vi-VN")} đ</strong>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-6 rounded-xl border bg-white p-5 dark:bg-gray-900">
        <h2 className="font-semibold">Hồ sơ ứng tuyển gần đây</h2>
        {recent?.map((a) => (
          <p key={a.application_id} className="border-b py-3">
            {a.full_name} · {a.job_title} · {a.status}
          </p>
        ))}
        {recent?.length === 0 && <p>Chưa có hồ sơ.</p>}
      </section>

      <section className="mt-6 rounded-xl border bg-white p-5 dark:bg-gray-900">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div>
            <h2 className="font-semibold text-gray-900 dark:text-white">
              Kiểm soát bài tuyển dụng gần đây
            </h2>
            <p className="text-xs text-gray-500">
              Nhà tuyển dụng đăng bài trực tiếp không cần duyệt trước. Admin có thể nhắc nhở hoặc gỡ bài vi phạm.
            </p>
          </div>
          <div className="flex gap-2">
            <Link
              to="/admin/job-posts"
              className="px-3.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold"
            >
              Mở trang Kiểm soát bài đăng
            </Link>
            {isAdmin && (
              <Link
                to="/admin/packages"
                className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
              >
                Quản lý 4 Gói dịch vụ
              </Link>
            )}
          </div>
        </div>
        {posts?.map((p) => (
          <div key={p.jobId} className="flex flex-wrap items-center justify-between gap-2 border-b py-3 last:border-b-0">
            <div>
              <span className="font-medium text-gray-800 dark:text-white">{p.title}</span>
              {p.companyName && (
                <span className="ml-2 text-xs text-gray-500">({p.companyName})</span>
              )}
            </div>
            <div className="flex items-center gap-2">
              <span
                className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                  jobLabel(p) === "Đang hiển thị"
                    ? "bg-emerald-50 text-emerald-700"
                    : "bg-rose-50 text-rose-700"
                }`}
              >
                {jobLabel(p)}
              </span>
              <Link
                to="/admin/job-posts"
                className="px-2.5 py-1 rounded-lg border border-gray-200 hover:bg-gray-50 text-xs font-medium text-gray-700"
              >
                Kiểm tra / Nhắc nhở
              </Link>
            </div>
          </div>
        ))}
        {posts?.length === 0 && <p className="text-sm text-gray-500">Chưa có bài tuyển dụng nào.</p>}
      </section>

      {isAdmin && <section className="mt-6 rounded-xl border bg-white p-5 dark:bg-gray-900">
        <h2 className="font-semibold">Đăng ký gói chờ xác nhận</h2>
        <p>Chỉ xác nhận sau khi đã đối soát khoản tiền thực nhận.</p>
        {payments?.map((p) => (
          <div key={p.transactionId} className="flex justify-between border-b py-3">
            <span>
              Giao dịch #{p.transactionId} · Tài khoản {p.userId} ·{" "}
              {p.amount.toLocaleString("vi-VN")} đ
            </span>
            <button
              disabled={busy}
              onClick={() => {
                if (window.confirm("Bạn đã kiểm tra và nhận đủ tiền cho giao dịch này?"))
                  approve(`/api/admin/transactions/${p.transactionId}/confirm`);
              }}
            >
              Xác nhận đã nhận tiền
            </button>
          </div>
        ))}
        {payments?.length === 0 && <p>Không có giao dịch chờ xác nhận.</p>}
      </section>}
    </>
  );
}
