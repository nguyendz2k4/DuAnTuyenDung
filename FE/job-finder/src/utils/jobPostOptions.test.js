import { jobList, jobTags, isJobExpired, jobDate } from './jobPostOptions';

test('lists preserve decimal values, technology names, URLs and old paragraphs', () => {
  expect(jobList('- .NET 8.0\r\n15.5 triệu\r2. https://example.com\n• Node.js')).toEqual(['.NET 8.0','15.5 triệu','https://example.com','Node.js']);
  expect(jobList('Một đoạn cũ. Cùng một ý.')).toHaveLength(1);
});
test('tags deduplicate and keep technology punctuation', () => {
  expect(jobTags('Backend, backend; .NET\nC++')).toEqual(['backend','.NET','C++']);
});
test('deadline is valid through the selected day in Vietnam', () => {
  jest.useFakeTimers().setSystemTime(new Date('2030-12-30T17:01:00Z'));
  expect(isJobExpired('2030-12-30T23:59:00')).toBe(true);
  expect(isJobExpired('2030-12-31T00:00:00')).toBe(false);
  expect(jobDate('2030-12-31T00:00:00')).toBe('31/12/2030');
  expect(isJobExpired(null)).toBe(false);
  jest.useRealTimers();
});
