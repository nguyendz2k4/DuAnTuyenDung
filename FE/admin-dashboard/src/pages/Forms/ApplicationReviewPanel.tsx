import { LuListChecks, LuLoaderCircle, LuPlus, LuSparkles, LuTrash2 } from "react-icons/lu";
import type { ReviewCriterion, ReviewEvidence, ReviewPriority } from "../../services/applicationService";
import {
  EVIDENCE_LABELS, MAX_CRITERION_LENGTH, MAX_REVIEW_BATCH, MAX_REVIEW_CRITERIA, PRIORITY_LABELS,
} from "./applicationReview";
import type { ReviewFilter, ReviewStateFilter } from "./applicationReview";

export type ReviewSource = "job" | "custom";

interface ReviewPanelProps {
  jobSelected: boolean;
  source: ReviewSource;
  onSourceChange: (source: ReviewSource) => void;
  jobCriteria: ReviewCriterion[];
  customCriteria: ReviewCriterion[];
  onCriteriaChange: (criteria: ReviewCriterion[]) => void;
  criteria: ReviewCriterion[];
  criteriaError: string;
  selectedCount: number;
  progress: { processed: number; total: number } | null;
  notice: string;
  onRun: () => void;
  onStop: () => void;
  filter: ReviewFilter;
  onFilterChange: (filter: ReviewFilter) => void;
}

const inputClass = "w-full min-w-0 rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-800 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100";

