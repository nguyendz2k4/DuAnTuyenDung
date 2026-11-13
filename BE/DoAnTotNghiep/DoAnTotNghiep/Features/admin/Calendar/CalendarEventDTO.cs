using System.ComponentModel.DataAnnotations;

namespace DoAnTotNghiep.Features.admin.Calendar;

public class CalendarEventDTO
{
    [Required, StringLength(200)] public string Title { get; set; } = "";
    public DateTime Start { get; set; }
    public DateTime? End { get; set; }
    [Required, RegularExpression("^(Danger|Success|Primary|Warning)$")] public string Level { get; set; } = "Primary";
}
