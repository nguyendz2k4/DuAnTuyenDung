using DoAnTotNghiep.Common;
using DoAnTotNghiep.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace DoAnTotNghiep.Features.admin.Applications;

public record StartScreening(Guid RequestId);
public record CheckDecision(string Key, bool Passed);
public record VerifyScreening(List<CheckDecision>? Decisions, string? Note);

[ApiController, Authorize(Roles = "Employer")]
[Route("api/admin/jobs/{jobId:int}/screening")]
[ResponseCache(NoStore = true, Location = ResponseCacheLocation.None)]
public class ScreeningController(AppDbContext db) : ControllerBase
{
    private int UserId => int.TryParse(User.FindFirst("UserId")?.Value, out var id) ? id : 0;
    private IQueryable<JobPost> Jobs => db.JobPosts.Where(j => j.Employer!.UserId == UserId);
    private IQueryable<ScreeningRun> Runs(int jobId) => db.ScreeningRuns
        .Where(r => r.JobId == jobId && r.Job.Employer!.UserId == UserId);
    private IQueryable<Application> Available(int jobId, string version) => db.Applications.Where(a =>
        a.JobId == jobId && !db.ScreeningItems.Any(i => i.ApplicationId == a.ApplicationId && i.Version == version));

    [HttpGet]
    public async Task<IActionResult> Get(int jobId, CancellationToken ct)
    {
        var job = await Jobs.AsNoTracking().Include(j => j.Category).SingleOrDefaultAsync(j => j.JobId == jobId, ct);
        if (job == null) return NotFound();
        var version = ScreeningSnapshot.ForJob(job).Fingerprint();
        var runs = await Runs(jobId).AsNoTracking().OrderByDescending(r => r.Id)
            .Select(r => new { r.Id, r.CreatedAt, r.Version, r.Paused }).ToListAsync(ct);
        var records = await (from item in db.ScreeningItems.AsNoTracking()
            join app in db.Applications on item.ApplicationId equals app.ApplicationId
            where item.Run.JobId == jobId && app.JobId == jobId
            select new { item, app.FullName, app.AppliedAt, app.CvId, item.Run.Paused }).ToListAsync(ct);
        var items = records.Select(x => new
        {
            x.item.RunId, x.item.ApplicationId, x.item.Version, x.FullName, x.AppliedAt,
            cvPath = x.CvId.HasValue ? $"/api/applications/{x.item.ApplicationId}/cv" : null,
            state = x.Paused && x.item.State is ("filtering" or "ready") ? "waiting" : x.item.State,
            x.item.Score, x.item.Message, summary = ScreeningSnapshot.Read<string[]>(x.item.SummaryJson),
            checks = ScreeningSnapshot.Read<List<HardFilterResult>>(x.item.ChecksJson),
            criteria = ScreeningSnapshot.Read<List<ScreeningEvidence>>(x.item.CriteriaJson)
        }).OrderBy(x => x.state == "failed" ? 2 : x.Score.HasValue ? 0 : 1)
          .ThenByDescending(x => x.Score).ThenBy(x => x.AppliedAt).ThenBy(x => x.ApplicationId).ToList();
        return Ok(new { version, remaining = await Available(jobId, version).CountAsync(ct), runs, items });
    }

    [HttpPost("runs")]
    public async Task<IActionResult> Start(int jobId, StartScreening request, CancellationToken ct)
    {
        if (request.RequestId == Guid.Empty) return BadRequest(new { message = "Thiếu mã yêu cầu sàng lọc." });
        // Serialize admissions per job so distinct requests cannot claim the same application.
        await using var tx = db.Database.IsRelational() ? await db.Database.BeginTransactionAsync(ct) : null;
        var jobs = db.Database.IsSqlServer()
            ? db.JobPosts.FromSqlInterpolated($"SELECT * FROM [tuyendung].[job_posts] WITH (UPDLOCK,HOLDLOCK) WHERE [job_id] = {jobId}")
            : db.JobPosts.AsQueryable();
        var job = await jobs.Include(j => j.Category).SingleOrDefaultAsync(
            j => j.JobId == jobId && j.Employer!.UserId == UserId, ct);
        if (job == null) return NotFound();
        var existing = await db.ScreeningRuns.SingleOrDefaultAsync(r => r.JobId == jobId && r.RequestId == request.RequestId, ct);
        if (existing != null) return Ok(new { existing.Id });
        var snapshot = ScreeningSnapshot.ForJob(job);
        if (snapshot.Criteria.Count == 0 || snapshot.Criteria.Count > 4 * JobPostRules.MaxListItems + 4 ||
            snapshot.Criteria.Any(c => c.Label.Length > JobPostRules.MaxItemLength))
            return BadRequest(new { message = "Cần bổ sung hoặc rút gọn tiêu chí tuyển dụng trước khi chấm." });
        var version = snapshot.Fingerprint();
        var candidates = await Available(jobId, version).OrderBy(a => a.AppliedAt).ThenBy(a => a.ApplicationId)
            .Select(a => a.ApplicationId).Take(50).ToListAsync(ct);
        if (candidates.Count == 0) return BadRequest(new { message = "Đã lấy hết hồ sơ cho bộ tiêu chí này." });
        var run = new ScreeningRun
        {
            JobId = jobId, RequestId = request.RequestId, Version = version, CreatedAt = DateTime.UtcNow,
            SnapshotJson = ScreeningSnapshot.Write(snapshot),
            Items = candidates.Select(id => new ScreeningItem { ApplicationId = id, Version = version }).ToList()
        };
        db.ScreeningRuns.Add(run);
        await db.SaveChangesAsync(ct);
        if (tx != null) await tx.CommitAsync(ct);
        return Ok(new { run.Id });
    }

