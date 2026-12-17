using AutoMapper;
using DoAnTotNghiep.Common;
using DoAnTotNghiep.Features.admin.JobPosts.DTO;
using DoAnTotNghiep.Models;
using Microsoft.EntityFrameworkCore;

namespace DoAnTotNghiep.Features.admin.JobPosts
{
    public class JobPostService : IJobPostService
    {
        private readonly IMapper _mapper;
        private readonly AppDbContext _context;

        public JobPostService(IMapper mapper, AppDbContext context)
        {
            _mapper = mapper;
            _context = context;
        }

        public async Task<JobPostServiceResult> CreateJobPostAsync(
            CreateJobPostsDTO model,
            int userId,
            bool isAdmin = false,
            bool isEmployer = true)
        {
            if (isAdmin || !isEmployer)
            {
                return JobPostServiceResult.Forbidden(
                    "Quản trị viên (Admin) không thể đăng bài tuyển dụng. Chức năng đăng tuyển chỉ dành cho Nhà tuyển dụng.");
            }

            var employer = await _context.Employers.FirstOrDefaultAsync(e => e.UserId == userId);
            if (employer == null)
            {
                return JobPostServiceResult.BadRequest(
                    "Không tìm thấy hồ sơ doanh nghiệp. Vui lòng cập nhật hồ sơ trước khi đăng tin.");
            }

            model.EmployerId = employer.EmployerId;
            if (!model.Deadline.HasValue || model.Deadline.Value.Date < JobPostRules.TodayInVietnam)
            {
                return JobPostServiceResult.BadRequest("Hạn ứng tuyển không được ở trong quá khứ.");
            }

            model.Deadline = model.Deadline.Value.Date;
            if (model.RelatedCategoryIds.Count > 10 || model.RelatedCategoryIds.Any(id => id < 1))
            {
                return JobPostServiceResult.BadRequest("Chọn tối đa 10 nghề nghiệp liên quan hợp lệ.");
            }

            if (!model.CategoryId.HasValue)
            {
                return JobPostServiceResult.BadRequest("Vui lòng chọn loại ngành nghề.");
            }

            var category = await _context.JobCategories.FirstOrDefaultAsync(c => c.CategoryId == model.CategoryId);
            if (category == null)
            {
                return JobPostServiceResult.NotFound("Loại nghành nghề không tồn tại!");
            }

            var categoryIds = model.RelatedCategoryIds.Append(model.CategoryId.Value).Distinct().ToArray();
            if (await _context.JobCategories.CountAsync(c => categoryIds.Contains(c.CategoryId)) != categoryIds.Length)
            {
                return JobPostServiceResult.BadRequest("Danh mục nghề nghiệp liên quan không tồn tại.");
            }

            var structureError = NormalizeStructuredFields(model, category.Name);
            if (structureError != null)
            {
                return JobPostServiceResult.BadRequest(structureError);
            }

            Transaction? transaction = null;
            DateTime now = DateTime.Now;
            var activePaidTransaction = await _context.Transactions
                .Include(t => t.ServicePackage)
                .Where(t =>
                    t.UserId == employer.UserId &&
                    t.Status == "completed" && !t.SubscriptionEnded &&
                    t.Amount > 0 &&
                    t.ServicePackage != null &&
                    t.CreatedAt.HasValue &&
                    (t.ActivatedAt ?? t.CreatedAt).Value.AddDays(t.ServicePackage.DurationDays ?? 0) >= now
                )
                .OrderByDescending(t => t.Amount)
                .FirstOrDefaultAsync();

            var activePaidEmployerPkg = await (from ep in _context.EmployerPackages.AsNoTracking()
                                               join p in _context.ServicePackages.AsNoTracking() on ep.PackageId equals p.PackageId
                                               where ep.EmployerId == employer.EmployerId && ep.Status == "active" && ep.EndDate >= now && p.Price > 0
                                               orderby p.Price descending, ep.CreatedAt descending
                                               select p).FirstOrDefaultAsync();

            bool hasActivePaidPackage = activePaidTransaction != null || activePaidEmployerPkg != null;

            await using var dbTransaction = await _context.Database.BeginTransactionAsync();
            if (!hasActivePaidPackage)
            {
                // Khóa theo nhà tuyển dụng để hai yêu cầu đồng thời không cùng dùng lượt cuối.
                if (_context.Database.IsSqlServer())
                {
                    await _context.Database.ExecuteSqlInterpolatedAsync(
                        $"SELECT employer_id FROM [tuyendung].[employers] WITH (UPDLOCK) WHERE employer_id = {employer.EmployerId}");
                }

                int currentPostCount = await _context.JobPosts.CountAsync(j => j.EmployerId == employer.EmployerId);
                if (currentPostCount >= ServicePackageDefaults.StandardFreePostLimit)
                {
                    return JobPostServiceResult.BadRequest(
                        $"Bạn đã đạt giới hạn {ServicePackageDefaults.StandardFreePostLimit} tin tuyển dụng của gói Standard miễn phí. Vui lòng nâng cấp gói Plus, Pro hoặc Ultra để đăng thêm tin.");
                }
            }

            if (model.IsFeatured)
            {
                if (!hasActivePaidPackage)
                {
                    return JobPostServiceResult.BadRequest(
                        "Bạn chưa có gói dịch vụ trả phí (Plus, Pro, Ultra) nào còn hiệu lực để đăng tin nổi bật. Vui lòng bỏ tích ô Tin nổi bật hoặc nâng cấp gói dịch vụ.");
                }
                transaction = activePaidTransaction;
            }

            string? imageUrl = null;
            if (model.ImageFile != null && model.ImageFile.Length > 0)
            {
                if (model.ImageFile.Length > 5 * 1024 * 1024 ||
                    !new[] { ".jpg", ".jpeg", ".png", ".webp" }.Contains(Path.GetExtension(model.ImageFile.FileName).ToLowerInvariant()))
                {
                    return JobPostServiceResult.BadRequest("Ảnh phải là JPG, PNG hoặc WEBP, tối đa 5 MB.");
                }

                var fileName = Guid.NewGuid().ToString() + Path.GetExtension(model.ImageFile.FileName);
                var uploadPath = Path.Combine("wwwroot", "uploads", "jobs", "imgs");
                Directory.CreateDirectory(uploadPath);
                var filePath = Path.Combine(uploadPath, fileName);
                using (var stream = new FileStream(filePath, FileMode.Create))
                {
                    await model.ImageFile.CopyToAsync(stream);
                }
                imageUrl = $"/uploads/jobs/imgs/{fileName}";
                if (string.IsNullOrWhiteSpace(employer.Logo))
                {
                    employer.Logo = imageUrl;
                }
            }

            var jobPost = _mapper.Map<JobPost>(model);
            jobPost.Images = imageUrl;

            _context.JobPosts.Add(jobPost);
            await _context.SaveChangesAsync();
            _context.JobPostCategories.AddRange(categoryIds.Select(id => new JobPostCategory { JobId = jobPost.JobId, CategoryId = id }));

            if (model.IsFeatured && hasActivePaidPackage)
            {
                var pkgName = (transaction?.ServicePackage?.Name ?? activePaidEmployerPkg?.Name)?.Trim().ToLowerInvariant() ?? "pro";
                int priority = pkgName switch
                {
                    "ultra" => 500,
                    "pro" => 200,
                    "plus" => 100,
                    _ => 100
                };
                var feature = new JobPostFeature
                {
                    JobId = jobPost.JobId,
                    FeatureType = "pro",
                    StartDate = now,
                    EndDate = now.AddDays(ServicePackageDefaults.DefaultDisplayDays),
                    Priority = priority
                };
                _context.JobPostFeatures.Add(feature);
            }

            await _context.SaveChangesAsync();
            await dbTransaction.CommitAsync();

            bool isFeaturedResult = model.IsFeatured && hasActivePaidPackage;
            return JobPostServiceResult.Ok(new CreateJobPostResponseDTO
            {
                Message = isFeaturedResult
                    ? "Đăng bài tuyển dụng nổi bật (PRO) thành công! Tin tuyển dụng đã được ưu tiên hiển thị công khai."
                    : "Đăng bài tuyển dụng tiêu chuẩn thành công! Tin tuyển dụng đã được hiển thị công khai.",
                Id = jobPost.JobId,
                IsApproved = jobPost.IsApproved,
                Status = jobPost.Status,
                IsFeatured = isFeaturedResult
            });
        }

