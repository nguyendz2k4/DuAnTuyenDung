using System.Net;
using System.Security.Claims;
using System.Text;
using System.Text.Json;
using DoAnTotNghiep.Common;
using DoAnTotNghiep.Features.admin.Applications;
using DoAnTotNghiep.Features.users.Applications;
using DoAnTotNghiep.Models;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Xunit;

namespace DoAnTotNghiep.Tests;

public class ScreeningRunTests
{
    private sealed class Fixture : IDisposable
    {
        private readonly DbContextOptions<AppDbContext> options = new DbContextOptionsBuilder<AppDbContext>()
            .UseInMemoryDatabase(Guid.NewGuid().ToString()).Options;
        private readonly string pdf = Path.GetTempFileName();
        public readonly GeminiStub Provider = new();
        private readonly HttpClient http;
        public AppDbContext Open() => new(options);

        public Fixture(int count, ScreeningRules? rules = null)
        {
            File.WriteAllText(pdf, "%PDF-synthetic fixture");
            http = new HttpClient(Provider) { BaseAddress = new Uri("http://mock.invalid") };
            using var db = Open();
            db.Employers.Add(new Employer { EmployerId = 1, UserId = 10 });
            db.JobPosts.Add(new JobPost { JobId = 1, EmployerId = 1, Title = "Kỹ sư backend", RequiredSkills = "Backend .NET",
                ScreeningRulesJson = ScreeningSnapshot.Write(rules ?? new ScreeningRules()) });
            // Deliberately submit larger IDs first. A tie on each pair exercises the stable ID tiebreaker.
            var start = new DateTime(2026, 1, 1);
            for (int n = 1; n <= count; n++)
                db.Applications.Add(new Application { ApplicationId = n, JobId = 1, AppliedAt = start.AddDays((count - n) / 2),
                    FullName = "Ứng viên " + n, CvId = n, Status = "pending",
                    ScreeningAnswersJson = n <= 37 ? """{"salary":900}""" : n <= 45 ? """{"salary":1100}""" : null });
            db.SaveChanges();
        }

        public ScreeningController Controller(AppDbContext db, int user = 10) => new(db) { ControllerContext = new() {
            HttpContext = new DefaultHttpContext { User = new ClaimsPrincipal(new ClaimsIdentity([
                new Claim("UserId", user.ToString()), new Claim(ClaimTypes.Role, "Employer")], "test")) }
        } };

        public async Task<int> Start(Guid request)
        {
            using var db = Open();
            var result = await Controller(db).Start(1, new(request), default);
            return Data(result).GetProperty("id").GetInt32();
        }

        public async Task Pump()
        {
            var config = new ConfigurationBuilder().AddInMemoryCollection(new Dictionary<string, string?>
                { ["AI_INTERNAL_TOKEN"] = "test" }).Build();
            for (int i = 0; i < 300; i++)
            {
                using var db = Open();
                var processor = new ScreeningProcessor(db, new CvFiles(pdf), new InternalAiClient(http, config));
                if (!await processor.ProcessNext(default)) return;
            }
            Assert.Fail("Worker never reached an idle state.");
        }

        public void Dispose() { http.Dispose(); File.Delete(pdf); }
    }

    private class CvFiles(string pdf) : IApplicationService
    {
        public Task<ServiceResult<CvDownloadFileDTO>> GetCvForDownloadAsync(int id, int userId, bool isAdmin) =>
            Task.FromResult(ServiceResult<CvDownloadFileDTO>.Ok(new CvDownloadFileDTO
                { FileName = $"{id}.pdf", ContentType = "application/pdf", FilePath = pdf }));
        public Task<ServiceResult<object>> ApplyAsync(ApplyJobDTO model, int userId) => throw new NotSupportedException();
        public Task<object> GetMineAsync(int userId, int page, int limit, string? status, string? q) => throw new NotSupportedException();
    }