export default function ApplicationReviewPanel({
  jobSelected, source, onSourceChange, jobCriteria, customCriteria, onCriteriaChange,
  criteria, criteriaError, selectedCount, progress, notice, onRun, onStop, filter, onFilterChange,
}: ReviewPanelProps) {
  const updateCriterion = (id: string, update: Partial<ReviewCriterion>) => {
    onCriteriaChange(customCriteria.map((criterion) => criterion.id === id ? { ...criterion, ...update } : criterion));
  };

  return (
    <section aria-labelledby="review-title" className="overflow-hidden rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900">
      <div className="flex items-start gap-3 border-b border-blue-100 bg-blue-50 p-4 sm:p-5 dark:border-blue-900/60 dark:bg-blue-950/40">
        <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-white text-blue-700 shadow-sm dark:bg-blue-950 dark:text-blue-300">
          <LuSparkles aria-hidden="true" className="size-5" />
        </div>
        <div>
          <h2 id="review-title" className="font-semibold text-gray-900 dark:text-white">Đối chiếu CV bằng AI</h2>
          <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">Tìm bằng chứng trong CV theo yêu cầu công việc.</p>
        </div>
      </div>
      {jobSelected ? (
        <div className="space-y-5 p-4 sm:p-5">
          <fieldset>
            <legend className="mb-2 text-sm font-semibold text-gray-800 dark:text-gray-100">Tiêu chí đối chiếu</legend>
            <div className="grid grid-cols-2 gap-1 rounded-lg bg-gray-100 p-1 dark:bg-gray-800">
              {([ ["job", "Theo tin"], ["custom", "Tùy chỉnh"] ] as const).map(([option, label]) => (
                <button key={option} type="button" aria-pressed={source === option} onClick={() => onSourceChange(option)}
                  className={`rounded-md px-2 py-1.5 text-sm font-medium ${source === option ? "bg-white text-blue-700 shadow-sm dark:bg-gray-700 dark:text-blue-200" : "text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white"}`}>
                  {label}
                </button>
              ))}
            </div>
            {source === "job" ? (
              jobCriteria.length > 0 && (
                <details className="mt-3 rounded-lg border border-gray-200 px-3 py-2 text-sm dark:border-gray-700">
                  <summary className="cursor-pointer font-medium text-gray-700 dark:text-gray-300">Xem {jobCriteria.length} tiêu chí của tin</summary>
                  <ul className="mt-2 max-h-48 space-y-2 overflow-y-auto border-t border-gray-100 pt-2 dark:border-gray-800">
                    {jobCriteria.map((criterion) => (
                      <li key={criterion.id} className="break-words text-gray-600 dark:text-gray-300">
                        <span className="mr-1.5 text-xs font-semibold text-gray-500 dark:text-gray-400">{PRIORITY_LABELS[criterion.priority]}</span>
                        {criterion.label}
                      </li>
                    ))}
                  </ul>
                </details>
              )
            ) : (
              <div className="mt-3 space-y-2">
                <p className="text-xs text-gray-500 dark:text-gray-400">Chọn kỹ năng, kiến thức hoặc kinh nghiệm liên quan đến vị trí.</p>
                {customCriteria.map((criterion, index) => (
                  <div key={criterion.id} className="space-y-2 rounded-lg border border-gray-200 p-2 dark:border-gray-700">
                    <textarea rows={2} maxLength={MAX_CRITERION_LENGTH} aria-label={`Nội dung tiêu chí ${index + 1}`} value={criterion.label}
                      placeholder="Ví dụ: Có kinh nghiệm xây dựng REST API"
                      onChange={(event) => updateCriterion(criterion.id, { label: event.target.value })} className={inputClass} />
                    <div className="flex gap-2">
                      <select aria-label={`Mức ưu tiên của tiêu chí ${index + 1}`} className={inputClass} value={criterion.priority}
                        onChange={(event) => updateCriterion(criterion.id, { priority: event.target.value as ReviewPriority })}>
                        {Object.entries(PRIORITY_LABELS).map(([priority, label]) => <option key={priority} value={priority}>{label}</option>)}
                      </select>
                      <button type="button" className="rounded-lg border border-gray-200 px-2.5 text-gray-500 hover:text-red-600 disabled:opacity-40 dark:border-gray-700 dark:text-gray-400 dark:hover:text-red-300"
                        aria-label={`Xóa tiêu chí ${index + 1}`} disabled={customCriteria.length <= 1}
                        onClick={() => onCriteriaChange(customCriteria.filter((item) => item.id !== criterion.id))}>
                        <LuTrash2 aria-hidden="true" className="size-4" />
                      </button>
                    </div>
                  </div>
                ))}
                <button type="button" disabled={customCriteria.length >= MAX_REVIEW_CRITERIA}
                  className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-sm font-semibold text-blue-700 hover:bg-blue-50 disabled:opacity-40 dark:text-blue-300 dark:hover:bg-gray-800"
                  onClick={() => onCriteriaChange([...customCriteria, { id: String(Math.max(...customCriteria.map(({ id }) => Number(id))) + 1), label: "", priority: "required" }])}>
                  <LuPlus aria-hidden="true" /> Thêm tiêu chí
                </button>
              </div>
            )}
            {criteriaError && <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">{criteriaError}</p>}
          </fieldset>

          <div>
            <button type="button" onClick={onRun} disabled={!selectedCount || !!criteriaError || !!progress}
              className="flex min-h-10 w-full items-center justify-center gap-2 rounded-lg bg-blue-700 px-3 py-2 text-sm font-semibold text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-50">
              {progress ? <LuLoaderCircle aria-hidden="true" className="size-4 animate-spin" /> : <LuSparkles aria-hidden="true" className="size-4" />}
              {progress ? `Đang đối chiếu ${progress.processed}/${progress.total}` : `Đối chiếu${selectedCount ? ` ${selectedCount} hồ sơ` : " hồ sơ"}`}
            </button>
            {progress ? (
              <button type="button" onClick={onStop} className="mt-2 w-full rounded-lg px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100 dark:text-gray-200 dark:hover:bg-gray-800">
                Dừng đối chiếu
              </button>
            ) : <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">Chọn tối đa {MAX_REVIEW_BATCH} hồ sơ mỗi lần. Nhà tuyển dụng quyết định trạng thái ứng tuyển.</p>}
            {notice && <p role="status" className="mt-2 rounded-lg bg-blue-50 px-3 py-2 text-sm text-blue-900 dark:bg-blue-950/60 dark:text-blue-100">{notice}</p>}
          </div>

          <section aria-labelledby="review-filters-title" className="space-y-2 border-t border-gray-100 pt-4 dark:border-gray-800">
            <h3 id="review-filters-title" className="flex items-center gap-2 text-sm font-semibold text-gray-800 dark:text-gray-100">
              <LuListChecks aria-hidden="true" className="size-4 text-blue-600 dark:text-blue-400" />
              Lọc kết quả AI
            </h3>
            <select aria-label="Trạng thái đối chiếu AI" value={filter.state} className={inputClass}
              onChange={(event) => {
                const state = event.target.value as ReviewStateFilter;
                onFilterChange({ ...filter, state, criterion: state === "all" || state === "reviewed" ? filter.criterion : "" });
              }}>
              <option value="all">Tất cả trạng thái</option>
              <option value="reviewed">Đã đối chiếu</option>
              <option value="manual">Cần xem CV thủ công</option>
              <option value="unreviewed">Chưa đối chiếu</option>
              <option value="error">Gặp lỗi đối chiếu</option>
            </select>
            <select aria-label="Tiêu chí lọc kết quả AI" value={filter.criterion} className={inputClass}
              onChange={(event) => onFilterChange({ ...filter, criterion: event.target.value, state: event.target.value ? "all" : filter.state })}>
              <option value="">Lọc theo tiêu chí</option>
              {criteria.map((criterion) => <option key={criterion.id} value={criterion.id}>{criterion.label}</option>)}
            </select>
            {filter.criterion && (
              <select aria-label="Loại bằng chứng" value={filter.evidence} className={inputClass}
                onChange={(event) => onFilterChange({ ...filter, evidence: event.target.value as ReviewEvidence })}>
                {Object.entries(EVIDENCE_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
            )}
          </section>
        </div>
      ) : <p className="p-4 text-sm text-gray-600 sm:p-5 dark:text-gray-400">Chọn tin tuyển dụng trong bộ lọc để xem tiêu chí và hồ sơ của vị trí.</p>}
    </section>
  );
}
