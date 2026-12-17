using DoAnTotNghiep.Models;
using Microsoft.EntityFrameworkCore;

namespace DoAnTotNghiep.Features.users.Packages.Payments;

public sealed class PaymentWorker(IServiceScopeFactory scopes, IConfiguration config,
    SePayConnection connection, ILogger<PaymentWorker> log) : BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        if (!config.GetValue<bool>("SePay:Enabled")) return;
        if (string.IsNullOrWhiteSpace(config["SePay:ApiToken"]) || string.IsNullOrWhiteSpace(config["SePay:AccountNumber"]))
        {
            log.LogWarning("Thiếu cấu hình SePay. Tạm dừng tạo mã QR.");
            return;
        }

        while (!stoppingToken.IsCancellationRequested)
        {
            var delay = TimeSpan.FromMinutes(1);
            var idle = false;
            try
            {
                await using var scope = scopes.CreateAsyncScope();
                var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
                var reader = scope.ServiceProvider.GetRequiredService<SePayReader>();
                var bank = await reader.VerifyAsync(stoppingToken);
                await Task.Delay(400, stoppingToken);
                var busy = await SyncAsync(db, reader, bank, stoppingToken);
                connection.Verified(bank);
                idle = !busy;
                delay = TimeSpan.FromSeconds(busy ? 10 : 60);
            }
            catch (OperationCanceledException) when (stoppingToken.IsCancellationRequested) { break; }
            catch (Exception error)
            {
                connection.Unavailable();
                if (error is SePayReader.RateLimit limit && limit.Delay > delay) delay = limit.Delay;
                // Do not log API payloads, account details, or authorization headers.
                log.LogWarning("Không thể đồng bộ SePay ({Kind}). Sẽ thử lại sau {Seconds}s.",
                    error.GetType().Name, delay.TotalSeconds);
            }
            if (idle)
            {
                if (await connection.WaitForOrderAsync(delay, stoppingToken))
                    await Task.Delay(TimeSpan.FromSeconds(2), stoppingToken);
            }
            else await Task.Delay(delay, stoppingToken);
        }
    }

    public static async Task<bool> SyncAsync(AppDbContext db, SePayReader reader, ReceivingAccount bank, CancellationToken ct)
    {
        var through = PackagePayments.Now();
        var sync = await db.PaymentSyncs.AsNoTracking().SingleOrDefaultAsync(x => x.AccountId == bank.Id, ct);
        var orders = db.Transactions.Where(t => t.SePayAccountId == bank.Id);
        var oldest = await orders.MinAsync(t => t.CreatedAt, ct);
        if (oldest == null) return false;

        // Re-read an overlapping window to catch delayed postings. Receipt UUIDs make replay safe.
        var start = sync?.CheckedThrough.AddDays(-1) ?? oldest.Value;
        if (start < oldest.Value) start = oldest.Value;
        await foreach (var credit in reader.CreditsAsync(bank, start, ct))
        {
            await PackagePayments.RecordAsync(db, bank, credit);
            db.ChangeTracker.Clear();
        }
        await using var tx = await PackagePayments.BeginAsync(db);
        var cursor = await db.PaymentSyncs.SingleOrDefaultAsync(x => x.AccountId == bank.Id, ct);
        if (cursor == null) db.PaymentSyncs.Add(new PaymentSync { AccountId = bank.Id, CheckedThrough = through });
        else if (cursor.CheckedThrough < through) cursor.CheckedThrough = through;
        var pending = await orders.Where(t => t.Status == "pending").ToListAsync(ct);
        foreach (var order in pending.Where(t => t.ExpiresAt < through)) order.Status = "expired";
        await db.SaveChangesAsync(ct);
        await tx.CommitAsync(ct);
        return pending.Any(t => t.Status == "pending");
    }
}
