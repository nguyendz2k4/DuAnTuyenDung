using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using DoAnTotNghiep.Common;
using DoAnTotNghiep.Features.users.Packages;
using DoAnTotNghiep.Features.users.Packages.Payments;
using DoAnTotNghiep.Models;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Diagnostics;
using Microsoft.Extensions.Configuration;
using Xunit;

namespace DoAnTotNghiep.Tests;

public class PaymentTests
{
    private readonly ReceivingAccount bank = new(Guid.NewGuid(), "0123456789", "TEST");
    private readonly SePayConnection connection = new();

    private async Task<AppDbContext> OpenAsync()
    {
        var db = new AppDbContext(new DbContextOptionsBuilder<AppDbContext>()
            .UseInMemoryDatabase(Guid.NewGuid().ToString())
            .ConfigureWarnings(w => w.Ignore(InMemoryEventId.TransactionIgnoredWarning)).Options);
        db.Employers.AddRange(new Employer { UserId = 7 }, new Employer { UserId = 8 });
        db.ServicePackages.AddRange(ServicePackageDefaults.GetStandardizedPackages());
        await db.SaveChangesAsync();
        connection.Verified(bank);
        return db;
    }

    private async Task<Transaction> CreateAsync(AppDbContext db, int user = 7)
    {
        var package = await db.ServicePackages.SingleAsync(p => p.Name == "Pro");
        var result = await new PackageService(db, connection).RegisterAsync(
            new RegisterPackageDTO { PackageId = package.PackageId, PaymentMethod = "sepay" }, user, false);
        Assert.True(result.Success, result.Message);
        return await db.Transactions.SingleAsync(t => t.UserId == user && t.Status == "pending");
    }

    private IncomingCredit Credit(Transaction t) =>
        new(Guid.NewGuid(), bank.Id, bank.Number, 12000, $"CK SEVQR {t.OrderCode} CT", t.CreatedAt!.Value.AddSeconds(20));

    [Fact]
    public async Task DisabledOrUnverifiedCheckoutNeverSimulatesPayment()
    {
        await using var db = await OpenAsync();
        connection.Unavailable();
        var service = new PackageService(db, connection);
        var id = (await db.ServicePackages.SingleAsync(p => p.Name == "Pro")).PackageId;
        foreach (string method in new[] { "sepay", "free", "bank", "momo", "vnpay", "atm" })
        {
            var result = await service.RegisterAsync(new RegisterPackageDTO { PackageId = id, PaymentMethod = method }, 7, false);
            Assert.Equal(ServiceResultStatus.BadRequest, result.Status);
        }
        Assert.Empty(db.Transactions);
        Assert.Empty(db.EmployerPackages);
    }

    [Fact]
    public async Task PendingQrIsPrivateAndReusedAtOriginalPrice()
    {
        await using var db = await OpenAsync();
        var service = new PackageService(db, connection);
        var order = await CreateAsync(db);
        Assert.Equal(TimeSpan.FromMinutes(15), order.ExpiresAt - order.CreatedAt);
        Assert.Equal(12000m, order.Amount);
        var second = await CreateAsync(db, 8);
        Assert.NotEqual(second.OrderCode, order.OrderCode);
        Assert.Equal(ServiceResultStatus.NotFound, (await service.GetOrderAsync(order.TransactionId, 8)).Status);
        Assert.False((await service.CancelPendingSubscriptionAsync(order.TransactionId, 8)).Success);
        order.ServicePackage!.Price = 14500;
        await db.SaveChangesAsync();
        Assert.Equal(order.TransactionId, (await CreateAsync(db)).TransactionId);
        var json = JsonSerializer.SerializeToElement((await service.GetOrderAsync(order.TransactionId, 7)).Data);
        var qr = json.GetProperty("payment");
        Assert.Equal("SEVQR " + order.OrderCode, qr.GetProperty("memo").GetString());
        Assert.Contains("acc=0123456789&bank=VietinBank&amount=12000&des=SEVQR%20" + order.OrderCode,
            qr.GetProperty("qrUrl").GetString());
        await PackagePayments.RecordAsync(db, bank, Credit(order));
        Assert.Equal("completed", order.Status);
        Assert.Equal("pending", second.Status);
    }

