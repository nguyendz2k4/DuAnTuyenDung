using DoAnTotNghiep.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace DoAnTotNghiep.Features.admin.Notifications;

[ApiController, Authorize]
[Route("api/notifications")]
public class NotificationsController : ControllerBase
{
    private readonly AppDbContext _context;
    public NotificationsController(AppDbContext context) { _context = context; }

    [HttpGet]
    public async Task<IActionResult> GetNotifications(int limit = 20, int unread_only = 0)
    {
        int userId = int.Parse(User.FindFirst("UserId")!.Value);
        var query = _context.Notifications.AsNoTracking().Where(n => n.UserId == userId);
        int unreadCount = await query.CountAsync(n => n.IsRead != 1);
        if (unread_only == 1) query = query.Where(n => n.IsRead != 1);
        var data = await query.OrderByDescending(n => n.NotificationId).Take(Math.Clamp(limit, 1, 200))
            .Select(n => new { notification_id = n.NotificationId, title = n.Title, content = n.Content,
                type = n.Type, is_read = n.IsRead ?? 0, created_at = n.CreatedAt }).ToListAsync();
        return Ok(new { success = true, data, unread_count = unreadCount });
    }

    [HttpPut("{id:int}/read")]
    public async Task<IActionResult> Read(int id)
    {
        int userId = int.Parse(User.FindFirst("UserId")!.Value);
        var notification = await _context.Notifications.FirstOrDefaultAsync(n => n.NotificationId == id && n.UserId == userId);
        if (notification == null) return NotFound();
        notification.IsRead = 1;
        await _context.SaveChangesAsync();
        return Ok(new { success = true });
    }

    [HttpPut("read-all")]
    public async Task<IActionResult> ReadAll()
    {
        int userId = int.Parse(User.FindFirst("UserId")!.Value);
        await _context.Notifications.Where(n => n.UserId == userId && n.IsRead != 1).ExecuteUpdateAsync(s => s.SetProperty(n => n.IsRead, (short)1));
        return Ok(new { success = true });
    }
}