    [HttpPost("runs/{runId:int}/resume")]
    public async Task<IActionResult> Resume(int jobId, int runId, CancellationToken ct)
    {
        var run = await Runs(jobId).Include(r => r.Items).SingleOrDefaultAsync(r => r.Id == runId, ct);
        if (run == null) return NotFound();
        ResetRunForRetry(run);
        return await Save(ct);
    }

    [HttpPost("runs/{runId:int}/retry-failed")]
    public async Task<IActionResult> RetryFailed(int jobId, int runId, CancellationToken ct)
    {
        var run = await Runs(jobId).Include(r => r.Items).SingleOrDefaultAsync(r => r.Id == runId, ct);
        if (run == null) return NotFound();
        ResetRunForRetry(run);
        return await Save(ct);
    }

    private static void ResetRunForRetry(ScreeningRun run)
    {
        run.Paused = false;
        foreach (var item in run.Items)
        {
            if (item.State == "error")
            {
                item.State = item.FiltersCompleted ? "ready" : "filtering";
                item.Message = null;
                item.Attempts = 0;
                item.RetryAt = null;
            }
            else if (item.State is ("filtering" or "ready") && (item.RetryAt != null || item.Attempts > 0))
            {
                item.Message = null;
                item.Attempts = 0;
                item.RetryAt = null;
            }
        }
    }

    [HttpPost("runs/{runId:int}/items/{applicationId:int}/verify")]
    public async Task<IActionResult> Verify(int jobId, int runId, int applicationId, VerifyScreening request, CancellationToken ct)
    {
        var item = await FindItem(jobId, runId, applicationId, ct);
        if (item == null) return NotFound();
        if (item.State != "verify") return Conflict(new { message = "Hồ sơ đã thay đổi trạng thái xác minh." });
        var checks = ScreeningSnapshot.Read<List<HardFilterResult>>(item.ChecksJson);
        var unknown = checks.Where(c => c.Status == "unknown").Select(c => c.Key).Order().ToArray();
        if (request.Note?.Length > 1000 || request.Decisions == null || request.Decisions.Any(d => d == null) ||
            !unknown.SequenceEqual(request.Decisions.Select(d => d.Key).Order()))
            return BadRequest(new { message = "Cần xác minh đầy đủ từng điều kiện còn thiếu." });
        var decisions = request.Decisions.ToDictionary(d => d.Key);
        var updated = checks.Select(c => decisions.TryGetValue(c.Key, out var decision) ? c with {
            Status = decision.Passed ? "pass" : "fail", Reason = decision.Passed ? "HR xác minh đạt." : "HR xác minh không đạt."
        } : c).ToList();
        item.ChecksJson = ScreeningSnapshot.Write(updated);
        item.State = updated.Any(c => c.Status == "fail") ? "failed" : "ready";
        item.VerifiedBy = UserId;
        item.VerifiedAt = DateTime.UtcNow;
        item.VerificationNote = request.Note;
        item.Message = null;
        return await Save(ct);
    }

    [HttpPost("runs/{runId:int}/items/{applicationId:int}/retry")]
    public async Task<IActionResult> Retry(int jobId, int runId, int applicationId, CancellationToken ct)
    {
        var item = await FindItem(jobId, runId, applicationId, ct);
        if (item == null) return NotFound();
        if (item.State is not ("error" or "manual")) return Conflict(new { message = "Hồ sơ hiện không cần thử lại." });
        item.State = item.FiltersCompleted ? "ready" : "filtering";
        item.Message = null;
        item.Attempts = 0;
        item.RetryAt = null;
        return await Save(ct);
    }

    private Task<ScreeningItem?> FindItem(int jobId, int runId, int applicationId, CancellationToken ct) =>
        db.ScreeningItems.Where(i => i.Run.JobId == jobId && i.Run.Job.Employer!.UserId == UserId)
            .SingleOrDefaultAsync(i => i.RunId == runId && i.ApplicationId == applicationId, ct);

    private async Task<IActionResult> Save(CancellationToken ct)
    {
        try { await db.SaveChangesAsync(ct); return Ok(new { success = true }); }
        catch (DbUpdateConcurrencyException) { return Conflict(new { message = "Lượt sàng lọc vừa thay đổi. Hãy tải lại." }); }
    }
}
