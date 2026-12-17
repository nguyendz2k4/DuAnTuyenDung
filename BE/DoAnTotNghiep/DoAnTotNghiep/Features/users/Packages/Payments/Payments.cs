using DoAnTotNghiep.Models;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Storage;
using System.Data;
using System.Text.RegularExpressions;

namespace DoAnTotNghiep.Features.users.Packages.Payments;

public record ReceivingAccount(Guid Id, string Number, string Holder);
public record IncomingCredit(Guid Id, Guid AccountId, string Account, decimal Amount, string Content, DateTime ReceivedAt);

// Only the background reader can mark the configured bank connection as verified.
public sealed class SePayConnection
{
    private sealed record Snapshot(ReceivingAccount Account, DateTime VerifiedUtc);
    private volatile Snapshot? _verified;
    private readonly SemaphoreSlim _orderCreated = new(0, 1);

    public void NotifyOrder()
    {
        // Multiple checkouts in the same interval need only one scan.
        lock (_orderCreated)
        {
            if (_orderCreated.CurrentCount == 0) _orderCreated.Release();
        }
    }

    public Task<bool> WaitForOrderAsync(TimeSpan timeout, CancellationToken token) =>
        _orderCreated.WaitAsync(timeout, token);

    public void Verified(ReceivingAccount account) => _verified = new(account, DateTime.UtcNow);
    public void Unavailable() => _verified = null;
    public ReceivingAccount? Current => _verified is { } s &&
        DateTime.UtcNow - s.VerifiedUtc < TimeSpan.FromMinutes(3) ? s.Account : null;
}

public static class PackagePayments
{
    public static DateTime Now()
    {
        var now = DateTime.Now;
        return now.AddTicks(-(now.Ticks % TimeSpan.TicksPerSecond));
    }

    // Keep the DB lock short. Never make network requests inside this section.
    public static async Task<IDbContextTransaction> BeginAsync(AppDbContext db)
    {
        var tx = await db.Database.BeginTransactionAsync(IsolationLevel.Serializable);
        try
        {
            if (db.Database.IsSqlServer())
                await db.Database.ExecuteSqlRawAsync("""
                    DECLARE @result int;
                    EXEC @result = sp_getapplock @Resource='employer-package-payments',
                        @LockMode='Exclusive', @LockOwner='Transaction', @LockTimeout=10000;
                    IF @result < 0 THROW 50001, 'Package payment is busy', 1;
                    """);
            return tx;
        }
        catch
        {
            await tx.DisposeAsync();
            throw;
        }
    }

    public static object Describe(Transaction order, ReceivingAccount? bank)
    {
        var seconds = (int)Math.Max(0, ((order.ExpiresAt ?? DateTime.MinValue) - Now()).TotalSeconds);
        var show = order.Status == "pending" && seconds > 0 && bank != null && bank.Id == order.SePayAccountId;
        var memo = $"SEVQR {order.OrderCode}";
        return new
        {
            order.TransactionId, order.OrderCode, order.PackageId, packageName = order.ServicePackage?.Name,
            order.Amount, order.Status, order.ExpiresAt, secondsRemaining = seconds,
            checking = order.Status == "pending" && !show,
            payment = show ? new
            {
                bank = "VietinBank", account = bank!.Number, holder = bank.Holder, memo,
                qrUrl = FormattableString.Invariant($"https://vietqr.app/img?acc={bank.Number}&bank=VietinBank&amount={order.Amount:0}&des={Uri.EscapeDataString(memo)}")
            } : null
        };
    }

    // Caller owns a serializable transaction. Both automatic and manual confirmation use this path.
    public static async Task<bool> ActivateAsync(AppDbContext db, Transaction order, DateTime paidAt)
    {
        var now = Now();
        if (order.Status == "completed" || order.ServicePackage?.DurationDays is not > 0 ||
            order.UserId == null || order.PackageId == null) return false;
        var employer = await db.Employers.SingleOrDefaultAsync(e => e.UserId == order.UserId);
        if (employer == null) return false;
        var others = await db.Transactions.Where(t => t.UserId == order.UserId && t.TransactionId != order.TransactionId
            && t.Status == "completed" && !t.SubscriptionEnded).ToListAsync();
        if (others.Any(t => t.TransactionId > order.TransactionId ||
            (t.ActivatedAt ?? t.CreatedAt) > order.CreatedAt)) return false;
        var grants = await db.EmployerPackages.Where(p => p.EmployerId == employer.EmployerId && p.Status == "active").ToListAsync();
        if (grants.Any(g => g.StartDate > order.CreatedAt && g.EndDate > now)) return false;

        foreach (var previous in others) previous.SubscriptionEnded = true;
        foreach (var grant in grants)
        {
            grant.Status = "cancelled";
            if (grant.EndDate > now) grant.EndDate = now;
        }
        order.Status = "completed";
        order.PaidAt = paidAt;
        order.ActivatedAt = now;
        db.EmployerPackages.Add(new EmployerPackage
        {
            EmployerId = employer.EmployerId, PackageId = order.PackageId.Value,
            Status = "active", CreatedAt = now, StartDate = now, EndDate = now.AddDays(order.ServicePackage.DurationDays.Value)
        });
        return true;
    }

    // An amount alone never identifies an order. Bank descriptions can include additional text.
    private static readonly Regex Code = new(@"(?<![A-Z0-9])SEVQR\s*(TD[A-F0-9]{16})(?![A-Z0-9])",
        RegexOptions.IgnoreCase | RegexOptions.CultureInvariant, TimeSpan.FromMilliseconds(100));

    public static async Task RecordAsync(AppDbContext db, ReceivingAccount bank, IncomingCredit credit)
    {
        if (bank.Id != credit.AccountId || credit.Account != bank.Number || credit.Amount <= 0 || credit.Id == Guid.Empty) return;
        var matches = Code.Matches(credit.Content);
        if (matches.Count != 1) return;
        var code = matches[0].Groups[1].Value.ToUpperInvariant();

        await using var change = await BeginAsync(db);
        var order = await db.Transactions.Include(t => t.ServicePackage)
            .SingleOrDefaultAsync(t => t.OrderCode == code && t.SePayAccountId == bank.Id);
        if (order == null || await db.PaymentReceipts.AnyAsync(r => r.Id == credit.Id)) return;

        var receipt = new PaymentReceipt
        {
            Id = credit.Id, TransactionId = order.TransactionId, Amount = credit.Amount, ReceivedAt = credit.ReceivedAt
        };
        var reason = order.Status switch
        {
            "completed" => "duplicate",
            "cancelled" or "closed" => "cancelled",
            "review" => "multiple",
            _ when credit.Amount != order.Amount => "amount",
            _ when credit.ReceivedAt < order.CreatedAt => "time",
            _ when credit.ReceivedAt > order.ExpiresAt => "late",
            _ when await db.Transactions.AnyAsync(t => t.UserId == order.UserId && t.TransactionId > order.TransactionId) => "replaced",
            _ => null
        };
        if (reason == null && !await ActivateAsync(db, order, credit.ReceivedAt)) reason = "conflict";
        receipt.Applied = reason == null;
        receipt.ReviewReason = reason;
        if (!receipt.Applied && order.Status != "completed") order.Status = "review";
        db.PaymentReceipts.Add(receipt);
        await db.SaveChangesAsync();
        await change.CommitAsync();
    }
}
