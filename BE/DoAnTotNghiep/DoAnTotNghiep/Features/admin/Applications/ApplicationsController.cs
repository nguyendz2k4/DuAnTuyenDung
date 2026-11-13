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
                              phone = a.Phone, location = a.Location, job_title = j.Title, status = a.Status,
                              applied_at = a.AppliedAt, cover_letter = a.CoverLetter, seeker_id = s.SeekerId,
                              seeker_user_id = s.UserId, cv_path = a.CvId == null ? null : "/api/applications/" + a.ApplicationId + "/cv" }).ToListAsync();
        return Ok(new { success = true, data });
    }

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