    [Theory]
    [InlineData(-1, "completed")]
    [InlineData(0, "completed")]
    [InlineData(1, "review")]
    public async Task UsesBankTimeEvenAfterRestart(int offset, string expected)
    {
        await using var db = await OpenAsync();
        var order = await CreateAsync(db);
        order.CreatedAt = PackagePayments.Now().AddMinutes(-20);
        order.ExpiresAt = order.CreatedAt.Value.AddMinutes(15);
        order.Status = "expired";
        await db.SaveChangesAsync();
        var payment = Credit(order) with { ReceivedAt = order.ExpiresAt.Value.AddSeconds(offset) };
        await PackagePayments.RecordAsync(db, bank, payment);
        await PackagePayments.RecordAsync(db, bank, payment);
        Assert.Equal(expected, order.Status);
        var receipt = Assert.Single(db.PaymentReceipts);
        if (expected == "completed")
        {
            var grant = Assert.Single(db.EmployerPackages);
            Assert.Equal(payment.ReceivedAt, order.PaidAt);
            Assert.Equal(order.ActivatedAt, grant.StartDate);
            Assert.Equal(grant.StartDate.AddDays(14), grant.EndDate);
            await PackagePayments.RecordAsync(db, bank, payment with { Id = Guid.NewGuid() });
            Assert.Single(db.EmployerPackages);
            Assert.Single(db.PaymentReceipts.Where(r => r.ReviewReason == "duplicate"));
        }
        else
        {
            Assert.Equal("late", receipt.ReviewReason);
            Assert.Empty(db.EmployerPackages);
        }
    }

    [Theory]
    [InlineData("cancelled")]
    [InlineData("replaced")]
    [InlineData("amount")]
    [InlineData("time")]
    public async Task UncertainPaymentIsHeldForReview(string reason)
    {
        await using var db = await OpenAsync();
        var order = await CreateAsync(db);
        var service = new PackageService(db, connection);
        var payment = Credit(order);
        if (reason == "amount") payment = payment with { Amount = 11999 };
        if (reason == "time") payment = payment with { ReceivedAt = order.CreatedAt!.Value.AddSeconds(-1) };
        if (reason == "cancelled") Assert.True((await service.CancelPendingSubscriptionAsync(order.TransactionId, 7)).Success);
        if (reason == "replaced")
        {
            order.Status = "expired";
            await db.SaveChangesAsync();
            Assert.NotEqual(order.OrderCode, (await CreateAsync(db)).OrderCode);
        }
        await PackagePayments.RecordAsync(db, bank, payment);
        Assert.Equal("review", order.Status);
        Assert.Equal(reason, Assert.Single(db.PaymentReceipts).ReviewReason);
        Assert.Empty(db.EmployerPackages);
    }

    [Fact]
    public async Task UnknownCreditsAndAmbiguousContentAreIgnored()
    {
        await using var db = await OpenAsync();
        var order = await CreateAsync(db);
        var credit = Credit(order);
        foreach (var invalid in new[] { credit with { Account = "987" }, credit with { AccountId = Guid.NewGuid() },
            credit with { Content = order.OrderCode! }, credit with { Content = credit.Content + " " + credit.Content },
            credit with { Id = Guid.Empty }, credit with { Amount = 0 } })
            await PackagePayments.RecordAsync(db, bank, invalid);
        Assert.Empty(db.PaymentReceipts);
        Assert.Equal("pending", order.Status);
    }

