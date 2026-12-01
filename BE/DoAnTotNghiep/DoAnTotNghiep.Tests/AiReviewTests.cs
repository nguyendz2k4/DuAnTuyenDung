using System.Net;
using System.Reflection;
using System.Security.Claims;
using System.Text;
using System.Text.Json;
using DoAnTotNghiep.Common;
using DoAnTotNghiep.Features.admin.Applications;
using DoAnTotNghiep.Features.users.Applications;
using DoAnTotNghiep.Features.users.CareerTools;
using DoAnTotNghiep.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.FileProviders;
using Xunit;
using ApplicationsController = DoAnTotNghiep.Features.admin.Applications.ApplicationsController;

namespace DoAnTotNghiep.Tests;

public class AiReviewTests
{
    private sealed class EnvironmentStub : IWebHostEnvironment
    {
        public string ContentRootPath { get; set; } = "";
        public string ApplicationName { get; set; } = "Tests";
        public string EnvironmentName { get; set; } = "Testing";
        public string WebRootPath { get; set; } = "";
        public IFileProvider WebRootFileProvider { get; set; } = new NullFileProvider();
        public IFileProvider ContentRootFileProvider { get; set; } = new NullFileProvider();
    }

    private sealed class ReviewHandler : HttpMessageHandler
    {
        public JsonElement SentCriteria { get; private set; }
        public int Calls { get; private set; }

