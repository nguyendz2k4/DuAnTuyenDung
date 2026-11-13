/** Chuyển dữ liệu API sang các field dùng chung của JobCard. */
export const mapJobCardData = (job) => ({
  id: job.jobId,
  title: job.title,
  company: job.companyName,
  logo: job.companyLogo,
  salary: job.salaryRange,
  location: job.location,
  isPro: job.isPro,
  tags: job.tags,
  deadline: job.deadline,
});