    private sealed class FakeHttp(Func<HttpRequestMessage, HttpResponseMessage> respond) : HttpMessageHandler
    {
        protected override Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken token)
        {
            Assert.Equal("Bearer test", request.Headers.Authorization?.ToString());
            return Task.FromResult(respond(request));
        }
    }

    private SePayReader Reader(Func<HttpRequestMessage, HttpResponseMessage> respond)
    {
        var config = new ConfigurationBuilder().AddInMemoryCollection(new Dictionary<string, string?>
        {
            ["SePay:AccountNumber"] = bank.Number, ["SePay:ApiToken"] = "test"
        }).Build();
        return new SePayReader(new HttpClient(new FakeHttp(respond)) { BaseAddress = new Uri("https://example.test/v2/") }, config);
    }

    private static HttpResponseMessage Page(object[] data, int last = 1) => new(HttpStatusCode.OK)
    {
        Content = JsonContent.Create(new { status = "success", data, meta = new { pagination = new { last_page = last } } })
    };

    [Fact]
    public async Task ReconciliationReadsEveryPageAndResumesWithoutDuplicating()
    {
        await using var db = await OpenAsync();
        var order = await CreateAsync(db);
        order.CreatedAt = PackagePayments.Now().AddMinutes(-20);
        order.ExpiresAt = order.CreatedAt.Value.AddMinutes(15);
        await db.SaveChangesAsync();
        var credit = Credit(order);
        var reader = Reader(request =>
        {
            var uri = request.RequestUri!;
            if (uri.AbsolutePath.EndsWith("bank-accounts"))
                return Page([new { id = bank.Id, account_number = bank.Number, account_holder_name = bank.Holder,
                    active = 1, bank_bin = "970415", bank_short_name = "VietinBank" }]);
            Assert.Contains("bank_account_id=" + bank.Id, uri.Query);
            Assert.Contains("transfer_type=in", uri.Query);
            Assert.Contains("transaction_date_from=", uri.Query);
            if (uri.Query.Contains("&page=1&")) return Page([], 2);
            return Page([new { id = credit.Id, bank_account_id = bank.Id, account_number = bank.Number, transfer_type = "in",
                amount_in = 12000, transaction_content = credit.Content,
                transaction_date = new DateTimeOffset(credit.ReceivedAt).ToOffset(TimeSpan.FromHours(7)).ToString("O") }], 2);
        });
        Assert.Equal(bank, await reader.VerifyAsync(default));
        await PaymentWorker.SyncAsync(db, reader, bank, default);
        await PaymentWorker.SyncAsync(db, reader, bank, default);
        Assert.Single(db.PaymentSyncs);
        Assert.Single(db.EmployerPackages);
        Assert.Equal("completed", (await db.Transactions.SingleAsync()).Status);
        Assert.Equal(credit.ReceivedAt, (await db.PaymentReceipts.SingleAsync()).ReceivedAt);
    }

    [Fact]
    public async Task ThrottleDoesNotAdvanceCursorOrExpireUnverifiedOrder()
    {
        await using var db = await OpenAsync();
        var order = await CreateAsync(db);
        order.CreatedAt = PackagePayments.Now().AddMinutes(-16);
        order.ExpiresAt = order.CreatedAt.Value.AddMinutes(15);
        await db.SaveChangesAsync();
        var reader = Reader(_ => new HttpResponseMessage(HttpStatusCode.TooManyRequests)
        {
            Headers = { RetryAfter = new(TimeSpan.FromSeconds(100)) }
        });
        var err = await Assert.ThrowsAsync<SePayReader.RateLimit>(() => PaymentWorker.SyncAsync(db, reader, bank, default));
        Assert.Equal(100, err.Delay.TotalSeconds);
        Assert.Empty(db.PaymentSyncs);
        Assert.Equal("pending", order.Status);
        await PaymentWorker.SyncAsync(db, Reader(_ => Page([])), bank, default);
        Assert.Equal("expired", order.Status);
        Assert.NotEqual(order.OrderCode, (await CreateAsync(db)).OrderCode);
    }
}
