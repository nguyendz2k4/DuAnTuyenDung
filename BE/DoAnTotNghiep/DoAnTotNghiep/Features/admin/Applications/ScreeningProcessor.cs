using System.Net.Http.Headers;
using System.Text.Json;
using DoAnTotNghiep.Common;
using DoAnTotNghiep.Features.users.Applications;
using DoAnTotNghiep.Models;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace DoAnTotNghiep.Features.admin.Applications;

public sealed class ScreeningProcessor(AppDbContext db, IApplicationService applications, InternalAiClient ai)
{
    // One lease covers one bounded HTTP call. Losing a lease prevents a stale worker from committing.
    public async Task<bool> ProcessNext(CancellationToken ct)
    {
        var now = DateTime.UtcNow;
        var candidate = await db.ScreeningItems.AsNoTracking()
            .Where(i => (i.Run.LeaseUntil == null || i.Run.LeaseUntil < now)
                && (i.RetryAt == null || i.RetryAt <= now)
                && (i.State == "scoring" || (!i.Run.Paused && (i.State == "filtering" || i.State == "ready"))))
            .OrderBy(i => i.State == "filtering" ? 0 : 1).ThenBy(i => i.Id)
            .Select(i => new { i.Id, i.RunId }).FirstOrDefaultAsync(ct);
        if (candidate == null) return false;
        var run = await db.ScreeningRuns.SingleOrDefaultAsync(r => r.Id == candidate.RunId, ct);
        if (run == null || run.LeaseUntil > now) return true;
        var item = await db.ScreeningItems.SingleOrDefaultAsync(i => i.Id == candidate.Id, ct);
        if (item == null || (item.State is ("filtering" or "ready") && run.Paused)) return true;
        var interrupted = item.State == "scoring";
        if (item.State is not ("filtering" or "ready" or "scoring")) return true;
        run.LeaseId = Guid.NewGuid();
        run.LeaseUntil = now.AddMinutes(4);
        if (item.State == "ready") item.State = "scoring";
        try
        {
            await db.SaveChangesAsync(ct);
            if (interrupted)
            {
                item.State = "error";
                item.Message = "Lần gọi Gemini bị gián đoạn trước khi lưu kết quả. HR có thể thử lại hồ sơ.";
            }
            else
            {
                try { await ProcessItem(run, item, ct); }
                catch (ScreeningServiceException error) { HandleFailure(run, item, error); }
                catch (IOException) { Manual(item, "Hãy kiểm tra tệp CV đã nộp."); }
                catch (Exception error) when (error is JsonException or InvalidDataException or InvalidOperationException or KeyNotFoundException)
                {
                    item.State = "error";
                    item.Message = "Dữ liệu đối chiếu chưa đầy đủ. Hãy kiểm tra CV và thử lại.";
                }
            }
            run.LeaseUntil = null;
            run.LeaseId = null;
            await db.SaveChangesAsync(ct);
        }
        catch (DbUpdateConcurrencyException) { /* Another worker or HR advanced the item. Reload on the next iteration. */ }
        return true;
    }

    private async Task ProcessItem(ScreeningRun run, ScreeningItem item, CancellationToken ct)
    {
        var row = await (from app in db.Applications.AsNoTracking()
                         join job in db.JobPosts on app.JobId equals job.JobId
                         join employer in db.Employers on job.EmployerId equals employer.EmployerId
                         where app.ApplicationId == item.ApplicationId && job.JobId == run.JobId
                         select new { app, employer.UserId }).SingleOrDefaultAsync(ct);
        if (row == null) { Manual(item, "Hồ sơ hoặc tin tuyển dụng không còn khả dụng."); return; }
        var snapshot = ScreeningSnapshot.Read<ScreeningSnapshot>(run.SnapshotJson);
        if (item.State == "filtering")
        {
            var rules = ScreeningRules.Parse(snapshot.HardRules);
            var checks = HardFilterEvaluator.Evaluate(rules, row.app.ScreeningAnswersJson, row.app.Location, null);
            if (!checks.Any(c => c.Status == "fail") && checks.Any(c => c.Status == "unknown") &&
                (!string.IsNullOrWhiteSpace(rules.BooleanQuery) || rules.MinYears.HasValue))
            {
                var extracted = await CallDocument(row.app, row.UserId, snapshot, extract: true, ct);
                string? text = extracted is { } data && ScreeningScoring.Field(data, "state") == "extracted"
                    ? ScreeningScoring.Field(data, "text") : null;
                int? months = null;
                if (extracted is { } info && info.TryGetProperty("experience_needs_verification", out var uncertain) &&
                    uncertain.ValueKind == JsonValueKind.False && info.TryGetProperty("experience_months", out var value)
                    && value.ValueKind == JsonValueKind.Number && value.TryGetInt32(out var duration)) months = duration;
                checks = HardFilterEvaluator.Evaluate(rules, row.app.ScreeningAnswersJson, row.app.Location, text, months);
            }
            item.ChecksJson = ScreeningSnapshot.Write(checks);
            item.FiltersCompleted = true;
            item.State = checks.Any(c => c.Status == "fail") ? "failed" :
                checks.Any(c => c.Status == "unknown") ? "verify" : "ready";
            item.Attempts = 0;
            item.RetryAt = null;
            item.Message = null;
            return;
        }

        var reviewed = await CallDocument(row.app, row.UserId, snapshot, extract: false, ct);
        if (reviewed is not { } result || ScreeningScoring.Field(result, "state") == "manual")
        {
            Manual(item, reviewed.HasValue ? ScreeningScoring.Field(reviewed.Value, "message") : "Cần xem CV gốc. Hãy kiểm tra tệp PDF hoặc DOCX.");
            return;
        }
        if (ScreeningScoring.Field(result, "state") != "reviewed") throw new InvalidDataException("Kết quả chưa hoàn tất.");
        var (score, rows, summary) = ScreeningScoring.Evaluate(snapshot, result.GetProperty("criteria"));
        item.Score = score;
        item.CriteriaJson = ScreeningSnapshot.Write(rows);
        item.SummaryJson = ScreeningSnapshot.Write(summary);
        item.State = score.HasValue ? "scored" : "manual";
        item.RetryAt = null;
        item.Message = score.HasValue ? null : "Bằng chứng của một tiêu chí bắt buộc cần được xem lại.";
    }

