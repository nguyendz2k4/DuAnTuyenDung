using DoAnTotNghiep.Common;
using DoAnTotNghiep.Features.admin.Applications;
using DoAnTotNghiep.Models;
using Microsoft.EntityFrameworkCore;

namespace DoAnTotNghiep.Features.users.Applications;

public class ApplicationService : IApplicationService
{
    private readonly AppDbContext _context;
    private readonly IWebHostEnvironment _environment;

    public ApplicationService(AppDbContext context, IWebHostEnvironment environment)
    {
        _context = context;
        _environment = environment;
    }

    public async Task<ServiceResult<object>> ApplyAsync(ApplyJobDTO model, int userId)
    {
        await using var transaction = await _context.Database.BeginTransactionAsync(System.Data.IsolationLevel.Serializable);
        var job = await _context.JobPosts.FindAsync(model.JobId);
        if (job == null)
            return ServiceResult<object>.NotFound("Tin tuyển dụng không tồn tại.");

        if (job.Status != "active" || job.IsApproved != 1 || (job.Deadline.HasValue && job.Deadline.Value.Date < JobPostRules.TodayInVietnam))
            return ServiceResult<object>.BadRequest("Tin tuyển dụng đã đóng hoặc chưa được duyệt.");

        string extension = Path.GetExtension(model.CvFile.FileName).ToLowerInvariant();
        if (model.CvFile.Length == 0 || model.CvFile.Length > 5 * 1024 * 1024 ||
            !new[] { ".pdf", ".doc", ".docx" }.Contains(extension))
            return ServiceResult<object>.BadRequest("CV phải là PDF, DOC hoặc DOCX, tối đa 5 MB.");

        var answerError = ScreeningAnswers.Prepare(ScreeningRules.Parse(job.ScreeningRulesJson), model.ScreeningAnswers, out var savedAnswers);
        if (answerError != null) return ServiceResult<object>.BadRequest(answerError);
        var seeker = await _context.JobSeekers.FirstOrDefaultAsync(s => s.UserId == userId);
        if (seeker == null)
        {
            seeker = new JobSeeker { UserId = userId, FullName = model.FullName[..Math.Min(30, model.FullName.Length)] };
            _context.JobSeekers.Add(seeker);
            await _context.SaveChangesAsync();
        }
        if (await _context.Applications.AnyAsync(a => a.SeekerId == seeker.SeekerId && a.JobId == model.JobId))
            return ServiceResult<object>.Conflict("Bạn đã ứng tuyển công việc này rồi.");

        string fileName = Guid.NewGuid() + extension;
        string folder = Path.Combine(_environment.ContentRootPath, "App_Data", "cvs");
        Directory.CreateDirectory(folder);
        string path = Path.Combine(folder, fileName);
        try
        {
            await using (var stream = File.Create(path))
                await model.CvFile.CopyToAsync(stream);
            var cv = new CvUpload { SeekerId = seeker.SeekerId, FilePath = fileName, FileType = extension, UploadedAt = DateTime.Now };
            _context.CvUploads.Add(cv);
            await _context.SaveChangesAsync();
            var application = new Application
            {
                JobId = model.JobId,
                SeekerId = seeker.SeekerId,
                CvId = cv.CvId,
                FullName = model.FullName.Trim(),
                Email = model.Email.Trim(),
                Phone = model.Phone.Trim(),
                Location = model.Location.Trim(),
                CoverLetter = model.CoverLetter,
                ScreeningAnswersJson = savedAnswers,
                Status = "pending",
                AppliedAt = DateTime.Now
            };
            _context.Applications.Add(application);
            await _context.SaveChangesAsync();
            var employer = await _context.Employers.FindAsync(job.EmployerId);
            if (employer != null)
            {
                _context.Notifications.Add(new Notification
                {
                    UserId = employer.UserId,
                    Type = "new_application",
                    Title = "Có hồ sơ ứng tuyển mới",
                    Content = $"{model.FullName} đã ứng tuyển: {job.Title}",
                    RelatedId = application.ApplicationId,
                    IsRead = 0,
                    CreatedAt = DateTime.Now
                });
            }
            await _context.SaveChangesAsync();
            await transaction.CommitAsync();
            return ServiceResult<object>.Ok(new { success = true, application_id = application.ApplicationId });
        }
        catch
        {
            if (File.Exists(path)) File.Delete(path);
            throw;
        }
    }