        public async Task<object> GetEmployersAsync()
        {
            return await _context.Employers.AsNoTracking()
                .OrderBy(e => e.CompanyName)
                .Select(e => new { e.EmployerId, e.CompanyName })
                .ToListAsync();
        }

        public async Task<object> GetPostsAsync(int userId, bool isAdmin)
        {
            var data = await _context.JobPosts.AsNoTracking()
                .Include(j => j.Employer)
                .Include(j => j.Category)
                .Where(j => isAdmin || j.Employer!.UserId == userId)
                .OrderByDescending(j => j.JobId)
                .Select(j => new
                {
                    j.JobId,
                    j.Title,
                    j.Status,
                    j.IsApproved,
                    j.Deadline,
                    j.CreatedAt,
                    j.UpdatedAt,
                    j.Location,
                    j.Province,
                    j.SalaryRange,
                    j.Level,
                    j.Experience,
                    j.Education,
                    j.Quantity,
                    j.WorkForm,
                    j.JobType,
                    j.Description,
                    j.Requirements,
                    j.Benefits,
                    j.RequiredSkills,
                    j.Tags,
                    j.ViewCount,
                    j.EmployerId,
                    companyName = j.Employer != null ? j.Employer.CompanyName : "Đang cập nhật",
                    employerUserId = j.Employer != null ? (int?)j.Employer.UserId : null,
                    categoryName = j.Category != null ? j.Category.Name : null
                })
                .ToListAsync();
            return new { success = true, data };
        }

