using DoAnTotNghiep.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace DoAnTotNghiep.Features.admin.Calendar;

[ApiController, Authorize(Roles = "Admin,Employer,Support")]
[Route("api/admin/calendar")]
public class CalendarController : ControllerBase
{
    private readonly AppDbContext _context;
    public CalendarController(AppDbContext context) { _context = context; }

    [HttpGet]
    public async Task<IActionResult> GetEvents()
    {
        int userId = int.Parse(User.FindFirst("UserId")!.Value);
        return Ok(await _context.CalendarEvents.AsNoTracking().Where(e => e.UserId == userId)
            .OrderBy(e => e.Start).Select(e => new { id = e.Id.ToString(), title = e.Title, start = e.Start,
                end = e.End, allDay = true, extendedProps = new { calendar = e.Level } }).ToListAsync());
    }

    [HttpPost]
    public async Task<IActionResult> Create(CalendarEventDTO model)
    {
        if (model.Start == default || model.End <= model.Start) return BadRequest(new { message = "Ngày kết thúc phải sau ngày bắt đầu." });
        var item = new CalendarEvent { UserId = int.Parse(User.FindFirst("UserId")!.Value), Title = model.Title.Trim(),
            Start = model.Start.Date, End = model.End?.Date, Level = model.Level };
        _context.CalendarEvents.Add(item); await _context.SaveChangesAsync();
        return Ok(new { success = true, id = item.Id });
    }

    [HttpPut("{id:int}")]
    public async Task<IActionResult> Update(int id, CalendarEventDTO model)
    {
        int userId = int.Parse(User.FindFirst("UserId")!.Value);
        var item = await _context.CalendarEvents.FirstOrDefaultAsync(e => e.Id == id && e.UserId == userId);
        if (item == null) return NotFound();
        if (model.Start == default || model.End <= model.Start) return BadRequest(new { message = "Ngày kết thúc phải sau ngày bắt đầu." });
        item.Title = model.Title.Trim(); item.Start = model.Start.Date; item.End = model.End?.Date; item.Level = model.Level;
        await _context.SaveChangesAsync(); return Ok(new { success = true });
    }

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id)
    {
        int userId = int.Parse(User.FindFirst("UserId")!.Value);
        int count = await _context.CalendarEvents.Where(e => e.Id == id && e.UserId == userId).ExecuteDeleteAsync();
        return count == 0 ? NotFound() : Ok(new { success = true });
    }
}
