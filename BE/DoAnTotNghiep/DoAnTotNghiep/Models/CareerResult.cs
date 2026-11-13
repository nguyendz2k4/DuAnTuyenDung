using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using Microsoft.EntityFrameworkCore;

namespace DoAnTotNghiep.Models;

[Table("career_results", Schema = "tuyendung")]
[Index(nameof(UserId), nameof(CreatedAt))]
public class CareerResult
{
    [Key] public Guid Id { get; set; }
    public int UserId { get; set; }
    [MaxLength(30)] public string Kind { get; set; } = "";
    [MaxLength(150)] public string Title { get; set; } = "";
    public string ReportJson { get; set; } = "";
    public DateTime CreatedAt { get; set; }
    public User User { get; set; } = null!;
}