        public async Task<ServiceResult<object>> RemoveViolatingPostAsync(int id, bool isAdmin, JobPostModerationDTO? model = null)
        {
            if (!isAdmin)
                return ServiceResult<object>.Forbidden("Chỉ Admin mới có quyền gỡ bài tuyển dụng vi phạm.");

            var job = await _context.JobPosts.Include(j => j.Employer).FirstOrDefaultAsync(j => j.JobId == id);
            if (job == null)
                return ServiceResult<object>.NotFound("Không tìm thấy bài tuyển dụng.");

            string reason = !string.IsNullOrWhiteSpace(model?.Reason)
                ? model.Reason.Trim()
                : !string.IsNullOrWhiteSpace(model?.Message)
                    ? model.Message.Trim()
                    : "Bài đăng vi phạm quy định cộng đồng hoặc thông tin tuyển dụng không minh bạch.";

            job.Status = "violated";
            job.IsApproved = 0;
            job.UpdatedAt = DateTime.Now;

            var employer = job.Employer ?? (job.EmployerId.HasValue
                ? await _context.Employers.AsNoTracking().FirstOrDefaultAsync(e => e.EmployerId == job.EmployerId.Value)
                : null);

            if (employer != null)
            {
                _context.Notifications.Add(new Notification
                {
                    UserId = employer.UserId,
                    Type = "job_violation",
                    Title = $"Bài tuyển dụng bị gỡ: {job.Title}"[..Math.Min(255, $"Bài tuyển dụng bị gỡ: {job.Title}".Length)],
                    Content = $"Bài tuyển dụng \"{job.Title}\" đã bị Quản trị viên gỡ khỏi hệ thống do vi phạm quy định. Lý do: {reason}. Vui lòng kiểm tra và tuân thủ quy định đăng tin.",
                    RelatedId = job.JobId,
                    IsRead = 0,
                    CreatedAt = DateTime.Now
                });
            }

            await _context.SaveChangesAsync();
            return ServiceResult<object>.Ok(new
            {
                success = true,
                message = $"Đã gỡ bài tuyển dụng \"{job.Title}\" và gửi thông báo cảnh báo cho Nhà tuyển dụng.",
                status = job.Status,
                isApproved = job.IsApproved
            });
        }

        public async Task<ServiceResult<object>> RemindEmployerAsync(int id, bool isAdmin, JobPostModerationDTO? model = null)
        {
            if (!isAdmin)
                return ServiceResult<object>.Forbidden("Chỉ Admin mới có quyền nhắc nhở Nhà tuyển dụng.");

            var job = await _context.JobPosts.Include(j => j.Employer).FirstOrDefaultAsync(j => j.JobId == id);
            if (job == null)
                return ServiceResult<object>.NotFound("Không tìm thấy bài tuyển dụng.");

            string reason = !string.IsNullOrWhiteSpace(model?.Reason)
                ? model.Reason.Trim()
                : !string.IsNullOrWhiteSpace(model?.Message)
                    ? model.Message.Trim()
                    : "Vui lòng rà soát lại nội dung bài đăng tuyển dụng để đảm bảo tuân thủ quy định của hệ thống.";

            var employer = job.Employer ?? (job.EmployerId.HasValue
                ? await _context.Employers.AsNoTracking().FirstOrDefaultAsync(e => e.EmployerId == job.EmployerId.Value)
                : null);

            if (employer == null)
                return ServiceResult<object>.BadRequest("Không tìm thấy thông tin Nhà tuyển dụng của bài đăng này.");

            _context.Notifications.Add(new Notification
            {
                UserId = employer.UserId,
                Type = "job_warning",
                Title = $"Nhắc nhở từ Admin: {job.Title}"[..Math.Min(255, $"Nhắc nhở từ Admin: {job.Title}".Length)],
                Content = $"Quản trị viên nhắc nhở về bài tuyển dụng \"{job.Title}\": {reason}. Vui lòng kiểm tra và điều chỉnh kịp thời để tránh bị gỡ bài.",
                RelatedId = job.JobId,
                IsRead = 0,
                CreatedAt = DateTime.Now
            });

            await _context.SaveChangesAsync();
            return ServiceResult<object>.Ok(new
            {
                success = true,
                message = $"Đã gửi thông báo nhắc nhở tới Nhà tuyển dụng ({employer.CompanyName ?? "Doanh nghiệp"})."
            });
        }

