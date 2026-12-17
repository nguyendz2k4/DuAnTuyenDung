using DoAnTotNghiep.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace DoAnTotNghiep.Features.admin.Dashboard;

[ApiController, Authorize(Roles = "Admin,Support")]
[Route("api/admin/dashboard")]
public class DashboardController : ControllerBase
{
    private readonly AppDbContext _context;
    public DashboardController(AppDbContext context) { _context = context; }

    [HttpGet("stats")]
    public async Task<IActionResult> Stats() => Ok(new {
        totalUsers = await _context.DomainUsers.CountAsync(u => u.Status == 1),
        totalJobPosts = await _context.JobPosts.CountAsync(),
        totalApplications = await _context.Applications.CountAsync(),
        totalEmployers = await _context.Employers.CountAsync() });

    [HttpGet("monthly-sales")]
    public async Task<IActionResult> MonthlySales(int? year = null)
    {
        int selectedYear = year ?? DateTime.Now.Year;
        if (selectedYear < 1900 || selectedYear > 9998) return BadRequest();
        var start = new DateTime(selectedYear, 1, 1);
        var end = start.AddYears(1);
        var totals = await _context.Transactions.Where(t => t.Status == "completed" && (t.PaidAt ?? t.CreatedAt) >= start && (t.PaidAt ?? t.CreatedAt) < end)
            .GroupBy(t => (t.PaidAt ?? t.CreatedAt)!.Value.Month).Select(g => new { month = g.Key, amount = g.Sum(t => t.Amount ?? 0) }).ToListAsync();
        return Ok(new { year = selectedYear, data = Enumerable.Range(1, 12).Select(month => new { month, amount = totals.FirstOrDefault(t => t.month == month)?.amount ?? 0 }) });
    }

    [HttpGet("recent-applications")]
    public async Task<IActionResult> Recent(int limit = 10)
    {
        var data = await (from a in _context.Applications.AsNoTracking()
                          join j in _context.JobPosts on a.JobId equals j.JobId
                          orderby a.ApplicationId descending
                          select new { application_id = a.ApplicationId, full_name = a.FullName, job_title = j.Title,
                              status = a.Status, applied_at = a.AppliedAt }).Take(Math.Clamp(limit, 1, 100)).ToListAsync();
        return Ok(new { success = true, data });
    }

    [HttpGet("revenue")]
    public async Task<IActionResult> Revenue(string filter = "monthly", int? year = null)
    {
        int selectedYear = year ?? DateTime.Now.Year;
        if (selectedYear < 1900 || selectedYear > 9998 || !new[] { "monthly", "quarterly", "annually" }.Contains(filter)) return BadRequest();
        var start = new DateTime(selectedYear, 1, 1); var end = start.AddYears(1);
        var rows = await _context.Transactions.Where(t => t.Status == "completed" && (t.PaidAt ?? t.CreatedAt) >= start && (t.PaidAt ?? t.CreatedAt) < end)
            .Select(t => new { CreatedAt = t.PaidAt ?? t.CreatedAt, t.Amount }).ToListAsync();
        int count = filter == "monthly" ? 12 : filter == "quarterly" ? 4 : 1;
        int monthsPerGroup = 12 / count;
        var categories = Enumerable.Range(1, count).Select(i => filter == "monthly" ? $"Tháng {i}" : filter == "quarterly" ? $"Quý {i}" : selectedYear.ToString());
        var revenue = Enumerable.Range(1, count).Select(i => rows.Where(t => (t.CreatedAt!.Value.Month - 1) / monthsPerGroup + 1 == i).Sum(t => t.Amount ?? 0));
        return Ok(new { success = true, data = new { categories, revenue } });
    }
}
