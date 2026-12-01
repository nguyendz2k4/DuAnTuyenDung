import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { FiArrowLeft, FiArrowRight, FiAward, FiBarChart2, FiBriefcase, FiCheck, FiCheckCircle, FiClock, FiCode, FiFlag, FiLayers, FiPenTool, FiShield, FiTarget, FiTrendingUp, FiTruck, FiZap } from 'react-icons/fi';
import { DIMENSIONS, INDUSTRIES, QUIZ_COUNTS, SPECIALTIES } from '../../../services/careerQuizData';
import { createResultId, evaluateSkillQuiz, generateSkillQuiz } from '../../../services/careerAiService';
import CareerResults, { History, Progress, SourceNotice } from '../careerTools/CareerResults';
import './SkillAssessment.scss';

const icons = { code: FiCode, trending: FiTrendingUp, pen: FiPenTool, chart: FiBarChart2, briefcase: FiBriefcase, truck: FiTruck };
function formatDuration(count) {
  const totalSeconds = count * 90;
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return secs ? `${mins} phút ${secs} giây` : `${mins} phút`;
}
function getDimensionBreakdown(count) {
  const base = Math.floor(count / 3);
  const rem = count % 3;
  return DIMENSIONS.map((name, i) => ({ name, count: base + (i < rem ? 1 : 0) }));
}
export default function SkillAssessmentPage() {
  const [params] = useSearchParams();
  const initialSpecialty = SPECIALTIES[params.get('specialty')] ? params.get('specialty') : 'frontend';
  const [industry, setIndustry] = useState(INDUSTRIES.find(i => i.specialties.includes(initialSpecialty)).id);
  const [specialty, setSpecialty] = useState(initialSpecialty);
  const [count, setCount] = useState(10);
  const [source, setSource] = useState('bank');
  const [stage, setStage] = useState('setup');
  const [exam, setExam] = useState(null);
  const [answers, setAnswers] = useState({});
  const [flags, setFlags] = useState({});
  const [index, setIndex] = useState(0);
  const [remaining, setRemaining] = useState(0);
  const [report, setReport] = useState(null);
  const [confirm, setConfirm] = useState(false);
  const [error, setError] = useState('');
  const lock = useRef(false);
  const answersRef = useRef(answers);
  answersRef.current = answers;
  const headingRef = useRef(null);
  const submit = useCallback(async () => {
    if (!exam || lock.current) return;
    lock.current = true; setConfirm(false); setStage('grading'); setError('');
    try {
      const result = await evaluateSkillQuiz(exam.specialty, exam.questions, answersRef.current);
      setReport({ ...result, id: createResultId() }); setStage('result');
    } catch { setError('Chưa thể tạo báo cáo. Câu trả lời vẫn được giữ, hãy nộp lại.'); setStage('exam'); }
    finally { lock.current = false; }
  }, [exam]);
  useEffect(() => {
    if (stage !== 'exam') return;
    const tick = () => { const seconds = Math.max(0, Math.ceil((exam.endsAt - Date.now()) / 1000)); setRemaining(seconds); if (!seconds) submit(); };
    tick(); const timer = setInterval(tick, 1000);
    const warn = event => { event.preventDefault(); event.returnValue = ''; };
    window.addEventListener('beforeunload', warn);
    return () => { clearInterval(timer); window.removeEventListener('beforeunload', warn); };
  }, [stage, exam, submit]);
  useEffect(() => { if (stage === 'exam') headingRef.current?.focus(); }, [index, stage]);
  async function start() {
    if (lock.current) return;
    lock.current = true; setStage('loading'); setError('');
    try {
      const data = await generateSkillQuiz(specialty, count, source);
      const seconds = count * 90;
      setExam({ ...data, specialty, endsAt: Date.now() + seconds * 1000 }); setRemaining(seconds);
      setAnswers({}); setFlags({}); setIndex(0); setStage('exam');
    } catch { setError('Chưa tải được đề thi. Hãy thử lại.'); setStage('setup'); }
    finally { lock.current = false; }
  }
  const answered = Object.keys(answers).length;
  const restart = () => { setStage('setup'); setReport(null); setExam(null); setError(''); };
  const openHistory = result => { setReport(result); setStage('result'); };
  const question = exam?.questions[index];
  return <div className="career-tools skill-assessment"><div className="ct-container">
    <div className="ct-topline"><Link to="/" className="ct-breadcrumb">TopJob <span>/</span> Công cụ nghề nghiệp</Link>{['setup', 'result'].includes(stage) && <History kind="skill" onOpen={openHistory} />}</div>
    {stage === 'setup' && <>
      <header className="ct-hero"><div className="ct-hero__copy"><span className="ct-eyebrow"><FiZap /> TOPJOB CAREER LAB</span><h1>Biết mình đang ở đâu.<br /><em>Tiến xa hơn trong sự nghiệp.</em></h1><p>Đánh giá chuyên sâu theo 18 chuyên ngành thực chiến từ CNTT, AI, Data, An ninh mạng, DevOps đến Marketing, Tài chính - Kiểm toán, Kinh doanh và Logistics.</p><div className="ct-hero__facts"><span><FiClock />Linh hoạt 6–20 câu ({formatDuration(count)})</span><span><FiShield />Lưu riêng theo tài khoản</span><span><FiAward />18 chuyên môn · 6 lĩnh vực</span></div></div><div className="ct-hero-visual" aria-hidden="true"><div className="ct-orbit ct-orbit--one" /><div className="ct-orbit ct-orbit--two" /><div className="ct-visual-card"><span><FiBarChart2 /> HỒ SƠ NĂNG LỰC</span><strong>Mỗi bước nhỏ,<br />một tiến bộ mới.</strong><div className="ct-visual-bars"><i /><i /><i /><i /><i /></div><div className="ct-visual-bottom"><FiTarget /> Khám phá · Rèn luyện · Phát triển</div></div><div className="ct-visual-badge"><FiCheckCircle /> Sẵn sàng cho bước tiếp theo</div></div></header>
      <div className="ct-setup-layout"><section className="ct-card ct-selector"><span className="ct-eyebrow">01 · CHỌN LĨNH VỰC & CHUYÊN MÔN</span><h2>Bạn muốn đánh giá chuyên môn nào?</h2><p>Chọn nhóm ngành và mảng kỹ năng chuyên sâu phù hợp nhất với vị trí công việc bạn đang hướng tới.</p><div className="ct-industries">{INDUSTRIES.map(item => { const Icon = icons[item.icon] || FiLayers; return <button key={item.id} className={`ct-industry ${industry === item.id ? 'is-selected' : ''}`} aria-pressed={industry === item.id} onClick={() => { setIndustry(item.id); setSpecialty(item.specialties[0]); }}><span className="ct-industry__icon"><Icon /></span><span><strong>{item.name}</strong><small>{item.description}</small><em className="ct-industry__count">{item.specialties.length} chuyên môn</em></span>{industry === item.id && <FiCheck className="ct-industry__check" />}</button>; })}</div><div className="ct-specialties"><div className="ct-specialties__header"><h3>Chuyên môn thuộc {INDUSTRIES.find(i => i.id === industry).name}</h3><span>{INDUSTRIES.find(i => i.id === industry).specialties.length} lộ trình đánh giá</span></div>{INDUSTRIES.find(i => i.id === industry).specialties.map(key => <button key={key} aria-pressed={specialty === key} className={`ct-specialty ${specialty === key ? 'is-selected' : ''}`} onClick={() => setSpecialty(key)}><FiCode /><span><strong>{SPECIALTIES[key].name}</strong><small>{SPECIALTIES[key].description}</small><span className="ct-skill-tags">{SPECIALTIES[key].skills.map(skill => <i key={skill} className="ct-skill-tag">{skill}</i>)}</span></span><span className="ct-radio">{specialty === key && <i />}</span></button>)}</div></section>
        <aside className="ct-card ct-config"><span className="ct-eyebrow">02 · THIẾT LẬP BÀI THI</span><h2>Sẵn sàng khám phá?</h2><div className="ct-config__selection"><FiTarget /><div><strong>{SPECIALTIES[specialty].name}</strong><small>{SPECIALTIES[specialty].description}</small><div className="ct-skill-tags ct-skill-tags--compact">{SPECIALTIES[specialty].skills.slice(0, 4).map(skill => <i key={skill} className="ct-skill-tag">{skill}</i>)}</div></div></div><fieldset><legend>Số lượng câu hỏi (tối đa 20 câu)</legend><div className="ct-segment">{QUIZ_COUNTS.map(n => <button key={n} type="button" className={count === n ? 'is-selected' : ''} aria-pressed={count === n} onClick={() => setCount(n)}>{n} câu <small>{formatDuration(n)}</small></button>)}</div><div className="ct-custom-count"><div className="ct-custom-count__label"><label htmlFor="quiz-count-slider">Tùy chỉnh số câu: <strong>{count} câu</strong></label><span>Thời gian: {formatDuration(count)}</span></div><input id="quiz-count-slider" type="range" min={6} max={20} step={1} value={count} onChange={e => setCount(Number(e.target.value))} /><div className="ct-dimension-preview" aria-label="Phân bổ nhóm năng lực">{getDimensionBreakdown(count).map(d => <span key={d.name}>{d.name}: <strong>{d.count}</strong></span>)}</div></div></fieldset><fieldset><legend>Nguồn câu hỏi</legend><label className="ct-source-choice"><input type="radio" name="source" checked={source === 'bank'} onChange={() => setSource('bank')} /><span><strong>Ngân hàng chuẩn (360 câu chuyên sâu)</strong><small>20 câu/chuyên môn đã biên tập, phản hồi tức thì</small></span></label><label className="ct-source-choice"><input type="radio" name="source" checked={source === 'ai'} onChange={() => setSource('ai')} /><span><strong>Đề mới từ Gemini AI</strong><small>Sinh câu hỏi mới theo chuyên ngành, tự chuyển dự phòng khi mất kết nối</small></span></label></fieldset><div className="ct-config__notes"><span><FiCheckCircle />Đủ 3 nhóm: Lý thuyết · Thực chiến · Tình huống</span><span><FiCheckCircle />Giải thích chi tiết từng câu & nhận xét AI</span><span><FiCheckCircle />Gợi ý lộ trình học và việc làm đang tuyển</span></div><button className="ct-button ct-button--full" onClick={start}>Bắt đầu đánh giá ({count} câu) <FiArrowRight /></button><small className="ct-config__disclaimer">Kết quả là gợi ý phát triển, chưa phải chứng nhận năng lực nghề nghiệp.</small></aside></div>
      <div className="ct-coach-banner"><span className="ct-icon-box"><FiZap /></span><div><h3>Chưa biết chuyên môn nào phù hợp?</h3><p>Trò chuyện với AI Career Coach để khám phá sở thích và hướng nghề nghiệp trong 18 chuyên ngành.</p></div><Link to="/tools/career-orientation" className="ct-text-button">Khám phá hướng nghiệp <FiArrowRight /></Link></div>
    </>}
    {(stage === 'loading' || stage === 'grading') && <div className="ct-loading" role="status"><div className="ct-spinner" /><h2>{stage === 'loading' ? 'Đang chuẩn bị bài đánh giá...' : 'Đang tổng hợp báo cáo của bạn...'}</h2><p>{stage === 'loading' ? 'Đề thi sẽ sẵn sàng với đủ ba nhóm năng lực.' : 'Chấm đáp án, phân tích kỹ năng và đối chiếu tin đang tuyển.'}</p></div>}
    {stage === 'exam' && exam && <div className="ct-exam"><header className="ct-exam__header"><div><span className="ct-eyebrow">ĐÁNH GIÁ CHUYÊN MÔN</span><h1>{SPECIALTIES[exam.specialty].name}</h1><SourceNotice source={exam.source} /></div><div className="ct-exam__actions"><span className={`ct-timer ${remaining < 60 ? 'is-danger' : remaining < 300 ? 'is-warning' : ''}`} role="timer" aria-label="Thời gian còn lại"><FiClock />{Math.floor(remaining / 60).toString().padStart(2, '0')}:{(remaining % 60).toString().padStart(2, '0')}</span><button className="ct-button" onClick={() => setConfirm(true)}>Nộp bài <FiCheckCircle /></button></div></header>{exam.source === 'fallback' && <p className="ct-notice">{exam.fallbackReason || 'Gemini chưa khả dụng.'} Bạn đang làm đề từ ngân hàng câu hỏi chuẩn.</p>}<div className="ct-exam__layout"><section className="ct-card ct-question"><div className="ct-question__top"><span className="ct-pill">{question.dimension}</span><button className={`ct-flag ${flags[question.id] ? 'is-flagged' : ''}`} aria-pressed={!!flags[question.id]} onClick={() => setFlags(f => ({ ...f, [question.id]: !f[question.id] }))}><FiFlag />{flags[question.id] ? 'Đã đánh dấu' : 'Xem lại'}</button></div><span className="ct-eyebrow">CÂU {index + 1} / {exam.questions.length}</span><h2 ref={headingRef} tabIndex={-1}>{question.text}</h2><fieldset className="ct-answers"><legend className="ct-sr-only">Chọn một đáp án</legend>{question.options.map((option, i) => <label className={`ct-answer ${answers[question.id] === i ? 'is-selected' : ''}`} key={i}><input type="radio" name={question.id} checked={answers[question.id] === i} onChange={() => setAnswers(a => ({ ...a, [question.id]: i }))} /><span className="ct-answer__letter">{'ABCD'[i]}</span><span>{option}</span>{answers[question.id] === i && <FiCheckCircle />}</label>)}</fieldset><div className="ct-question__footer"><button className="ct-button ct-button--ghost" disabled={index === 0} onClick={() => setIndex(i => i - 1)}><FiArrowLeft />Câu trước</button>{index < exam.questions.length - 1 ? <button className="ct-button ct-button--secondary" onClick={() => setIndex(i => i + 1)}>Câu tiếp <FiArrowRight /></button> : <button className="ct-button" onClick={() => setConfirm(true)}>Hoàn thành bài thi <FiCheckCircle /></button>}</div></section><aside className="ct-card ct-question-nav"><h2>Tiến trình bài thi</h2><div className="ct-progress-label"><span>Đã trả lời</span><strong>{answered}/{exam.questions.length}</strong></div><Progress value={Math.round(answered / exam.questions.length * 100)} label="Số câu đã trả lời" /><div className="ct-question-grid">{exam.questions.map((q, i) => <button key={q.id} aria-label={`Câu ${i + 1}${answers[q.id] !== undefined ? ', đã trả lời' : ', chưa trả lời'}${flags[q.id] ? ', đã đánh dấu' : ''}`} aria-current={i === index ? 'step' : undefined} className={`${answers[q.id] !== undefined ? 'is-answered' : ''} ${flags[q.id] ? 'is-flagged' : ''} ${i === index ? 'is-current' : ''}`} onClick={() => setIndex(i)}>{i + 1}{flags[q.id] && <FiFlag />}</button>)}</div><div className="ct-grid-legend"><span><i className="is-answered" />Đã trả lời</span><span><i />Chưa trả lời</span><span><FiFlag />Đánh dấu xem lại</span></div><p>Bạn có thể chuyển câu bất kỳ. Bài thi tự nộp khi hết thời gian.</p></aside></div></div>}
    {stage === 'result' && report && <CareerResults key={report.id} report={report} kind="skill" onRestart={restart} />}
    {error && <p className="ct-notice ct-notice--error" role="alert">{error}</p>}
    {confirm && <div className="ct-modal-backdrop" onKeyDown={e => {
      if (e.key === 'Escape') { setConfirm(false); headingRef.current?.focus(); }
      if (e.key === 'Tab') { const buttons = e.currentTarget.querySelectorAll('button'); const first = buttons[0]; const last = buttons[buttons.length - 1]; if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); } else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); } }
    }}><section className="ct-card ct-modal" role="dialog" aria-modal="true" aria-labelledby="submit-title"><FiCheckCircle /><h2 id="submit-title">Nộp bài đánh giá?</h2><p>Bạn đã trả lời {answered}/{exam.questions.length} câu.{answered < exam.questions.length ? ' Câu chưa trả lời được tính là chưa đúng.' : ' Bạn đã hoàn thành tất cả câu hỏi.'}</p>{Object.values(flags).filter(Boolean).length > 0 && <p>Còn {Object.values(flags).filter(Boolean).length} câu được đánh dấu xem lại.</p>}<div><button className="ct-button ct-button--ghost" autoFocus onClick={() => { setConfirm(false); headingRef.current?.focus(); }}>Tiếp tục làm bài</button><button className="ct-button" onClick={submit}>Xác nhận nộp bài</button></div></section></div>}
  </div></div>;
}
