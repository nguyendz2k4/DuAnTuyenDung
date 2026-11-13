using System.ComponentModel.DataAnnotations;
using System.Text.Json.Serialization;

namespace DoAnTotNghiep.Features.admin.Applications;

public class ApplicationStatusDTO
{
    [JsonPropertyName("application_id")]
    public int? ApplicationId { get; set; }
    [Required, RegularExpression("^(pending|approved|rejected|responded)$")]
    public string Status { get; set; } = "";
}
