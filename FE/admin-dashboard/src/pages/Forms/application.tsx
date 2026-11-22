import { isAxiosError } from "axios";
import { useEffect, useRef, useState } from "react";
import { LuClipboardList, LuClock3, LuLoaderCircle, LuSearch, LuSparkles } from "react-icons/lu";
import PageMeta from "../../components/common/PageMeta";
import { useAuth } from "../../context/AuthContext";
import api from "../../services/apiConfig";
import applicationService from "../../services/applicationService";
import type { ApplicationItem, ApplicationReviewRequest, ReviewCriterion } from "../../services/applicationService";
import ApplicationChatDialog from "./ApplicationChatDialog";
import ApplicationReviewPanel from "./ApplicationReviewPanel";
import type { ReviewSource } from "./ApplicationReviewPanel";
import EmployerApplicationCard from "./EmployerApplicationCard";
import type { ApplicationDecision } from "./EmployerApplicationCard";
import {
  DEFAULT_REVIEW_FILTER, matchesReviewFilter, MAX_REVIEW_BATCH,
  normalizeApplicationSearch, validateCustomCriteria,
} from "./applicationReview";
import type { ReviewEntry } from "./applicationReview";

const statuses = [
  ["all", "Tất cả trạng thái"], ["pending", "Chờ xử lý"], ["approved", "Đã chấp nhận"],
  ["rejected", "Đã từ chối"], ["responded", "Đã phản hồi"],
] as const;

const fieldClass = "min-h-10 w-full min-w-0 rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-800 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100";

interface ReviewProgress {
  processed: number;
  total: number;
  currentId: number | null;
}

function reviewError(error: unknown) {
  const response = isAxiosError<{ message?: string }>(error) ? error.response : undefined;
  const message = response?.data?.message;
  return {
    message: typeof message === "string" && message.trim() ? message : "Không thể đối chiếu CV. Hãy thử lại sau.",
    stop: response?.status === 429 || response?.status === 503,
  };
}

export default function EmployerApplicationsManager() {
  const { user } = useAuth();
  const userId = Number(user?.userId);
  if (!userId) return null;
  return <ApplicationsWorkspace key={userId} userId={userId} />;
}

