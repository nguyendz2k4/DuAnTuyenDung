using DoAnTotNghiep.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace DoAnTotNghiep.Features.users.Feedback;

[ApiController, Authorize]
[Route("api/feedback")]
public class FeedbackController : ControllerBase
{
    private readonly AppDbContext _context;
    public FeedbackController(AppDbContext context) { _context = context; }

    [HttpPost]
    public async Task<IActionResult> Send(FeedbackDTO model)
    {
        int userId = int.Parse(User.FindFirst("UserId")!.Value);
        var seeker = await _context.JobSeekers.FirstOrDefaultAsync(s => s.UserId == userId);
        var levels = new[] { "bad", "poor", "normal", "good", "excellent" };
        _context.SeekerFeedbacks.Add(new SeekerFeedback { SenderUserId = userId, SeekerId = seeker?.SeekerId,
            Comment = $"[{model.Topic}] {model.Feedback}", Rating = string.IsNullOrEmpty(model.Satisfaction) ? null : (short)(Array.IndexOf(levels, model.Satisfaction) + 1), CreatedAt = DateTime.Now });
        await _context.SaveChangesAsync();
        return Ok(new { success = true });
    }
}
