import api from './api';
import { CAREER_QUESTIONS, DIMENSIONS, getLocalQuiz, RIASEC, SPECIALTIES } from './careerQuizData';

const normalize = value => String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[đĐ]/g, 'd').toLowerCase();
const containsSkill = (text, keyword) => {
  const key = normalize(keyword);
  // Short tags must be tokens: UI must not match the word "build".
  return key.length <= 3 || key === 'java' ? text.split(/[^a-z0-9]+/).includes(key) : text.includes(key);
};
const split = value => Array.isArray(value) ? value : String(value || '').split(/[\n,;]/).map(s => s.trim()).filter(Boolean);
export function createResultId() {
  if (globalThis.crypto.randomUUID) return globalThis.crypto.randomUUID();
  // randomUUID requires HTTPS, but getRandomValues also works on LAN HTTP.
  const bytes = globalThis.crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 15) | 64; bytes[8] = (bytes[8] & 63) | 128;
  const hex = [...bytes].map(b => b.toString(16).padStart(2, '0')).join('');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}
const scoreLevel = score => score < 30 ? 'Intern' : score < 50 ? 'Fresher' : score < 70 ? 'Junior' : score < 85 ? 'Middle' : 'Senior';
const stringList = value => Array.isArray(value) && value.length <= 12 && value.every(s => typeof s === 'string');
const validAnalysis = data => data && typeof data.summary === 'string' && stringList(data.strengths)
  && stringList(data.improvements) && Array.isArray(data.roadmap) && data.roadmap.length > 0
  && data.roadmap.every(s => typeof s.title === 'string' && typeof s.description === 'string')
  && (data.questionFeedback === undefined || Array.isArray(data.questionFeedback)
    && data.questionFeedback.length <= 20 && data.questionFeedback.every(f => f && typeof f.id === 'string' && typeof f.feedback === 'string'))
  && Array.isArray(data.jobMatches) && data.jobMatches.every(m => Number.isInteger(m.id)
    && Number.isInteger(m.score) && m.score >= 0 && m.score <= 100 && typeof m.reason === 'string');

async function callAI(path, payload, validate) {
  const result = await api.post(`/career-ai/${path}`, payload, { timeout: 95000 });
  if (result?.status !== 'success' || !validate(result.data)) throw new Error('Invalid AI response');
  return result.data;
}

