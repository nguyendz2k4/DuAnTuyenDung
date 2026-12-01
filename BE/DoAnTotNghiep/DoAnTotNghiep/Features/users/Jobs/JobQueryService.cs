using System.Globalization;
using System.Text.RegularExpressions;
using AutoMapper;
using DoAnTotNghiep.Common;
using DoAnTotNghiep.Features.users.Jobs.DTO;
using DoAnTotNghiep.Models;
using Microsoft.EntityFrameworkCore;

namespace DoAnTotNghiep.Features.users.Jobs
{
    public class JobQueryService : IJobQueryService
    {
        private readonly AppDbContext _context;
        private readonly IMapper? _mapper;

        public JobQueryService(AppDbContext context, IMapper? mapper = null)
        {
            _context = context;
            _mapper = mapper;
        }

        public async Task<object> GetMatchingJobsAsync()
        {
            var today = JobPostRules.TodayInVietnam;
            var data = await _context.JobPosts.AsNoTracking()
                .Where(j => j.Status == "active" && j.IsApproved == 1 && (j.Deadline == null || j.Deadline >= today))
                .OrderByDescending(j => j.CreatedAt).ThenByDescending(j => j.JobId).Take(200)
                .Select(j => new
                {
                    id = j.JobId,
                    title = j.Title,
                    company = j.Employer == null ? "" : j.Employer.CompanyName,
                    category = j.Category == null ? "" : j.Category.Name,
                    level = j.Level,
                    skills = j.RequiredSkills,
                    preferredSkills = j.PreferredSkills,
                    knowledge = j.RequiredKnowledge,
                    tags = j.Tags,
                    responsibilities = j.Description,
                    requirements = j.Requirements,
                    benefits = j.Benefits,
                    location = j.Province ?? j.Location,
                    salary = j.SalaryRange,
                    workForm = j.WorkForm,
                    jobType = j.JobType
                }).ToListAsync();

            return new { success = true, data };
        }

