using System.Text.Json;
using DoAnTotNghiep.Common;
using DoAnTotNghiep.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace DoAnTotNghiep.Features.admin.Applications;

[ApiController, Authorize(Roles = "Employer,Admin")]
[Route("api/admin/jobs/{jobId:int}/screening-rules")]
public sealed class ScreeningRulesController(AppDbContext db) : ControllerBase
{
    private IQueryable<JobPost> Owned(int jobId)
    {
        var admin = User.IsInRole("Admin");
        int.TryParse(User.FindFirst("UserId")?.Value, out var userId);
        return db.JobPosts.Where(j => j.JobId == jobId && (admin || j.Employer!.UserId == userId));
    }

    [HttpGet]
    public async Task<IActionResult> Get(int jobId, CancellationToken ct)
    {
        var job = await Owned(jobId).AsNoTracking().SingleOrDefaultAsync(ct);
        return job == null ? NotFound() : Ok(ScreeningRules.Parse(job.ScreeningRulesJson));
    }

    [HttpPut, RequestSizeLimit(64 * 1024)]
    public async Task<IActionResult> Save(int jobId, ScreeningRules rules, CancellationToken ct)
    {
        var job = await Owned(jobId).SingleOrDefaultAsync(ct);
        if (job == null) return NotFound();
        if (rules.Validate() is string error) return BadRequest(new { message = error });
        job.ScreeningRulesJson = JsonSerializer.Serialize(rules, ScreeningRules.Json);
        await db.SaveChangesAsync(ct);
        return Ok(rules);
    }

    [AllowAnonymous, HttpGet("/api/jobs/{jobId:int}/screening-questions")]
    public async Task<IActionResult> Questions(int jobId, CancellationToken ct)
    {
        var today = JobPostRules.TodayInVietnam;
        var job = await db.JobPosts.AsNoTracking().Where(j => j.JobId == jobId && j.IsApproved == 1 &&
            j.Status == "active" && (j.Deadline == null || j.Deadline >= today))
            .Select(j => new { j.ScreeningRulesJson }).SingleOrDefaultAsync(ct);
        if (job == null) return NotFound();
        var rules = ScreeningRules.Parse(job.ScreeningRulesJson);
        return Ok(new { questions = rules.Questions.Select(q => new { q.Key, q.Label }),
            askSalary = rules.MaxSalary.HasValue, askExperience = rules.MinYears.HasValue });
    }
}