        public async Task<ServiceResult<object>> RestoreOrApproveAsync(int id, bool isAdmin)
        {
            if (!isAdmin)
                return ServiceResult<object>.Forbidden("Chỉ Admin mới có quyền khôi phục bài tuyển dụng.");

            var job = await _context.JobPosts.Include(j => j.Employer).FirstOrDefaultAsync(j => j.JobId == id);
            if (job == null)
                return ServiceResult<object>.NotFound("Không tìm thấy bài tuyển dụng.");

            if (job.Deadline.HasValue && job.Deadline.Value.Date < JobPostRules.TodayInVietnam)
                return ServiceResult<object>.BadRequest("Tin đã hết hạn.");

            job.IsApproved = 1;
            job.Status = "active";
            job.UpdatedAt = DateTime.Now;

            var employer = job.Employer ?? (job.EmployerId.HasValue
                ? await _context.Employers.AsNoTracking().FirstOrDefaultAsync(e => e.EmployerId == job.EmployerId.Value)
                : null);

            if (employer != null)
            {
                _context.Notifications.Add(new Notification
                {
                    UserId = employer.UserId,
                    Type = "job_restored",
                    Title = $"Bài tuyển dụng đã hiển thị lại: {job.Title}"[..Math.Min(255, $"Bài tuyển dụng đã hiển thị lại: {job.Title}".Length)],
                    Content = $"Bài tuyển dụng \"{job.Title}\" đã được Quản trị viên khôi phục và hiển thị công khai trở lại.",
                    RelatedId = job.JobId,
                    IsRead = 0,
                    CreatedAt = DateTime.Now
                });
            }

            await _context.SaveChangesAsync();
            return ServiceResult<object>.Ok(new
            {
                success = true,
                message = $"Đã khôi phục hiển thị bài tuyển dụng \"{job.Title}\".",
                status = job.Status,
                isApproved = job.IsApproved
            });
        }

        private static string? NormalizeStructuredFields(CreateJobPostsDTO model, string? categoryName)
        {
            model.Province = JobPostRules.ResolveProvince(model.Province, model.Location);
            if (model.Province == null)
                return "Vui lòng chọn khu vực làm việc hợp lệ (Hà Nội, Hồ Chí Minh, Đà Nẵng...).";

            string? error;
            model.Description = JobPostRules.NormalizeList(model.Description, "Mô tả công việc", out error);
            if (error != null) return error;
            if (model.Description == null) return "Mô tả công việc cần ít nhất 1 ý.";

            model.Requirements = JobPostRules.NormalizeList(model.Requirements, "Yêu cầu ứng viên", out error);
            if (error != null) return error;
            if (model.Requirements == null) return "Yêu cầu ứng viên cần ít nhất 1 ý.";

            model.Location = JobPostRules.NormalizeList(model.Location, "Địa điểm làm việc", out error);
            if (error != null) return error;
            if (model.Location == null || model.Location.Length > 1000) return "Địa điểm làm việc không hợp lệ (tối đa 1000 ký tự).";

            var optionalLists = new (string? Value, string Label, Action<string?> Set)[]
            {
                (model.Benefits, "Quyền lợi", v => model.Benefits = v),
                (model.ExtraBenefits, "Quyền lợi bổ sung", v => model.ExtraBenefits = v),
                (model.RequiredKnowledge, "Kiến thức cần có", v => model.RequiredKnowledge = v),
                (model.RequiredSkills, "Kỹ năng cần có", v => model.RequiredSkills = v),
                (model.PreferredSkills, "Kỹ năng nên có", v => model.PreferredSkills = v),
                (model.WorkingTime, "Thời gian làm việc", v => model.WorkingTime = v),
            };
            foreach (var (value, label, set) in optionalLists)
            {
                set(JobPostRules.NormalizeList(value, label, out error));
                if (error != null) return error;
            }
            if (model.RequiredSkills == null) return "Kỹ năng cần có cần ít nhất 1 ý.";

            model.Tags = JobPostRules.NormalizeTags(model.Tags, out error) ?? categoryName?.Trim();
            if (error != null) return error;

            model.Title = model.Title?.Trim();
            model.SalaryRange = model.SalaryRange?.Trim();
            return null;
        }
    }
}
