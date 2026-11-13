import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AuthProvider } from '../../../context/AuthContext';
import SkillAssessmentPage from '../skillAssessment/SkillAssessmentPage';
import CareerOrientationPage from '../careerOrientation/CareerOrientationPage';
import { CAREER_QUESTIONS, getLocalQuiz } from '../../../services/careerQuizData';
import * as service from '../../../services/careerAiService';
jest.mock('../../../services/careerAiService', () => ({ ...jest.requireActual('../../../services/careerAiService'), generateSkillQuiz: jest.fn(), evaluateSkillQuiz: jest.fn(), careerOrientationChat: jest.fn(), saveCareerResult: jest.fn(), getCareerHistory: jest.fn() }));
function mount(page) { return render(<MemoryRouter><AuthProvider>{page}</AuthProvider></MemoryRouter>); }
beforeEach(() => {
  jest.clearAllMocks(); localStorage.clear();
  service.saveCareerResult.mockResolvedValue({ success: true });
  service.getCareerHistory.mockResolvedValue({ data: [] });
  Object.defineProperty(globalThis, 'crypto', { configurable: true, value: { randomUUID: () => '12345678-1234-1234-1234-123456789012' } });
});
test('candidate can answer, flag, jump and submit incomplete quiz with a recoverable save failure', async () => {
  const questions = getLocalQuiz('frontend', 10);
  service.generateSkillQuiz.mockResolvedValue({ questions, source: 'bank' });
  service.evaluateSkillQuiz.mockImplementation(async (s, qs, answers) => ({ ...service.gradeQuiz(qs, answers), ...service.offlineSkillAnalysis(s, service.gradeQuiz(qs, answers)), specialty: s, source: 'fallback', jobsAvailable: false }));
  service.saveCareerResult.mockRejectedValueOnce(new Error('offline'));
  mount(<SkillAssessmentPage />);
  fireEvent.click(screen.getByRole('button', { name: /Bắt đầu đánh giá/ }));
  await screen.findByRole('timer');
  fireEvent.click(screen.getAllByRole('radio')[questions[0].correctIndex]);
  fireEvent.click(screen.getByRole('button', { name: 'Xem lại', exact: true }));
  fireEvent.click(screen.getByRole('button', { name: 'Câu 3, chưa trả lời', exact: true }));
  expect(screen.getByRole('heading', { name: questions[2].text })).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: /Nộp bài/ }));
  expect(screen.getByRole('dialog')).toHaveTextContent('1/10');
  fireEvent.click(screen.getByRole('button', { name: 'Xác nhận nộp bài' }));
  await screen.findByRole('heading', { name: 'Hiểu năng lực. Chọn bước tiếp theo.' });
  expect(service.evaluateSkillQuiz).toHaveBeenCalledTimes(1);
  await screen.findByText('Chưa lưu được kết quả.');
  fireEvent.click(screen.getByRole('button', { name: /Thử lưu lại/ }));
  await screen.findByText('Đã lưu vào tài khoản');
  expect(service.saveCareerResult).toHaveBeenCalledTimes(2);
});
test('twelve-step coach accepts both quick replies and free text before producing a report', async () => {
  service.careerOrientationChat.mockImplementation(async answers => answers.length < 12 ? { message: CAREER_QUESTIONS[answers.length].text, source: 'fallback' } : { ...service.offlineCareerAnalysis(answers), source: 'fallback', holland: 'IES', jobsAvailable: true });
  mount(<CareerOrientationPage />);
  fireEvent.click(screen.getByRole('button', { name: /Bắt đầu trò chuyện/ }));
  await screen.findByRole('button', { name: 'Phân tích vấn đề', exact: true });
  fireEvent.change(screen.getByLabelText('Câu trả lời của bạn'), { target: { value: 'Tôi thích lập trình và phân tích dữ liệu' } });
  fireEvent.click(screen.getByRole('button', { name: 'Gửi câu trả lời' }));
  for (let i = 1; i < 12; i++) {
    const button = await screen.findByRole('button', { name: CAREER_QUESTIONS[i].options[1].text, exact: true });
    fireEvent.click(button);
  }
  await screen.findByRole('heading', { name: 'Khám phá hướng đi của bạn.' });
  expect(service.careerOrientationChat).toHaveBeenLastCalledWith(expect.arrayContaining([{ questionId: 'career-1', text: 'Tôi thích lập trình và phân tích dữ liệu', code: null }]));
  expect(service.careerOrientationChat.mock.calls.at(-1)[0]).toHaveLength(12);
  await waitFor(() => expect(service.saveCareerResult).toHaveBeenCalledTimes(1));
});

test('deadline submits unanswered quiz exactly once even after a delayed timer tick', async () => {
  jest.useFakeTimers('modern');
  try {
    const questions = getLocalQuiz('frontend', 10);
    service.generateSkillQuiz.mockResolvedValue({ questions, source: 'bank' });
    service.evaluateSkillQuiz.mockImplementation(async (s, qs, answers) => ({ ...service.gradeQuiz(qs, answers), ...service.offlineSkillAnalysis(s, service.gradeQuiz(qs, answers)), specialty: s, source: 'fallback', jobsAvailable: false }));
    mount(<SkillAssessmentPage />);
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: /Bắt đầu đánh giá/ })); });
    expect(screen.getByRole('timer')).toHaveTextContent('15:00');
    await act(async () => { jest.advanceTimersByTime(901000); });
    expect(service.evaluateSkillQuiz).toHaveBeenCalledTimes(1);
    expect(service.evaluateSkillQuiz.mock.calls[0][2]).toEqual({});
    expect(screen.getByRole('heading', { name: 'Hiểu năng lực. Chọn bước tiếp theo.' })).toBeInTheDocument();
  } finally { jest.useRealTimers(); }
});
