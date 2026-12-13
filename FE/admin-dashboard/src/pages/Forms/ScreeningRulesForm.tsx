import { useEffect, useState } from "react";
import { isAxiosError } from "axios";
import { screeningService, type ScreeningRules } from "../../services/screeningService";

const input = "mt-1 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm dark:border-gray-600 dark:bg-gray-900";

export default function ScreeningRulesForm({ jobId, onSaved, disabled, onDirty }: { jobId: number; onSaved: () => void; disabled: boolean; onDirty: (dirty: boolean) => void }) {
  const [saved, setSaved] = useState<ScreeningRules | null>(null);
  const [draft, setDraft] = useState<ScreeningRules | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [attempt, setAttempt] = useState(0);
  const dirty = JSON.stringify(saved) !== JSON.stringify(draft);
  useEffect(() => { onDirty(dirty || busy); }, [onDirty, dirty, busy]);
  useEffect(() => {
    const controller = new AbortController();
    screeningService.rules(jobId, controller.signal).then(({ data }) => {
      if (!controller.signal.aborted) { setDraft(data); setSaved(data); }
    }).catch(() => { if (!controller.signal.aborted) setError("Không tải được điều kiện của tin."); });
    return () => controller.abort();
  }, [jobId, attempt]);

  function change(values: Partial<ScreeningRules>) {
    setDraft(current => current ? {...current, ...values} : current);
    setError(""); setNotice("");
  }

  async function save() {
    if (!draft || busy) return;
    setBusy(true); setError(""); setNotice("");
    try {
      const questions = draft.questions.map(q => {
        const label = q.label.trim();
        const previous = saved?.questions.find(old => old.key === q.key);
        return {...q, label, key: previous && previous.label !== label ? crypto.randomUUID() : q.key};
      });
      const {data} = await screeningService.saveRules(jobId, {...draft, questions});
      setSaved(data); setDraft(data); setNotice("Đã lưu điều kiện cho các lượt mới."); onSaved();
    } catch (err) {
      const detail = isAxiosError(err) ? err.response?.data : null;
      setError((typeof detail === "string" && detail) || (typeof detail?.message === "string" && detail.message) || "Không lưu được. Kiểm tra điều kiện và cú pháp Boolean.");
    } finally { setBusy(false); }
  }

  return <details className="rounded-xl border border-gray-200 p-4 dark:border-gray-700">
    <summary className="cursor-pointer text-sm font-semibold">Điều kiện bắt buộc và câu hỏi khi nộp đơn</summary>
    {error && <p role="alert" className="mt-2 text-sm text-red-700 dark:text-red-300">{error}</p>}
    {!draft && (error ? <button type="button" onClick={() => {setError(""); setAttempt(a => a+1);}} className="mt-2 underline">Tải lại điều kiện</button> : <p role="status" className="mt-2 text-sm">Đang tải điều kiện…</p>)}
    {draft && <form onSubmit={event => {event.preventDefault(); void save();}} className="mt-4">
      <fieldset disabled={busy || disabled} className="space-y-4 disabled:opacity-70">
        <div className="grid gap-3 sm:grid-cols-3">
          <label className="text-sm">Lương kỳ vọng tối đa (VND/tháng)
            <input className={input} type="number" min="0" max="1000000000000" value={draft.maxSalary ?? ""} onChange={e => change({maxSalary: e.target.value === "" ? null : e.target.valueAsNumber})} />
          </label>
          <label className="text-sm">Số năm kinh nghiệm tối thiểu
            <input className={input} type="number" min="0" max="80" step="any" value={draft.minYears ?? ""} onChange={e => change({minYears: e.target.value === "" ? null : e.target.valueAsNumber})} />
          </label>
          <label className="text-sm">Địa điểm yêu cầu
            <input className={input} maxLength={255} value={draft.location ?? ""} onChange={e => change({location: e.target.value})} />
          </label>
        </div>
        <label className="block text-sm">Biểu thức Boolean trên CV
          <input className={input} maxLength={1000} placeholder={'"C#" AND ".NET" AND ("SQL Server" OR "PostgreSQL")'} value={draft.booleanQuery ?? ""} onChange={e => change({booleanQuery: e.target.value})} />
        </label>
        {draft.questions.map((q, index) => <div key={q.key} className="flex flex-wrap items-end gap-3">
          <label className="min-w-48 flex-1 text-sm">Câu hỏi {index+1}
            <input required className={input} maxLength={300} value={q.label} onChange={e => change({questions: draft.questions.map(item => item.key === q.key ? {...item, label: e.target.value} : item)})} />
          </label>
          <label className="text-sm">Câu trả lời đạt
            <select className={input} value={String(q.expected)} onChange={e => change({questions: draft.questions.map(item => item.key === q.key ? {...item, expected: e.target.value === "true"} : item)})}>
              <option value="true">Có</option><option value="false">Không</option>
            </select>
          </label>
          <button type="button" className="py-2 text-sm text-red-700 dark:text-red-300" aria-label={`Xóa câu hỏi ${index+1}`} onClick={() => change({questions: draft.questions.filter(item => item.key !== q.key)})}>Xóa</button>
        </div>)}
        <div className="flex flex-wrap items-center gap-4 text-sm">
          <button type="button" className="font-semibold text-blue-700 disabled:opacity-50 dark:text-blue-300" disabled={draft.questions.length >= 20} onClick={() => change({questions: [...draft.questions, {key: crypto.randomUUID(), label: "", expected: true}]})}>Thêm câu hỏi</button>
          <button className="rounded-lg bg-blue-700 px-3 py-2 font-semibold text-white disabled:opacity-50" disabled={!dirty}>{busy ? "Đang lưu…" : "Lưu điều kiện"}</button>
          {dirty && <button type="button" className="underline" onClick={() => { setDraft(saved); setError(""); setNotice(""); }}>Bỏ thay đổi</button>}
          {notice && <span role="status">{notice}</span>}
        </div>
      </fieldset>
    </form>}
  </details>;
}

