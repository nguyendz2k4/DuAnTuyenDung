import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FiArrowRight, FiAward, FiBookmark, FiCheckCircle, FiClock, FiMapPin, FiRefreshCw, FiSave, FiZap } from 'react-icons/fi';
import { getCareerHistory, saveCareerResult } from '../../../services/careerAiService';
import { RIASEC, SPECIALTIES } from '../../../services/careerQuizData';
import ApplyModal from '../../../components/common/ApplyModal';
import './CareerTools.scss';

export function Progress({ value, label }) {
  return <div className="ct-progress" role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={value}><span style={{ width: `${value}%` }} /></div>;
}
export function SourceNotice({ source }) {
  return <span className={`ct-source ${source === 'fallback' ? 'ct-source--offline' : ''}`}><FiZap aria-hidden="true" />{source === 'fallback' ? 'Chế độ dự phòng' : source === 'bank' ? 'Ngân hàng câu hỏi chuẩn' : 'Phân tích bởi Gemini'}</span>;
}
export function History({ kind, onOpen }) {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState([]);
  const [status, setStatus] = useState('idle');
  const load = async () => {
    setOpen(true); setStatus('loading');
    try { const data = await getCareerHistory(kind); setItems(data.data || []); setStatus('ready'); }
    catch { setStatus('error'); }
  };
  return <div className="ct-history">
    <button className="ct-button ct-button--ghost" onClick={() => open ? setOpen(false) : load()} aria-expanded={open}><FiClock />Lịch sử kết quả</button>
    {open && <section className="ct-card ct-history__panel" aria-label="Lịch sử kết quả">
      {status === 'loading' && <p role="status">Đang tải kết quả đã lưu...</p>}
      {status === 'error' && <p role="alert">Chưa tải được lịch sử. <button className="ct-text-button" onClick={load}>Thử lại</button></p>}
      {status === 'ready' && !items.length && <p>Chưa có kết quả đã lưu. Hoàn thành một bài đánh giá để bắt đầu.</p>}
      {items.map(item => <button className="ct-history__item" key={item.id} onClick={() => { onOpen({ ...item.report, id: item.id, persisted: true }); setOpen(false); }}>
        <span><strong>{item.title}</strong><small>{new Date(item.createdAt).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })}</small></span><span>{kind === 'skill' ? `${item.report.score}/100` : item.report.holland}<FiArrowRight /></span>
      </button>)}
    </section>}
  </div>;
}
export default function CareerResults({ report, kind, onRestart }) {
  const [saveState, setSaveState] = useState(report.persisted ? 'saved' : 'idle');
  const [selectedJob, setSelectedJob] = useState(null);
  const title = kind === 'skill' ? SPECIALTIES[report.specialty]?.name || 'Đánh giá năng lực' : 'Định hướng nghề nghiệp';
  const persist = useCallback(async () => {
    setSaveState('saving');
    try { await saveCareerResult(report.id, kind, title, report); setSaveState('saved'); }
    catch { setSaveState('error'); }
  }, [report, kind, title]);
  useEffect(() => { if (!report.persisted) persist(); }, [persist, report.persisted]);
  return <div className="ct-results">
    <div className="ct-result-heading"><div><span className="ct-eyebrow">BÁO CÁO CÁ NHÂN</span><h1>{kind === 'skill' ? 'Hiểu năng lực. Chọn bước tiếp theo.' : 'Khám phá hướng đi của bạn.'}</h1><p>{title}</p></div><SourceNotice source={report.source} /></div>
    {report.source === 'fallback' && <p className="ct-notice" role="status">{report.fallbackReason || 'Gemini chưa khả dụng.'} Kết quả được phân tích bằng quy tắc dự phòng từ câu trả lời của bạn; chưa có nhận xét từ AI.</p>}
    <div className="ct-result-grid">
      <section className="ct-card ct-score-card">
        {kind === 'skill' ? <><div className="ct-gauge" style={{ '--score': `${report.score}%` }}><div><strong>{report.score}</strong><span>/ 100 điểm</span></div></div><span className="ct-level"><FiAward />{report.level}</span><p>{report.correct}/{report.total} câu trả lời đúng</p><small>Cấp bậc tham khảo theo bài thi ngắn, cần đối chiếu kinh nghiệm thực tế.</small></> : <><div className="ct-holland"><FiBookmark /><strong>{report.holland}</strong><span>Mã Holland nổi bật</span></div><p>Khám phá sở thích nghề nghiệp</p><small>Khung RIASEC dùng để tham khảo; đây chưa phải bài đo tâm lý được chuẩn hóa.</small></>}
      </section>
      <section className="ct-card"><h2>{kind === 'skill' ? 'Bức tranh năng lực' : 'Hồ sơ sở thích RIASEC'}</h2><p>{report.summary}</p>
        {(kind === 'skill' ? report.dimensions : Object.entries(report.riasec).map(([k, score]) => ({ name: `${k} · ${RIASEC[k].name}`, score }))).map(d => <div className="ct-metric" key={d.name}><div><span>{d.name}</span><strong>{d.score}%</strong></div><Progress value={d.score} label={d.name} /></div>)}
      </section>
    </div>
    <div className="ct-two-columns"><section className="ct-card"><h2><FiCheckCircle />Điểm mạnh quan sát được</h2><ul>{report.strengths.length ? report.strengths.map(s => <li key={s}>{s}</li>) : <li>Chưa đủ bằng chứng về điểm mạnh trong bài này. Xem giải thích và luyện tập thêm.</li>}</ul></section><section className="ct-card"><h2><FiRefreshCw />Nội dung cần phát triển</h2><ul>{report.improvements.length ? report.improvements.map(s => <li key={s}>{s}</li>) : <li>Tiếp tục kiểm chứng kiến thức qua dự án thực tế và đề mới.</li>}</ul></section></div>
    {kind === 'orientation' && <section className="ct-section"><span className="ct-eyebrow">CÁC HƯỚNG ĐỂ KHÁM PHÁ</span><h2>Nghề nghiệp có thể phù hợp</h2><div className="ct-career-grid">{report.careers.map((career, i) => <article className="ct-card" key={`${career.specialty}-${i}`}><span className="ct-match">{career.score}% tương đồng</span><h3>{career.name}</h3><p>{career.reason}</p><Link className="ct-text-button" to={`/tools/skill-assessment?specialty=${career.specialty}`}>Thử đánh giá chuyên môn <FiArrowRight /></Link></article>)}</div></section>}
    <section className="ct-section"><span className="ct-eyebrow">HÀNH ĐỘNG NHỎ, TIẾN BỘ MỖI NGÀY</span><h2>Lộ trình phát triển đề xuất</h2><div className="ct-roadmap">{report.roadmap.map((step, i) => <article className="ct-card" key={i}><span className="ct-step-number">0{i + 1}</span><h3>{step.title}</h3><p>{step.description}</p></article>)}</div></section>
    {kind === 'skill' && <section className="ct-section"><h2>Xem lại từng câu trả lời</h2><p>Mở từng câu để xem đáp án và giải thích chuyên môn.</p><div className="ct-review">{report.review.map((q, i) => <details key={q.id}><summary><span className={`ct-dot ${q.correct ? 'ct-dot--correct' : 'ct-dot--incorrect'}`}>{q.correct ? <FiCheckCircle /> : <FiRefreshCw />}</span><span>Câu {i + 1} · {q.text}</span><small>{q.correct ? 'Đúng' : q.selectedIndex === null ? 'Chưa trả lời' : 'Chưa đúng'}</small></summary><div className="ct-review__body"><p><strong>Bạn chọn:</strong> {q.selectedIndex === null ? 'Chưa trả lời' : q.options[q.selectedIndex]}</p><p><strong>Đáp án:</strong> {q.options[q.correctIndex]}</p><p>{q.explanation}</p>{q.feedback && <p><strong>Nhận xét Gemini:</strong> {q.feedback}</p>}</div></details>)}</div></section>}
    <section className="ct-section"><div className="ct-section-heading"><div><span className="ct-eyebrow">BƯỚC TIẾP THEO</span><h2>Việc làm phù hợp đang tuyển</h2></div><span className="ct-pill">Tin thực tế trên TopJob</span></div><p>Tỷ lệ tương đồng mang tính tham khảo; hãy đọc yêu cầu đầy đủ trước khi ứng tuyển. Phạm vi gợi ý là tối đa 200 tin mới nhất đang mở tại thời điểm phân tích.</p>
      {!report.jobsAvailable ? <div className="ct-empty"><FiMapPin /><h3>Chưa kết nối được dữ liệu việc làm</h3><p>Báo cáo của bạn vẫn sẵn sàng. Bạn có thể xem tin đang tuyển tại trang việc làm.</p><Link to="/" className="ct-button ct-button--secondary">Xem việc làm</Link></div> : !report.jobMatches.length ? <div className="ct-empty"><FiMapPin /><h3>Chưa có tin phù hợp trong danh sách hiện tại</h3><p>Tiếp tục phát triển kỹ năng và khám phá các cơ hội khác trên TopJob.</p><Link to="/" className="ct-text-button">Khám phá việc làm <FiArrowRight /></Link></div> : <div className="ct-job-list">{report.jobMatches.map(job => <article className="ct-card ct-job" key={job.id}><div className="ct-company-icon">{(job.company || job.title).slice(0, 1)}</div><div className="ct-job__content"><Link to={`/job/${job.id}`}><h3>{job.title}</h3></Link><p>{job.company}</p><div className="ct-job__meta"><span><FiMapPin />{job.location || 'Xem trong tin'}</span><strong>{job.salary || 'Thỏa thuận'}</strong><span>{job.level}</span></div><p className="ct-job__reason">{job.reason}</p></div><div className="ct-job__action"><span className="ct-match">{job.score}% tương đồng</span><button className="ct-button ct-button--secondary" onClick={() => setSelectedJob(job)}>Ứng tuyển ngay <FiArrowRight /></button></div></article>)}</div>}
    </section>
    <div className="ct-result-actions"><div role="status">{saveState === 'saved' ? <span className="ct-saved"><FiCheckCircle />Đã lưu vào tài khoản</span> : saveState === 'saving' ? 'Đang lưu vào tài khoản...' : <span>Chưa lưu được kết quả. <button className="ct-text-button" onClick={persist}><FiSave />Thử lưu lại</button></span>}</div><button className="ct-button" onClick={onRestart}><FiRefreshCw />{kind === 'skill' ? 'Làm bài đánh giá khác' : 'Khám phá lại'}</button></div>
    <ApplyModal key={selectedJob?.id || 'closed'} open={!!selectedJob} onClose={() => setSelectedJob(null)} job={selectedJob} />
  </div>;
}
