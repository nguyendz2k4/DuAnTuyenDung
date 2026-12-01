import api from './api';
import { CAREER_QUESTIONS, DIMENSIONS, getLocalQuiz, QUESTION_BANK, SPECIALTIES } from './careerQuizData';
import { careerOrientationChat, evaluateSkillQuiz, generateSkillQuiz, gradeQuiz, matchJobs, offlineCareerAnalysis } from './careerAiService';
jest.mock('./api', () => ({ get: jest.fn(), put: jest.fn(), post: jest.fn() }));
beforeEach(() => { jest.clearAllMocks(); api.post.mockRejectedValue(new Error('offline')); api.get.mockResolvedValue({ data: [] }); });

test.each(Object.keys(SPECIALTIES))('bank %s contains twenty valid and unique questions, with balanced sampling up to 20', key => {
  const bank = QUESTION_BANK[key];
  expect(bank).toHaveLength(20); expect(new Set(bank.map(q => q.text)).size).toBe(20);
  bank.forEach(q => { expect(q.options).toHaveLength(4); expect(q.correctIndex).toBeGreaterThanOrEqual(0); expect(q.correctIndex).toBeLessThan(4); expect(q.explanation.length).toBeGreaterThan(20); });
  const original = JSON.stringify(bank);
  for (const count of [6, 10, 12, 15, 20]) {
    const quiz = getLocalQuiz(key, count);
    expect(quiz).toHaveLength(count);
    const minExpected = Math.floor(count / 3);
    DIMENSIONS.forEach(d => expect(quiz.filter(q => q.dimension === d).length).toBeGreaterThanOrEqual(minExpected));
  }
  expect(JSON.stringify(bank)).toBe(original);
});
test('unanswered questions count as incorrect; perfect answers and dimension scores are exact', () => {
  const qs = getLocalQuiz('frontend', 10);
  expect(gradeQuiz(qs, {}).score).toBe(0);
  const answers = Object.fromEntries(qs.map(q => [q.id, q.correctIndex]));
  const grade = gradeQuiz(qs, answers); expect(grade.score).toBe(100); expect(grade.correct).toBe(10); grade.dimensions.forEach(d => expect(d.score).toBe(100));
  delete answers[qs[0].id]; expect(gradeQuiz(qs, answers).score).toBe(90);
});
test('AI generation failure and malformed output fall back to the local bank', async () => {
  expect((await generateSkillQuiz('backend', 15, 'ai')).source).toBe('fallback');
  api.post.mockResolvedValue({ status: 'success', data: { questions: [{}] } });
  expect((await generateSkillQuiz('frontend', 10, 'ai')).questions).toHaveLength(10);
});
test('job matcher does not invent jobs or match unrelated roles', () => {
  const jobs = [{ id: 1, title: 'React Frontend Developer', category: 'IT', skills: ['React', 'JavaScript'], requirements: '', responsibilities: '', level: 'Junior' }, { id: 2, title: 'Nhân viên bán hàng', skills: [], requirements: '', responsibilities: '', level: 'Intern' }];
  expect(matchJobs(jobs, ['frontend'], 'Junior').map(j => j.id)).toEqual([1]);
  expect(matchJobs([], ['frontend'])).toEqual([]);
});

test('short UI tags do not match build; senior job titles are excluded for entry-level profiles', () => {
  const job = { id: 1, title: 'Build Engineer', category: '', skills: [], requirements: '', responsibilities: '', level: '' };
  expect(matchJobs([job], ['uiux'], 'Intern')).toEqual([]);
  expect(matchJobs([{ ...job, title: 'Senior Frontend Developer', skills: ['React', 'JavaScript'] }], ['frontend'], 'Intern')).toEqual([]);
});
test('evaluation failure uses real answers and preserves unavailable job state', async () => {
  api.get.mockRejectedValue(new Error('backend offline'));
  const qs = getLocalQuiz('seo', 10); const report = await evaluateSkillQuiz('seo', qs, {});
  expect(report.source).toBe('fallback'); expect(report.score).toBe(0); expect(report.jobsAvailable).toBe(false); expect(report.jobMatches).toEqual([]);
});
test('hallucinated and duplicate IDs are filtered, and full job descriptions are not saved', async () => {
  api.get.mockResolvedValue({ data: [{ id: 1, title: 'Frontend', skills: 'React\nJavaScript', responsibilities: 'Private large content' }] });
  api.post.mockResolvedValue({ status: 'success', data: { summary: 'Review', strengths: [], improvements: [], roadmap: [{ title: 'Learn', description: 'Practice' }], jobMatches: [{ id: 999, score: 99, reason: 'Fake' }, { id: 1, score: 75, reason: 'React' }, { id: 1, score: 70, reason: 'Duplicate' }] } });
  const report = await evaluateSkillQuiz('frontend', getLocalQuiz('frontend', 10), {});
  expect(report.jobMatches).toHaveLength(1); expect(report.jobMatches[0].id).toBe(1); expect(report.jobMatches[0].responsibilities).toBeUndefined(); expect(report.score).toBe(0);
});
test('all twelve questions are evaluated; free text without evidence yields no fabricated preference', async () => {
  const answers = CAREER_QUESTIONS.map(q => ({ questionId: q.id, text: q.options[1].text, code: 'I' }));
  const report = await careerOrientationChat(answers); expect(report.riasec.I).toBe(100); expect(report.holland).toBe('I'); expect(report.strengths).toHaveLength(1); expect(report.careers).toHaveLength(3); expect(report.source).toBe('fallback');
  const unknown = offlineCareerAnalysis([{ text: '...', code: null }]); expect(Object.values(unknown.riasec)).toEqual([0, 0, 0, 0, 0, 0]); expect(unknown.jobMatches).toEqual([]);
});

test('quiz uses the candidate API and reports the cause of fallback', async () => {
  const questions = getLocalQuiz('frontend', 10);
  api.post.mockResolvedValueOnce({ status: 'success', data: { questions } });
  expect(await generateSkillQuiz('frontend', 10, 'ai')).toEqual({ source: 'gemini', questions });
  expect(api.post).toHaveBeenCalledWith('/career-ai/generate-skill-quiz', { specialty: 'frontend', count: 10 }, { timeout: 95000 });
  api.post.mockRejectedValueOnce({ code: 'ECONNABORTED' });
  const quiz = await generateSkillQuiz('frontend', 10, 'ai');
  expect(quiz.source).toBe('fallback'); expect(quiz.questions).toHaveLength(10);
  expect(quiz.fallbackReason).toMatch(/quá lâu/);
  api.post.mockRejectedValueOnce({ response: { data: { status: 'error', message: 'Đã hết hạn mức.' } } });
  expect((await careerOrientationChat([])).fallbackReason).toBe('Đã hết hạn mức.');
});
