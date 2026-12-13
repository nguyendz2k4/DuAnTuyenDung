import { useSearchParams } from "react-router-dom";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { LuClipboardList, LuClock3, LuLoaderCircle, LuSearch } from "react-icons/lu";
import PageMeta from "../../components/common/PageMeta";
import { Modal } from "../../components/ui/modal";
import { useAuth } from "../../context/AuthContext";
import api from "../../services/apiConfig";
import applicationService from "../../services/applicationService";
import type { ApplicationItem } from "../../services/applicationService";
import ApplicationChatDialog from "./ApplicationChatDialog";
import ApplicationReviewPanel from "./ApplicationReviewPanel";
import EmployerApplicationCard from "./EmployerApplicationCard";
import type { ApplicationDecision } from "./EmployerApplicationCard";
import { normalizeApplicationSearch } from "./applicationReview";

const statuses = [
  ["all", "Tất cả trạng thái"], ["pending", "Chờ xử lý"], ["approved", "Đã chấp nhận"],
  ["rejected", "Đã từ chối"], ["responded", "Đã phản hồi"],
] as const;

const fieldClass = "min-h-10 w-full min-w-0 rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-800 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100";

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
  const [params, setParams] = useSearchParams();
  const jobId = Number(params.get("job")) || null;
  const [posts, setPosts] = useState<{jobId: number; title: string}[]>([]);
  const [jobsError, setJobsError] = useState(false);
  const [chatApplication, setChatApplication] = useState<ApplicationItem | null>(null);
  const [updating, setUpdating] = useState<number[]>([]);
  const [downloading, setDownloading] = useState<number[]>([]);
  const activeDownloads = useRef(new Map<number, AbortController>());
  const [preview, setPreview] = useState<{url: string; name: string; fileName: string; pdf: boolean} | null>(null);
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview.url); }, [preview]);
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
    const controller = new AbortController();
    api.get<{data: {jobId: number; title: string}[]}>("/api/admin/job-posts", {signal: controller.signal}).then(({data}) => {
      if (!controller.signal.aborted) { setPosts(data.data); setJobsError(false); }
    }).catch(() => { if (!controller.signal.aborted) setJobsError(true); });
    return () => controller.abort();
  }, [loadAttempt]);

  useEffect(() => {
    const downloads = activeDownloads.current;
    return () => {
      downloads.forEach((controller) => controller.abort());
      downloads.clear();
    };
  }, []);

  const jobs = new Map(posts.map(post => [post.jobId, post.title]));
  applications.forEach(application => {
    if (!jobs.has(application.job_id)) jobs.set(application.job_id, application.job_title ?? `Tin #${application.job_id}`);
  });
  const forJob = jobId ? applications.filter(application => application.job_id === jobId) : applications;
  const normalizedQuery = normalizeApplicationSearch(query);
  const matches = (application: ApplicationItem) => (status === "all" || application.status === status) &&
    (!normalizedQuery || [application.full_name, application.email, application.phone, application.job_title, application.location]
      .some(value => value && normalizeApplicationSearch(value).includes(normalizedQuery)));
  const visibleApplications = forJob.filter(matches);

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

  async function downloadCv(application: ApplicationItem, view = false) {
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
      const pdf = data.type === "application/pdf";
      const fileName = pdf ? "CV.pdf" : data.type === "application/msword" ? "CV.doc" : "CV.docx";
      if (view) {
        setPreview({url, name: application.full_name ?? `Ứng viên #${id}`, fileName, pdf});
        return;
      }
      const link = document.createElement("a");
      link.href = url;
      link.download = fileName;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch {
      if (!controller.signal.aborted) setFeedback({ error: true, message: "Không thể tải CV. Vui lòng thử lại." });
    } finally {
      activeDownloads.current.delete(id);
      if (!controller.signal.aborted) setDownloading((current) => current.filter((currentId) => currentId !== id));
    }
  }

  function card(application: ApplicationItem, content?: ReactNode) {
    const id = application.application_id;
    return <EmployerApplicationCard key={id} application={application}
      updating={updating.includes(id)} onUpdate={decision => { void updateStatus(id, decision); }}
      downloading={downloading.includes(id)} onDownload={() => { void downloadCv(application); }}
      onPreview={() => { void downloadCv(application, true); }}
      onChat={() => setChatApplication(application)}>{content}</EmployerApplicationCard>;
  }

  return (
    <div className="mx-auto max-w-7xl space-y-5">
      <PageMeta title="Quản lý ứng viên | TopJob" description="Xem hồ sơ ứng tuyển và đối chiếu CV theo yêu cầu công việc." />
      <header className="rounded-2xl border border-gray-200 bg-white p-4 sm:p-6 dark:border-gray-800 dark:bg-gray-900">
        <h1 className="text-2xl font-semibold tracking-tight text-gray-900 sm:text-3xl dark:text-white">Quản lý ứng viên</h1>
        <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">Theo dõi hồ sơ, xem CV và trao đổi với ứng viên theo từng tin tuyển dụng.</p>
        <div className="mt-4 grid grid-cols-1 gap-2 min-[420px]:grid-cols-2 sm:gap-3">
          {[
            { icon: LuClipboardList, label: jobId ? "Hồ sơ của tin" : "Tổng hồ sơ", count: forJob.length },
            { icon: LuClock3, label: "Chờ xử lý", count: forJob.filter((application) => application.status === "pending").length },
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
          <select id="application-job" value={jobId ?? ""} onChange={event => {
            const next = new URLSearchParams(params);
            if (event.target.value) next.set("job", event.target.value); else next.delete("job");
            next.delete("run"); setParams(next, {replace: true});
          }} className={fieldClass}>
            <option value="">Tất cả tin tuyển dụng</option>
            {[...jobs.entries()].map(([id, title]) => <option key={id} value={id}>{title}</option>)}
          </select>
          {jobsError && <button type="button" onClick={() => setLoadAttempt(n => n+1)} className="text-xs text-red-700 underline">Tải lại danh sách tin tuyển dụng</button>}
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

      {loadState === "loading" && <p role="status" className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-300"><LuLoaderCircle className="size-4 animate-spin" aria-hidden="true" />Đang tải hồ sơ…</p>}
      {loadState === "error" && <p role="alert" className="text-sm text-red-700 dark:text-red-300">Không thể tải danh sách ứng viên. <button type="button" className="underline" onClick={() => {setLoadState("loading"); setLoadAttempt(n => n+1);}}>Thử lại</button></p>}
      {loadState === "ready" && (jobId ? <ApplicationReviewPanel key={jobId} jobId={jobId} userId={userId} applications={forJob} matches={matches} card={card} /> :
        <section className="space-y-3" aria-label="Danh sách ứng viên">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Danh sách hồ sơ ({visibleApplications.length})</h2>
          <p className="text-sm text-gray-600 dark:text-gray-300">Chọn tin tuyển dụng để cấu hình điều kiện và sàng lọc CV.</p>
          {!visibleApplications.length && <p className="text-sm text-gray-600 dark:text-gray-300">{applications.length ? "Không có hồ sơ phù hợp với bộ lọc." : "Chưa có hồ sơ ứng tuyển."}</p>}
          {visibleApplications.map(application => card(application))}
        </section>)}
      {chatApplication && <ApplicationChatDialog key={chatApplication.application_id} application={chatApplication} userId={userId} onClose={() => setChatApplication(null)} />}
      {preview && <Modal isOpen onClose={() => setPreview(null)} showCloseButton={false} className="mx-3 max-w-5xl p-4 sm:p-6">
        <section role="dialog" aria-modal="true" aria-labelledby="cv-preview-title" className="space-y-3">
          <header className="flex flex-wrap items-center justify-between gap-2">
            <h2 id="cv-preview-title" className="font-semibold text-gray-900 dark:text-white">CV gốc · {preview.name}</h2>
            <button type="button" autoFocus onClick={() => setPreview(null)} className="rounded-lg border px-3 py-1.5 text-sm dark:text-white">Đóng</button>
          </header>
          {preview.pdf ? <iframe title={`CV của ${preview.name}`} src={preview.url} className="h-[65vh] w-full rounded-lg border" />
            : <p className="text-sm text-gray-700 dark:text-gray-300">Tải bản Word để mở bằng ứng dụng đọc tài liệu.</p>}
          <a href={preview.url} download={preview.fileName} className="text-sm font-semibold text-blue-700 dark:text-blue-300">Tải CV gốc</a>
        </section>
      </Modal>}
    </div>
  );
}