    private async Task<JsonElement?> CallDocument(Application app, int userId, ScreeningSnapshot snapshot, bool extract, CancellationToken ct)
    {
        if (app.CvId == null) return null;
        var file = (await applications.GetCvForDownloadAsync(app.ApplicationId, userId, false)).Data;
        if (file == null || Path.GetExtension(file.FileName).ToLowerInvariant() is not (".pdf" or ".docx")) return null;
        await using var stream = File.OpenRead(file.FilePath);
        if (stream.Length is <= 0 or > 5 * 1024 * 1024) return null;
        using var body = new MultipartFormDataContent();
        var upload = new StreamContent(stream);
        upload.Headers.ContentType = new MediaTypeHeaderValue(file.ContentType);
        body.Add(upload, "file", file.FileName);
        var redactions = new[] { app.FullName, app.Email, app.Phone, app.Location }.Where(s => !string.IsNullOrWhiteSpace(s));
        body.Add(new StringContent(ScreeningSnapshot.Write(redactions)), "redactions");
        if (!extract)
        {
            body.Add(new StringContent(ScreeningSnapshot.Write(snapshot.Criteria)), "criteria");
            var context = snapshot.Context;
            if (context.Description.Length > 6000) context = context with { Description = context.Description[..6000] };
            body.Add(new StringContent(ScreeningSnapshot.Write(context)), "job_context");
        }
        var response = await ai.PostAsync(extract ? "/internal/applications/extract" : "/internal/applications/review", body, ct);
        var json = response switch
        {
            ContentResult result => JsonSerializer.Deserialize<JsonElement>(result.Content ?? "{}"),
            ObjectResult error => JsonSerializer.SerializeToElement(error.Value),
            _ => throw new InvalidDataException("Phản hồi dịch vụ không hợp lệ.")
        };
        if (ScreeningScoring.Field(json, "status") != "success")
            throw new ScreeningServiceException(ScreeningScoring.Field(json, "code"), ScreeningScoring.Field(json, "message"));
        return json.GetProperty("data");
    }

    private static void HandleFailure(ScreeningRun run, ScreeningItem item, ScreeningServiceException e)
    {
        item.Message = e.Message[..Math.Min(e.Message.Length, 1000)];
        if (item.FiltersCompleted && e.Code is ("ai_monthly_limit" or "ai_rate_limited" or
            "ai_not_configured" or "ai_configuration_error"))
        {
            run.Paused = true;
            item.State = "ready";
        }
        else if (e.Code == "ai_unavailable")
        {
            if (++item.Attempts < 2)
            {
                item.State = item.FiltersCompleted ? "ready" : "filtering";
                item.RetryAt = DateTime.UtcNow.AddSeconds(3);
            }
            else
            {
                item.State = "error";
                item.RetryAt = null;
                run.Paused = true;
            }
        }
        else if (e.Code == "ai_timeout" && ++item.Attempts < 3)
        {
            item.State = item.FiltersCompleted ? "ready" : "filtering";
            item.RetryAt = DateTime.UtcNow.AddSeconds(5 * item.Attempts);
        }
        else
        {
            item.State = "error";
            item.RetryAt = null;
        }
    }

    private static void Manual(ScreeningItem item, string message)
    {
        item.State = "manual";
        item.Message = message[..Math.Min(message.Length, 1000)];
    }

    private sealed class ScreeningServiceException(string code, string message) : Exception(message)
    {
        public string Code { get; } = code;
    }
}

public sealed class ScreeningWorker(IServiceScopeFactory scopes, ILogger<ScreeningWorker> logger) : BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        while (!stoppingToken.IsCancellationRequested)
        {
            try
            {
                using var scope = scopes.CreateScope();
                var processor = scope.ServiceProvider.GetRequiredService<ScreeningProcessor>();
                if (!await processor.ProcessNext(stoppingToken)) await Task.Delay(TimeSpan.FromSeconds(3), stoppingToken);
            }
            catch (OperationCanceledException) when (stoppingToken.IsCancellationRequested) { break; }
            catch (Exception ex)
            {
                logger.LogError(ex, "Không thể xử lý lượt sàng lọc CV.");
                await Task.Delay(TimeSpan.FromSeconds(15), stoppingToken);
            }
        }
    }
}
