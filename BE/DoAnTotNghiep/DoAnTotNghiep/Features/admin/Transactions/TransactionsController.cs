using DoAnTotNghiep.Features.users.Packages.Payments;
using DoAnTotNghiep.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace DoAnTotNghiep.Features.admin.Transactions;

[ApiController, Authorize(Roles = "Admin")]
[Route("api/admin/transactions")]
public class TransactionsController : ControllerBase
{
    private readonly AppDbContext _context;
    public TransactionsController(AppDbContext context) { _context = context; }

    [HttpGet]
    public async Task<IActionResult> GetPending()
    {
        var legacy = await _context.Transactions.AsNoTracking()
            .Where(t => t.Status == "pending" && t.OrderCode == null)
            .Select(t => new {
                t.TransactionId, t.UserId, t.PackageId, t.Amount, t.Status, t.CreatedAt,
                packageName = t.ServicePackage!.Name,
                companyName = _context.Employers.Where(e => e.UserId == t.UserId).Select(e => e.CompanyName).FirstOrDefault()
            })
            .ToListAsync();
        var receipts = await _context.PaymentReceipts.AsNoTracking()
            .Where(r => !r.Applied && r.ReviewedAt == null)
            .OrderByDescending(r => r.ReceivedAt)
            .Select(r => new
            {
                r.Order.TransactionId, r.Order.UserId, r.Order.PackageId, r.Order.Amount, r.Order.OrderCode,
                r.Order.Status, r.Order.ExpiresAt, packageName = r.Order.ServicePackage!.Name,
                companyName = _context.Employers.Where(e => e.UserId == r.Order.UserId).Select(e => e.CompanyName).FirstOrDefault(),
                receiptId = r.Id, receivedAmount = r.Amount, r.ReceivedAt, r.ReviewReason
            }).ToListAsync();
        return Ok(receipts.Cast<object>().Concat(legacy));
    }

    [HttpGet("history")]
    public async Task<IActionResult> History([FromQuery] string? search, [FromQuery] string? status,
        [FromQuery] int page = 1, CancellationToken cancellationToken = default)
    {
        const int pageSize = 15;
        if (page < 1 || page > int.MaxValue / pageSize || search?.Length > 120)
            return BadRequest(new { message = "Trang hoặc từ khóa không hợp lệ." });

        var orders = from t in _context.Transactions.AsNoTracking()
                     where t.Amount > 0
                     join e in _context.Employers on t.UserId equals e.UserId into employers
                     from employer in employers.DefaultIfEmpty()
                     select new { Order = t, employer.CompanyName, PackageName = t.ServicePackage!.Name };
        if (!string.IsNullOrWhiteSpace(status))
            orders = orders.Where(x => x.Order.Status == status);
        if (!string.IsNullOrWhiteSpace(search))
        {
            var keyword = search.Trim();
            var number = int.TryParse(keyword.TrimStart('#'), out int id) ? id : -1;
            var receipt = Guid.TryParse(keyword, out var receiptId) ? receiptId : Guid.Empty;
            orders = orders.Where(x => x.Order.TransactionId == number || x.Order.UserId == number
                || x.CompanyName!.Contains(keyword) || x.PackageName!.Contains(keyword)
                || x.Order.OrderCode!.Contains(keyword)
                || _context.PaymentReceipts.Any(r => r.TransactionId == x.Order.TransactionId && r.Id == receipt));
        }
        var total = await orders.CountAsync(cancellationToken);
        var items = await orders.OrderByDescending(x => x.Order.CreatedAt).ThenByDescending(x => x.Order.TransactionId)
            .Skip((page - 1) * pageSize).Take(pageSize)
            .Select(x => new
            {
                x.Order.TransactionId, x.Order.UserId, x.CompanyName, x.PackageName, x.Order.Amount,
                x.Order.Status, x.Order.OrderCode, x.Order.CreatedAt, x.Order.PaidAt, x.Order.ActivatedAt,
                receipts = _context.PaymentReceipts.Where(r => r.TransactionId == x.Order.TransactionId)
                    .OrderByDescending(r => r.ReceivedAt)
                    .Select(r => new { r.Id, r.Amount, r.ReceivedAt, r.Applied, r.ReviewReason, r.ReviewedAt, r.ReviewedBy })
                    .ToList()
            }).ToListAsync(cancellationToken);
        return Ok(new { items, total, pageSize });
    }

    [HttpPut("{id:int}/confirm")]
    public async Task<IActionResult> Confirm(int id, [FromQuery] Guid? receiptId = null)
    {
        await using var change = await PackagePayments.BeginAsync(_context);
        var order = await _context.Transactions.Include(t => t.ServicePackage).SingleOrDefaultAsync(t => t.TransactionId == id);
        if (order == null) return NotFound();
        if (order.Status == "completed") return Ok(new { success = true });
        PaymentReceipt? receipt = null;
        if (order.OrderCode != null)
        {
            receipt = await _context.PaymentReceipts.SingleOrDefaultAsync(r => r.Id == receiptId &&
                r.TransactionId == id && r.ReviewedAt == null && !r.Applied);
            if (order.Status != "review" || receipt == null || receipt.Amount != order.Amount ||
                receipt.ReviewReason != "late")
                return BadRequest(new { message = "Chỉ xác nhận khoản đến muộn đã nhận đủ tiền cho đúng đơn." });
            if (await _context.Transactions.AnyAsync(t => t.UserId == order.UserId && t.TransactionId > id &&
                (t.Status == "completed" || t.Status == "pending")))
                return Conflict(new { message = "Đã có đơn mới hơn. Hãy kiểm tra trước khi xử lý khoản cũ." });
        }
        else if (order.Status != "pending") return BadRequest();

        if (!await PackagePayments.ActivateAsync(_context, order, receipt?.ReceivedAt ?? PackagePayments.Now()))
            return Conflict(new { message = "Không thể thay thế gói hiện tại." });
        if (receipt != null)
        {
            receipt.Applied = true;
            receipt.ReviewedAt = DateTime.Now;
            receipt.ReviewedBy = int.Parse(User.FindFirst("UserId")!.Value);
        }
        await _context.SaveChangesAsync();
        await change.CommitAsync();
        return Ok(new { success = true });
    }

    [HttpPut("{id:int}/receipts/{receiptId:guid}/close")]
    public async Task<IActionResult> Close(int id, Guid receiptId)
    {
        await using var change = await PackagePayments.BeginAsync(_context);
        var receipt = await _context.PaymentReceipts.Include(r => r.Order)
            .SingleOrDefaultAsync(r => r.TransactionId == id && r.Id == receiptId && !r.Applied);
        if (receipt == null) return NotFound();
        if (receipt.ReviewedAt != null) return Ok(new { success = true });
        receipt.ReviewedAt = DateTime.Now;
        receipt.ReviewedBy = int.Parse(User.FindFirst("UserId")!.Value);
        if (receipt.Order.Status == "review" && !await _context.PaymentReceipts.AnyAsync(r =>
            r.TransactionId == id && r.Id != receiptId && !r.Applied && r.ReviewedAt == null))
            receipt.Order.Status = "closed";
        await _context.SaveChangesAsync();
        await change.CommitAsync();
        return Ok(new { success = true });
    }
}
