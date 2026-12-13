import {
  LuBriefcaseBusiness, LuCheck, LuDownload, LuFileText, LuMail,
  LuMapPin, LuMessageCircle, LuPhone, LuUserRound, LuX,
} from "react-icons/lu";
import type { ApplicationItem } from "../../services/applicationService";
import { getStatusBadgeConfig } from "../../utils/formatters";
import type { ReactNode } from "react";

export type ApplicationDecision = "approved" | "rejected";

interface ApplicationCardProps {
  application: ApplicationItem;
  children?: ReactNode;
  updating: boolean;
  onUpdate: (status: ApplicationDecision) => void;
  downloading: boolean;
  onDownload: () => void;
  onPreview: () => void;
  onChat: () => void;
}

const actionClass = "inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-gray-200 px-2.5 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-100 disabled:opacity-50 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800";

export default function EmployerApplicationCard({
  application, children,
  updating, onUpdate, downloading, onDownload, onPreview, onChat,
}: ApplicationCardProps) {
  const status = getStatusBadgeConfig(application.status ?? "pending");
  const name = application.full_name || `Ứng viên #${application.application_id}`;

  return (
    <article className="rounded-2xl border border-gray-200 bg-white p-4 sm:p-5 dark:border-gray-800 dark:bg-gray-900">
      <header className="flex items-start gap-3">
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

      {children}

      <div className="mt-4 flex flex-wrap gap-2 border-t border-gray-100 pt-3 dark:border-gray-800">
        {application.cv_path && <button type="button" className={actionClass} onClick={onPreview} disabled={downloading}><LuFileText aria-hidden="true" className="size-4" /> Xem CV gốc</button>}
        {application.cv_path && <button type="button" className={actionClass} onClick={onDownload} disabled={downloading}><LuDownload aria-hidden="true" className="size-4" /> {downloading ? "Đang tải CV…" : "Tải CV"}</button>}
        {application.seeker_user_id && <button type="button" className={actionClass} onClick={onChat}><LuMessageCircle aria-hidden="true" className="size-4" /> Nhắn tin</button>}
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
