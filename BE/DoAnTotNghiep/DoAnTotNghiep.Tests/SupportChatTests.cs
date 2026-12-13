using System.Net;
using System.Net.Http.Json;
using System.Security.Claims;
using System.Text.Json;
using DoAnTotNghiep.Common;
using DoAnTotNghiep.Features.admin.Support;
using DoAnTotNghiep.Models;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Xunit;

namespace DoAnTotNghiep.Tests;

public class SupportChatTests
{
    private sealed class Adviser : HttpMessageHandler
    {
        public List<(string Route, JsonElement Payload)> Requests { get; } = [];
        public HttpStatusCode Status { get; set; } = HttpStatusCode.OK;

        protected override async Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken token)
        {
            Requests.Add((request.RequestUri!.AbsolutePath, await request.Content!.ReadFromJsonAsync<JsonElement>(token)));
            return new HttpResponseMessage(Status) { Content = JsonContent.Create(new { data = new { message = "Hãy cho biết ngân sách đăng tin." } }) };
        }
    }

    [Theory]
    [InlineData("Employer", "Employer", "/internal/support/chat")]
    [InlineData("JobSeeker", "JobSeeker", "/internal/support/chat")]
    [InlineData(null, "Guest", "/internal/support/guest-chat")]
    public async Task UsesCurrentCatalogueAndHistoryFromOnlyThisSession(string? role, string audience, string route)
    {
        using var db = new AppDbContext(new DbContextOptionsBuilder<AppDbContext>()
            .UseInMemoryDatabase(Guid.NewGuid().ToString()).Options);
        var handler = new Adviser();
        using var http = new HttpClient(handler) { BaseAddress = new Uri("http://localhost") };
        var config = new ConfigurationBuilder().AddInMemoryCollection(new Dictionary<string, string?>
            { ["AI_INTERNAL_TOKEN"] = "test" }).Build();
        var ai = new InternalAiClient(http, config);
        var controller = new SupportController(db) { ControllerContext = new() { HttpContext = new DefaultHttpContext() } };
        if (role != null)
            controller.HttpContext.User = new ClaimsPrincipal(new ClaimsIdentity([
                new Claim("UserId", "42"), new Claim(ClaimTypes.Role, role)], "test"));

        var question = new AiChatRequestDTO { SessionKey = "one", UserRole = "Employer", UserEmail = "private@example.test",
            Message = "Gói dịch vụ nào phù hợp với công ty vừa?" };
        Assert.IsType<OkObjectResult>(await controller.AiChat(question, ai, default));
        var plus = await db.ServicePackages.SingleAsync(p => p.Name == "Plus");
        plus.Price = 520000;
        await db.SaveChangesAsync();
        question.Message = "Ngân sách là 600 nghìn";
        Assert.IsType<OkObjectResult>(await controller.AiChat(question, ai, default));
        var (path, sent) = handler.Requests.Last();
        Assert.Equal(route, path);
        Assert.Equal(audience, sent.GetProperty("audience").GetString());
        Assert.Equal(2, sent.GetProperty("history").GetArrayLength());
        Assert.Equal("user", sent.GetProperty("history")[0].GetProperty("role").GetString());
        Assert.Equal("ai", sent.GetProperty("history")[1].GetProperty("role").GetString());
        Assert.DoesNotContain("private@example.test", sent.ToString());
        Assert.Equal(520000, sent.GetProperty("packages").EnumerateArray()
            .Single(p => p.GetProperty("name").GetString() == "Plus").GetProperty("price").GetDouble());
        question.SessionKey = "two";
        handler.Status = HttpStatusCode.TooManyRequests;
        var failed = Assert.IsType<ObjectResult>(await controller.AiChat(question, ai, default));
        Assert.Equal(429, failed.StatusCode);
        Assert.Empty(handler.Requests.Last().Payload.GetProperty("history").EnumerateArray());
        Assert.False(await db.SupportSessions.AnyAsync(s => s.SessionKey == "two"));
    }
}
