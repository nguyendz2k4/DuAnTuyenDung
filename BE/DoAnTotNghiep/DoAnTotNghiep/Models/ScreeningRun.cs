using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using Microsoft.EntityFrameworkCore;

namespace DoAnTotNghiep.Models;

[Table("screening_runs", Schema = "tuyendung")]
[Index(nameof(JobId), nameof(RequestId), IsUnique = true)]
public class ScreeningRun
{
    public int Id { get; set; }
    public int JobId { get; set; }
    public JobPost Job { get; set; } = null!;
    public Guid RequestId { get; set; }
    [MaxLength(64)] public string Version { get; set; } = "";
    public string SnapshotJson { get; set; } = "";
    public DateTime CreatedAt { get; set; }
    public bool Paused { get; set; }
    [ConcurrencyCheck] public Guid? LeaseId { get; set; }
    public DateTime? LeaseUntil { get; set; }
    public List<ScreeningItem> Items { get; set; } = [];
}

[Table("screening_items", Schema = "tuyendung")]
[Index(nameof(ApplicationId), nameof(Version), IsUnique = true)]
[Index(nameof(RunId), nameof(State))]
public class ScreeningItem
{
    public int Id { get; set; }
    public int RunId { get; set; }
    public ScreeningRun Run { get; set; } = null!;
    public int ApplicationId { get; set; }
    [MaxLength(64)] public string Version { get; set; } = "";
    [MaxLength(20), ConcurrencyCheck] public string State { get; set; } = "filtering";
    public string ChecksJson { get; set; } = "[]";
    public bool FiltersCompleted { get; set; }
    public int? VerifiedBy { get; set; }
    public DateTime? VerifiedAt { get; set; }
    [MaxLength(1000)] public string? VerificationNote { get; set; }
    public int? Score { get; set; }
    public string CriteriaJson { get; set; } = "[]";
    public string SummaryJson { get; set; } = "[]";
    [MaxLength(1000)] public string? Message { get; set; }
    public int Attempts { get; set; }
    public DateTime? RetryAt { get; set; }
}
