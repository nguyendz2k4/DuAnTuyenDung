using DoAnTotNghiep.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace DoAnTotNghiep.Features.admin.Messages;

[ApiController, Authorize]
[Route("api/messages")]
public class MessagesController : ControllerBase
{
    private readonly AppDbContext _context;
    public MessagesController(AppDbContext context) { _context = context; }

    [HttpGet]
    public async Task<IActionResult> GetMessages(int user1, int user2)
    {
        int userId = int.Parse(User.FindFirst("UserId")!.Value);
        if (user1 != userId && user2 != userId) return Forbid();
        var data = await _context.Messages.AsNoTracking()
            .Where(m => (m.SenderId == user1 && m.ReceiverId == user2) || (m.SenderId == user2 && m.ReceiverId == user1))
            .OrderBy(m => m.MessageId)
            .Select(m => new { message_id = m.MessageId, sender_id = m.SenderId, receiver_id = m.ReceiverId, content = m.Content, created_at = m.CreatedAt }).ToListAsync();
        return Ok(new { success = true, data });
    }

    [HttpPost]
    public async Task<IActionResult> Send(MessageDTO model)
    {
        int userId = int.Parse(User.FindFirst("UserId")!.Value);
        var participants = await (from a in _context.Applications
                                  join s in _context.JobSeekers on a.SeekerId equals s.SeekerId
                                  join j in _context.JobPosts on a.JobId equals j.JobId
                                  join e in _context.Employers on j.EmployerId equals e.EmployerId
                                  where a.ApplicationId == model.ApplicationId
                                  select new { seeker = s.UserId, employer = e.UserId }).FirstOrDefaultAsync();
        if (participants == null) return NotFound();
        bool allowed = (userId == participants.employer && model.ReceiverId == participants.seeker)
            || (userId == participants.seeker && model.ReceiverId == participants.employer)
            || (User.IsInRole("Admin") && model.ReceiverId == participants.seeker);
        if (!allowed) return Forbid();
        if (!await _context.DomainUsers.AnyAsync(u => u.UserId == model.ReceiverId && u.Status == 1))
            return BadRequest(new { message = "Người nhận không còn hoạt động." });
        var message = new Message { SenderId = userId, ReceiverId = model.ReceiverId, Content = model.Content.Trim(), IsRead = 0, CreatedAt = DateTime.Now };
        _context.Messages.Add(message);
        _context.Notifications.Add(new Notification { UserId = model.ReceiverId, Type = "new_message", Title = "Bạn có tin nhắn mới",
            Content = message.Content, RelatedId = model.ApplicationId, IsRead = 0, CreatedAt = DateTime.Now });
        await _context.SaveChangesAsync();
        return Ok(new { success = true, message_id = message.MessageId });
    }
}
