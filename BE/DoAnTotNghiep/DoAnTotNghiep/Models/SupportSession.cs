using System;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using Microsoft.EntityFrameworkCore;

namespace DoAnTotNghiep.Models;

[Table("support_sessions", Schema = "tuyendung")]
[Index("SessionKey", Name = "support_sessions$session_key", IsUnique = true)]
public partial class SupportSession
{
    [Key]
    [Column("session_id")]
    public int SessionId { get; set; }

    [Column("session_key")]
    [StringLength(100)]
    public string SessionKey { get; set; } = null!;

    [Column("user_id")]
    public int? UserId { get; set; }

    [Column("user_name")]
    [StringLength(150)]
    public string? UserName { get; set; }

    [Column("user_email")]
    [StringLength(150)]
    public string? UserEmail { get; set; }

    [Column("user_role")]
    [StringLength(30)]
    public string? UserRole { get; set; } = "Guest";

    [Column("status")]
    [StringLength(30)]
    public string Status { get; set; } = "ai_handling";

    [Column("created_at")]
    [Precision(0)]
    public DateTime? CreatedAt { get; set; }

    [Column("updated_at")]
    [Precision(0)]
    public DateTime? UpdatedAt { get; set; }
}
