import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { useSearchParams } from "react-router-dom";
import { isAxiosError } from "axios";
import { LuLoaderCircle, LuRefreshCw, LuTriangleAlert } from "react-icons/lu";
import type { ApplicationItem } from "../../services/applicationService";
import { screeningService, type ScreeningOverview } from "../../services/screeningService";
import { compareScreening, MAX_REVIEW_BATCH, selectScreeningItems, stateLabels, topScoredIds } from "./applicationReview";
import ScreeningRulesForm from "./ScreeningRulesForm";
import ScreeningResult from "./ScreeningResult";

const control = "rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm dark:border-gray-600 dark:bg-gray-900";
const mainButton = "rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-50";

interface Props {
  jobId: number;
  userId: number;
  applications: ApplicationItem[];
  matches: (application: ApplicationItem) => boolean;
  card: (application: ApplicationItem, content?: ReactNode) => ReactNode;
}

function errorMessage(error: unknown, fallback: string) {
  const detail = isAxiosError(error) ? error.response?.data : null;
  if (typeof detail === "string" && detail) return detail;
  return typeof detail?.message === "string" ? detail.message : fallback;
}

export default function ApplicationReviewPanel({ jobId, userId, applications, matches, card }: Props) {
  const [data, setData] = useState<ScreeningOverview | null>(null);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");
  const [working, setWorking] = useState(false);
  const [rulesDirty, setRulesDirty] = useState(false);
  const [filter, setFilter] = useState("all");
  const [order, setOrder] = useState<"score" | "date">("score");
  const [params, setParams] = useSearchParams();
  const runId = Number(params.get("run")) || null;
  const request = useRef<AbortController | null>(null);
  const mounted = useRef(false);
  const lock = useRef(false);
  const requestKey = `screening-request-${userId}-${jobId}`;

  const refresh = useCallback(async () => {
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    try {
      const response = await screeningService.overview(jobId, controller.signal);
      if (!controller.signal.aborted) { setData(response.data); setError(""); }
    } catch (err) {
      if (!controller.signal.aborted) setError(errorMessage(err, "Không tải được tiến độ sàng lọc."));
    }
  }, [jobId]);
  useEffect(() => {
    mounted.current = true;
    void refresh();
    return () => { mounted.current = false; request.current?.abort(); };
  }, [refresh]);
  const active = data?.items.some(item => ["filtering", "scoring", "ready"].includes(item.state));
  useEffect(() => {
    if (!active || working || error) return;
    const timer = setTimeout(() => { void refresh(); }, 2200);
    return () => clearTimeout(timer);
  }, [active, data, working, refresh, error]);

  function chooseRun(selected: number | null) {
    setParams(previous => {
      const next = new URLSearchParams(previous);
      if (selected) next.set("run", String(selected)); else next.delete("run");
      return next;
    }, {replace: true});
    setFilter("all");
  }

  async function mutate(action: () => Promise<unknown>) {
    if (lock.current) return;
    lock.current = true; setWorking(true); setActionError("");
    try { await action(); }
    catch (err) {
      if (mounted.current) setActionError(errorMessage(err, "Không thực hiện được thao tác. Vui lòng thử lại."));
    } finally {
      if (mounted.current) await refresh();
      lock.current = false;
      if (mounted.current) setWorking(false);
    }
  }

  function start() {
    void mutate(async () => {
      const requestId = sessionStorage.getItem(requestKey) || crypto.randomUUID();
      sessionStorage.setItem(requestKey, requestId);
      try {
        const {data: run} = await screeningService.start(jobId, requestId);
        sessionStorage.removeItem(requestKey);
        if (mounted.current) chooseRun(run.id);
      } catch (err) {
        if (isAxiosError(err) && err.response && err.response.status >= 400 && err.response.status < 500) sessionStorage.removeItem(requestKey);
        throw err;
      }
    });
  }

  const selectedRun = data?.runs.find(run => run.id === runId);
  const items = data ? selectScreeningItems(data, runId) : [];
  const byId = new Map(items.map(item => [item.applicationId, item]));
  const top = topScoredIds(data?.items.filter(item => item.version === (selectedRun?.version ?? data.version)) ?? []);
  const source = new Map(applications.map(application => [application.application_id, application]));
  for (const item of items) {
    if (!source.has(item.applicationId)) source.set(item.applicationId, {
      application_id: item.applicationId, full_name: item.fullName, job_id: jobId, job_title: null,
      email: null, phone: null, location: null, applied_at: item.appliedAt, status: null, cv_path: item.cvPath,
    });
  }
  const rows = [...source.values()].map(application => ({application, item: byId.get(application.application_id)}))
    .filter(({application, item}) => (!runId || item) && matches(application) && (filter === "all" || (item?.state ?? "new") === filter))
    .sort((a, b) => compareScreening(a, b, order));
  const processingCount = items.filter(item => ["filtering", "ready", "scoring"].includes(item.state)).length;
  const errorItems = items.filter(item => item.state === "error");
  const errorCount = errorItems.length;
  const errorRunIds = [...new Set(errorItems.map(item => item.runId))];
  const errorRunIdSet = new Set(errorRunIds);
  const pausedRuns = data?.runs.filter(run => run.paused && !errorRunIdSet.has(run.id) && (runId ? run.id === runId : run.version === data.version)) ?? [];
  const scoredCount = items.filter(item => item.state === "scored").length;
  const unverified = items.filter(item => item.state === "verify").length;
  const waiting = items.filter(item => item.state === "waiting").length;
  const jobCriteria = applications[0]?.job_criteria ?? [];

  return <div className="space-y-5 text-gray-800 dark:text-gray-100">
    <section className="space-y-4 rounded-2xl border border-gray-200 bg-white p-4 sm:p-5 dark:border-gray-800 dark:bg-gray-900">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div><h2 className="text-lg font-semibold">Sàng lọc CV theo vị trí</h2>
          <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">{data ? `${data.remaining} hồ sơ chưa vào lượt. ` : ""}Mỗi lượt lấy tối đa 50 hồ sơ nộp sớm nhất.</p>
        </div>
        <button type="button" onClick={start} disabled={!data?.remaining || working || rulesDirty || !!error} className={mainButton}>
          {data?.remaining ? `Sàng lọc ${Math.min(MAX_REVIEW_BATCH, data.remaining)} CV` : "Sàng lọc CV"}
        </button>
      </div>
      <ScreeningRulesForm jobId={jobId} disabled={working} onDirty={setRulesDirty} onSaved={() => {
        if (mounted.current) { chooseRun(null); void refresh(); }
      }} />
      <details className="rounded-xl border border-gray-200 p-4 text-sm dark:border-gray-700">
        <summary className="cursor-pointer font-semibold">Tiêu chí và cách tính điểm hiện tại</summary>
        <p className="mt-3">Kỹ năng bắt buộc 35% · Kinh nghiệm 25% · Kỹ năng ưu tiên 25% · Ngành và chức danh 15%. Trọng số được phân bổ lại theo các nhóm có trong tin.</p>
        {jobCriteria.length > 0 && <ul className="mt-2 list-disc space-y-1 pl-5">
          {jobCriteria.map(criterion => <li key={criterion.id}>{criterion.label} · {criterion.priority === "preferred" ? "Ưu tiên" : "Bắt buộc"}</li>)}
        </ul>}
      </details>
      {error && <div role="alert" className="text-sm text-red-700 dark:text-red-300">{error} <button className="underline" type="button" onClick={() => void refresh()}>Tải lại tiến độ</button></div>}
      {actionError && <p role="alert" className="text-sm text-red-700 dark:text-red-300">{actionError}</p>}
      {!data && !error && <p role="status" className="text-sm">Đang tải kết quả đã lưu…</p>}
      {data && <>
        <div className="grid gap-3 md:grid-cols-3">
          <label className="flex flex-col gap-1 text-sm">Lượt sàng lọc
            <select className={control} value={runId ?? ""} onChange={e => chooseRun(Number(e.target.value) || null)}>
              <option value="">Tất cả lượt theo tiêu chí hiện tại</option>
              {[...data.runs].sort((a,b) => b.id-a.id).map(run => <option key={run.id} value={run.id}>Lượt #{run.id} · {new Date(run.createdAt).toLocaleDateString("vi-VN")}{run.version !== data.version ? " · Tiêu chí cũ" : ""}</option>)}
              {runId && !selectedRun && <option value={runId}>Lượt không tồn tại</option>}
            </select>
          </label>
          <label className="flex flex-col gap-1 text-sm">Kết quả sàng lọc
            <select className={control} value={filter} onChange={e => setFilter(e.target.value)}>
              <option value="all">Tất cả kết quả</option>{!runId && <option value="new">Chưa vào lượt</option>}
              {Object.entries(stateLabels).map(([value,label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </label>
          <label className="flex flex-col gap-1 text-sm">Sắp xếp
            <select className={control} value={order} onChange={e => setOrder(e.target.value as "score" | "date")}>
              <option value="score">Điểm cao nhất</option><option value="date">Nộp sớm nhất</option>
            </select>
          </label>
        </div>
        {items.length > 0 && (
          <p role="status" className="text-sm">
            {`${items.length} CV trong ${runId ? "lượt này" : "các lượt hiện tại"} · ${scoredCount} đã chấm${processingCount > 0 ? ` · ${processingCount} đang xử lý` : ""}${unverified > 0 ? ` · ${unverified} cần xác minh` : ""}${waiting > 0 ? ` · ${waiting} chờ Gemini` : ""}${errorCount > 0 ? ` · ${errorCount} gặp lỗi` : ""}`}
          </p>
        )}
        {(active || processingCount > 0) && (
          <div role="status" aria-live="polite" className="flex items-center gap-2.5 rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 text-sm font-medium text-blue-900 dark:border-blue-900/70 dark:bg-blue-950/40 dark:text-blue-100">
            <LuLoaderCircle className="size-4 shrink-0 animate-spin text-blue-700 dark:text-blue-300" aria-hidden="true" />
            <span>
              {processingCount > 0
                ? `Đang sàng lọc và đối chiếu CV với Gemini AI (${items.length - processingCount}/${items.length} CV đã xử lý)…`
                : "Đang sàng lọc và đối chiếu CV với Gemini AI…"}
            </span>
          </div>
        )}
        {errorCount > 0 && !active && (
          <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900 dark:border-red-900/70 dark:bg-red-950/40 dark:text-red-100">
            <div className="flex items-center gap-2.5">
              <LuTriangleAlert className="size-4 shrink-0 text-red-600 dark:text-red-300" aria-hidden="true" />
              <span>{errorCount} hồ sơ gặp lỗi kết nối hoặc xử lý AI.{waiting > 0 ? ` (${waiting} hồ sơ đang tạm dừng chờ tiếp tục.)` : ""}</span>
            </div>
            <button
              type="button"
              disabled={working}
              onClick={() => void mutate(() => Promise.all(errorRunIds.map(id => screeningService.retryFailed(jobId, id))))}
              className="inline-flex items-center gap-1.5 rounded-lg bg-red-700 px-3.5 py-2 font-semibold text-white hover:bg-red-800 disabled:opacity-50 dark:bg-red-600 dark:hover:bg-red-500"
            >
              <LuRefreshCw className={`size-4 shrink-0 ${working ? "animate-spin" : ""}`} aria-hidden="true" />
              Thử lại tất cả {errorCount} hồ sơ lỗi
            </button>
          </div>
        )}
        {pausedRuns.map(run => <div key={run.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-950 dark:bg-amber-950/40 dark:text-amber-100">
          <span>Lượt #{run.id} đang tạm dừng. Kết quả đã chấm đã được lưu.</span>
          <button type="button" disabled={working} onClick={() => void mutate(() => screeningService.resume(jobId, run.id))} className="rounded-lg border border-amber-500 px-3 py-2 font-semibold disabled:opacity-50">Tiếp tục chấm điểm</button>
        </div>)}
      </>}
    </section>
    {data && <section aria-label="Danh sách ứng viên" className="space-y-3">
      <h2 className="text-lg font-semibold">Hồ sơ ({rows.length})</h2>
      {!rows.length && <p className="text-sm">Chưa có hồ sơ trong danh sách đang xem.</p>}
      {rows.map(({application, item}) => card(application, item && <ScreeningResult key={`${item.runId}-${item.state}`} item={item} top={top.has(item.applicationId)} busy={working}
        onVerify={body => void mutate(() => screeningService.verify(jobId, item, body))}
        onRetry={() => void mutate(() => screeningService.retry(jobId, item))} />))}
    </section>}
  </div>;
}
