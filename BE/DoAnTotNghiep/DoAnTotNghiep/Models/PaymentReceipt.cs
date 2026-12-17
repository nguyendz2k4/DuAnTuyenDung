using Microsoft.EntityFrameworkCore;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace DoAnTotNghiep.Models;

// Only incoming credits matched to an order are stored, never the bank statement.
[Table("payment_receipts", Schema = "tuyendung")]
public sealed class PaymentReceipt
{
    [Key, DatabaseGenerated(DatabaseGeneratedOption.None)]
    public Guid Id { get; set; }
    public int TransactionId { get; set; }
    public Transaction Order { get; set; } = null!;
    [Precision(18, 2)] public decimal Amount { get; set; }
    [Precision(0)] public DateTime ReceivedAt { get; set; }
    [MaxLength(32)] public string? ReviewReason { get; set; }
    public bool Applied { get; set; }
    public int? ReviewedBy { get; set; }
    public DateTime? ReviewedAt { get; set; }
}

[Table("payment_sync", Schema = "tuyendung")]
public sealed class PaymentSync
{
    [Key, DatabaseGenerated(DatabaseGeneratedOption.None)]
    public Guid AccountId { get; set; }
    public DateTime CheckedThrough { get; set; }
}
