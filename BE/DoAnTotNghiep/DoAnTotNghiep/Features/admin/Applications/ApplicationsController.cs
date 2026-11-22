using System.Net.Http.Headers;
using System.Text.Json;
using DoAnTotNghiep.Common;
using DoAnTotNghiep.Features.users.Applications;
using DoAnTotNghiep.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace DoAnTotNghiep.Features.admin.Applications;

[ApiController, Authorize(Roles = "Admin,Employer")]
[Route("api/admin/applications")]
public class ApplicationsController : ControllerBase
{
    private readonly AppDbContext _context;
    public ApplicationsController(AppDbContext context) { _context = context; }

    [HttpGet]
    public async Task<IActionResult> GetApplications()
    {
        int userId = int.Parse(User.FindFirst("UserId")!.Value);
        bool admin = User.IsInRole("Admin");
        var data = await (from a in _context.Applications.AsNoTracking()
                          join j in _context.JobPosts on a.JobId equals j.JobId
                          join e in _context.Employers on j.EmployerId equals e.EmployerId
                          join s in _context.JobSeekers on a.SeekerId equals s.SeekerId
                          where admin || e.UserId == userId
                          orderby a.ApplicationId descending
                          select new { application_id = a.ApplicationId, full_name = a.FullName, email = a.Email,
                              phone = a.Phone, location = a.Location, job_id = j.JobId, job_title = j.Title,
                              job_criteria = ReviewCriterion.ForJob(j), status = a.Status,
                              applied_at = a.AppliedAt, cover_letter = a.CoverLetter, seeker_id = s.SeekerId,
                              seeker_user_id = s.UserId, cv_path = a.CvId == null ? null : "/api/applications/" + a.ApplicationId + "/cv" }).ToListAsync();
        return Ok(new { success = true, data });
    }

    [HttpPost("{id:int}/ai-review"), Authorize(Roles = "Employer")]
    [RequestSizeLimit(64 * 1024)]
    [ResponseCache(NoStore = true, Location = ResponseCacheLocation.None)]
    public async Task<IActionResult> Review(int id, ReviewRequest request,
        [FromServices] IApplicationService applications, [FromServices] InternalAiClient ai,
        CancellationToken cancellationToken)
    {
        if (!int.TryParse(User.FindFirst("UserId")?.Value, out var userId)) return Unauthorized();
        var row = await (from application in _context.Applications.AsNoTracking()
                         join job in _context.JobPosts on application.JobId equals job.JobId
                         join employer in _context.Employers on job.EmployerId equals employer.EmployerId
                         where application.ApplicationId == id && employer.UserId == userId
                         select new { application, job }).SingleOrDefaultAsync(cancellationToken);
        if (row == null) return NotFound();

        List<ReviewCriterion> criteria;
        if (request.Source == "job")
            criteria = ReviewCriterion.ForJob(row.job);
        else if (request.Source == "custom" && ReviewCriterion.ValidCustom(request.Criteria))
            criteria = request.Criteria!.Select((c, i) => new ReviewCriterion($"c{i + 1}", c.Label.Trim(), c.Priority)).ToList();
        else
            return InvalidCriteria("Hãy chọn nguồn tiêu chí hợp lệ. Mỗi tiêu chí riêng cần có nội dung và mức ưu tiên.");
        if (criteria.Count == 0 || criteria.Count > 4 * JobPostRules.MaxListItems + 3 ||
            criteria.Any(c => c.Label.Length > JobPostRules.MaxItemLength))
            return InvalidCriteria("Hãy dùng bộ tiêu chí riêng gồm 1–20 yêu cầu, mỗi yêu cầu tối đa 500 ký tự.");

        if (row.application.CvId == null) return ManualReview();
        var file = await applications.GetCvForDownloadAsync(id, userId, false);
        if (file.Status == ServiceResultStatus.Forbidden) return Forbid();
        if (file.Data is null || Path.GetExtension(file.Data.FileName).ToLowerInvariant() is not (".pdf" or ".docx"))
            return ManualReview();
        try
        {
            await using var stream = System.IO.File.OpenRead(file.Data.FilePath);
            if (stream.Length is 0 or > 5 * 1024 * 1024) return ManualReview();
            using var body = new MultipartFormDataContent();
            var upload = new StreamContent(stream);
            upload.Headers.ContentType = new MediaTypeHeaderValue(file.Data.ContentType);
            body.Add(upload, "file", file.Data.FileName);
            body.Add(new StringContent(JsonSerializer.Serialize(criteria, InternalAiClient.Json)), "criteria");
            var redactions = new[] { row.application.FullName, row.application.Phone, row.application.Email, row.application.Location }
                .Where(value => !string.IsNullOrWhiteSpace(value));
            body.Add(new StringContent(JsonSerializer.Serialize(redactions)), "redactions");
            return await ai.PostAsync("/internal/applications/review", body, cancellationToken);
        }
        catch (IOException)
        {
            return ManualReview();
        }
    }

    private BadRequestObjectResult InvalidCriteria(string message) =>
        BadRequest(new { status = "error", code = "invalid_criteria", message });

    private OkObjectResult ManualReview() => Ok(new { status = "success", data = new {
        state = "manual", message = "Cần xem thủ công. Hồ sơ thiếu tệp PDF hoặc DOCX có thể đọc được.",
        criteria = Array.Empty<object>()
    } });

    [HttpPut("{id:int}/status")]
    public async Task<IActionResult> UpdateStatus(int id, ApplicationStatusDTO model)
    {
        int userId = int.Parse(User.FindFirst("UserId")!.Value);
        var application = await _context.Applications.FindAsync(id);
        if (application == null) return NotFound();
        if (!User.IsInRole("Admin") && !await _context.JobPosts.AnyAsync(j => j.JobId == application.JobId && j.Employer!.UserId == userId)) return Forbid();
        if (application.Status == model.Status) return Ok(new { success = true });
        application.Status = model.Status;
        var seeker = await _context.JobSeekers.FindAsync(application.SeekerId);
        if (seeker != null)
            _context.Notifications.Add(new Notification { UserId = seeker.UserId, Type = "application_status",
                Title = "Hồ sơ ứng tuyển được cập nhật", Content = $"Trạng thái hồ sơ: {model.Status}",
                RelatedId = application.ApplicationId, CreatedAt = DateTime.Now, IsRead = 0 });
        await _context.SaveChangesAsync();
        return Ok(new { success = true });
    }
}
