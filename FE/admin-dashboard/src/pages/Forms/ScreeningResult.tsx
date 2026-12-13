import { useState } from "react";
import type { ScreeningItem, Verification } from "../../services/screeningService";
import { stateLabels } from "./applicationReview";

interface Props {
  item: ScreeningItem;
  top: boolean;
  busy: boolean;
  onVerify: (verification: Verification) => void;
  onRetry: () => void;
}

const relations: Record<string, string> = {
  exact: "Khớp trực tiếp", equivalent: "Tương đương chuyên môn", related: "Kỹ năng liên quan", none: "Chưa đủ căn cứ",
  direct: "Khớp trực tiếp", transferable: "Kỹ năng liên quan",
};

export default function ScreeningResult({item, top, busy, onVerify, onRetry}: Props) {
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [note, setNote] = useState("");
  const unknown = item.checks.filter(check => check.status === "unknown");
  const state = item.state;
  const hasScore = state === "scored" && item.score !== null;

  return <div className="mt-4 rounded-xl border border-gray-200 p-3 text-sm text-gray-700 dark:border-gray-700 dark:text-gray-200">
    <div className="flex flex-wrap items-center gap-2">
      <span className={`font-semibold ${state === "failed" ? "text-red-700 dark:text-red-300" : hasScore ? "text-teal-700 dark:text-teal-300" : ""}`}>{stateLabels[state]}</span>
      {hasScore && <span className="rounded-lg bg-teal-50 px-2 py-1 font-semibold text-teal-800 dark:bg-teal-950 dark:text-teal-200">{item.score}/100</span>}
      {top && <span className="text-xs text-teal-700 dark:text-teal-300">Nhóm 20% điểm cao nhất</span>}
      <span className="ml-auto text-xs text-gray-500 dark:text-gray-400">Lượt #{item.runId}</span>
    </div>
    {item.message && <p className="mt-2 break-words">{item.message}</p>}
    {item.summary.length > 0 && <ul className="mt-2 list-disc space-y-1 pl-5">{item.summary.map((line, idx) => <li key={idx}>{line}</li>)}</ul>}
    {item.checks.length > 0 && <details className="mt-3" open={state === "failed" || state === "verify" ? true : undefined}>
      <summary className="cursor-pointer font-medium">Điều kiện bắt buộc ({item.checks.length})</summary>
      <ul className="ml-4 mt-2 space-y-2">
        {item.checks.map(check => <li key={check.key}>
          <span className="font-semibold">{check.label}</span>{" · "}{check.status === "pass" ? "Đạt" : check.status === "fail" ? "Không đạt" : "Cần xác minh"}
          {check.reason && <p className="text-gray-600 dark:text-gray-400">{check.reason}</p>}
        </li>)}
      </ul>
    </details>}
    {item.criteria.length > 0 && <details className="mt-3">
      <summary className="cursor-pointer font-medium">Bằng chứng và đối chiếu chuyên môn ({item.criteria.length})</summary>
      <ul className="mt-3 space-y-3">
        {item.criteria.map(criterion => <li key={criterion.id} className="rounded-lg bg-gray-50 p-3 dark:bg-gray-800">
          <p className="font-semibold">{criterion.label}</p>
          <p className="text-xs text-gray-600 dark:text-gray-300">{criterion.priority === "preferred" ? "Ưu tiên" : "Bắt buộc"} · {criterion.status === "verify" ? "Cần xác minh" : criterion.status === "not_found" ? "Chưa thấy bằng chứng" : relations[criterion.relation] ?? "Có bằng chứng"}</p>
          {criterion.quote && <blockquote className="mt-2 border-l-2 border-blue-400 pl-3">{criterion.quote}</blockquote>}
          {criterion.note && <p className="mt-2">{criterion.note}</p>}
        </li>)}
      </ul>
    </details>}
    {state === "verify" && unknown.length > 0 && <form className="mt-3 space-y-3 border-t border-gray-200 pt-3 dark:border-gray-700" onSubmit={event => {
      event.preventDefault();
      if (!busy && unknown.every(check => answers[check.key])) onVerify({
        decisions: unknown.map(check => ({key: check.key, passed: answers[check.key] === "pass"})), note: note.trim(),
      });
    }}>
      {unknown.map(check => <label key={check.key} className="block">
        <span className="block font-medium">Xác minh {check.label}</span>
        <select required disabled={busy} value={answers[check.key] ?? ""} onChange={e => setAnswers(current => ({...current, [check.key]: e.target.value}))} className="mt-1 rounded-lg border border-gray-300 bg-white px-3 py-2 dark:border-gray-600 dark:bg-gray-900">
          <option value="">Chọn kết quả</option><option value="pass">Đạt</option><option value="fail">Không đạt</option>
        </select>
      </label>)}
      <label className="block">Ghi chú xác minh
        <input maxLength={500} disabled={busy} value={note} onChange={e => setNote(e.target.value)} className="mt-1 block w-full rounded-lg border border-gray-300 bg-white px-3 py-2 dark:border-gray-600 dark:bg-gray-900"/>
      </label>
      <button type="submit" disabled={busy || unknown.some(check => !answers[check.key])} className="rounded-lg bg-blue-700 px-3 py-2 font-semibold text-white disabled:opacity-50">Lưu kết quả xác minh</button>
    </form>}
    {(state === "error" || state === "manual") && <button type="button" disabled={busy} onClick={onRetry} className="mt-2 rounded-lg border border-gray-300 px-3 py-2 font-medium dark:border-gray-600">Thử lại hồ sơ này</button>}
  </div>;
}