        public async Task<PagedResult<JobListDto>> GetJobsAsync(
            int page = 1,
            int limit = 12,
            string? location = null,
            string? search = null,
            string? salary = null,
            string? experience = null,
            string? education = null,
            int? categoryId = null)
        {
            if (page < 1) page = 1;
            limit = Math.Clamp(limit, 1, 100);
            page = Math.Min(page, 100000);
            var now = DateTime.Now;
            var today = JobPostRules.TodayInVietnam;

            var query =
                from jp in _context.JobPosts.AsNoTracking()
                join e in _context.Employers.AsNoTracking() on jp.EmployerId equals e.EmployerId into emp
                from e in emp.DefaultIfEmpty()
                join jpf in _context.JobPostFeatures.AsNoTracking().Where(x => x.FeatureType == "pro" && x.EndDate > now)
                    on jp.JobId equals jpf.JobId into feat
                from jpf in feat.DefaultIfEmpty()
                where jp.Status == "active" && jp.IsApproved == 1 && (jp.Deadline == null || jp.Deadline >= today)
                select new { jp, e, jpf };

            if (!string.IsNullOrWhiteSpace(location) && location != "Ngẫu nhiên")
            {
                var loc = location.Trim();

                if (loc == "Miền Bắc")
                {
                    var north = JobPostRules.NorthProvinces;
                    query = query.Where(x => (x.jp.Province != null && north.Contains(x.jp.Province)) || x.jp.Location != null && (
                        x.jp.Location.Contains("Hà Nội") ||
                        x.jp.Location.Contains("Hải Phòng") ||
                        x.jp.Location.Contains("Bắc Ninh") ||
                        x.jp.Location.Contains("Hưng Yên") ||
                        x.jp.Location.Contains("Hải Dương") ||
                        x.jp.Location.Contains("Nghệ An") ||
                        x.jp.Location.Contains("Hà Tĩnh") ||
                        x.jp.Location.Contains("Thanh Hoá") ||
                        x.jp.Location.Contains("Đà Nẵng") ||
                        x.jp.Location.Contains("Vĩnh Phúc")
                    ));
                }
                else if (loc == "Miền Nam")
                {
                    var south = JobPostRules.SouthProvinces;
                    query = query.Where(x => (x.jp.Province != null && south.Contains(x.jp.Province)) || x.jp.Location != null && (
                        x.jp.Location.Contains("Hồ Chí Minh") ||
                        x.jp.Location.Contains("Bình Dương") ||
                        x.jp.Location.Contains("Đồng Nai") ||
                        x.jp.Location.Contains("Cần Thơ") ||
                        x.jp.Location.Contains("Long An") ||
                        x.jp.Location.Contains("Vũng Tàu")
                    ));
                }
                else
                {
                    query = query.Where(x =>
                        (x.jp.Province != null && (x.jp.Province == loc || loc.Contains(x.jp.Province))) ||
                        (x.jp.Location != null && x.jp.Location.Contains(loc)));
                }
            }

            if (!string.IsNullOrWhiteSpace(search))
            {
                query = query.Where(x =>
                    (x.jp.Title != null && x.jp.Title.Contains(search)) ||
                    (x.jp.Description != null && x.jp.Description.Contains(search)) ||
                    (x.jp.Tags != null && x.jp.Tags.Contains(search)) ||
                    (x.e != null && x.e.CompanyName != null && x.e.CompanyName.Contains(search))
                );
            }

            if (!string.IsNullOrWhiteSpace(salary) && salary != "Tất cả")
            {
                if (ParseSalary(salary) is not { } band)
                {
                    query = query.Where(x => x.jp.SalaryRange != null && x.jp.SalaryRange.Contains(salary));
                }
                else
                {
                    var ranges = await query.Select(x => x.jp.SalaryRange).Distinct().ToListAsync();
                    bool above = salary.TrimStart().StartsWith("Trên", StringComparison.OrdinalIgnoreCase);
                    var matching = ranges.Where(value => SalaryMatches(value, band, above)).ToArray();
                    if (matching.Length == 0)
                        return new PagedResult<JobListDto>(new List<JobListDto>(), page, limit, 0);
                    query = query.Where(x => matching.Contains(x.jp.SalaryRange));
                }
            }

            if (!string.IsNullOrWhiteSpace(experience) && experience != "Tất cả")
            {
                switch (experience)
                {
                    case "Chưa có kinh nghiệm":
                        query = query.Where(x => x.jp.Experience == "Không yêu cầu kinh nghiệm" || x.jp.Level != null && (
                            x.jp.Level.Contains("Chưa có kinh nghiệm") ||
                            x.jp.Level.Contains("Fresher") ||
                            x.jp.Level.Contains("Intern")));
                        break;
                    case "1 năm trở xuống":
                        var junior = new[] { "Không yêu cầu kinh nghiệm", "Dưới 1 năm", "1 năm" };
                        query = query.Where(x => (x.jp.Experience != null && junior.Contains(x.jp.Experience)) || x.jp.Level != null && (
                             x.jp.Level.Contains("1 năm") ||
                             x.jp.Level.Contains("Junior")));
                        break;
                    case "1 năm trở lên":
                        var senior = new[] { "1 năm", "2 năm", "3 năm", "4 năm", "5 năm", "Trên 5 năm" };
                        query = query.Where(x => (x.jp.Experience != null && senior.Contains(x.jp.Experience)) || x.jp.Level != null && (
                             x.jp.Level.Contains("Senior") ||
                             x.jp.Level.Contains("Lead") ||
                             x.jp.Level.Contains("Manager")));
                        break;
                }
            }

            if (!string.IsNullOrWhiteSpace(education) && education != "Tất cả")
            {
                query = query.Where(x => x.jp.Education != null && x.jp.Education.Contains(education));
            }

            if (categoryId.HasValue && categoryId.Value > 0)
            {
                query = query.Where(x => x.jp.CategoryId == categoryId.Value || _context.JobPostCategories.Any(link => link.JobId == x.jp.JobId && link.CategoryId == categoryId.Value));
            }

            var totalJobs = await query.CountAsync();

            var jobs = await query
                .OrderByDescending(x => x.jpf != null)
                .ThenByDescending(x => x.jpf != null ? x.jpf.Priority : 0)
                .ThenByDescending(x => x.jp.CreatedAt)
                .Skip((page - 1) * limit)
                .Take(limit)
                .Select(x => new JobListDto
                {
                    JobId = x.jp.JobId,
                    EmployerId = x.jp.EmployerId ?? 0,
                    Title = x.jp.Title,
                    SalaryRange = x.jp.SalaryRange,
                    Location = x.jp.Province ?? x.jp.Location,
                    Tags = x.jp.Tags,
                    Deadline = x.jp.Deadline,
                    CompanyName = x.e != null ? x.e.CompanyName : "Đang cập nhật",
                    CompanyLogo = x.e != null && !string.IsNullOrWhiteSpace(x.e.Logo) ? x.e.Logo : x.jp.Images,
                    IsPro = x.jpf != null
                })
                .ToListAsync();

            return new PagedResult<JobListDto>(jobs, page, limit, totalJobs);
        }

