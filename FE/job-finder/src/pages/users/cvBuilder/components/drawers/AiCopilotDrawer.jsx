import React, { useEffect, useRef, useState } from "react";
import { FiAlertCircle, FiCheck, FiCircle, FiEdit3, FiFileText, FiList } from "react-icons/fi";
import { BsStars } from "react-icons/bs";
import { analyzeCv, draftCv, improveText } from "../../../../../services/cvAiService";
import { cvAnalysisContent, findSelectionTarget, reviewChecklist, rewriteTargets, sectionLabel } from "../../utils/cvReview";

const MODES = [
    { id: "analysis", label: "Đánh giá CV", icon: FiList },
    { id: "rewrite", label: "Viết lại", icon: FiEdit3 },
    { id: "draft", label: "Tạo bản nháp", icon: FiFileText },
];
const JD_STATUS = { supported: "Có bằng chứng", partial: "Có một phần", not_evidenced: "Chưa thấy bằng chứng" };
const DRAFT_SECTIONS = [
    { section: "experience", note: "experienceNotes", key: "experience_bullets", title: "Kinh nghiệm", heading: "Vị trí công việc" },
    { section: "projects", note: "projectNotes", key: "project_bullets", title: "Dự án", heading: "Tên dự án" },
    { section: "education", note: "educationNotes", key: "education_bullets", title: "Học vấn", heading: "Tên trường hoặc cơ sở đào tạo" },
];
const EMPTY_DRAFT = { targetRole: "", summaryNotes: "", experienceNotes: "", projectNotes: "", educationNotes: "" };

const SuggestionPreview = ({ original, proposed }) => (
    <div className="cv-ai-comparison">
        <div><strong>Nội dung hiện tại</strong><p>{original || "Chưa có nội dung"}</p></div>
        <div><strong>Đề xuất của Gemini</strong><p>{proposed}</p></div>
    </div>
);

function AnalysisReport({ result, original, stale, onApply }) {
    const { cv_score, improved_summary, content_suggestions, missing_skills, strengths, overall_feedback, job_fit } = result;
    return (
        <div className="cv-ai-results">
            <section className="cv-ai-result cv-ai-score">
                <div><h3>Điểm nội dung CV</h3><strong>{cv_score}<small> / 100</small></strong></div>
                <progress max={100} value={cv_score} aria-label="Điểm nội dung CV" />
                <p>{overall_feedback}</p>
            </section>
            {job_fit?.requirements?.length > 0 && (
                <section className="cv-ai-result">
                    <h3>Đối chiếu mô tả công việc</h3>
                    <p>{job_fit.overall_feedback}</p>
                    <ul className="cv-ai-findings">
                        {job_fit.requirements.map((row, index) => (
                            <li key={index}>
                                <span className={`cv-ai-fit ${row.status}`}>{JD_STATUS[row.status]}</span>
                                <strong>{row.requirement}</strong>
                                {row.evidence && <q>{row.evidence}</q>}
                                {row.action && <p>{row.action}</p>}
                            </li>
                        ))}
                    </ul>
                </section>
            )}
            {improved_summary && improved_summary !== original && (
                <section className="cv-ai-result">
                    <h3>Tóm tắt đề xuất</h3>
                    <SuggestionPreview original={original} proposed={improved_summary} />
                    <button type="button" className="cv-ai-apply" disabled={stale} onClick={() => onApply(improved_summary)}>Áp dụng tóm tắt</button>
                </section>
            )}
            {content_suggestions?.length > 0 && (
                <section className="cv-ai-result">
                    <h3>Góp ý theo từng mục</h3>
                    <ul className="cv-ai-findings">
                        {content_suggestions.map(({ section, suggestion }, index) => (
                            <li key={index}><strong>{sectionLabel(section)}</strong><p>{suggestion}</p></li>
                        ))}
                    </ul>
                </section>
            )}
            {missing_skills?.length > 0 && (
                <section className="cv-ai-result">
                    <h3>Kỹ năng nên phát triển</h3>
                    <ul className="cv-ai-findings">
                        {missing_skills.map(({ skill, importance, reason }, index) => (
                            <li key={index}><strong>{skill}</strong><span className="cv-ai-priority">{importance}</span><p>{reason}</p></li>
                        ))}
                    </ul>
                </section>
            )}
            {strengths?.length > 0 && (
                <section className="cv-ai-result"><h3>Điểm mạnh</h3><ul>{strengths.map((item, index) => <li key={index}>{item}</li>)}</ul></section>
            )}
        </div>
    );
}

