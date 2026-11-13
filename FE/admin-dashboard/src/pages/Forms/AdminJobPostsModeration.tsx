import React, { useEffect, useMemo, useState } from "react";
import PageBreadcrumb from "../../components/common/PageBreadCrumb";
import PageMeta from "../../components/common/PageMeta";
import jobService from "../../services/jobService";
import type { JobPostItem } from "../../types/api";

type ActionMode = "remind" | "remove" | null;

const PRESET_REMIND_REASONS = [
  "Vui lòng bổ sung mô tả công việc, yêu cầu ứng viên và mức lương rõ ràng hơn.",
  "Thông tin địa điểm làm việc hoặc thời gian làm việc chưa đầy đủ, vui lòng cập nhật.",
  "Tiêu đề bài tuyển dụng cần ghi rõ vị trí chuyên môn, tránh viết tắt khó hiểu.",
];

const PRESET_VIOLATION_REASONS = [
  "Bài tuyển dụng vi phạm quy định cộng đồng hoặc yêu cầu thu phí ứng viên trái phép.",
  "Thông tin doanh nghiệp / mức lương không minh bạch hoặc có dấu hiệu spam.",
  "Nội dung tuyển dụng không phù hợp với ngành nghề hoặc chứa thông tin nhạy cảm.",
];

