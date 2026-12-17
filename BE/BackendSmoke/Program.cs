using DoAnTotNghiep.Features.users.Packages;
using DoAnTotNghiep.Features.users.Packages.Payments;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;
using System.Diagnostics;
using System.IdentityModel.Tokens.Jwt;
using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Security.Claims;
using System.Text;
using System.Text.Json;
using DoAnTotNghiep.Models;
using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.IdentityModel.Tokens;
using Microsoft.AspNetCore.Identity;

var project = Path.GetFullPath("BE/DoAnTotNghiep/DoAnTotNghiep");
string databaseName = "TuyenDung_BackendSmoke_" + Guid.NewGuid().ToString("N");
var source = Environment.GetEnvironmentVariable("TUYENDUNG_SMOKE_LOCALDB") == "1"
    ? @"Server=(localdb)\MSSQLLocalDB;Integrated Security=True"
    : new ConfigurationBuilder().SetBasePath(project).AddJsonFile("appsettings.json")
        .AddJsonFile("appsettings.Development.json", optional: true).Build().GetConnectionString("DefaultConnection");
var connection = new SqlConnectionStringBuilder(source) { InitialCatalog = databaseName, TrustServerCertificate = true };
var options = new DbContextOptionsBuilder<AppDbContext>().UseSqlServer(connection.ConnectionString).Options;
await using var db = new AppDbContext(options);
var root = Path.GetFullPath(Path.Combine("BE", "BackendSmoke", "artifacts", databaseName));
Directory.CreateDirectory(root);
Process? process = null;
const string key = "backend-smoke-test-key-only-12345678901234567890";
string Token(int id, string role) => new JwtSecurityTokenHandler().WriteToken(new JwtSecurityToken(
    "Smoke", "Smoke", new[] { new Claim("UserId", id.ToString()), new Claim(ClaimTypes.Role, role) },
    expires: DateTime.UtcNow.AddMinutes(10), signingCredentials: new SigningCredentials(new SymmetricSecurityKey(Encoding.UTF8.GetBytes(key)), SecurityAlgorithms.HmacSha256)));
