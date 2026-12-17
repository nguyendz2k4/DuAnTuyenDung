using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using Microsoft.EntityFrameworkCore;

namespace DoAnTotNghiep.Models;

[Table("transactions", Schema = "tuyendung")]
[Index("TransactionId", Name = "transactions$transaction_id", IsUnique = true)]
public partial class Transaction
{
    [Column("order_code"), StringLength(24)]
    public string? OrderCode { get; set; }

    [Column("sepay_account_id")]
    public Guid? SePayAccountId { get; set; }

    [Column("expires_at"), Precision(0)]
    public DateTime? ExpiresAt { get; set; }

    [Column("paid_at"), Precision(0)]
    public DateTime? PaidAt { get; set; }

    [Column("activated_at"), Precision(0)]
    public DateTime? ActivatedAt { get; set; }

    [Column("subscription_ended")]
    public bool SubscriptionEnded { get; set; }

    [Key]
    [Column("transaction_id")]
    public int TransactionId { get; set; }

    [Column("user_id")]
    public int? UserId { get; set; }

    [Column("package_id")]
    public int? PackageId { get; set; }

    [Column("amount", TypeName = "decimal(10, 2)")]
    public decimal? Amount { get; set; }

    [Column("status"), ConcurrencyCheck]
    [StringLength(255)]
    public string? Status { get; set; }

    [Column("created_at")]
    [Precision(0)]
    public DateTime? CreatedAt { get; set; }
    [ForeignKey("PackageId")]
    public virtual ServicePackage? ServicePackage { get; set; }
}