    private class GeminiStub : HttpMessageHandler
    {
        public int Remaining = 1000;
        public string? ServiceError;
        public int ReviewAttempts;
        public readonly List<int> Reviewed = [];
        public int Extracted;
        protected override async Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken ct)
        {
            Assert.Equal("test", request.Headers.GetValues("X-AI-Internal-Token").Single());
            var parts = Assert.IsType<MultipartFormDataContent>(request.Content)
                .ToDictionary(x => x.Headers.ContentDisposition!.Name!.Trim('"'));
            if (request.RequestUri!.AbsolutePath == "/internal/applications/extract")
            {
                Extracted++;
                return Reply(new { status = "success", data = new { state = "extracted", text = "C# .NET PostgreSQL",
                    experience_needs_verification = false, experience_months = 30 } });
            }
            Assert.Equal("/internal/applications/review", request.RequestUri.AbsolutePath);
            ReviewAttempts++;
            if (ServiceError != null) return Reply(new { status = "error", code = ServiceError, message = "Gemini tạm dừng" }, 503);
            Assert.Contains("backend", await parts["job_context"].ReadAsStringAsync(ct));
            int id = int.Parse(Path.GetFileNameWithoutExtension(parts["file"].Headers.ContentDisposition!.FileName!.Trim('"')));
            if (Remaining == 0) return Reply(new { status = "error", code = "ai_monthly_limit", message = "Hết hạn mức" }, 429);
            Remaining--;
            Reviewed.Add(id);
            var criteria = JsonSerializer.Deserialize<JsonElement>(await parts["criteria"].ReadAsStringAsync(ct));
            return Reply(new { status = "success", data = new { state = "reviewed", criteria = criteria.EnumerateArray()
                .Select(c => new { id = c.GetProperty("id").GetString(), status = "evidence", strength = "equivalent",
                    quote = "xây dựng API bằng ASP.NET Core", rationale = "Framework triển khai API trên .NET." }).ToArray() } });
        }
        private static HttpResponseMessage Reply(object value, int code = 200) => new((HttpStatusCode)code)
            { Content = new StringContent(JsonSerializer.Serialize(value), Encoding.UTF8, "application/json") };
    }

    private static JsonElement Data(IActionResult result) => JsonSerializer.SerializeToElement(
        Assert.IsType<OkObjectResult>(result).Value, ScreeningSnapshot.Json);

    [Theory]
    [InlineData(0)]
    [InlineData(1)]
    [InlineData(50)]
    [InlineData(51)]
    [InlineData(80)]
    public async Task AdmissionsAreOldestFirstAndRetrySafe(int count)
    {
        using var f = new Fixture(count);
        using var db = f.Open();
        var controller = f.Controller(db);
        var request = Guid.NewGuid();
        Assert.IsType<NotFoundResult>(await f.Controller(db, 23).Start(1, new(request), default));
        if (count == 0)
        {
            Assert.IsType<BadRequestObjectResult>(await controller.Start(1, new(request), default));
            Assert.Empty(db.ScreeningRuns);
            return;
        }
        int first = await f.Start(request);
        Assert.Equal(first, await f.Start(request));
        var ids = await db.ScreeningItems.Where(i => i.RunId == first).OrderBy(i => i.ApplicationId)
            .Select(i => i.ApplicationId).ToListAsync();
        var expected = db.Applications.OrderBy(a => a.AppliedAt).ThenBy(a => a.ApplicationId)
            .Take(50).Select(a => a.ApplicationId).ToList();
        Assert.Equal(expected.Order(), ids);
        Assert.Equal(Math.Max(0, count - 50), Data(await controller.Get(1, default)).GetProperty("remaining").GetInt32());
        if (count > 50)
        {
            int next = await f.Start(Guid.NewGuid());
            var second = db.ScreeningItems.Where(i => i.RunId == next).Select(i => i.ApplicationId).ToList();
            Assert.Equal(count - 50, second.Count);
            Assert.Empty(ids.Intersect(second));
        }
        Assert.IsType<NotFoundResult>(await f.Controller(db, 23).Get(1, default));
        Assert.IsType<NotFoundResult>(await f.Controller(db, 23).Resume(1, first, default));
    }

    [Theory]
    [InlineData("ai_configuration_error")]
    [InlineData("ai_not_configured")]
    [InlineData("ai_rate_limited")]
    public async Task ProviderWideErrorsWaitForHumanResume(string error)
    {
        using var f = new Fixture(3);
        var id = await f.Start(Guid.NewGuid());
        f.Provider.ServiceError = error;
        await f.Pump();
        Assert.Equal(1, f.Provider.ReviewAttempts);
        f.Provider.ServiceError = null;
        await f.Pump();
        Assert.Equal(1, f.Provider.ReviewAttempts);
        using (var db = f.Open()) Assert.IsType<OkObjectResult>(await f.Controller(db).Resume(1, id, default));
        await f.Pump();
        Assert.Equal(3, f.Provider.Reviewed.Count);
    }

    [Fact]
    public async Task MixedFiftyKeepHardResultsAcrossQuotaAndOnlyScoreConfirmedCases()
    {
        using var f = new Fixture(50, new ScreeningRules { MaxSalary = 1000 });
        int runId = await f.Start(Guid.NewGuid());
        f.Provider.Remaining = 27;
        await f.Pump();
        using (var db = f.Open())
        {
            var overview = Data(await f.Controller(db).Get(1, default));
            var items = overview.GetProperty("items").EnumerateArray().ToList();
            Assert.Equal(27, items.Count(i => i.GetProperty("state").GetString() == "scored"));
            Assert.Equal(10, items.Count(i => i.GetProperty("state").GetString() == "waiting"));
            Assert.Equal(5, items.Count(i => i.GetProperty("state").GetString() == "verify"));
            Assert.All(items.TakeLast(8), i => Assert.Equal("failed", i.GetProperty("state").GetString()));
            var sample = items[0];
            Assert.Equal(100, sample.GetProperty("score").GetInt32());
            Assert.Equal(3, sample.GetProperty("summary").GetArrayLength());
            Assert.Equal("equivalent", sample.GetProperty("criteria")[0].GetProperty("relation").GetString());
            Assert.Contains(".NET", sample.GetProperty("criteria")[0].GetProperty("note").GetString());
            Assert.Equal(27, f.Provider.Reviewed.Count);
        }
        f.Provider.Remaining = 100;
        await f.Pump();
        Assert.Equal(27, f.Provider.Reviewed.Count);
        using (var db = f.Open())
            Assert.IsType<OkObjectResult>(await f.Controller(db).Resume(1, runId, default));
        await f.Pump();
        Assert.Equal(Enumerable.Range(1, 37), f.Provider.Reviewed.Order());
        using (var db = f.Open())
        {
            var controller = f.Controller(db);
            Assert.IsType<BadRequestObjectResult>(await controller.Verify(1, runId, 46, new([], ""), default));
            Assert.IsType<OkObjectResult>(await controller.Verify(1, runId, 46, new([new("salary", true)], "Đã xác nhận"), default));
            Assert.IsType<OkObjectResult>(await controller.Verify(1, runId, 47, new([new("salary", false)], "Vượt khung"), default));
        }
        await f.Pump();
        Assert.Equal(38, f.Provider.Reviewed.Distinct().Count());
        Assert.Equal(38, f.Provider.Reviewed.Count);
        Assert.Equal(46, f.Provider.Reviewed.Last());
        using var read = f.Open();
        Assert.Equal("failed", read.ScreeningItems.Single(i => i.ApplicationId == 47).State);
        Assert.All(read.Applications, a => Assert.Equal("pending", a.Status));
        Assert.Empty(read.Notifications);
    }

    [Fact]
    public async Task TextExtractionUsesLocalEndpointAndPersistedEvidenceForScoring()
    {
        using var f = new Fixture(1, new ScreeningRules { BooleanQuery = """ "C#" AND ".NET" AND ("SQL Server" OR "PostgreSQL") """, MinYears = 2 });
        await f.Start(Guid.NewGuid());
        await f.Pump();
        using var db = f.Open();
        var item = db.ScreeningItems.Single();
        Assert.Equal("scored", item.State);
        Assert.All(ScreeningSnapshot.Read<List<HardFilterResult>>(item.ChecksJson), c => Assert.Equal("pass", c.Status));
        Assert.Equal(1, f.Provider.Extracted);
        Assert.Single(f.Provider.Reviewed);
    }

    [Fact]
    public async Task UpdatedJobUsesNewVersionAndKeepsPriorScores()
    {
        using var f = new Fixture(1);
        int oldRun = await f.Start(Guid.NewGuid());
        await f.Pump();
        using (var db = f.Open())
        {
            db.JobPosts.Single().RequiredSkills = "Xây dựng API phân tán";
            await db.SaveChangesAsync();
            Assert.Equal(1, Data(await f.Controller(db).Get(1, default)).GetProperty("remaining").GetInt32());
        }
        int updated = await f.Start(Guid.NewGuid());
        Assert.NotEqual(oldRun, updated);
        await f.Pump();
        using var read = f.Open();
        Assert.Equal(2, read.ScreeningItems.Select(i => i.Version).Distinct().Count());
        Assert.Equal(2, read.ScreeningItems.Count(i => i.ApplicationId == 1 && i.Score.HasValue));
    }

    [Fact]
    public void NormalizedWeightedScoreUsesOnlyValidatedStrengths()
    {
        var criteria = new List<ScreeningCriterion> {
            new("skill", "Backend .NET", "required", "required_skill"),
            new("years", "2 năm kinh nghiệm", "required", "experience"),
            new("nice", "RabbitMQ", "preferred", "preferred_skill"),
            new("field", "Dịch vụ tài chính", "required", "industry")
        };
        var snapshot = new ScreeningSnapshot(1, new("", "", ""), criteria, null);
        JsonElement Rows(string firstStatus) => JsonSerializer.SerializeToElement(new[] {
            new { id = "field", status = "not_found", strength = "none", quote = "" },
            new { id = "nice", status = "evidence", strength = "related", quote = "consumer Kafka" },
            new { id = "skill", status = firstStatus, strength = "equivalent", quote = "ASP.NET Core APIs" },
            new { id = "years", status = "evidence", strength = "exact", quote = "2 năm kinh nghiệm" }
        });
        Assert.Equal(73, ScreeningScoring.Evaluate(snapshot, Rows("evidence")).Score);
        Assert.Null(ScreeningScoring.Evaluate(snapshot, Rows("verify")).Score);
        Assert.Throws<InvalidDataException>(() => ScreeningScoring.Evaluate(snapshot, JsonSerializer.SerializeToElement(new int[0])));
    }

    [Fact]
    public async Task ExpiredLeaseWithUncertainProviderCallRequiresExplicitRetry()
    {
        using var f = new Fixture(1);
        int runId = await f.Start(Guid.NewGuid());
        using (var db = f.Open())
        {
            var item = db.ScreeningItems.Include(i => i.Run).Single();
            item.FiltersCompleted = true;
            item.State = "scoring";
            item.Run.LeaseId = Guid.NewGuid();
            item.Run.LeaseUntil = DateTime.UtcNow.AddDays(-1);
            await db.SaveChangesAsync();
        }
        await f.Pump();
        Assert.Empty(f.Provider.Reviewed);
        using (var db = f.Open())
        {
            Assert.Equal("error", db.ScreeningItems.Single().State);
            Assert.IsType<OkObjectResult>(await f.Controller(db).Retry(1, runId, 1, default));
        }
        await f.Pump();
        Assert.Single(f.Provider.Reviewed);
    }

    [Theory]
    [InlineData(true)]
    [InlineData(false)]
    public async Task AiUnavailableRetriesOncePausesRunAndRecoversAllItems(bool useRetryFailed)
    {
        using var f = new Fixture(3);
        int runId = await f.Start(Guid.NewGuid());
        f.Provider.ServiceError = "ai_unavailable";

        await f.Pump();
        int firstItemId;
        using (var db = f.Open())
        {
            var run = await db.ScreeningRuns.Include(r => r.Items).SingleAsync(r => r.Id == runId);
            Assert.False(run.Paused);
            var first = run.Items.OrderBy(i => i.Id).First();
            firstItemId = first.Id;
            Assert.Equal("ready", first.State);
            Assert.Equal(1, first.Attempts);
            Assert.NotNull(first.RetryAt);

            foreach (var item in run.Items)
                item.RetryAt = DateTime.UtcNow.AddSeconds(-1);
            await db.SaveChangesAsync();
        }

        int attemptsAfterFirstWave = f.Provider.ReviewAttempts;
        await f.Pump();
        Assert.Equal(attemptsAfterFirstWave + 1, f.Provider.ReviewAttempts);

        using (var db = f.Open())
        {
            var run = await db.ScreeningRuns.Include(r => r.Items).SingleAsync(r => r.Id == runId);
            Assert.True(run.Paused);
            var failedItem = run.Items.Single(i => i.Id == firstItemId);
            Assert.Equal("error", failedItem.State);
            Assert.Equal(2, failedItem.Attempts);
            Assert.All(run.Items.Where(i => i.Id != firstItemId), i => Assert.Equal("ready", i.State));

            var overview = Data(await f.Controller(db).Get(1, default));
            var states = overview.GetProperty("items").EnumerateArray().Select(i => i.GetProperty("state").GetString()).ToList();
            Assert.Equal(1, states.Count(s => s == "error"));
            Assert.Equal(2, states.Count(s => s == "waiting"));
        }

        f.Provider.ServiceError = null;
        await f.Pump();
        Assert.Empty(f.Provider.Reviewed);

        using (var db = f.Open())
        {
            Assert.IsType<NotFoundResult>(await f.Controller(db, 23).RetryFailed(1, runId, default));
            var controller = f.Controller(db);
            var actionResult = useRetryFailed
                ? await controller.RetryFailed(1, runId, default)
                : await controller.Resume(1, runId, default);
            Assert.IsType<OkObjectResult>(actionResult);
        }

        await f.Pump();
        Assert.Equal([1, 2, 3], f.Provider.Reviewed.Order());
        using (var db = f.Open())
        {
            var run = await db.ScreeningRuns.Include(r => r.Items).SingleAsync(r => r.Id == runId);
            Assert.False(run.Paused);
            Assert.All(run.Items, i => Assert.Equal("scored", i.State));
        }
    }
}
