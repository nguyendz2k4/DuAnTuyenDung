using System.ComponentModel.DataAnnotations;
using System.Text.Json;
using DoAnTotNghiep.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace DoAnTotNghiep.Features.users.CareerTools;

public class SaveCareerResultRequest
{
    public Guid Id { get; set; }
    [Required, RegularExpression("^(skill|orientation)$")] public string Kind { get; set; } = "";
    [Required, StringLength(150, MinimumLength = 1)] public string Title { get; set; } = "";
    public JsonElement Report { get; set; }
}

[ApiController, Authorize(Roles = "JobSeeker,Candidate")]
[Route("api/career-results")]
public class CareerResultsController(AppDbContext context) : ControllerBase
{
    [HttpGet]
    public async Task<IActionResult> Get([FromQuery] string? kind = null)
    {
        if (!int.TryParse(User.FindFirst("UserId")?.Value, out var userId)) return Unauthorized();
        if (kind != null && kind != "skill" && kind != "orientation") return BadRequest();
        var rows = await context.CareerResults.AsNoTracking()
            .Where(r => r.UserId == userId && (kind == null || r.Kind == kind))
            .OrderByDescending(r => r.CreatedAt).Take(20).ToListAsync();
        return Ok(new { success = true, data = rows.Select(r => new {
            r.Id, r.Kind, r.Title, createdAt = DateTime.SpecifyKind(r.CreatedAt, DateTimeKind.Utc),
            report = JsonSerializer.Deserialize<JsonElement>(r.ReportJson)
        }) });
    }

    [HttpPut("{id:guid}")]
    [RequestSizeLimit(128 * 1024)]
    public async Task<IActionResult> Save(Guid id, SaveCareerResultRequest input)
    {
        if (!int.TryParse(User.FindFirst("UserId")?.Value, out var userId)) return Unauthorized();
        if (id == Guid.Empty || input.Id != id || input.Report.ValueKind != JsonValueKind.Object
            || input.Report.GetRawText().Length > 100000 || string.IsNullOrWhiteSpace(input.Title)) return BadRequest();
        var existing = await context.CareerResults.FindAsync(id);
        if (existing != null) return existing.UserId == userId ? Ok(new { success = true, id }) : NotFound();
        context.CareerResults.Add(new CareerResult {
            Id = id, UserId = userId, Kind = input.Kind, Title = input.Title.Trim(),
            ReportJson = input.Report.GetRawText(), CreatedAt = DateTime.UtcNow
        });
        try { await context.SaveChangesAsync(); }
        catch (DbUpdateException) {
            if (await context.CareerResults.AsNoTracking().AnyAsync(r => r.Id == id && r.UserId == userId))
                return Ok(new { success = true, id });
            throw;
        }
        return Ok(new { success = true, id });
    }
}