        private static bool SalaryMatches(string? value, (decimal Low, decimal High) band, bool above)
        {
            if (string.IsNullOrWhiteSpace(value)) return false;
            if (ParseSalary(value) is not { } offered) return false;
            var (low, high) = offered;
            var (from, to) = band;
            if (low == high) return (above ? low > from : low >= from) && low <= to;
            return low < to && high > from;
        }

        // Published forms store amounts in millions, including "Từ", "Đến" and older dash variants.
        private static (decimal Low, decimal High)? ParseSalary(string text)
        {
            var match = Regex.Match(text.Trim(),
                @"^(?:(từ|trên|đến|dưới)\s*)?(\d+(?:[.,]\d+)?)\s*(?:[-–—]\s*(\d+(?:[.,]\d+)?))?\s*triệu(?:\s*(?:đồng|vnd))?$",
                RegexOptions.IgnoreCase);
            if (!match.Success || !decimal.TryParse(match.Groups[2].Value.Replace(',', '.'),
                NumberStyles.AllowDecimalPoint, CultureInfo.InvariantCulture, out var first))
                return null;
            if (match.Groups[3].Success && decimal.TryParse(match.Groups[3].Value.Replace(',', '.'),
                NumberStyles.AllowDecimalPoint, CultureInfo.InvariantCulture, out var last))
                return (first, last);
            return match.Groups[1].Value.ToLowerInvariant() switch
            {
                "từ" or "trên" => (first, decimal.MaxValue),
                "đến" or "dưới" => (0, first),
                _ => (first, first)
            };
        }

        public async Task<ServiceResult<JobDto>> GetJobDetailAsync(int id)
        {
            var jobPost = await _context.JobPosts
                .AsNoTracking()
                .Include(j => j.Category)
                .Include(j => j.Employer)
                    .ThenInclude(e => e!.Industry)
                .FirstOrDefaultAsync(j => j.JobId == id && j.IsApproved == 1 && j.Status == "active");

            if (jobPost == null)
            {
                return ServiceResult<JobDto>.NotFound("Không tìm thấy bài tuyển dụng này");
            }

            var jobDto = _mapper!.Map<JobDto>(jobPost);
            if (string.IsNullOrWhiteSpace(jobDto.Logo) && !string.IsNullOrWhiteSpace(jobPost.Images))
            {
                jobDto.Logo = jobPost.Images;
            }
            jobDto.RelatedCategories = await _context.JobCategories.AsNoTracking()
                .Where(c => c.CategoryId == jobPost.CategoryId || _context.JobPostCategories.Any(link => link.JobId == id && link.CategoryId == c.CategoryId))
                .OrderBy(c => c.Name)
                .Select(c => new JobCategoryDto { CategoryId = c.CategoryId, Name = c.Name })
                .ToListAsync();

            return ServiceResult<JobDto>.Ok(jobDto);
        }
    }
}
