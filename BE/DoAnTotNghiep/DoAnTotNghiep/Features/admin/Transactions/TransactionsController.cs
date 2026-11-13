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
    public async Task<IActionResult> GetPending() => Ok(await _context.Transactions.AsNoTracking().Where(t => t.Status == "pending")
        .OrderByDescending(t => t.TransactionId).Select(t => new { t.TransactionId, t.UserId, t.PackageId, t.Amount, t.Status, t.CreatedAt }).ToListAsync());

    [HttpPut("{id:int}/confirm")]
    public async Task<IActionResult> Confirm(int id)
    {
        await using var dbTransaction = await _context.Database.BeginTransactionAsync(System.Data.IsolationLevel.Serializable);
        var transaction = await _context.Transactions.Include(t => t.ServicePackage).FirstOrDefaultAsync(t => t.TransactionId == id);
        if (transaction == null) return NotFound();
        if (transaction.Status == "completed") return Ok(new { success = true });
        if (transaction.Status != "pending" || transaction.ServicePackage?.DurationDays == null || transaction.ServicePackage.DurationDays <= 0)
            return BadRequest(new { message = "Giao dịch không thể xác nhận." });
        transaction.Status = "completed";
        transaction.CreatedAt = DateTime.Now;
        var employer = await _context.Employers.FirstOrDefaultAsync(e => e.UserId == transaction.UserId);
        if (employer != null) _context.EmployerPackages.Add(new EmployerPackage { EmployerId = employer.EmployerId,
            PackageId = transaction.PackageId!.Value, StartDate = DateTime.Now,
            EndDate = DateTime.Now.AddDays(transaction.ServicePackage.DurationDays.Value), Status = "active", CreatedAt = DateTime.Now });
        await _context.SaveChangesAsync();
        await dbTransaction.CommitAsync();
        return Ok(new { success = true });
    }
}
