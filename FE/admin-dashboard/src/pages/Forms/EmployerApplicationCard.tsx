import {
  LuBriefcaseBusiness, LuCheck, LuChevronDown, LuDownload, LuLoaderCircle, LuMail,
  LuMapPin, LuMessageCircle, LuPhone, LuSparkles, LuUserRound, LuX,
} from "react-icons/lu";
import type { ApplicationItem } from "../../services/applicationService";
import { getStatusBadgeConfig } from "../../utils/formatters";
import { EVIDENCE_LABELS, PRIORITY_LABELS } from "./applicationReview";
import type { ReviewEntry } from "./applicationReview";

export type ApplicationDecision = "approved" | "rejected";

interface ApplicationCardProps {
  application: ApplicationItem;
  selectable: boolean;
  selected: boolean;
  selectionDisabled: boolean;
  onToggle: () => void;
  review?: ReviewEntry;
  canReview: boolean;
  onReview: () => void;
  updating: boolean;
  onUpdate: (status: ApplicationDecision) => void;
  downloading: boolean;
  onDownload: () => void;
  onChat: () => void;
}

const actionClass = "inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-gray-200 px-2.5 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-100 disabled:opacity-50 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800";

function ReviewDetails({ review }: { review: ReviewEntry }) {
  if (review.state === "loading") {
    return <p className="inline-flex items-center gap-2 text-sm text-blue-700 dark:text-blue-300" role="status"><LuLoaderCircle className="size-4 animate-spin" aria-hidden="true" /> Đang đọc CV…</p>;
  }
  if (review.state === "error" || review.state === "manual") {
    return (
      <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-950 dark:border-amber-900/80 dark:bg-amber-950/35 dark:text-amber-100" role="status">
        <p className="font-medium">{review.state === "manual" ? "Cần xem CV thủ công" : "Đối chiếu chưa thành công"}</p>
        <p className="mt-0.5 break-words">{review.message}</p>
      </div>
    );
  }

  const supportedCount = review.criteria.filter(({ status }) => status === "evidence").length;
  return (
    <details className="group rounded-lg border border-blue-200 bg-blue-50/70 text-sm dark:border-blue-900/60 dark:bg-blue-950/20">
      <summary className="flex cursor-pointer list-none items-center gap-2 px-3 py-2 font-medium text-blue-900 dark:text-blue-100 [&::-webkit-details-marker]:hidden">
        <LuSparkles aria-hidden="true" className="size-4 shrink-0" />
        <span className="flex-1">{supportedCount}/{review.criteria.length} tiêu chí có bằng chứng</span>
        <LuChevronDown aria-hidden="true" className="size-4 shrink-0 transition-transform group-open:rotate-180" />
      </summary>
      <div className="border-t border-blue-100 px-3 py-3 dark:border-blue-900/60">
        {review.message && <p className="mb-2 break-words text-gray-700 dark:text-gray-300">{review.message}</p>}
        <ul className="space-y-2">
          {review.criteria.map(({ id, label, priority, status, quote }) => (
            <li key={id} className="min-w-0 rounded-lg border border-blue-100 bg-white p-2.5 dark:border-blue-900/60 dark:bg-gray-900">
              <div className="flex flex-wrap items-start gap-x-3 gap-y-1">
                <p className="min-w-0 flex-1 break-words font-medium text-gray-900 dark:text-gray-100">{label}</p>
                <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${status === "evidence" ? "bg-teal-100 text-teal-800 dark:bg-teal-950 dark:text-teal-200" : status === "verify" ? "bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200" : "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300"}`}>{EVIDENCE_LABELS[status]}</span>
              </div>
              <p className="text-xs text-gray-500 dark:text-gray-400">{PRIORITY_LABELS[priority]}</p>
              {quote && <blockquote className="mt-2 break-words border-l-2 border-blue-300 pl-2 text-gray-700 dark:border-blue-800 dark:text-gray-300">{quote}</blockquote>}
            </li>
          ))}
        </ul>
      </div>
    </details>
  );
}

export default function EmployerApplicationCard({
  application, selectable, selected, selectionDisabled, onToggle, review, canReview, onReview,
  updating, onUpdate, downloading, onDownload, onChat,
}: ApplicationCardProps) {
  const status = getStatusBadgeConfig(application.status ?? "pending");
  const name = application.full_name || `Ứng viên #${application.application_id}`;

  return (
    <article className={`rounded-2xl border bg-white p-4 sm:p-5 dark:bg-gray-900 ${selected ? "border-blue-400 ring-1 ring-blue-500/20 dark:border-blue-600" : "border-gray-200 dark:border-gray-800"}`}>
      <header className="flex items-start gap-3">
        {selectable && (
          <label className="-ml-1 grid size-8 shrink-0 cursor-pointer place-items-center rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800">
            <input type="checkbox" checked={selected} disabled={selectionDisabled} onChange={onToggle}
              aria-label={`Chọn hồ sơ của ${name}`} className="size-4 rounded border-gray-300 text-blue-700 focus:ring-blue-500 disabled:opacity-40 dark:border-gray-600 dark:bg-gray-800" />
          </label>
        )}
        <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300">
          <LuUserRound aria-hidden="true" className="size-5" />
        </div>
        <div className="flex min-w-0 flex-1 flex-wrap items-start justify-between gap-x-3 gap-y-1">
          <div className="min-w-0">
            <h3 className="break-words font-semibold text-gray-900 dark:text-white">{name}</h3>
            <p className="mt-0.5 flex items-start gap-1.5 break-words text-sm text-gray-600 dark:text-gray-400">
              <LuBriefcaseBusiness aria-hidden="true" className="mt-0.5 size-3.5 shrink-0" />
              <span className="min-w-0">{application.job_title || "Tin tuyển dụng"}</span>
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${status.bg} ${status.text}`}>{status.label}</span>
            {application.applied_at && <time dateTime={application.applied_at} className="text-xs text-gray-500 dark:text-gray-400">{new Date(application.applied_at).toLocaleDateString("vi-VN")}</time>}
          </div>
        </div>
      </header>

      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm text-gray-600 dark:text-gray-400">
        {application.email && <span className="flex min-w-0 items-center gap-1.5 break-all"><LuMail className="size-3.5 shrink-0" aria-hidden="true" />{application.email}</span>}
        {application.phone && <span className="inline-flex items-center gap-1.5"><LuPhone className="size-3.5" aria-hidden="true" />{application.phone}</span>}
        {application.location && <span className="flex min-w-0 items-center gap-1.5 break-words"><LuMapPin className="size-3.5 shrink-0" aria-hidden="true" /><span className="min-w-0">{application.location}</span></span>}
      </div>

      {application.cover_letter && (
        <details className="mt-3 rounded-lg bg-gray-50 px-3 py-2 text-sm dark:bg-gray-800/60">
          <summary className="cursor-pointer font-medium text-gray-800 dark:text-gray-200">Thư giới thiệu</summary>
          <p className="mt-2 whitespace-pre-wrap break-words text-gray-600 dark:text-gray-300">{application.cover_letter}</p>
        </details>
      )}

      {review && <div className="mt-3"><ReviewDetails review={review} /></div>}

      <div className="mt-4 flex flex-wrap gap-2 border-t border-gray-100 pt-3 dark:border-gray-800">
        {application.cv_path && <button type="button" className={actionClass} onClick={onDownload} disabled={downloading}><LuDownload aria-hidden="true" className="size-4" /> {downloading ? "Đang tải CV…" : "Tải CV"}</button>}
        {application.seeker_user_id && <button type="button" className={actionClass} onClick={onChat}><LuMessageCircle aria-hidden="true" className="size-4" /> Nhắn tin</button>}
        {selectable && <button type="button" className={actionClass} disabled={!canReview} onClick={onReview}><LuSparkles aria-hidden="true" className="size-4 text-blue-700 dark:text-blue-300" /> {review?.state === "reviewed" ? "Đối chiếu lại" : "Đối chiếu CV"}</button>}
        {application.status === "pending" && (
          <div className="flex flex-wrap gap-2 sm:ml-auto">
            <button type="button" className={`${actionClass} hover:text-green-700 dark:hover:text-green-300`} onClick={() => onUpdate("approved")} disabled={updating}><LuCheck aria-hidden="true" className="size-4" /> Chấp nhận</button>
            <button type="button" className={`${actionClass} hover:text-red-700 dark:hover:text-red-300`} onClick={() => onUpdate("rejected")} disabled={updating}><LuX aria-hidden="true" className="size-4" /> Từ chối</button>
          </div>
        )}
      </div>
    </article>
  );
}
