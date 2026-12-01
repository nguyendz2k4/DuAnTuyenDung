import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { FiArrowRight, FiCheckCircle, FiCompass, FiMessageCircle, FiRefreshCw, FiSend, FiShield, FiTarget, FiUser, FiZap } from 'react-icons/fi';
import { CAREER_QUESTIONS } from '../../../services/careerQuizData';
import { careerOrientationChat, createResultId } from '../../../services/careerAiService';
import CareerResults, { History, Progress } from '../careerTools/CareerResults';
import './CareerOrientation.scss';

export default function CareerOrientationPage() {
  const [started, setStarted] = useState(false);
  const [answers, setAnswers] = useState([]);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [source, setSource] = useState(null);
  const [fallbackReason, setFallbackReason] = useState('');
  const [report, setReport] = useState(null);
  const [error, setError] = useState('');
  const lock = useRef(false);
  const logRef = useRef(null);
  const composerRef = useRef(null);
  const requestNext = async list => {
    if (lock.current) return;
    lock.current = true; setBusy(true); setError('');
    try {
      const data = await careerOrientationChat(list);
      setSource(data.source);
      setFallbackReason(data.fallbackReason);
      if (list.length === CAREER_QUESTIONS.length) setReport({ ...data, id: createResultId() });
      else setMessages(prev => [...prev, { role: 'ai', text: data.message, step: list.length }]);
    } catch { setError('Chưa thể tiếp tục. Câu trả lời đã được giữ, hãy thử lại.'); }
    finally { lock.current = false; setBusy(false); }
  };
  function start() { setStarted(true); requestNext([]); }
  function respond(text, code = null) {
    const value = text.trim();
    if (!value || value.length > 500 || busy || lock.current || answers.length >= CAREER_QUESTIONS.length || error) return;
    const next = [...answers, { questionId: CAREER_QUESTIONS[answers.length].id, text: value, code }];
    setAnswers(next); setInput(''); setMessages(prev => [...prev, { role: 'user', text: value }]); requestNext(next);
  }
  useEffect(() => { if (logRef.current) logRef.current.scrollTop = logRef.current.scrollHeight; }, [messages, busy]);
  useEffect(() => { if (started && !busy && !report) composerRef.current?.focus(); }, [started, busy, report]);
  const restart = () => { setReport(null); setAnswers([]); setMessages([]); setStarted(false); setSource(null); setInput(''); setError(''); };
  const progress = Math.round(answers.length / CAREER_QUESTIONS.length * 100);
  const question = CAREER_QUESTIONS[answers.length];
  return <div className="career-tools career-orientation"><div className="ct-container">
    <div className="ct-topline"><Link to="/tools/skill-assessment" className="ct-breadcrumb">TopJob <span>/</span> Công cụ nghề nghiệp</Link>{(!started || report) && <History kind="orientation" onOpen={setReport} />}</div>
    {report ? <CareerResults key={report.id} report={report} kind="orientation" onRestart={restart} /> : <>
      <header className="ct-chat-heading"><span className="ct-eyebrow"><FiCompass /> AI CAREER COACH</span><h1>Một cuộc trò chuyện.<br /><em>Nhiều hướng đi mới.</em></h1><p>Khám phá điều bạn làm tốt, điều bạn yêu thích và môi trường giúp bạn phát triển.</p></header>
      <div className="ct-chat-layout"><aside className="ct-card ct-coach-sidebar"><div className="ct-coach-icon"><FiCompass /></div><h2>Hiểu mình trước.<br />Chọn nghề sau.</h2><p>12 câu hỏi giúp kết nối sở trường, sở thích và cách bạn làm việc.</p><div className="ct-progress-label"><span>Hành trình của bạn</span><strong>{progress}%</strong></div><Progress value={progress} label="Tiến trình hướng nghiệp" /><small>{answers.length}/12 câu hỏi đã trả lời</small><ol className="ct-coach-topics"><li><FiTarget /><span><strong>Sở trường & sở thích</strong><small>Điều tạo năng lượng cho bạn</small></span></li><li><FiUser /><span><strong>Phong cách nghề nghiệp</strong><small>Khám phá 6 nhóm RIASEC</small></span></li><li><FiMessageCircle /><span><strong>Tình huống thực tế</strong><small>Deadline, cộng tác và xung đột</small></span></li><li><FiZap /><span><strong>Gợi ý hướng đi</strong><small>Nghề nghiệp và tin đang tuyển</small></span></li></ol><div className="ct-privacy"><FiShield /><p>Kết quả lưu riêng theo tài khoản. Đây là công cụ khám phá sở thích, chưa phải kết luận tâm lý hay cam kết tuyển dụng.</p></div><Link className="ct-text-button" to="/tools/skill-assessment">Đánh giá chuyên môn <FiArrowRight /></Link></aside>
        <section className="ct-chat-window" aria-label="Trò chuyện hướng nghiệp"><header className="ct-chat-window__header"><span className="ct-ai-avatar"><FiCompass /></span><div><strong>TopJob Career Coach</strong><small>{busy ? 'Đang chuẩn bị phản hồi...' : source === 'fallback' ? `${fallbackReason || 'Gemini chưa khả dụng.'} Đang dùng bộ câu hỏi dự phòng.` : source === 'gemini' ? 'Kết nối Gemini AI' : 'Sẵn sàng đồng hành cùng bạn'}</small></div><span className="ct-online-dot" /></header>
          <div className="ct-chat-log" ref={logRef} role="log" aria-live="polite" aria-relevant="additions"><div className="ct-message ct-message--ai"><span className="ct-message__avatar"><FiCompass /></span><div className="ct-bubble"><span className="ct-message__name">CAREER COACH</span><p>Chào bạn! Chúng ta sẽ cùng khám phá sở trường, sở thích và cách bạn xử lý công việc qua 12 câu hỏi.</p><p>Không có đáp án đúng hay sai. Hãy chọn điều gần nhất với mình, hoặc viết một câu trả lời cụ thể theo cách của bạn.</p>{!started && <button className="ct-button" onClick={start}>Bắt đầu trò chuyện <FiArrowRight /></button>}</div></div>
            {messages.map((message, i) => <div className={`ct-message ct-message--${message.role}`} key={i}><span className="ct-message__avatar">{message.role === 'ai' ? <FiCompass /> : <FiUser />}</span><div className="ct-bubble">{message.role === 'ai' && <span className="ct-message__name">CÂU {message.step + 1}/12 · {CAREER_QUESTIONS[message.step].dimension.toUpperCase()}</span>}<p>{message.text}</p></div></div>)}
            {busy && <div className="ct-message ct-message--ai"><span className="ct-message__avatar"><FiCompass /></span><div className="ct-bubble ct-typing" role="status" aria-label={answers.length === 12 ? 'Đang phân tích hồ sơ và gợi ý việc làm' : 'Coach đang chuẩn bị câu hỏi'}><i /><i /><i /><span>{answers.length === 12 ? 'Đang tổng hợp hồ sơ và tìm việc phù hợp...' : 'Đang chuẩn bị câu hỏi...'}</span></div></div>}
            {error && <div className="ct-notice ct-notice--error" role="alert">{error}<button className="ct-text-button" onClick={() => requestNext(answers)} disabled={busy}><FiRefreshCw />Thử lại</button></div>}
          </div>
          <div className="ct-chat-controls">{started && question && !busy && !error && <div className="ct-quick-replies" aria-label="Câu trả lời gợi ý">{question.options.map(option => <button key={option.code} onClick={() => respond(option.text, option.code)}>{option.text}</button>)}</div>}<form className="ct-composer" onSubmit={e => { e.preventDefault(); respond(input); }}><label htmlFor="career-reply" className="ct-sr-only">Câu trả lời của bạn</label><input ref={composerRef} id="career-reply" value={input} onChange={e => setInput(e.target.value)} maxLength={500} placeholder={started ? 'Hoặc chia sẻ theo cách của bạn...' : 'Bấm Bắt đầu trò chuyện để khám phá'} disabled={!started || busy || !!error || !question} autoComplete="off" /><button type="submit" aria-label="Gửi câu trả lời" disabled={!started || busy || !!error || !question || !input.trim()}><FiSend /></button></form><p className="ct-composer-hint"><FiCheckCircle />Chọn một gợi ý hoặc nhập câu trả lời · Tối đa 500 ký tự</p></div>
        </section></div>
    </>}
  </div></div>;
}