function fallbackReason(error) {
  const body = error.response?.data;
  if (body?.status === 'error' && typeof body.message === 'string') return body.message;
  if (error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT') return 'Gemini phản hồi quá lâu.';
  return 'Gemini chưa khả dụng.';
}

export async function loadMatchingJobs() {
  try {
    const response = await api.get('/jobs/matching');
    if (!Array.isArray(response.data)) throw new Error('Invalid job data');
    const jobs = response.data.filter(j => Number.isInteger(j.id) && j.id > 0 && typeof j.title === 'string').map(j => ({
      id: j.id, title: j.title, company: j.company || '', category: j.category || '', level: j.level || '',
      skills: [...split(j.skills), ...split(j.knowledge), ...split(j.tags)].slice(0, 40), preferredSkills: split(j.preferredSkills).slice(0, 40),
      responsibilities: String(j.responsibilities || '').slice(0, 12000), requirements: String(j.requirements || '').slice(0, 12000), benefits: String(j.benefits || '').slice(0, 12000),
      location: String(j.location || '').slice(0, 500), salary: j.salary || '', workForm: j.workForm || '', jobType: j.jobType || '',
    }));
    return { jobs, available: true };
  } catch { return { jobs: [], available: false }; }
}

export function matchJobs(jobs, specialties, level = 'Intern') {
  const levels = ['Intern', 'Fresher', 'Junior', 'Middle', 'Senior', 'Lead'];
  const rank = levels.indexOf(level);
  return jobs.map(job => {
    const title = normalize(`${job.title} ${job.category}`);
    const content = normalize([job.responsibilities, job.requirements, ...job.skills].join(' '));
    const specialty = specialties.map(key => {
      const s = SPECIALTIES[key];
      const hit = s.keywords.filter(k => containsSkill(title, k));
      const skills = s.skills.filter(k => containsSkill(content, k));
      return { key, hit, skills, score: hit.length ? Math.min(85, 48 + hit.length * 8 + skills.length * 5) : skills.length >= 2 ? 30 + skills.length * 5 : 0 };
    }).sort((a, b) => b.score - a.score)[0];
    if (!specialty?.score) return null;
    const seniority = normalize(`${job.level} ${job.title}`);
    const ranks = levels.map((l, i) => (containsSkill(seniority, l) || l === 'Middle' && containsSkill(seniority, 'mid')) ? i : -1);
    if (seniority.includes('thuc tap')) ranks.push(0);
    if (seniority.includes('truong nhom') || seniority.includes('giam doc') || seniority.includes('quan ly')) ranks.push(5);
    const jobRank = Math.max(...ranks);
    if (jobRank > rank + 1) return null;
    const penalty = jobRank > rank ? (jobRank - rank) * 10 : 0;
    const score = Math.max(0, specialty.score - penalty);
    return score >= 35 ? { id: job.id, score, reason: `Tin thuộc nhóm ${SPECIALTIES[specialty.key].name}${specialty.skills.length ? `, có yêu cầu liên quan ${specialty.skills.join(', ')}` : ''}.${penalty ? ' Cấp bậc tin cao hơn mức tham khảo; cần xem kỹ yêu cầu kinh nghiệm.' : ' Hãy đối chiếu thêm kinh nghiệm và điều kiện làm việc.'}` } : null;
  }).filter(Boolean).sort((a, b) => b.score - a.score).slice(0, 5);
}
function attachJobs(matches, jobs) {
  const seen = new Set();
  return matches.filter(m => !seen.has(m.id) && jobs.some(j => j.id === m.id) && seen.add(m.id)).slice(0, 5).map(m => {
    const { id, title, company, location, salary, level } = jobs.find(j => j.id === m.id);
    return { id, title, company, location, salary, level, score: m.score, reason: m.reason };
  });
}
export function gradeQuiz(questions, answers) {
  const review = questions.map(q => ({ ...q, selectedIndex: answers[q.id] ?? null, correct: answers[q.id] === q.correctIndex }));
  const correct = review.filter(r => r.correct).length;
  const score = Math.round(correct / questions.length * 100);
  const dimensions = DIMENSIONS.map(name => {
    const rows = review.filter(q => q.dimension === name);
    return { name, score: rows.length ? Math.round(rows.filter(q => q.correct).length / rows.length * 100) : 0, total: rows.length };
  });
  return { score, correct, total: questions.length, level: scoreLevel(score), review, dimensions };
}
export function offlineSkillAnalysis(specialty, grade, jobs = []) {
  const info = SPECIALTIES[specialty] || SPECIALTIES.frontend;
  const name = info.name;
  const weak = grade.dimensions.filter(d => d.score < 70);
  const strong = grade.dimensions.filter(d => d.score >= 70);
  return {
    summary: `Bạn trả lời đúng ${grade.correct}/${grade.total} câu (${grade.score}/100 điểm · mức tham khảo ${grade.level}) ở chuyên môn ${name}. Bài đánh giá kiểm tra các mảng ${info.skills.join(', ')} qua ba chiều năng lực để gợi ý trọng tâm học tập tiếp theo.`,
    strengths: strong.map(d => `${d.name} (${d.score}%): Nắm vững các nguyên tắc và bài toán thuộc nhóm này trong ${name}.`),
    improvements: weak.map(d => `Cần củng cố ${d.name.toLowerCase()} (${d.score}% câu đúng) — ưu tiên ôn sâu ${info.skills.slice(0, 4).join(', ')}.`),
    roadmap: [
      { title: 'Giai đoạn 1 · Củng cố nền tảng & lỗ hổng', description: `Xem kỹ giải thích từng câu chưa đúng${weak.length ? `, đặc biệt ở phần ${weak.map(d => d.name.toLowerCase()).join(', ')}` : ' và hệ thống hóa lại các khái niệm cốt lõi'} gắn với ${info.skills.slice(0, 2).join(', ')}.` },
      { title: 'Giai đoạn 2 · Thực hành dự án sát thực tế', description: `Triển khai một bài toán hoặc dự án thực hành về ${name} (${info.description.toLowerCase()}), áp dụng trực tiếp ${info.skills.slice(0, 4).join(', ')} và đo lường kết quả.` },
      { title: 'Giai đoạn 3 · Xử lý tình huống & Hoàn thiện hồ sơ', description: `Luyện tập các tình huống vận hành/sự cố thực tế liên quan ${info.skills.slice(-2).join(', ')}, đưa bằng chứng dự án vào CV và thử sức lại với đề 15–20 câu.` },
    ], jobMatches: matchJobs(jobs, [specialty], grade.level),
  };
}
export async function generateSkillQuiz(specialty, count, source) {
  const minPerDim = Math.min(3, Math.floor(count / 3));
  if (source === 'bank') return { questions: getLocalQuiz(specialty, count), source: 'bank' };
  try {
    const data = await callAI('generate-skill-quiz', { specialty, count }, d => Array.isArray(d?.questions) && d.questions.length === count
      && new Set(d.questions.map(q => q.id)).size === count && d.questions.every(q => typeof q.id === 'string' && typeof q.text === 'string'
        && typeof q.explanation === 'string' && Array.isArray(q.options) && q.options.length === 4 && q.options.every(o => typeof o === 'string')
        && Number.isInteger(q.correctIndex) && q.correctIndex >= 0 && q.correctIndex < 4 && DIMENSIONS.includes(q.dimension))
      && DIMENSIONS.every(dim => d.questions.filter(q => q.dimension === dim).length >= minPerDim));
    return { questions: data.questions, source: 'gemini' };
  } catch (error) { return { questions: getLocalQuiz(specialty, count), source: 'fallback', fallbackReason: fallbackReason(error) }; }
}
export async function evaluateSkillQuiz(specialty, questions, answers) {
  const grade = gradeQuiz(questions, answers);
  const pool = await loadMatchingJobs();
  let analysis; let source = 'gemini';
  try { analysis = await callAI('evaluate-skill-quiz', { specialty, count: questions.length, questions, answers, jobs: pool.jobs }, validAnalysis); }
  catch (error) { analysis = { ...offlineSkillAnalysis(specialty, grade, pool.jobs), fallbackReason: fallbackReason(error) }; source = 'fallback'; }
  const feedback = Array.isArray(analysis.questionFeedback) ? analysis.questionFeedback : [];
  return { ...analysis, ...grade, review: grade.review.map(q => ({ ...q, feedback: feedback.find(f => f.id === q.id && typeof f.feedback === 'string')?.feedback || '' })), specialty, source, jobsAvailable: pool.available, jobMatches: attachJobs(analysis.jobMatches, pool.jobs) };
}

const CAREER_CODES = {
  frontend: ['I', 'A', 'R'],
  backend: ['I', 'R', 'C'],
  ai: ['I', 'R'],
  data: ['I', 'C'],
  devops: ['R', 'I', 'C'],
  cybersecurity: ['I', 'C', 'R'],
  seo: ['E', 'A', 'I'],
  performance: ['I', 'E', 'C'],
  brand: ['A', 'E', 'S'],
  uiux: ['A', 'S', 'I'],
  product: ['I', 'S', 'E'],
  accounting: ['C', 'I'],
  fpa: ['I', 'C', 'E'],
  audit: ['C', 'I', 'S'],
  sales: ['E', 'S'],
  ecommerce: ['E', 'C', 'S'],
  supplychain: ['C', 'R', 'E'],
  operations: ['R', 'C', 'S'],
};
export function offlineCareerAnalysis(answers, jobs = []) {
  const raw = Object.fromEntries(Object.keys(RIASEC).map(k => [k, 0]));
  for (const answer of answers) {
    if (raw[answer.code] !== undefined) raw[answer.code] += 3;
    else {
      const text = normalize(answer.text);
      for (const [code, info] of Object.entries(RIASEC)) raw[code] += Math.min(3, info.keywords.filter(k => text.includes(k)).length);
    }
  }
  const max = Math.max(...Object.values(raw), 1);
  const riasec = Object.fromEntries(Object.entries(raw).map(([k, value]) => [k, Math.round(value / max * 100)]));
  const top = Object.keys(raw).filter(k => raw[k] > 0).sort((a, b) => raw[b] - raw[a]);
  const evidence = Object.values(raw).some(v => v > 0);
  const careers = Object.entries(CAREER_CODES).map(([key, codes]) => ({ specialty: key, name: SPECIALTIES[key].name,
    score: evidence ? Math.min(95, Math.round(codes.reduce((sum, c) => sum + riasec[c], 0) / codes.length * .8 + 10)) : 0,
    reason: `Hướng này thường cần ${codes.map(c => RIASEC[c].name.toLowerCase()).join(' và ')}. Hãy thử một dự án nhỏ để kiểm chứng sở thích và khả năng thực tế.`,
  })).sort((a, b) => b.score - a.score).slice(0, 3);
  return { riasec, careers,
    summary: evidence ? `Phản hồi của bạn nghiêng về nhóm ${top.slice(0, 3).map(c => `${RIASEC[c].name} (${c})`).join(', ')}. Đây là điểm khởi đầu để khám phá nghề nghiệp qua trải nghiệm thực tế.` : 'Phản hồi tự do chưa đủ tín hiệu để xác định nhóm sở thích. Các hướng dưới đây là lựa chọn để khám phá; bạn có thể làm lại với mô tả cụ thể hơn.',
    strengths: evidence ? top.slice(0, 2).map(c => RIASEC[c].description) : [],
    improvements: ['Sở thích tự báo cáo chưa chứng minh năng lực. Hãy đối chiếu với sản phẩm, kỹ năng và trải nghiệm thực tế.'],
    roadmap: [
      { title: 'Khám phá · Tuần 1', description: 'Đọc yêu cầu của các nghề gợi ý, trao đổi với người đang làm nghề và chọn một hướng muốn thử.' },
      { title: 'Trải nghiệm · Tuần 2–3', description: 'Làm một dự án nhỏ hoặc khóa nhập môn. Ghi lại hoạt động tạo hứng thú và hoạt động khiến bạn khó khăn.' },
      { title: 'Đối chiếu · Tuần 4', description: 'Làm bài đánh giá chuyên môn, nhận phản hồi và cập nhật CV bằng kỹ năng có bằng chứng.' },
    ], jobMatches: evidence ? matchJobs(jobs, careers.filter(c => c.score >= 35).map(c => c.specialty)) : [],
  };
}
export async function careerOrientationChat(answers) {
  const question = CAREER_QUESTIONS[answers.length];
  if (question) {
    try {
      const data = await callAI('career-chat', { answers, nextQuestion: { text: question.text, quickReplies: question.options.map(o => o.text) } }, d => typeof d?.message === 'string' && d.message.trim());
      return { message: data.message, source: 'gemini' };
    } catch (error) { return { message: question.text, source: 'fallback', fallbackReason: fallbackReason(error) }; }
  }
  const pool = await loadMatchingJobs();
  let analysis; let source = 'gemini';
  try {
    analysis = await callAI('career-chat', { answers, jobs: pool.jobs }, d => validAnalysis(d)
      && Object.keys(RIASEC).every(k => Number.isInteger(d.riasec?.[k]) && d.riasec[k] >= 0 && d.riasec[k] <= 100)
      && Array.isArray(d.careers) && d.careers.length >= 3 && d.careers.length <= 5
      && d.careers.every(c => SPECIALTIES[c.specialty] && typeof c.name === 'string' && typeof c.reason === 'string' && Number.isInteger(c.score) && c.score >= 0 && c.score <= 100));
  } catch (error) { analysis = { ...offlineCareerAnalysis(answers, pool.jobs), fallbackReason: fallbackReason(error) }; source = 'fallback'; }
  const holland = Object.keys(RIASEC).filter(k => analysis.riasec[k] > 0).sort((a, b) => analysis.riasec[b] - analysis.riasec[a]).slice(0, 3).join('');
  return { ...analysis, holland: Object.values(analysis.riasec).some(v => v > 0) ? holland : '—', source, jobsAvailable: pool.available, jobMatches: attachJobs(analysis.jobMatches, pool.jobs) };
}
export const getCareerHistory = kind => api.get('/career-results', { params: { kind } });
export const saveCareerResult = (id, kind, title, report) => api.put(`/career-results/${id}`, { id, kind, title, report });
