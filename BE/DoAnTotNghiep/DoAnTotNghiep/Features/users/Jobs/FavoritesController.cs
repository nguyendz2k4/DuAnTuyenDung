using DoAnTotNghiep.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace DoAnTotNghiep.Features.users.Jobs;

[ApiController, Authorize(Roles = "JobSeeker")]
[Route("api/favorites")]
public class FavoritesController : ControllerBase
{
    private readonly AppDbContext _context;
    public FavoritesController(AppDbContext context) { _context = context; }

    [HttpGet]
    public async Task<IActionResult> GetFavorites()
    {
        int userId = int.Parse(User.FindFirst("UserId")!.Value);
        var data = await (from f in _context.SavedJobs.AsNoTracking() join j in _context.JobPosts on f.JobId equals j.JobId
                          where f.UserId == userId orderby f.CreatedAt descending
                          select new { jobId = j.JobId, title = j.Title, companyName = j.Employer!.CompanyName,
                              companyLogo = j.Employer != null && !string.IsNullOrWhiteSpace(j.Employer.Logo) ? j.Employer.Logo : j.Images, salaryRange = j.SalaryRange, location = j.Location }).ToListAsync();
        return Ok(new { success = true, data });
    }

    [HttpPut("{jobId:int}")]
    public async Task<IActionResult> Save(int jobId)
    {
        int userId = int.Parse(User.FindFirst("UserId")!.Value);
        if (!await _context.JobPosts.AnyAsync(j => j.JobId == jobId && j.IsApproved == 1)) return NotFound();
        await using var transaction = await _context.Database.BeginTransactionAsync(System.Data.IsolationLevel.Serializable);
        if (!await _context.SavedJobs.AnyAsync(f => f.UserId == userId && f.JobId == jobId))
        {
            _context.SavedJobs.Add(new SavedJob { UserId = userId, JobId = jobId, CreatedAt = DateTime.Now });
            await _context.SaveChangesAsync();
        }
        await transaction.CommitAsync();
        return Ok(new { success = true });
    }

    [HttpDelete("{jobId:int}")]
    public async Task<IActionResult> Remove(int jobId)
    {
        int userId = int.Parse(User.FindFirst("UserId")!.Value);
        await _context.SavedJobs.Where(f => f.UserId == userId && f.JobId == jobId).ExecuteDeleteAsync();
        return Ok(new { success = true });
    }
}