int passed = 0;
using var http = new HttpClient { BaseAddress = new Uri("http://127.0.0.1:5189"), Timeout = TimeSpan.FromSeconds(25) };
async Task<JsonElement> Call(string label, string method, string path, string? token, HttpStatusCode expected, object? body = null, HttpContent? content = null)
{
    using var request = new HttpRequestMessage(new HttpMethod(method), path);
    if (token != null) request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
    request.Content = content ?? (body == null ? null : JsonContent.Create(body));
    using var response = await http.SendAsync(request);
    string text = await response.Content.ReadAsStringAsync();
    if (response.StatusCode != expected) throw new Exception($"{label}: expected {(int)expected}, got {(int)response.StatusCode}: {text[..Math.Min(text.Length, 700)]}");
    Console.WriteLine("PASS " + label); Interlocked.Increment(ref passed);
    return text.StartsWith("{") || text.StartsWith("[") ? JsonDocument.Parse(text).RootElement.Clone() : default;
}
void Check(bool condition, string label) { if (!condition) throw new Exception(label); Console.WriteLine("PASS " + label); passed++; }
try
{
    await db.GetService<IMigrator>().MigrateAsync("20261202133248_AddCvScreening");
    var previousPlus = new ServicePackage { Name = "Plus", Price = 500000, DurationDays = 14, Features = "[]" };
    db.ServicePackages.Add(previousPlus);
    await db.SaveChangesAsync();
    await db.Database.ExecuteSqlInterpolatedAsync($"""
        INSERT INTO tuyendung.transactions (package_id, amount, status, created_at, subscription_ended)
        VALUES ({previousPlus.PackageId}, 500000, 'completed', '20220101', 1)
        """);
    await db.Database.MigrateAsync();
    db.ChangeTracker.Clear();
    Check(await db.ServicePackages.AnyAsync(p => p.Name == "Plus" && p.Price == 10000)
        && await db.Transactions.AnyAsync(t => t.Amount == 500000 && t.Status == "completed"),
        "migrate old prices while retaining historical receipts");
    foreach (string name in new[] { "Admin", "Employer", "JobSeeker" })
        if (!await db.Roles.AnyAsync(r => r.NormalizedName == name.ToUpperInvariant()))
            db.Roles.Add(new IdentityRole { Name = name, NormalizedName = name.ToUpperInvariant() });
    await db.SaveChangesAsync();
    var users = Enumerable.Range(1, 4).Select(i => new User { FullName = "Smoke " + i, Status = 1 }).ToArray();
    db.DomainUsers.AddRange(users); await db.SaveChangesAsync();
    var employer = new Employer { UserId = users[1].UserId, CompanyName = "Smoke Company" };
    var category = new JobCategory { Name = "Smoke Category" };
    var package = new ServicePackage { Name = "Smoke Pro", Price = 120000, DurationDays = 30, Features = "[]" };
    db.AddRange(employer, category, package); await db.SaveChangesAsync();
    var job = new JobPost { EmployerId = employer.EmployerId, CategoryId = category.CategoryId, Title = "Smoke Job", SalaryRange = "10 - 15 triệu", Status = "active", IsApproved = 1, Deadline = DateTime.Now.AddDays(10) };
    db.JobPosts.Add(job); await db.SaveChangesAsync();
    var start = new ProcessStartInfo("dotnet") { WorkingDirectory = root, UseShellExecute = false, CreateNoWindow = true, RedirectStandardOutput = true, RedirectStandardError = true };
    start.ArgumentList.Add(typeof(AppDbContext).Assembly.Location);
    start.Environment["ASPNETCORE_URLS"] = http.BaseAddress.ToString();
    start.Environment["ASPNETCORE_ENVIRONMENT"] = "Development";
    start.Environment["SePay__Enabled"] = "false";
    start.Environment["AI_SERVICE_URL"] = "http://[::1]:1";
    start.Environment["AdminAccount__Email"] = "admin@example.test";
    start.Environment["AdminAccount__Password"] = "SmokeOnly!" + Guid.NewGuid().ToString("N");
    start.Environment["ConnectionStrings__DefaultConnection"] = connection.ConnectionString;
    start.Environment["Jwt__Key"] = key; start.Environment["Jwt__Issuer"] = "Smoke"; start.Environment["Jwt__Audience"] = "Smoke";
    start.Environment["Authentication__Google__ClientId"] = "smoke"; start.Environment["Authentication__Google__ClientSecret"] = "smoke";
    process = Process.Start(start)!;
    process.OutputDataReceived += (_, _) => { }; process.ErrorDataReceived += (_, _) => { };
    process.BeginOutputReadLine(); process.BeginErrorReadLine();
    bool ready = false;
    for (int i = 0; i < 40; i++)
    {
        try { using var response = await http.GetAsync("/swagger/v1/swagger.json"); ready = response.IsSuccessStatusCode; if (ready) break; } catch (HttpRequestException) { }
        await Task.Delay(250);
    }
    Check(ready, "API starts and Swagger routes are valid");
    string seeker = Token(users[0].UserId, "JobSeeker"), owner = Token(users[1].UserId, "Employer"), other = Token(users[2].UserId, "Employer"), admin = Token(users[3].UserId, "Admin");
    string support = Token(users[2].UserId, "Support");
    var filtered = await Call("candidate salary band accepts the employer form format", "GET",
        "/api/jobs?salary=" + Uri.EscapeDataString("10-15 triệu"), null, HttpStatusCode.OK);
    Check(filtered.GetProperty("data").GetArrayLength() == 1, "matching salary returns the posted job");
    var supportCalendar = await Call("support can open own calendar", "GET", "/api/admin/calendar", support, HttpStatusCode.OK);
    Check(supportCalendar.GetArrayLength() == 0, "new support calendar is empty");
    var emptyFeedback = await Call("support opens empty inbox", "GET", "/api/admin/support/feedbacks", support, HttpStatusCode.OK);
    Check(emptyFeedback.GetProperty("data").GetArrayLength() == 0, "reading feedback never seeds candidate messages");
    await Call("anonymous applications denied", "GET", "/api/applications", null, HttpStatusCode.Unauthorized);
    await Call("candidate cannot access admin stats", "GET", "/api/admin/dashboard/stats", seeker, HttpStatusCode.Forbidden);
    await Call("categories alias", "GET", "/api/jobs/categories", null, HttpStatusCode.OK);
    var rulesUrl = $"/api/admin/jobs/{job.JobId}/screening-rules";
    var screeningUrl = $"/api/admin/jobs/{job.JobId}/screening";
    var rules = new { questions = new[] { new { key = "onsite", label = "Làm tại văn phòng?", expected = true } }, maxSalary = 30_000_000 };
    await Call("screening rules require job ownership", "PUT", rulesUrl, other, HttpStatusCode.NotFound, rules);
    await Call("employer configures knockout questions", "PUT", rulesUrl, owner, HttpStatusCode.OK, rules);
    var questions = await Call("applicant sees questions", "GET", $"/api/jobs/{job.JobId}/screening-questions", null, HttpStatusCode.OK);
    Check(questions.GetProperty("askSalary").GetBoolean() && !questions.GetProperty("questions")[0].TryGetProperty("expected", out _), "application exposes questions without answer key");
    MultipartFormDataContent ApplyForm(string extension = ".pdf", bool includeAnswers = true)
    {
        var form = new MultipartFormDataContent();
        foreach (var pair in new Dictionary<string, string> { ["job_id"] = job.JobId.ToString(), ["full_name"] = "Smoke Candidate", ["email"] = "smoke@example.test", ["phone"] = "0900000000", ["location"] = "Ha Noi" }) form.Add(new StringContent(pair.Value), pair.Key);
        if (includeAnswers) form.Add(new StringContent(JsonSerializer.Serialize(new {
            questions = new { onsite = false }, salary = 20_000_000 })), "screening_answers");
        form.Add(new ByteArrayContent(Encoding.UTF8.GetBytes("%PDF-1.4 smoke")), "cv_file", "cv" + extension); return form;
    }
    await Call("unsafe CV extension rejected", "POST", "/api/applications", seeker, HttpStatusCode.BadRequest, content: ApplyForm(".html"));
    await Call("application with unanswered knockout question", "POST", "/api/applications", seeker, HttpStatusCode.BadRequest, content: ApplyForm(includeAnswers: false));
    var applied = await Call("multipart application creates CV and seeker", "POST", "/api/applications", seeker, HttpStatusCode.OK, content: ApplyForm());
    int applicationId = applied.GetProperty("application_id").GetInt32();
    var startRun = new { requestId = Guid.NewGuid() };
    var run = await Call("start persisted screening run", "POST", screeningUrl + "/runs", owner, HttpStatusCode.OK, startRun);
    var repeatedRun = await Call("repeat start request", "POST", screeningUrl + "/runs", owner, HttpStatusCode.OK, startRun);
    Check(run.GetProperty("id").GetInt32() == repeatedRun.GetProperty("id").GetInt32(), "start is idempotent");
    var screenItem = await db.ScreeningItems.AsNoTracking().SingleAsync(i => i.ApplicationId == applicationId);
    for (var attempt = 0; attempt < 30 && screenItem.State == "filtering"; attempt++)
    {
        await Task.Delay(500);
        screenItem = await db.ScreeningItems.AsNoTracking().SingleAsync(i => i.Id == screenItem.Id);
    }
    Check(screenItem.State == "failed" && screenItem.Score is null, "worker applies saved applicant answers before calling Gemini");
    Check((await db.Applications.AsNoTracking().SingleAsync(a => a.ApplicationId == applicationId)).Status == "pending", "hard filter leaves final decision with HR");
    await Call("duplicate application rejected", "POST", "/api/applications", seeker, HttpStatusCode.Conflict, content: ApplyForm());
    var own = await Call("candidate list ignores forged seeker ID", "GET", "/api/applications?seeker_id=9999", seeker, HttpStatusCode.OK);
    Check(own.GetProperty("data").GetArrayLength() == 1, "candidate sees own application");
    await Call("unrelated employer cannot update", "PUT", $"/api/admin/applications/{applicationId}/status", other, HttpStatusCode.Forbidden, new { status = "approved" });
    await Call("invalid status rejected", "PUT", $"/api/admin/applications/{applicationId}/status", owner, HttpStatusCode.BadRequest, new { status = "invalid" });
    await Call("owner can approve", "PUT", $"/api/admin/applications/{applicationId}/status", owner, HttpStatusCode.OK, new { status = "approved" });
    await Call("CV owner download", "GET", $"/api/applications/{applicationId}/cv", owner, HttpStatusCode.OK);
    await Call("CV unrelated employer denied", "GET", $"/api/applications/{applicationId}/cv", other, HttpStatusCode.Forbidden);
    await Call("send message", "POST", "/api/messages", owner, HttpStatusCode.OK, new { receiver_id = users[0].UserId, application_id = applicationId, content = "Hello" });
    await Call("unrelated sender denied", "POST", "/api/messages", other, HttpStatusCode.Forbidden, new { receiver_id = users[0].UserId, application_id = applicationId, content = "Hello" });
    var notices = await Call("candidate receives notifications", "GET", "/api/notifications?user_id=9999", seeker, HttpStatusCode.OK);
    Check(notices.GetProperty("unread_count").GetInt32() == 2, "status and message create notifications");
    await Call("mark all read", "PUT", "/api/notifications/read-all", seeker, HttpStatusCode.OK);
    await Call("save favorite", "PUT", $"/api/favorites/{job.JobId}", seeker, HttpStatusCode.OK);
    await Call("saving twice is idempotent", "PUT", $"/api/favorites/{job.JobId}", seeker, HttpStatusCode.OK);
    var favorites = await Call("favorite list", "GET", "/api/favorites", seeker, HttpStatusCode.OK);
    Check(favorites.GetProperty("data").GetArrayLength() == 1, "favorite stored once");
    await Call("remove favorite", "DELETE", $"/api/favorites/{job.JobId}", seeker, HttpStatusCode.OK);
    var forged = new { packageId = package.PackageId, paymentMethod = "momo", amount = 1, userId = 9999 };
    await Call("disabled simulation", "POST", "/api/packages/register", owner, HttpStatusCode.BadRequest, forged);
    await Call("non-employer rejected", "POST", "/api/packages/register", seeker, HttpStatusCode.Forbidden, forged);
    await Call("refuse offline checkout", "POST", "/api/packages/register", owner, HttpStatusCode.BadRequest,
        new { package_id = package.PackageId, payment_method = "sepay", amount = 1 });
    var bank = new ReceivingAccount(Guid.NewGuid(), "0123456789", "SMOKE TEST");
    var gateway = new SePayConnection();
    gateway.Verified(bank);
    var service = new PackageService(db, gateway);
    var register = new RegisterPackageDTO { PackageId = package.PackageId, PaymentMethod = "sepay" };
    await service.RegisterAsync(register, users[1].UserId, false);
    await service.RegisterAsync(register, users[1].UserId, false);
    var payment = await db.Transactions.SingleAsync(t => t.UserId == users[1].UserId);
    int transactionId = payment.TransactionId;
    Check(payment.Amount == 120000 && payment.Status == "pending" && !await db.EmployerPackages.AnyAsync(),
        "one pending QR, price from database, no entitlement yet");
    var statusUrl = $"/api/packages/orders/{transactionId}";
    await Call("order is private", "GET", statusUrl, other, HttpStatusCode.NotFound);
    var pendingStatus = await Call("owner sees order", "GET", statusUrl, owner, HttpStatusCode.OK);
    Check(pendingStatus.GetProperty("status").GetString() == "pending", "pending until verified");
    var confirmUrl = $"/api/admin/transactions/{transactionId}/confirm";
    await Call("employer cannot confirm payment", "PUT", confirmUrl, owner, HttpStatusCode.Forbidden);
    await Call("admin cannot approve without a receipt", "PUT", confirmUrl, admin, HttpStatusCode.BadRequest);
    payment.CreatedAt = PackagePayments.Now().AddMinutes(-16);
    payment.ExpiresAt = payment.CreatedAt.Value.AddMinutes(15);
    await db.SaveChangesAsync();
    db.Entry(payment).State = EntityState.Detached;
    var late = new IncomingCredit(Guid.NewGuid(), bank.Id, bank.Number, 120000, "SEVQR " + payment.OrderCode, PackagePayments.Now());
    async Task ReplayAsync(IncomingCredit credit)
    {
        await using var isolated = new AppDbContext(options);
        await PackagePayments.RecordAsync(isolated, bank, credit);
    }
    await Task.WhenAll(ReplayAsync(late), ReplayAsync(late));
    var reviews = await Call("review queue", "GET", "/api/admin/transactions", admin, HttpStatusCode.OK);
    Check(reviews.GetArrayLength() == 1 && reviews[0].GetProperty("reviewReason").GetString() == "late"
        && !await db.EmployerPackages.AnyAsync(), "one late receipt after concurrent replay");
    await Call("wrong receipt rejected", "PUT", confirmUrl + "?receiptId=" + Guid.NewGuid(), admin, HttpStatusCode.BadRequest);
    confirmUrl += "?receiptId=" + late.Id;
    await Task.WhenAll(ReplayAsync(late),
        Call("admin confirms late payment during worker replay", "PUT", confirmUrl, admin, HttpStatusCode.OK));
    await Call("confirm is idempotent", "PUT", confirmUrl, admin, HttpStatusCode.OK);
    Check(await db.EmployerPackages.CountAsync() == 1, "package activated once");
    var extra = late with { Id = Guid.NewGuid() };
    await ReplayAsync(extra);
    await Call("close extra credit", "PUT", $"/api/admin/transactions/{transactionId}/receipts/{extra.Id}/close", admin, HttpStatusCode.OK);
    Check(await db.PaymentReceipts.CountAsync(r => r.Applied) == 1, "duplicate creates no new entitlement");
    const string historyUrl = "/api/admin/transactions/history";
    await Call("employer cannot view payment history of others", "GET", historyUrl, owner, HttpStatusCode.Forbidden);
    await Call("support cannot review payments", "GET", "/api/admin/transactions", support, HttpStatusCode.Forbidden);
    var queue = await Call("processed receipts leave review queue", "GET", "/api/admin/transactions", admin, HttpStatusCode.OK);
    Check(queue.GetArrayLength() == 0 && reviews[0].GetProperty("companyName").GetString() == "Smoke Company",
        "review queue identifies the company and clears resolved items");
    var allHistory = await Call("open payment history without filters", "GET",
        historyUrl + "?search=&status=&page=1", admin, HttpStatusCode.OK);
    var rows = allHistory.GetProperty("items").EnumerateArray().ToArray();
    Check(allHistory.GetProperty("total").GetInt32() == await db.Transactions.CountAsync(t => t.Amount > 0)
        && rows[0].GetProperty("transactionId").GetInt32() == transactionId
        && rows.Any(row => row.GetProperty("amount").GetDecimal() == 500000
            && row.GetProperty("packageName").GetString() == "Plus" && row.GetProperty("receipts").GetArrayLength() == 0),
        "history includes old transactions without a receipt at their original price");
    var history = await Call("search order history by receipt", "GET", historyUrl + "?status=completed&search=" + extra.Id, admin, HttpStatusCode.OK);
    var entry = history.GetProperty("items")[0];
    Check(history.GetProperty("total").GetInt32() == 1 && entry.GetProperty("transactionId").GetInt32() == transactionId
        && entry.GetProperty("receipts").GetArrayLength() == 2 && entry.GetProperty("companyName").GetString() == "Smoke Company",
        "one order contains both its approved and closed credits");
    var filteredHistory = await Call("history filters by order status", "GET", historyUrl + "?status=review", admin, HttpStatusCode.OK);
    Check(filteredHistory.GetProperty("total").GetInt32() == 0, "confirmed order leaves review status");
    await Call("dashboard SQL aggregates", "GET", "/api/admin/dashboard/monthly-sales", admin, HttpStatusCode.OK);
    await Call("chart SQL aggregates", "GET", "/api/admin/dashboard/revenue?filter=quarterly", admin, HttpStatusCode.OK);
    var catalog = await Call("admin reads catalog", "GET", "/api/admin/packages", admin, HttpStatusCode.OK);
    var standard = catalog.GetProperty("data").EnumerateArray().First(p => p.GetProperty("name").GetString() == "Standard");
    var plus = catalog.GetProperty("data").EnumerateArray().First(p => p.GetProperty("name").GetString() == "Plus");
    int plusId = plus.GetProperty("package_id").GetInt32();
    await Call("admin edits Plus", "PUT", $"/api/admin/packages/{plusId}", admin, HttpStatusCode.OK,
        new { name = "Plus", price = 510000, durationDays = 16, features = plus.GetProperty("features").GetString() });
    var reloadedCatalog = await Call("admin reloads catalog", "GET", "/api/admin/packages", admin, HttpStatusCode.OK);
    var updatedPlus = reloadedCatalog.GetProperty("data").EnumerateArray().Single(p => p.GetProperty("package_id").GetInt32() == plusId);
    Check(updatedPlus.GetProperty("price").GetDecimal() == 510000 && updatedPlus.GetProperty("duration_days").GetInt32() == 16,
        "catalog retains edited price and duration");
    await Call("switch from paid to Standard", "POST", "/api/packages/register", owner, HttpStatusCode.OK,
        new { packageId = standard.GetProperty("package_id").GetInt32(), paymentMethod = "free" });
    var earned = await Call("revenue after switching packages", "GET", "/api/admin/dashboard/monthly-sales", admin, HttpStatusCode.OK);
    Check(earned.GetProperty("data").EnumerateArray().Sum(row => row.GetProperty("amount").GetDecimal()) == 120000,
        "paid revenue retained after downgrade");
    var ended = await db.Transactions.AsNoTracking().SingleAsync(t => t.TransactionId == transactionId);
    Check(ended.Status == "completed" && ended.SubscriptionEnded, "downgrade ends entitlement and preserves the receipt");
    await Call("profile update", "PUT", "/api/profile", seeker, HttpStatusCode.OK, new { fullName = "Updated", phone = "0900000001", address = "Ha Noi" });
    await Call("profile read", "GET", $"/api/profile/{users[0].UserId}", seeker, HttpStatusCode.OK);
    await Call("profile ownership", "GET", $"/api/profile/{users[1].UserId}", seeker, HttpStatusCode.Forbidden);
    await Call("employer profile update", "PUT", "/api/employer/profile", owner, HttpStatusCode.OK, new { companyName = "Updated company" });
    await Call("feedback", "POST", "/api/feedback", seeker, HttpStatusCode.OK, new { topic = "Khác", feedback = "Smoke feedback", satisfaction = "good" });
    var inbox = await Call("support reads real feedback", "GET", "/api/admin/support/feedbacks", support, HttpStatusCode.OK);
    int feedbackId = inbox.GetProperty("data").EnumerateArray().Single().GetProperty("feedbackId").GetInt32();
    await Call("reply to identified feedback sender", "POST", $"/api/admin/support/feedbacks/{feedbackId}/reply", support,
        HttpStatusCode.OK, new { replyContent = "Thank you" });
    var refreshedInbox = await Call("admin sees confirmed reply", "GET", "/api/admin/support/feedbacks", admin, HttpStatusCode.OK);
    Check(refreshedInbox.GetProperty("data")[0].GetProperty("replyContent").GetString() == "Thank you"
        && await db.Notifications.AnyAsync(n => n.UserId == users[0].UserId && n.RelatedId == feedbackId && n.Type == "feedback_reply"),
        "confirmed reply persists and reaches the original sender");
    var unresolved = new SeekerFeedback { Comment = "Legacy feedback with unknown sender" };
    db.SeekerFeedbacks.Add(unresolved); await db.SaveChangesAsync();
    await Call("unidentified feedback reports delivery failure", "POST", $"/api/admin/support/feedbacks/{unresolved.FeedbackId}/reply", support,
        HttpStatusCode.Conflict, new { replyContent = "Thank you" });
    Check(!await db.Notifications.AnyAsync(n => n.Type == "feedback_reply" && n.RelatedId == unresolved.FeedbackId),
        "unidentified feedback creates no notification");
    MultipartFormDataContent BuildPostForm()
    {
        var pf = new MultipartFormDataContent();
        foreach (var pair in new Dictionary<string, string> { ["employerId"] = "9999", ["title"] = "Posted from UI", ["requirements"] = "C#", ["requiredSkills"] = "C#, ASP.NET Core", ["location"] = "Hà Nội", ["description"] = "Job description", ["salaryRange"] = "Thỏa thuận", ["quantity"] = "1", ["categoryId"] = category.CategoryId.ToString(), ["workForm"] = "Full-time", ["education"] = "Đại học", ["jobType"] = "Chính thức", ["deadline"] = DateTime.Now.AddDays(7).ToString("s"), ["level"] = "Junior" }) pf.Add(new StringContent(pair.Value), pair.Key);
        return pf;
    }
    await Call("admin cannot create job post", "POST", "/api/admin/job-posts", admin, HttpStatusCode.Forbidden, content: BuildPostForm());
    var created = await Call("employer creates post with multipart DTO", "POST", "/api/admin/job-posts", owner, HttpStatusCode.OK, content: BuildPostForm());
    int newJobId = created.GetProperty("id").GetInt32();
    var newJob = await db.JobPosts.AsNoTracking().SingleAsync(j => j.JobId == newJobId);
    Check(newJob.EmployerId == employer.EmployerId && newJob.IsApproved == 1, "post ownership from token, immediately active without approval");
    await Call("new employer job immediately visible", "GET", $"/api/jobs/{newJobId}", null, HttpStatusCode.OK);
    await Call("admin reminds employer", "POST", $"/api/admin/job-posts/{newJobId}/remind", admin, HttpStatusCode.OK, new { reason = "Cập nhật thêm mô tả chi tiết" });
    await Call("admin removes violating job", "PUT", $"/api/admin/job-posts/{newJobId}/remove", admin, HttpStatusCode.OK, new { reason = "Tin vi phạm quy định" });
    await Call("violated job hidden from public", "GET", $"/api/jobs/{newJobId}", null, HttpStatusCode.NotFound);
    await Call("admin restores job", "PUT", $"/api/admin/job-posts/{newJobId}/restore", admin, HttpStatusCode.OK);
    await Call("restored job visible again", "GET", $"/api/jobs/{newJobId}", null, HttpStatusCode.OK);
    var existingPosts = await db.JobPosts.CountAsync(j => j.EmployerId == employer.EmployerId);
    db.JobPosts.AddRange(Enumerable.Range(1, 14 - existingPosts).Select(i => new JobPost
    {
        EmployerId = employer.EmployerId, CategoryId = category.CategoryId, Title = $"Existing post {i}",
        Deadline = DateTime.Today.AddDays(-1), Status = "closed"
    }));
    await db.SaveChangesAsync();
    async Task<HttpStatusCode> TryLastFreePost(string path)
    {
        using var request = new HttpRequestMessage(HttpMethod.Post, path) { Content = BuildPostForm() };
        request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", owner);
        using var response = await http.SendAsync(request);
        if (response.StatusCode == HttpStatusCode.BadRequest)
        {
            var error = await response.Content.ReadFromJsonAsync<JsonElement>();
            Check(error.GetProperty("message").GetString()!.Contains("15 tin"), "limit message identifies the free quota");
        }
        return response.StatusCode;
    }
    var attempts = await Task.WhenAll(TryLastFreePost("/api/admin/job-posts"), TryLastFreePost("/api/employer/jobs"));
    Check(attempts.Contains(HttpStatusCode.OK) && attempts.Contains(HttpStatusCode.BadRequest)
        && await db.JobPosts.CountAsync(j => j.EmployerId == employer.EmployerId) == 15,
        "concurrent requests across both routes can only create the 15th free post");

    var eventBody = new { title = "Interview", start = "2026-10-01", end = "2026-10-02", level = "Primary" };
    var calendar = await Call("calendar create", "POST", "/api/admin/calendar", admin, HttpStatusCode.OK, eventBody);
    int eventId = calendar.GetProperty("id").GetInt32();
    await Call("calendar update", "PUT", $"/api/admin/calendar/{eventId}", admin, HttpStatusCode.OK, eventBody);
    await Call("calendar list", "GET", "/api/admin/calendar", admin, HttpStatusCode.OK);
    await Call("calendar role protection", "GET", "/api/admin/calendar", seeker, HttpStatusCode.Forbidden);
    await Call("calendar delete", "DELETE", $"/api/admin/calendar/{eventId}", admin, HttpStatusCode.OK);
    await Call("admin list users", "GET", "/api/admin/users", admin, HttpStatusCode.OK);
    await Call("admin detail user", "GET", $"/api/admin/users/{users[0].UserId}", admin, HttpStatusCode.OK);
    await Call("cannot delete self", "DELETE", $"/api/admin/users/{users[3].UserId}", admin, HttpStatusCode.BadRequest);
    await Call("Facebook without keys reports unavailable", "GET", "/api/auth/facebook-login", null, HttpStatusCode.ServiceUnavailable);
    var registered = await Call("registration creates candidate", "POST", "/api/auth/register", null, HttpStatusCode.OK,
        new { fullName = "Registered candidate", email = "registered@example.test", userName = "registered", password = "SmokePassword123", accountType = "Admin" });
    int registeredId = registered.GetProperty("userId").GetInt32();
    var login = await Call("password login", "POST", "/api/auth/login", null, HttpStatusCode.OK, new { userName = "registered", password = "SmokePassword123" });
    Check(login.GetProperty("user").GetProperty("role").GetString() == "JobSeeker", "registration cannot grant admin role");
    Check(await db.JobSeekers.AnyAsync(s => s.UserId == registeredId), "registration creates seeker profile");
    string registeredToken = login.GetProperty("token").GetString()!;
    await Call("new user's JWT works", "GET", "/api/applications", registeredToken, HttpStatusCode.OK);
    await Call("admin soft deletes user", "DELETE", $"/api/admin/users/{registeredId}", admin, HttpStatusCode.OK);
    await Call("deleted user's old JWT rejected", "GET", "/api/applications", registeredToken, HttpStatusCode.Unauthorized);
    await Call("deleted user cannot log in again", "POST", "/api/auth/login", null, HttpStatusCode.Unauthorized, new { userName = "registered", password = "SmokePassword123" });
    var empReg = await Call("employer registration creates pending employer", "POST", "/api/auth/register-employer", null, HttpStatusCode.OK,
        new { email = "smoke-emp@example.test", password = "SmokePassword123", confirmPassword = "SmokePassword123", fullName = "Smoke Employer", gender = "Nam", phone = "0987654321", companyName = "Smoke Tech Co", workLocation = "Hồ Chí Minh", ward = "Quận 1", agreeTerms = true });
    string empPendingToken = empReg.GetProperty("token").GetString()!;
    int empUserId = empReg.GetProperty("userId").GetInt32();
    var pendingList = await Call("admin gets pending employers", "GET", "/api/admin/employers/pending", admin, HttpStatusCode.OK);
    int pendingEmployerId = pendingList.GetProperty("data")[0].GetProperty("employerId").GetInt32();
    await Call("admin approves pending employer", "PUT", $"/api/admin/employers/{pendingEmployerId}/approve?userId={empUserId}", admin, HttpStatusCode.OK);
    var myStatus = await Call("approved employer syncs status and token", "GET", "/api/employer/my-status", empPendingToken, HttpStatusCode.OK);
    Check(myStatus.GetProperty("approvalStatus").GetString() == "approved" && myStatus.GetProperty("role").GetString() == "Employer", "employer status and role upgraded after admin approval");
    users[2].Status = -1; await db.SaveChangesAsync();
    await Call("deleted account token revoked", "GET", "/api/notifications", other, HttpStatusCode.Unauthorized);
    // Old applications can lack every new question. They should await HR and occupy one slot each.
    var legacyUsers = Enumerable.Range(1, 51).Select(i => new User { FullName = $"Legacy {i}", Status = 1 }).ToArray();
    db.DomainUsers.AddRange(legacyUsers);
    await db.SaveChangesAsync();
    var legacySeekers = legacyUsers.Select(u => new JobSeeker { UserId = u.UserId, FullName = u.FullName }).ToArray();
    db.JobSeekers.AddRange(legacySeekers);
    await db.SaveChangesAsync();
    db.Applications.AddRange(legacySeekers.Select((s, i) => new Application {
        JobId = job.JobId, SeekerId = s.SeekerId, FullName = s.FullName, Status = "pending", AppliedAt = DateTime.Today.AddMinutes(i)
    }));
    await db.SaveChangesAsync();
    var nextBatch = new { requestId = Guid.NewGuid() };
    var admissions = await Task.WhenAll(
        Call("start 50 legacy applications", "POST", screeningUrl + "/runs", owner, HttpStatusCode.OK, nextBatch),
        Call("replay start while first request is active", "POST", screeningUrl + "/runs", owner, HttpStatusCode.OK, nextBatch));
    var batchId = admissions[0].GetProperty("id").GetInt32();
    Check(admissions[1].GetProperty("id").GetInt32() == batchId, "concurrent SQL admissions share one run");
    for (var attempt = 0; attempt < 100 && await db.ScreeningItems.AnyAsync(i => i.RunId == batchId && i.State == "filtering"); attempt++)
        await Task.Delay(200);
    var progress = await Call("load persisted batch progress", "GET", screeningUrl, owner, HttpStatusCode.OK);
    var batchItems = progress.GetProperty("items").EnumerateArray().Where(i => i.GetProperty("runId").GetInt32() == batchId).ToArray();
    Check(progress.GetProperty("remaining").GetInt32() == 1 && batchItems.Length == 50 &&
        batchItems.All(i => i.GetProperty("state").GetString() == "verify"), "50 require HR verification and the 51st remains available");
    gateway.Verified(bank);
    await service.RegisterAsync(register, users[1].UserId, false);
    var next = await db.Transactions.AsNoTracking().SingleAsync(t => t.Status == "pending");
    var credit = late with { Id = Guid.NewGuid(), Content = "SEVQR " + next.OrderCode, ReceivedAt = PackagePayments.Now() };
    await Task.WhenAll(ReplayAsync(credit), ReplayAsync(credit));
    Check(await db.EmployerPackages.CountAsync(p => p.Status == "active") == 1 && await db.PaymentReceipts.CountAsync(r => r.Id == credit.Id && r.Applied) == 1,
        "automatic activation once after concurrent notifications");
    Console.WriteLine($"{passed} checks passed.");
}
finally
{
    if (process != null && !process.HasExited) { process.Kill(entireProcessTree: true); await process.WaitForExitAsync(); }
    if (connection.InitialCatalog == databaseName && databaseName.StartsWith("TuyenDung_BackendSmoke_")) await db.Database.EnsureDeletedAsync();
    if (root.StartsWith(Path.GetFullPath("BE/BackendSmoke/artifacts") + Path.DirectorySeparatorChar)) Directory.Delete(root, recursive: true);
}