    public async Task<object> GetMineAsync(int userId, int page = 1, int limit = 10, string? status = null, string? q = null)
    {
        page = Math.Clamp(page, 1, 100000);
        limit = Math.Clamp(limit, 1, 100);
        var query = from a in _context.Applications.AsNoTracking()
                    join s in _context.JobSeekers on a.SeekerId equals s.SeekerId
                    join j in _context.JobPosts on a.JobId equals j.JobId
                    join e in _context.Employers on j.EmployerId equals e.EmployerId
                    where s.UserId == userId
                    select new { a, j, e };
        query = status?.Trim().ToLowerInvariant() switch
        {
            null or "" or "all" => query,
            "approved" or "accepted" => query.Where(x => x.a.Status == "approved" || x.a.Status == "accepted"),
            "pending" => query.Where(x => x.a.Status == "pending" || x.a.Status == null || x.a.Status == ""),
            var filter => query.Where(x => x.a.Status == filter)
        };
        if (!string.IsNullOrWhiteSpace(q))
            query = query.Where(x => x.j.Title!.Contains(q) || x.e.CompanyName!.Contains(q));

        int total = await query.CountAsync();
        var data = await query.OrderByDescending(x => x.a.ApplicationId).Skip((page - 1) * limit).Take(limit)
            .Select(x => new
            {
                application_id = x.a.ApplicationId,
                job_id = x.j.JobId,
                title = x.j.Title,
                company_name = x.e.CompanyName,
                logo = !string.IsNullOrWhiteSpace(x.e.Logo) ? x.e.Logo : x.j.Images,
                location = x.j.Location,
                salary_range = x.j.SalaryRange,
                job_type = x.j.JobType,
                applied_at = x.a.AppliedAt,
                apply_status = x.a.Status,
                employer_user_id = x.e.UserId
            }).ToListAsync();

        return new
        {
            success = true,
            data,
            pagination = new { page, limit, total, totalPages = Math.Max(1, (int)Math.Ceiling(total / (double)limit)) }
        };
    }

    public async Task<ServiceResult<CvDownloadFileDTO>> GetCvForDownloadAsync(int id, int userId, bool isAdmin)
    {
        var application = await _context.Applications.FindAsync(id);
        if (application == null)
            return ServiceResult<CvDownloadFileDTO>.NotFound();

        bool owns = await _context.JobSeekers.AnyAsync(s => s.SeekerId == application.SeekerId && s.UserId == userId);
        bool recruits = await _context.JobPosts.AnyAsync(j => j.JobId == application.JobId && j.Employer!.UserId == userId);
        if (!owns && !recruits && !isAdmin)
            return ServiceResult<CvDownloadFileDTO>.Forbidden("Không có quyền tải CV này.");

        var cv = await _context.CvUploads.FindAsync(application.CvId);
        if (cv?.FilePath == null || (cv.SeekerId.HasValue && cv.SeekerId != application.SeekerId))
            return ServiceResult<CvDownloadFileDTO>.NotFound();

        var path = Path.Combine(_environment.ContentRootPath, "App_Data", "cvs", Path.GetFileName(cv.FilePath));
        if (!File.Exists(path))
            return ServiceResult<CvDownloadFileDTO>.NotFound();

        string contentType = Path.GetExtension(path) switch
        {
            ".pdf" => "application/pdf",
            ".doc" => "application/msword",
            _ => "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
        };

        return ServiceResult<CvDownloadFileDTO>.Ok(new CvDownloadFileDTO
        {
            FilePath = path,
            ContentType = contentType,
            FileName = "CV" + Path.GetExtension(path)
        });
    }
}
