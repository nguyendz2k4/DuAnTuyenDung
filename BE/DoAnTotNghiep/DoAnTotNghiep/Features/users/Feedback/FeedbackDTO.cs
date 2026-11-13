using System.ComponentModel.DataAnnotations;

namespace DoAnTotNghiep.Features.users.Feedback;

public class FeedbackDTO
{
    [Required, StringLength(60)] public string Topic { get; set; } = "";
    [Required, StringLength(230)] public string Feedback { get; set; } = "";
    [RegularExpression("^(bad|poor|normal|good|excellent)?$")] public string? Satisfaction { get; set; }
}