function ApplicationsWorkspace({ userId }: { userId: number }) {
  const [applications, setApplications] = useState<ApplicationItem[]>([]);
  const [loadState, setLoadState] = useState<"loading" | "ready" | "error">("loading");
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");
  const [jobId, setJobId] = useState("");
  const [source, setSource] = useState<ReviewSource>("job");
  const [customCriteria, setCustomCriteria] = useState<ReviewCriterion[]>([{ id: "1", label: "", priority: "required" }]);
  const [reviewFilter, setReviewFilter] = useState(DEFAULT_REVIEW_FILTER);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [reviews, setReviews] = useState<Record<number, ReviewEntry>>({});
  const [progress, setProgress] = useState<ReviewProgress | null>(null);
  const [reviewNotice, setReviewNotice] = useState("");
  const activeReview = useRef<AbortController | null>(null);
  const [chatApplication, setChatApplication] = useState<ApplicationItem | null>(null);
  const [updating, setUpdating] = useState<number[]>([]);
  const [downloading, setDownloading] = useState<number[]>([]);
  const activeDownloads = useRef(new Map<number, AbortController>());
  const [feedback, setFeedback] = useState<{ error: boolean; message: string } | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    applicationService.getApplications(controller.signal).then(({ data }) => {
      if (!data.success || !Array.isArray(data.data)) throw new Error("Invalid applications response");
      if (!controller.signal.aborted) {
        setApplications(data.data);
        setLoadState("ready");
      }
    }).catch(() => {
      if (!controller.signal.aborted) setLoadState("error");
    });
    return () => controller.abort();
  }, [loadAttempt]);

  useEffect(() => {
    const downloads = activeDownloads.current;
    return () => {
      activeReview.current?.abort();
      activeReview.current = null;
      downloads.forEach((controller) => controller.abort());
      downloads.clear();
    };
  }, []);

  const jobs = new Map<number, ApplicationItem>();
  applications.forEach((application) => {
    if (application.job_id && !jobs.has(application.job_id)) jobs.set(application.job_id, application);
  });
  const job = jobs.get(Number(jobId));
  const jobCriteria = job?.job_criteria ?? [];
  const currentCriteria = source === "job" ? jobCriteria : customCriteria.map(({ label, priority }, index) => ({ id: `c${index + 1}`, label: label.trim(), priority }));
  const criteriaError = source === "custom" ? validateCustomCriteria(currentCriteria)
    : jobCriteria.length ? "" : "Tin này chưa có tiêu chí. Chọn Tùy chỉnh để thêm tiêu chí đối chiếu.";
  const forJob = job ? applications.filter((application) => application.job_id === job.job_id) : applications;
  const normalizedQuery = normalizeApplicationSearch(query);
  const visibleApplications = forJob.filter((application) => {
    if (status !== "all" && application.status !== status) return false;
    if (normalizedQuery && ![application.full_name, application.email, application.phone, application.job_title, application.location]
      .some((value) => value && normalizeApplicationSearch(value).includes(normalizedQuery))) return false;
    return matchesReviewFilter(reviews[application.application_id], reviewFilter);
  });
  const reviewedCount = forJob.filter((application) => reviews[application.application_id]?.state === "reviewed").length;
  const hiddenSelectionCount = selectedIds.length - visibleApplications.filter((application) => selectedIds.includes(application.application_id)).length;

  function stopReview() {
    activeReview.current?.abort();
    activeReview.current = null;
    setProgress(null);
  }

  function resetReviewContext() {
    stopReview();
    setReviews({});
    setReviewFilter(DEFAULT_REVIEW_FILTER);
    setReviewNotice("");
  }

  function toggleSelection(id: number) {
    setSelectedIds((current) => current.includes(id) ? current.filter((selected) => selected !== id)
      : current.length < MAX_REVIEW_BATCH ? [...current, id] : current);
  }

  async function runReview(ids: number[]) {
    if (!job || criteriaError || !ids.length || activeReview.current) return;
    const request: ApplicationReviewRequest = source === "job" ? { source }
      : { source, criteria: currentCriteria.map(({ label, priority }) => ({ label, priority })) };
    const controller = new AbortController();
    activeReview.current = controller;
    let completed = 0;
    let failures = 0;
    let processed = 0;
    const total = ids.length;
    setReviewNotice("");

    try {
      for (const id of ids) {
        setProgress({ processed, total, currentId: id });
        try {
          const { data } = await applicationService.review(id, request, controller.signal);
          if (controller.signal.aborted) return;
          if (data.status !== "success" || !["reviewed", "manual"].includes(data.data?.state) || !Array.isArray(data.data.criteria)) {
            throw new Error("Invalid review response");
          }
          setReviews((current) => ({ ...current, [id]: data.data }));
          setSelectedIds((current) => current.filter((selected) => selected !== id));
          completed++;
          processed++;
        } catch (error) {
          if (controller.signal.aborted) return;
          const failure = reviewError(error);
          setReviews((current) => ({ ...current, [id]: { state: "error", message: failure.message } }));
          failures++;
          processed++;
          if (failure.stop) break;
        }
      }
      const parts = [`Đã nhận kết quả cho ${completed}/${total} hồ sơ.`];
      if (failures) parts.push(`${failures} hồ sơ gặp lỗi.`);
      if (total > processed) parts.push(`${total - processed} hồ sơ chưa được gửi. Hãy thử lại sau.`);
      setReviewNotice(parts.join(" "));
    } finally {
      if (activeReview.current === controller) {
        activeReview.current = null;
        setProgress(null);
      }
    }
  }

  async function updateStatus(applicationId: number, decision: ApplicationDecision) {
    setUpdating((current) => [...current, applicationId]);
    setFeedback(null);
    try {
      const { data } = await applicationService.updateStatus(applicationId, decision);
      if (!data.success) throw new Error("Could not update status");
      setApplications((current) => current.map((application) => application.application_id === applicationId
        ? { ...application, status: decision } : application));
      setFeedback({ error: false, message: "Đã cập nhật trạng thái ứng tuyển." });
    } catch {
      setFeedback({ error: true, message: "Không thể cập nhật trạng thái. Vui lòng thử lại." });
    } finally {
      setUpdating((current) => current.filter((id) => id !== applicationId));
    }
  }

  async function downloadCv(application: ApplicationItem) {
    if (!application.cv_path) return;
    const id = application.application_id;
    if (activeDownloads.current.has(id)) return;
    const controller = new AbortController();
    activeDownloads.current.set(id, controller);
    setDownloading((current) => [...current, id]);
    setFeedback(null);
    try {
      const { data } = await api.get<Blob>(application.cv_path, { responseType: "blob", signal: controller.signal });
      if (controller.signal.aborted) return;
      const url = URL.createObjectURL(data);
      const link = document.createElement("a");
      link.href = url;
      link.download = data.type === "application/pdf" ? "CV.pdf" : data.type === "application/msword" ? "CV.doc" : "CV.docx";
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch {
      if (!controller.signal.aborted) setFeedback({ error: true, message: "Không thể tải CV. Vui lòng thử lại." });
    } finally {
      activeDownloads.current.delete(id);
      if (!controller.signal.aborted) setDownloading((current) => current.filter((currentId) => currentId !== id));
    }
  }

  return (
    <div className="mx-auto max-w-7xl space-y-5">
      <PageMeta title="Quản lý ứng viên | TopJob" description="Xem hồ sơ ứng tuyển và đối chiếu CV theo yêu cầu công việc." />
      <header className="rounded-2xl border border-gray-200 bg-white p-4 sm:p-6 dark:border-gray-800 dark:bg-gray-900">
        <h1 className="text-2xl font-semibold tracking-tight text-gray-900 sm:text-3xl dark:text-white">Quản lý ứng viên</h1>
        <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">Theo dõi hồ sơ, xem CV và trao đổi với ứng viên theo từng tin tuyển dụng.</p>
        <div className="mt-4 grid grid-cols-1 gap-2 min-[420px]:grid-cols-3 sm:gap-3">
          {[
            { icon: LuClipboardList, label: job ? "Hồ sơ của tin" : "Tổng hồ sơ", count: forJob.length },
            { icon: LuClock3, label: "Chờ xử lý", count: forJob.filter((application) => application.status === "pending").length },
            { icon: LuSparkles, label: "Đã đối chiếu AI", count: reviewedCount },
          ].map(({ icon: Icon, label, count }) => (
            <div key={label} className="flex min-w-0 items-center gap-2 rounded-lg bg-gray-50 px-2.5 py-2 sm:gap-3 sm:px-3 dark:bg-gray-800/70">
              <Icon aria-hidden="true" className="size-4 shrink-0 text-blue-700 dark:text-blue-300" />
              <div>
                <p className="text-lg font-semibold tabular-nums text-gray-900 dark:text-white">{loadState === "ready" ? count : "–"}</p>
                <p className="text-xs text-gray-600 dark:text-gray-400">{label}</p>
              </div>
            </div>
          ))}
        </div>
      </header>

      <section aria-label="Bộ lọc hồ sơ" className="grid gap-3 rounded-2xl border border-gray-200 bg-white p-4 md:grid-cols-3 sm:p-5 dark:border-gray-800 dark:bg-gray-900">
        <label className="space-y-1.5">
          <span className="block text-sm font-medium text-gray-700 dark:text-gray-200">Tìm hồ sơ</span>
          <span className="relative block">
            <LuSearch className="pointer-events-none absolute left-3 top-3 size-4 text-gray-500" aria-hidden="true" />
            <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Tên, email, số điện thoại…" className={`${fieldClass} pl-9`} />
          </span>
        </label>
        <div className="space-y-1.5">
          <label htmlFor="application-job" className="block text-sm font-medium text-gray-700 dark:text-gray-200">Tin tuyển dụng</label>
          <select id="application-job" value={jobId} onChange={(event) => {
            setJobId(event.target.value);
            setSelectedIds([]);
            setSource("job");
            setCustomCriteria([{ id: "1", label: "", priority: "required" }]);
            resetReviewContext();
          }} className={fieldClass}>
            <option value="">Tất cả tin tuyển dụng</option>
            {[...jobs.values()].map((item) => <option key={item.job_id} value={item.job_id}>{item.job_title || `Tin #${item.job_id}`}</option>)}
          </select>
        </div>
        <div className="space-y-1.5">
          <label htmlFor="application-status" className="block text-sm font-medium text-gray-700 dark:text-gray-200">Trạng thái ứng tuyển</label>
          <select id="application-status" value={status} onChange={(event) => setStatus(event.target.value)} className={fieldClass}>
            {statuses.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </div>
      </section>

      {feedback && (
        <p role={feedback.error ? "alert" : "status"} className={`rounded-xl border px-4 py-3 text-sm ${feedback.error
          ? "border-red-200 bg-red-50 text-red-900 dark:border-red-900 dark:bg-red-950/40 dark:text-red-100"
          : "border-green-200 bg-green-50 text-green-900 dark:border-green-900 dark:bg-green-950/40 dark:text-green-100"}`}>
          {feedback.message}
        </p>
      )}

      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_21rem]">
        <div className="min-w-0 xl:order-last">
          <ApplicationReviewPanel jobSelected={!!job} source={source} jobCriteria={jobCriteria} customCriteria={customCriteria}
            criteria={criteriaError ? [] : currentCriteria} criteriaError={criteriaError} selectedCount={selectedIds.length}
            progress={progress} notice={reviewNotice} filter={reviewFilter} onFilterChange={setReviewFilter}
            onSourceChange={(next) => { if (source !== next) { setSource(next); resetReviewContext(); } }}
            onCriteriaChange={(next) => { setCustomCriteria(next); resetReviewContext(); }}
            onRun={() => { void runReview(selectedIds); }}
            onStop={() => { stopReview(); setReviewNotice("Đã dừng đối chiếu. Các kết quả đã nhận vẫn hiển thị."); }} />
        </div>

        <section aria-labelledby="applications-title" className="min-w-0 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
            <h2 id="applications-title" className="text-lg font-semibold text-gray-900 dark:text-white">Danh sách hồ sơ{loadState === "ready" ? ` (${visibleApplications.length})` : ""}</h2>
            {!!selectedIds.length && (
              <div className="flex flex-wrap items-center gap-x-2 text-sm text-gray-600 dark:text-gray-400">
                <span>Đã chọn {selectedIds.length}{hiddenSelectionCount ? ` (${hiddenSelectionCount} ngoài bộ lọc)` : ""}</span>
                <button type="button" disabled={!!progress} onClick={() => setSelectedIds([])} className="px-1.5 py-1 font-semibold text-blue-700 hover:underline disabled:opacity-50 dark:text-blue-300">Bỏ chọn</button>
              </div>
            )}
          </div>
          {loadState === "loading" && <p role="status" className="flex items-center gap-2 rounded-2xl border border-gray-200 bg-white p-5 text-sm text-gray-600 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-400"><LuLoaderCircle aria-hidden="true" className="size-4 animate-spin" /> Đang tải hồ sơ…</p>}
          {loadState === "error" && (
            <div className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
              <p role="alert" className="text-sm text-red-700 dark:text-red-300">Không thể tải danh sách ứng viên.</p>
              <button type="button" onClick={() => { setLoadState("loading"); setLoadAttempt((current) => current + 1); }} className="mt-2 py-1 text-sm font-semibold text-blue-700 hover:underline dark:text-blue-300">Thử lại</button>
            </div>
          )}
          {loadState === "ready" && !visibleApplications.length && (
            <div className="rounded-2xl border border-gray-200 bg-white p-6 text-center dark:border-gray-800 dark:bg-gray-900">
              <LuClipboardList aria-hidden="true" className="mx-auto size-7 text-gray-400" />
              <p className="mt-2 text-sm font-medium text-gray-800 dark:text-gray-200">{applications.length ? "Không có hồ sơ phù hợp với bộ lọc." : "Chưa có hồ sơ ứng tuyển."}</p>
              {!!applications.length && <button type="button" onClick={() => { setQuery(""); setStatus("all"); setReviewFilter(DEFAULT_REVIEW_FILTER); }} className="mt-2 py-1 text-sm font-semibold text-blue-700 hover:underline dark:text-blue-300">Xóa bộ lọc</button>}
            </div>
          )}
          {visibleApplications.map((application) => {
            const id = application.application_id;
            const selected = selectedIds.includes(id);
            return <EmployerApplicationCard key={id} application={application} selectable={!!job} selected={selected}
              selectionDisabled={!!progress || (!selected && selectedIds.length >= MAX_REVIEW_BATCH)}
              onToggle={() => toggleSelection(id)} review={progress?.currentId === id ? { state: "loading" } : reviews[id]}
              canReview={!criteriaError && !progress} onReview={() => { void runReview([id]); }}
              updating={updating.includes(id)} onUpdate={(decision) => { void updateStatus(id, decision); }}
              downloading={downloading.includes(id)} onDownload={() => { void downloadCv(application); }}
              onChat={() => setChatApplication(application)} />;
          })}
        </section>
      </div>
      {chatApplication && <ApplicationChatDialog key={chatApplication.application_id} application={chatApplication} userId={userId} onClose={() => setChatApplication(null)} />}
    </div>
  );
}