        protected override async Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken token)
        {
            Calls++;
            Assert.Equal("/internal/applications/review", request.RequestUri!.AbsolutePath);
            Assert.Equal("test-token", Assert.Single(request.Headers.GetValues("X-AI-Internal-Token")));
            var body = Assert.IsType<MultipartFormDataContent>(request.Content);
            var parts = body.ToDictionary(x => x.Headers.ContentDisposition!.Name!.Trim('"'));
            SentCriteria = JsonSerializer.Deserialize<JsonElement>(await parts["criteria"].ReadAsStringAsync(token));
            Assert.Contains("example.test", await parts["redactions"].ReadAsStringAsync(token));
            Assert.Equal("%PDF-test", await parts["file"].ReadAsStringAsync(token));
            return new HttpResponseMessage(HttpStatusCode.OK)
            {
                Content = new StringContent("""{"status":"success","data":{"state":"reviewed","criteria":[]}}""", Encoding.UTF8, "application/json")
            };
        }
    }

    [Theory]
    [InlineData("job", "j1", "React", "required", 2)]
    [InlineData("custom", "c1", "SQL", "preferred", 1)]
    public async Task ReviewsUseSubmittedFileAndAuthoritativeCriteria(string source, string id,
        string label, string priority, int expectedCount)
    {
        using var db = new AppDbContext(new DbContextOptionsBuilder<AppDbContext>()
            .UseInMemoryDatabase(Guid.NewGuid().ToString()).Options);
        db.Employers.Add(new Employer { EmployerId = 2, UserId = 10 });
        db.JobPosts.Add(new JobPost { JobId = 4, EmployerId = 2, RequiredSkills = "React", PreferredSkills = "react\nGit",
            Education = "Không yêu cầu", Experience = "Không yêu cầu kinh nghiệm" });
        db.JobSeekers.Add(new JobSeeker { SeekerId = 3, UserId = 11 });
        db.Applications.Add(new Application { ApplicationId = 1, JobId = 4, SeekerId = 3, CvId = 5,
            Status = "pending", Email = "test@example.test" });
        db.CvUploads.Add(new CvUpload { CvId = 5, SeekerId = 3, FilePath = "fixture.pdf" });
        await db.SaveChangesAsync();

        var folder = Directory.CreateTempSubdirectory("cv-review-");
        try
        {
            var environment = new EnvironmentStub { ContentRootPath = folder.FullName };
            var applications = new ApplicationService(db, environment);
            var handler = new ReviewHandler();
            using var http = new HttpClient(handler) { BaseAddress = new Uri("http://localhost") };
            var config = new ConfigurationBuilder().AddInMemoryCollection(new Dictionary<string, string?>
                { ["AI_INTERNAL_TOKEN"] = "test-token" }).Build();
            var ai = new InternalAiClient(http, config);
            var request = new ReviewRequest(source, [new CustomCriterion("SQL", "preferred")]);
            ApplicationsController Controller(int userId) => new(db) { ControllerContext = new() {
                HttpContext = new DefaultHttpContext { User = new ClaimsPrincipal(new ClaimsIdentity([
                    new Claim("UserId", userId.ToString()), new Claim(ClaimTypes.Role, "Employer")], "test")) }
            } };
            Assert.IsType<NotFoundResult>(await Controller(99).Review(1, request, applications, ai, default));
            var owner = Controller(10);
            var noFile = Assert.IsType<OkObjectResult>(await owner.Review(1, request, applications, ai, default));
            Assert.Equal("manual", JsonSerializer.SerializeToElement(noFile.Value).GetProperty("data").GetProperty("state").GetString());
            Assert.Equal(0, handler.Calls);
            string path = Path.Combine(folder.FullName, "App_Data", "cvs", "fixture.pdf");
            Directory.CreateDirectory(Path.GetDirectoryName(path)!);
            await File.WriteAllTextAsync(path, "%PDF-test");
            var response = Assert.IsType<ContentResult>(await owner.Review(1, request, applications, ai, default));
            Assert.Equal(200, response.StatusCode);
            Assert.Equal(expectedCount, handler.SentCriteria.GetArrayLength());
            var criterion = handler.SentCriteria[0];
            Assert.Equal(id, criterion.GetProperty("id").GetString());
            Assert.Equal(label, criterion.GetProperty("label").GetString());
            Assert.Equal(priority, criterion.GetProperty("priority").GetString());
            var list = Assert.IsType<OkObjectResult>(await owner.GetApplications());
            var item = JsonSerializer.SerializeToElement(list.Value).GetProperty("data")[0];
            Assert.Equal(4, item.GetProperty("job_id").GetInt32());
            Assert.Equal(2, item.GetProperty("job_criteria").GetArrayLength());
            Assert.Equal("pending", (await db.Applications.SingleAsync()).Status);
            Assert.Empty(db.Notifications);
        }
        finally { folder.Delete(true); }
    }

    [Fact]
    public void PaidActionsRequireTheirRolesAndRejectInvalidRubrics()
    {
        Assert.Equal("JobSeeker,Candidate", typeof(CareerAiController)
            .GetCustomAttribute<AuthorizeAttribute>()!.Roles);
        Assert.Equal("JobSeeker,Candidate", typeof(CvController).GetMethod("Studio")!
            .GetCustomAttribute<AuthorizeAttribute>()!.Roles);
        Assert.Equal("Employer", typeof(ApplicationsController).GetMethod("Review")!
            .GetCustomAttribute<AuthorizeAttribute>()!.Roles);
        Assert.False(ReviewCriterion.ValidCustom([]));
        Assert.False(ReviewCriterion.ValidCustom([new(" SQL", "required"), new("sql", "preferred")]));
        Assert.False(ReviewCriterion.ValidCustom([new("SQL", "unknown")]));
    }

    private sealed class QuotaHandler(string expectedPath) : HttpMessageHandler
    {
        protected override async Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken token)
        {
            Assert.Equal(expectedPath, request.RequestUri!.AbsolutePath);
            Assert.Equal("test-token", request.Headers.GetValues("X-AI-Internal-Token").Single());
            using var payload = JsonDocument.Parse(await request.Content!.ReadAsStringAsync(token));
            Assert.Equal("React", payload.RootElement.GetProperty("text").GetString());
            return new HttpResponseMessage(HttpStatusCode.TooManyRequests)
            {
                Content = new StringContent("""{"status":"error","code":"monthly_quota"}""", Encoding.UTF8, "application/json")
            };
        }
    }

    [Theory]
    [InlineData("generate-skill-quiz")]
    [InlineData("evaluate-skill-quiz")]
    [InlineData("career-chat")]
    public async Task CareerOperationsForwardToInternalService(string operation)
    {
        using var http = new HttpClient(new QuotaHandler($"/internal/career/{operation}")) { BaseAddress = new Uri("http://localhost") };
        var config = new ConfigurationBuilder().AddInMemoryCollection(new Dictionary<string, string?>
            { ["AI_INTERNAL_TOKEN"] = "test-token" }).Build();
        var controller = new CareerAiController(new InternalAiClient(http, config));
        var response = Assert.IsType<ContentResult>(await controller.Post(operation,
            JsonSerializer.SerializeToElement(new { text = "React" }), default));
        Assert.Equal(429, response.StatusCode);
    }

    [Theory]
    [InlineData("analyze")]
    [InlineData("rewrite")]
    [InlineData("draft")]
    public async Task CandidateOperationsForwardQuotaErrorsWithoutSwitchingModels(string operation)
    {
        using var http = new HttpClient(new QuotaHandler($"/internal/cv/{operation}")) { BaseAddress = new Uri("http://localhost") };
        var config = new ConfigurationBuilder().AddInMemoryCollection(new Dictionary<string, string?>
            { ["AI_INTERNAL_TOKEN"] = "test-token" }).Build();
        var controller = new CvController(null!);
        var response = Assert.IsType<ContentResult>(await controller.Studio(operation,
            JsonSerializer.SerializeToElement(new { text = "React" }), new InternalAiClient(http, config), default));
        Assert.Equal(429, response.StatusCode);
        Assert.Contains("monthly_quota", response.Content);
    }
}
