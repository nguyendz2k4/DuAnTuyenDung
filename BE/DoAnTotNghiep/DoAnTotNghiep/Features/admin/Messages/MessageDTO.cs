using System.ComponentModel.DataAnnotations;
using System.Text.Json.Serialization;

namespace DoAnTotNghiep.Features.admin.Messages;

public class MessageDTO
{
    [JsonPropertyName("receiver_id"), Range(1, int.MaxValue)]
    public int ReceiverId { get; set; }
    [JsonPropertyName("application_id"), Range(1, int.MaxValue)]
    public int ApplicationId { get; set; }
    [Required, StringLength(5000)]
    public string Content { get; set; } = "";
}
