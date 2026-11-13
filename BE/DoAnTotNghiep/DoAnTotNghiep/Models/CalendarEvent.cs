using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
namespace DoAnTotNghiep.Models;
[Table("calendar_events", Schema = "tuyendung")]
public class CalendarEvent
{
    public int Id { get; set; }
    public int UserId { get; set; }
    [MaxLength(200)] public string Title { get; set; } = "";
    public DateTime Start { get; set; }
    public DateTime? End { get; set; }
    [MaxLength(20)] public string Level { get; set; } = "Primary";
}
