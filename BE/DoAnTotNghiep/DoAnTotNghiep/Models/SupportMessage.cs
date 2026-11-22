using System;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using Microsoft.EntityFrameworkCore;

namespace DoAnTotNghiep.Models;

[Table("support_messages", Schema = "tuyendung")]
[Index("SessionId", Name = "support_messages$session_id")]
public partial class SupportMessage
{
    [Key]
    [Column("message_id")]
    public int MessageId { get; set; }

    [Column("session_id")]
    public int SessionId { get; set; }

    [Column("sender_role")]
    [StringLength(30)]
    public string SenderRole { get; set; } = "user";

    [Column("sender_name")]
    [StringLength(150)]
    public string? SenderName { get; set; }

    [Column("content")]
    public string Content { get; set; } = null!;

    [Column("created_at")]
    [Precision(0)]
    public DateTime? CreatedAt { get; set; }
}