const AdminJobPostsModeration: React.FC = () => {
  const [jobs, setJobs] = useState<JobPostItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [searchTerm, setSearchTerm] = useState<string>("");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "violated" | "expired">("all");
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; message: string } | null>(null);

  const [selectedJob, setSelectedJob] = useState<JobPostItem | null>(null);
  const [actionMode, setActionMode] = useState<ActionMode>(null);
  const [actionJob, setActionJob] = useState<JobPostItem | null>(null);
  const [reason, setReason] = useState<string>("");
  const [submitting, setSubmitting] = useState<boolean>(false);

  const fetchJobs = async () => {
    setLoading(true);
    try {
      const res = await jobService.getJobPosts();
      const list = Array.isArray(res.data?.data) ? res.data.data : [];
      setJobs(list);
    } catch (error) {
      console.error("Lỗi tải danh sách bài tuyển dụng:", error);
      setFeedback({ type: "error", message: "Không thể tải danh sách bài tuyển dụng." });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchJobs();
  }, []);

  const isExpired = (deadline?: string | null) => {
    if (!deadline) return false;
    const d = new Date(deadline);
    if (Number.isNaN(d.getTime())) return false;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return d < today;
  };

  const getJobState = (job: JobPostItem): "active" | "violated" | "expired" => {
    if (job.status === "violated" || job.isApproved === 0) return "violated";
    if (isExpired(job.deadline)) return "expired";
    return "active";
  };

  const filteredJobs = useMemo(() => {
    const kw = searchTerm.trim().toLowerCase();
    return jobs.filter((job) => {
      const state = getJobState(job);
      if (statusFilter !== "all" && state !== statusFilter) return false;
      if (!kw) return true;
      return (
        (job.title || "").toLowerCase().includes(kw) ||
        (job.companyName || "").toLowerCase().includes(kw) ||
        (job.location || "").toLowerCase().includes(kw) ||
        (job.province || "").toLowerCase().includes(kw) ||
        (job.categoryName || "").toLowerCase().includes(kw)
      );
    });
  }, [jobs, searchTerm, statusFilter]);

  const counts = useMemo(() => {
    let active = 0;
    let violated = 0;
    let expired = 0;
    jobs.forEach((j) => {
      const st = getJobState(j);
      if (st === "active") active++;
      else if (st === "violated") violated++;
      else expired++;
    });
    return { total: jobs.length, active, violated, expired };
  }, [jobs]);

  const openActionModal = (job: JobPostItem, mode: "remind" | "remove") => {
    setActionJob(job);
    setActionMode(mode);
    setReason(mode === "remind" ? PRESET_REMIND_REASONS[0] : PRESET_VIOLATION_REASONS[0]);
  };

  const closeActionModal = () => {
    setActionJob(null);
    setActionMode(null);
    setReason("");
  };

  const handleConfirmAction = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!actionJob || !actionMode) return;
    const trimmed = reason.trim();
    if (!trimmed) {
      setFeedback({ type: "error", message: "Vui lòng nhập nội dung lý do trước khi gửi." });
      return;
    }

    setSubmitting(true);
    setFeedback(null);
    try {
      if (actionMode === "remind") {
        const res = await jobService.remindEmployer(actionJob.jobId, trimmed);
        setFeedback({
          type: "success",
          message: res.data?.message || `Đã gửi nhắc nhở tới Nhà tuyển dụng của bài "${actionJob.title}".`,
        });
      } else {
        const res = await jobService.removeViolatingPost(actionJob.jobId, trimmed);
        setJobs((prev) =>
          prev.map((item) =>
            item.jobId === actionJob.jobId ? { ...item, isApproved: 0, status: "violated" } : item
          )
        );
        setFeedback({
          type: "success",
          message: res.data?.message || `Đã gỡ bài tuyển dụng vi phạm "${actionJob.title}".`,
        });
      }
      closeActionModal();
    } catch (err: any) {
      setFeedback({
        type: "error",
        message: err?.response?.data?.message || "Thao tác thất bại. Vui lòng thử lại.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleRestoreJob = async (job: JobPostItem) => {
    setFeedback(null);
    try {
      const res = await jobService.restoreJobPost(job.jobId);
      setJobs((prev) =>
        prev.map((item) =>
          item.jobId === job.jobId ? { ...item, isApproved: 1, status: "active" } : item
        )
      );
      setFeedback({
        type: "success",
        message: res.data?.message || `Đã khôi phục hiển thị bài tuyển dụng "${job.title}".`,
      });
    } catch (err: any) {
      setFeedback({
        type: "error",
        message: err?.response?.data?.message || "Không thể khôi phục bài tuyển dụng.",
      });
    }
  };

  return (
    <div>
      <PageMeta
        title="Kiểm soát bài tuyển dụng | Quản trị hệ thống"
        description="Kiểm soát bài đăng tuyển dụng, nhắc nhở nhà tuyển dụng và gỡ bài vi phạm"
      />
      <PageBreadcrumb pageTitle="Kiểm soát bài tuyển dụng" />

      {/* Thông báo quy tắc nghiệp vụ */}
      <div className="mb-6 rounded-2xl border border-indigo-200 bg-indigo-50/70 p-4 text-sm text-indigo-950">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <span className="font-bold text-indigo-900">Cơ chế hậu kiểm bài tuyển dụng: </span>
            Nhà tuyển dụng được phép đăng tin tuyển dụng trực tiếp (hiển thị ngay không cần chờ Admin duyệt).
            Admin không thực hiện đăng tin tuyển dụng mà giám sát, gửi nhắc nhở cho Nhà tuyển dụng hoặc gỡ bỏ các tin vi phạm quy định.
          </div>
          <button
            type="button"
            onClick={fetchJobs}
            className="shrink-0 rounded-xl border border-indigo-300 bg-white px-3.5 py-2 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
          >
            Làm mới danh sách
          </button>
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

      {/* Thống kê nhanh */}
      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-gray-200 bg-white p-4">
          <div className="text-xs font-medium text-gray-500">Tổng số tin tuyển dụng</div>
          <div className="mt-1 text-2xl font-bold text-gray-900">{counts.total}</div>
        </div>
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-4">
          <div className="text-xs font-medium text-emerald-700">Đang hiển thị công khai</div>
          <div className="mt-1 text-2xl font-bold text-emerald-800">{counts.active}</div>
        </div>
        <div className="rounded-2xl border border-rose-200 bg-rose-50/50 p-4">
          <div className="text-xs font-medium text-rose-700">Đã gỡ do vi phạm</div>
          <div className="mt-1 text-2xl font-bold text-rose-800">{counts.violated}</div>
        </div>
        <div className="rounded-2xl border border-amber-200 bg-amber-50/50 p-4">
          <div className="text-xs font-medium text-amber-700">Đã hết hạn nộp hồ sơ</div>
          <div className="mt-1 text-2xl font-bold text-amber-800">{counts.expired}</div>
        </div>
      </div>

      {/* Bộ lọc & tìm kiếm */}
      <div className="mb-5 flex flex-col gap-3 rounded-2xl border border-gray-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-2">
          {[
            { key: "all", label: `Tất cả (${counts.total})` },
            { key: "active", label: `Đang hiển thị (${counts.active})` },
            { key: "violated", label: `Đã gỡ / Vi phạm (${counts.violated})` },
            { key: "expired", label: `Hết hạn (${counts.expired})` },
          ].map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setStatusFilter(tab.key as any)}
              className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                statusFilter === tab.key
                  ? "bg-blue-600 text-white shadow-sm"
                  : "bg-gray-100 text-gray-700 hover:bg-gray-200"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="w-full sm:w-80">
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Tìm theo tiêu đề, công ty, địa điểm..."
            className="w-full rounded-xl border border-gray-300 px-3.5 py-2 text-sm focus:border-blue-500 focus:outline-none"
          />
        </div>
      </div>

      {/* Danh sách bài tuyển dụng */}
      <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white">
        {loading ? (
          <div className="p-8 text-center text-sm text-gray-500">Đang tải danh sách bài tuyển dụng...</div>
        ) : filteredJobs.length === 0 ? (
          <div className="p-8 text-center text-sm text-gray-500">
            Không có bài tuyển dụng nào khớp với bộ lọc hiện tại.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-gray-200 bg-gray-50 text-xs font-semibold uppercase text-gray-600">
                <tr>
                  <th className="px-4 py-3.5">Tin tuyển dụng</th>
                  <th className="px-4 py-3.5">Nhà tuyển dụng</th>
                  <th className="px-4 py-3.5">Mức lương & Khu vực</th>
                  <th className="px-4 py-3.5">Hạn nộp</th>
                  <th className="px-4 py-3.5">Trạng thái</th>
                  <th className="px-4 py-3.5 text-right">Hành động kiểm soát</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filteredJobs.map((job) => {
                  const state = getJobState(job);
                  return (
                    <tr key={job.jobId} className="hover:bg-gray-50/80">
                      <td className="px-4 py-3.5">
                        <div className="font-semibold text-gray-900">{job.title}</div>
                        <div className="mt-0.5 text-xs text-gray-500">
                          Mã tin: #{job.jobId} {job.categoryName ? `• ${job.categoryName}` : ""}
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="font-medium text-gray-800">{job.companyName || "Đang cập nhật"}</div>
                        <div className="text-xs text-gray-500">
                          {job.workForm || "Toàn thời gian"} {job.level ? `• ${job.level}` : ""}
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="font-medium text-emerald-700">{job.salaryRange || "Thỏa thuận"}</div>
                        <div className="text-xs text-gray-500">{job.province || job.location || "Toàn quốc"}</div>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-gray-600">
                        {job.deadline ? new Date(job.deadline).toLocaleDateString("vi-VN") : "Không giới hạn"}
                      </td>
                      <td className="px-4 py-3.5">
                        {state === "active" && (
                          <span className="inline-flex items-center rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-semibold text-emerald-800">
                            Đang hiển thị
                          </span>
                        )}
                        {state === "violated" && (
                          <span className="inline-flex items-center rounded-full bg-rose-100 px-2.5 py-1 text-xs font-semibold text-rose-800">
                            Đã gỡ (Vi phạm)
                          </span>
                        )}
                        {state === "expired" && (
                          <span className="inline-flex items-center rounded-full bg-amber-100 px-2.5 py-1 text-xs font-semibold text-amber-800">
                            Đã hết hạn
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <div className="inline-flex flex-wrap justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setSelectedJob(job)}
                            className="rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-100"
                          >
                            Xem chi tiết
                          </button>
                          <button
                            type="button"
                            onClick={() => openActionModal(job, "remind")}
                            className="rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-xs font-semibold text-amber-800 hover:bg-amber-100"
                          >
                            Nhắc nhở NTD
                          </button>
                          {state !== "violated" ? (
                            <button
                              type="button"
                              onClick={() => openActionModal(job, "remove")}
                              className="rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                            >
                              Gỡ bài vi phạm
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleRestoreJob(job)}
                              className="rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
                            >
                              Khôi phục hiển thị
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal xem chi tiết JD */}
      {selectedJob && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="max-h-[88vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between border-b border-gray-100 pb-4">
              <div>
                <h3 className="text-lg font-bold text-gray-900">{selectedJob.title}</h3>
                <p className="mt-1 text-sm text-gray-600">
                  {selectedJob.companyName || "Doanh nghiệp"} • Mã tin #{selectedJob.jobId}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedJob(null)}
                className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
              >
                ✕
              </button>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3 rounded-xl bg-gray-50 p-3.5 text-xs text-gray-700 sm:grid-cols-3">
              <div>
                <span className="font-semibold text-gray-900">Mức lương:</span> {selectedJob.salaryRange || "Thỏa thuận"}
              </div>
              <div>
                <span className="font-semibold text-gray-900">Tỉnh/TP:</span> {selectedJob.province || "Toàn quốc"}
              </div>
              <div>
                <span className="font-semibold text-gray-900">Cấp bậc:</span> {selectedJob.level || "Nhân viên"}
              </div>
              <div>
                <span className="font-semibold text-gray-900">Hình thức:</span> {selectedJob.workForm || "Toàn thời gian"}
              </div>
              <div>
                <span className="font-semibold text-gray-900">Học vấn:</span> {selectedJob.education || "Không yêu cầu"}
              </div>
              <div>
                <span className="font-semibold text-gray-900">Số lượng:</span> {selectedJob.quantity ?? 1} người
              </div>
            </div>

            <div className="mt-4 space-y-4 text-sm text-gray-700">
              <div>
                <h4 className="font-semibold text-gray-900">Địa điểm làm việc</h4>
                <p className="mt-1 whitespace-pre-line">{selectedJob.location || "Đang cập nhật"}</p>
              </div>
              <div>
                <h4 className="font-semibold text-gray-900">Mô tả công việc</h4>
                <p className="mt-1 whitespace-pre-line">{selectedJob.description || "Đang cập nhật"}</p>
              </div>
              <div>
                <h4 className="font-semibold text-gray-900">Yêu cầu ứng viên</h4>
                <p className="mt-1 whitespace-pre-line">{selectedJob.requirements || "Đang cập nhật"}</p>
              </div>
              {selectedJob.benefits && (
                <div>
                  <h4 className="font-semibold text-gray-900">Quyền lợi</h4>
                  <p className="mt-1 whitespace-pre-line">{selectedJob.benefits}</p>
                </div>
              )}
            </div>

            <div className="mt-6 flex flex-wrap justify-end gap-2 border-t border-gray-100 pt-4">
              <button
                type="button"
                onClick={() => {
                  const job = selectedJob;
                  setSelectedJob(null);
                  openActionModal(job, "remind");
                }}
                className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-2 text-xs font-semibold text-amber-800 hover:bg-amber-100"
              >
                Nhắc nhở Nhà tuyển dụng
              </button>
              {getJobState(selectedJob) !== "violated" ? (
                <button
                  type="button"
                  onClick={() => {
                    const job = selectedJob;
                    setSelectedJob(null);
                    openActionModal(job, "remove");
                  }}
                  className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700"
                >
                  Gỡ bài vi phạm
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    const job = selectedJob;
                    setSelectedJob(null);
                    handleRestoreJob(job);
                  }}
                  className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                >
                  Khôi phục hiển thị
                </button>
              )}
              <button
                type="button"
                onClick={() => setSelectedJob(null)}
                className="rounded-xl border border-gray-300 bg-white px-4 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Nhắc nhở / Gỡ bài vi phạm */}
      {actionJob && actionMode && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <form
            onSubmit={handleConfirmAction}
            className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl"
          >
            <h3 className="text-lg font-bold text-gray-900">
              {actionMode === "remind"
                ? "Gửi nhắc nhở tới Nhà tuyển dụng"
                : "Gỡ bài tuyển dụng vi phạm"}
            </h3>
            <p className="mt-1 text-sm text-gray-600">
              Bài đăng: <span className="font-semibold text-gray-900">{actionJob.title}</span> (
              {actionJob.companyName || "Nhà tuyển dụng"})
            </p>

            <div className="mt-4">
              <label className="mb-1.5 block text-xs font-semibold uppercase text-gray-500">
                Chọn nhanh lý do mẫu
              </label>
              <div className="flex flex-col gap-1.5">
                {(actionMode === "remind" ? PRESET_REMIND_REASONS : PRESET_VIOLATION_REASONS).map(
                  (preset, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setReason(preset)}
                      className={`rounded-xl border px-3 py-2 text-left text-xs transition ${
                        reason === preset
                          ? "border-blue-500 bg-blue-50 font-medium text-blue-900"
                          : "border-gray-200 bg-gray-50 text-gray-700 hover:bg-gray-100"
                      }`}
                    >
                      {preset}
                    </button>
                  )
                )}
              </div>
            </div>

            <div className="mt-4">
              <label className="mb-1.5 block text-xs font-semibold uppercase text-gray-500">
                Nội dung thông báo gửi cho Nhà tuyển dụng
              </label>
              <textarea
                rows={4}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Nhập lý do nhắc nhở hoặc lý do gỡ bài..."
                className="w-full rounded-xl border border-gray-300 p-3 text-sm focus:border-blue-500 focus:outline-none"
                required
              />
            </div>

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={closeActionModal}
                disabled={submitting}
                className="rounded-xl border border-gray-300 bg-white px-4 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={submitting}
                className={`rounded-xl px-4 py-2 text-xs font-semibold text-white ${
                  actionMode === "remind"
                    ? "bg-amber-600 hover:bg-amber-700"
                    : "bg-rose-600 hover:bg-rose-700"
                }`}
              >
                {submitting
                  ? "Đang xử lý..."
                  : actionMode === "remind"
                  ? "Gửi nhắc nhở"
                  : "Xác nhận gỡ bài & Cảnh báo"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export default AdminJobPostsModeration;
