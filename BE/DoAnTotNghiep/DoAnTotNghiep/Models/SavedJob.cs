using System.ComponentModel.DataAnnotations.Schema;
using Microsoft.EntityFrameworkCore;
namespace DoAnTotNghiep.Models;
[PrimaryKey(nameof(UserId), nameof(JobId))]
[Table("saved_jobs", Schema = "tuyendung")]
public class SavedJob
{
    public int UserId { get; set; }
    public int JobId { get; set; }
    public DateTime CreatedAt { get; set; }
}