function AiCopilotDrawer({ cvData, inlineSelection, onApplyChanges, pageCount = 1 }) {
    const [mode, setMode] = useState(inlineSelection ? "rewrite" : "analysis");
    const [jobDescription, setJobDescription] = useState("");
    const targets = rewriteTargets(cvData);
    const inlineTarget = findSelectionTarget(targets, inlineSelection);
    const [rewriteKey, setRewriteKey] = useState(inlineSelection ? inlineTarget?.key || "own" : targets[0]?.key || "own");
    const [selectedText, setSelectedText] = useState(inlineSelection?.text || "");
    const [ownText, setOwnText] = useState(inlineTarget ? "" : inlineSelection?.text || "");
    const [tone, setTone] = useState("professional");
    const [notes, setNotes] = useState(EMPTY_DRAFT);
    const [draftChoices, setDraftChoices] = useState({});
    const [draftHeadings, setDraftHeadings] = useState({});
    const [results, setResults] = useState({});
    const [notice, setNotice] = useState("");
    const [message, setMessage] = useState("");
    const [busy, setBusy] = useState(false);
    const pending = useRef(null);
    const previousSelection = useRef(inlineSelection);
    useEffect(() => () => pending.current?.abort(), []);
    useEffect(() => {
        if (!inlineSelection || inlineSelection === previousSelection.current) return;
        previousSelection.current = inlineSelection;
        const target = findSelectionTarget(rewriteTargets(cvData), inlineSelection);
        setMode("rewrite");
        setRewriteKey(target?.key || "own");
        setSelectedText(inlineSelection.text);
        setOwnText(target ? "" : inlineSelection.text);
        setNotice("");
        setMessage("");
    }, [inlineSelection, cvData]);

    const selectedTarget = targets.find(item => item.key === rewriteKey);
    const partialSelection = selectedText && selectedTarget?.text.includes(selectedText) ? selectedText : "";
    const rewriteText = selectedTarget ? partialSelection || selectedTarget.text : rewriteKey === "own" ? ownText : "";
    const result = results[mode];
    const stale = Boolean(result && !result.applied && (result.document !== cvData
        || (mode === "analysis" && result.context !== jobDescription.trim())
        || (mode === "rewrite" && result.context !== JSON.stringify([rewriteKey, rewriteText, tone]))
        || (mode === "draft" && result.context !== JSON.stringify([notes, jobDescription.trim()]))));
    const checklist = reviewChecklist(cvData);
    const done = checklist.filter(item => item.done).length;
    const language = cvData.settings?.cvLanguage || "vi";
    const targetRole = checklist[0].done ? cvData.data.personal.title : "";

    const run = async (operation, readResult, context) => {
        if (pending.current) return;
        const controller = new AbortController();
        pending.current = controller;
        setBusy(true);
        setMessage("");
        setNotice("");
        setResults(prev => ({ ...prev, [mode]: null }));
        try {
            const response = await operation(controller.signal);
            if (controller.signal.aborted) return;
            const data = response?.status === "success" && readResult(response);
            if (!data) {
                setMessage(response?.message || "Gemini chưa trả được kết quả. Vui lòng thử lại.");
                return;
            }
            setResults(prev => ({ ...prev, [mode]: { data, document: cvData, context } }));
            if (mode === "draft") {
                setDraftChoices({ summary: Boolean(data.summary) });
                setDraftHeadings({});
            }
        } catch {
            if (!controller.signal.aborted) setMessage("Chưa kết nối được dịch vụ AI. Vui lòng thử lại sau.");
        } finally {
            pending.current = null;
            if (!controller.signal.aborted) setBusy(false);
        }
    };

    const apply = changes => {
        if (stale || result?.applied || !onApplyChanges(result.document, changes)) {
            setMessage("CV đã thay đổi. Hãy tạo lại đề xuất trước khi áp dụng.");
            return;
        }
        setMessage("");
        setNotice("Đã áp dụng vào CV. Bạn có thể dùng Hoàn tác để khôi phục nội dung cũ.");
        setResults(prev => ({ ...prev, [mode]: { ...result, applied: true } }));
    };

    const submit = event => {
        event.preventDefault();
        if (mode === "analysis") {
            const { personal, ...content } = cvAnalysisContent(cvData);
            if (!Object.values(content).some(value => value.length)) {
                setMessage("Hãy điền nội dung vào ít nhất một mục CV trước khi phân tích.");
                return;
            }
            const description = jobDescription.trim();
            void run(signal => analyzeCv(cvData, { jobDescription: description, signal }), response => response.analysis, description);
        } else if (mode === "rewrite") {
            void run(signal => improveText({
                text: rewriteText, context: selectedTarget?.section || "CV", targetRole, language, tone,
            }, { signal }), response => response.data, JSON.stringify([rewriteKey, rewriteText, tone]));
        } else {
            const facts = Object.fromEntries(Object.entries(notes).map(([key, value]) => [key, value.trim()]));
            const description = jobDescription.trim();
            void run(signal => draftCv({
                ...facts, targetRole: facts.targetRole || targetRole, language, jobDescription: description,
            }, { signal }), response => response.data, JSON.stringify([notes, description]));
        }
    };

    const draftSections = mode === "draft" && result ? DRAFT_SECTIONS.filter(({ key }) => result.data[key]?.length > 0) : [];
    const draftChanges = [];
    if (mode === "draft" && result && draftChoices.summary && result.data.summary) {
        draftChanges.push({ section: "summary", text: result.data.summary });
    }
    draftSections.filter(({ section }) => draftChoices[section]).forEach(({ section, key }) => {
        draftChanges.push({
            section, heading: draftHeadings[section]?.trim() || "",
            text: result.data[key].map(item => `• ${item}`).join("\n"),
        });
    });
    const noRewriteTarget = mode === "rewrite" && !rewriteText.trim();
    const noDraftFacts = mode === "draft" && !Object.entries(notes).some(([key, text]) => key !== "targetRole" && text.trim());

    return (
        <div className="cv-ai-panel">
            <div className="cv-ai-controls" role="group" aria-label="Công cụ AI cho CV">
                {MODES.map(({ id, label, icon: Icon }) => (
                    <button key={id} type="button" aria-pressed={mode === id} disabled={busy} onClick={() => { setMode(id); setMessage(""); setNotice(""); }}>
                        <Icon size={14} /> {label}
                    </button>
                ))}
            </div>
            {mode === "analysis" && (
                <section className="cv-ai-checklist" aria-label="Kiểm tra nhanh">
                    <div><h3>Kiểm tra nhanh</h3><span>{done}/{checklist.length} mục</span></div>
                    <ul>{checklist.map(({ title, done: complete }) => (
                        <li key={title} className={complete ? "complete" : ""}>
                            {complete ? <FiCheck aria-hidden="true" /> : <FiCircle aria-hidden="true" />}
                            <span className="cv-ai-sr-only">{complete ? "Đã có: " : "Cần thêm: "}</span>{title}
                        </li>
                    ))}</ul>
                    <p className="cv-ai-help">Bố cục hiện tại khoảng {pageCount} trang A4.</p>
                </section>
            )}
            <form className="cv-ai-form" onSubmit={submit}>
                {(mode === "analysis" || mode === "draft") && (
                    <label className="cv-ai-jd-label">
                        Mô tả công việc <span>(tùy chọn)</span>
                        <textarea value={jobDescription} onChange={event => setJobDescription(event.target.value)} maxLength={6000} rows={4}
                            placeholder="Dán mô tả công việc để đối chiếu với nội dung CV." />
                    </label>
                )}
                {mode === "rewrite" && (
                    <>
                        <label>
                            Đoạn cần viết lại
                            <select value={selectedTarget?.key || "own"} onChange={event => { setRewriteKey(event.target.value); setSelectedText(""); }}>
                                {targets.map(target => <option key={target.key} value={target.key}>{target.label}</option>)}
                                <option value="own">Nhập đoạn văn</option>
                            </select>
                        </label>
                        {selectedTarget ? (
                            <p className="cv-ai-current-text">{rewriteText}</p>
                        ) : (
                            <label>Nội dung gốc<textarea value={ownText} onChange={event => { setRewriteKey("own"); setOwnText(event.target.value); }} maxLength={12000} rows={4} /></label>
                        )}
                        <label>
                            Cách diễn đạt
                            <select value={tone} onChange={event => setTone(event.target.value)}>
                                <option value="professional">Chuyên nghiệp</option>
                                <option value="concise">Súc tích</option>
                            </select>
                        </label>
                    </>
                )}
                {mode === "draft" && (
                    <>
                        <p className="cv-ai-help">Ghi các việc bạn đã làm, công cụ đã dùng và kết quả bạn có thể xác nhận.</p>
                        <label>Vị trí mục tiêu<input value={notes.targetRole} maxLength={500} placeholder={targetRole} onChange={event => setNotes(prev => ({ ...prev, targetRole: event.target.value }))} /></label>
                        {[{ note: "summaryNotes", title: "Thông tin cho phần tóm tắt" }, ...DRAFT_SECTIONS].map(({ note, title }) => (
                            <label key={note}>{title}<textarea value={notes[note]} maxLength={1800} rows={3}
                                onChange={event => setNotes(prev => ({ ...prev, [note]: event.target.value }))} /></label>
                        ))}
                    </>
                )}
                <button className="cv-ai-action" type="submit" disabled={busy || noRewriteTarget || noDraftFacts}>
                    <BsStars size={15} /> {busy ? "Gemini đang xử lý…" : { analysis: "Phân tích CV", rewrite: "Đề xuất cách viết", draft: "Tạo bản nháp" }[mode]}
                </button>
                <p className="cv-ai-help">Gemini nhận phần nội dung bạn yêu cầu xử lý. Hãy bỏ thông tin liên hệ khỏi đoạn văn và ghi chú.</p>
            </form>
            {message && <p className="cv-ai-message error" role="alert"><FiAlertCircle />{message}</p>}
            {notice && <p className="cv-ai-message success" role="status"><FiCheck />{notice}</p>}
            {stale && <p className="cv-ai-message" role="status">Nội dung đã thay đổi. Hãy tạo lại đề xuất để áp dụng.</p>}
            {mode === "analysis" && result && (
                <AnalysisReport result={result.data} original={result.document.data.summary} stale={stale || result.applied}
                    onApply={text => apply([{ section: "summary", text }])} />
            )}
            {mode === "rewrite" && result && (
                <section className="cv-ai-result">
                    <h3>Đoạn viết lại</h3>
                    <SuggestionPreview original={result.data.original_text} proposed={result.data.improved_text} />
                    <p>{result.data.explanation}</p>
                    {result.data.suggestions?.length > 0 && <ul>{result.data.suggestions.map((item, index) => <li key={index}>{item}</li>)}</ul>}
                    {selectedTarget ? (
                        <button type="button" className="cv-ai-apply" disabled={stale || result.applied} onClick={() => {
                            const text = partialSelection
                                ? selectedTarget.text.replace(partialSelection, () => result.data.improved_text)
                                : result.data.improved_text;
                            apply([{ path: selectedTarget.path, text }]);
                        }}>Áp dụng đoạn viết lại</button>
                    ) : <p className="cv-ai-help">Bạn có thể bôi đen và sao chép đề xuất vào mục phù hợp.</p>}
                </section>
            )}
            {mode === "draft" && result && (
                <section className="cv-ai-result">
                    <h3>Bản nháp đề xuất</h3>
                    {result.data.summary && (
                        <>
                            <label className="cv-ai-choice"><input type="checkbox" checked={Boolean(draftChoices.summary)} disabled={result.applied || stale}
                                onChange={event => setDraftChoices(prev => ({ ...prev, summary: event.target.checked }))} />Thay tóm tắt của CV</label>
                            <SuggestionPreview original={result.document.data.summary} proposed={result.data.summary} />
                        </>
                    )}
                    {draftSections.map(({ section, key, title, heading }) => (
                        <div className="cv-ai-draft-section" key={section}>
                            <label className="cv-ai-choice"><input type="checkbox" checked={Boolean(draftChoices[section])} disabled={result.applied || stale}
                                onChange={event => setDraftChoices(prev => ({ ...prev, [section]: event.target.checked }))} />Thêm mục {title.toLowerCase()}</label>
                            <ul>{result.data[key].map((item, index) => <li key={index}>{item}</li>)}</ul>
                            {draftChoices[section] && <label>{heading}<input value={draftHeadings[section] || ""} maxLength={200} disabled={result.applied || stale}
                                onChange={event => setDraftHeadings(prev => ({ ...prev, [section]: event.target.value }))} /></label>}
                        </div>
                    ))}
                    <button type="button" className="cv-ai-apply" disabled={stale || result.applied || !draftChanges.length
                        || draftChanges.some(change => change.section !== "summary" && !change.heading)}
                        onClick={() => apply(draftChanges)}>Áp dụng phần đã chọn</button>
                </section>
            )}
        </div>
    );
}

export default AiCopilotDrawer;
