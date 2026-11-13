using System.Security.Claims;
using System.Text.Json;
using DoAnTotNghiep.Common;
using DoAnTotNghiep.Features.users.CareerTools;
using DoAnTotNghiep.Features.users.Jobs;
using DoAnTotNghiep.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Xunit;

namespace DoAnTotNghiep.Tests;

public class CareerToolsTests
{
    static AppDbContext Database() => new(new DbContextOptionsBuilder<AppDbContext>()
        .UseInMemoryDatabase(Guid.NewGuid().ToString()).Options);
    static CareerResultsController Controller(AppDbContext db, int? userId) => new(db) {
        ControllerContext = new() { HttpContext = new DefaultHttpContext { User = new ClaimsPrincipal(new ClaimsIdentity(
            userId.HasValue ? new[] { new Claim("UserId", userId.Value.ToString()) } : Array.Empty<Claim>(), "test")) } }
    };

    [Fact]
    public async Task SavedResultsAreIdempotentAndIsolatedByAuthenticatedUser()
    {
        await using var db = Database();
        var id = Guid.NewGuid();
        var input = new SaveCareerResultRequest { Id = id, Kind = "skill", Title = "Frontend", Report = JsonSerializer.SerializeToElement(new { score = 70 }) };
        var owner = Controller(db, 7);
        Assert.IsType<OkObjectResult>(await owner.Save(id, input));
        Assert.IsType<OkObjectResult>(await owner.Save(id, input));
        Assert.Single(await db.CareerResults.ToListAsync());
        Assert.IsType<NotFoundResult>(await Controller(db, 8).Save(id, input));
        var response = Assert.IsType<OkObjectResult>(await Controller(db, 8).Get());
        Assert.Empty(JsonSerializer.SerializeToElement(response.Value).GetProperty("data").EnumerateArray());
        Assert.IsType<UnauthorizedResult>(await Controller(db, null).Get());
        var attribute = Assert.Single(typeof(CareerResultsController).GetCustomAttributes(typeof(AuthorizeAttribute), true).Cast<AuthorizeAttribute>());
        Assert.Equal("JobSeeker,Candidate", attribute.Roles);
    }

    [Fact]
    public async Task RejectsMismatchedIdsNonObjectReportAndOversizedPayload()
    {
        await using var db = Database(); var controller = Controller(db, 7); var id = Guid.NewGuid();
        var input = new SaveCareerResultRequest { Id = Guid.NewGuid(), Kind = "skill", Title = "Test", Report = JsonSerializer.SerializeToElement(new { score = 0 }) };
        Assert.IsType<BadRequestResult>(await controller.Save(id, input));
        input.Id = id; input.Report = JsonSerializer.SerializeToElement("text");
        Assert.IsType<BadRequestResult>(await controller.Save(id, input));
        input.Report = JsonSerializer.SerializeToElement(new { text = new string('a', 100001) });
        Assert.IsType<BadRequestResult>(await controller.Save(id, input));
    }

    [Fact]
    public async Task MatchingPoolContainsOnlyApprovedActiveUnexpiredJobsAndStructuredSkills()
    {
        await using var db = Database();
        db.JobPosts.AddRange(
            new JobPost { JobId = 1, Title = "Frontend", Status = "active", IsApproved = 1, Deadline = JobPostRules.TodayInVietnam, RequiredSkills = "React\nJavaScript" },
            new JobPost { JobId = 2, Title = "Expired", Status = "active", IsApproved = 1, Deadline = JobPostRules.TodayInVietnam.AddDays(-1) },
            new JobPost { JobId = 3, Title = "Pending", Status = "active", IsApproved = 0 },
            new JobPost { JobId = 4, Title = "Closed", Status = "closed", IsApproved = 1 });
        await db.SaveChangesAsync();
        var response = Assert.IsType<OkObjectResult>(await new JobsController(db).GetMatchingJobs());
        var data = JsonSerializer.SerializeToElement(response.Value).GetProperty("data");
        Assert.Equal(1, data.GetArrayLength()); Assert.Equal(1, data[0].GetProperty("id").GetInt32());
        Assert.Equal("React\nJavaScript", data[0].GetProperty("skills").GetString());
    }
}
