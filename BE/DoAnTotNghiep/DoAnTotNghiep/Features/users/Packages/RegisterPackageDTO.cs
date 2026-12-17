using System.ComponentModel.DataAnnotations;
using System.Text.Json.Serialization;

namespace DoAnTotNghiep.Features.users.Packages;

public class RegisterPackageDTO
{
    public int PackageId { get; set; }
    [JsonPropertyName("package_id")]
    public int? LegacyPackageId { get; set; }
    public string? PaymentMethod { get; set; }
    [JsonPropertyName("payment_method")]
    public string? LegacyPaymentMethod { get; set; }
}

public class SaveServicePackageDTO
{
    [Required(ErrorMessage = "Vui lòng nhập tên gói dịch vụ.")]
    [StringLength(30, ErrorMessage = "Tên gói tối đa 30 ký tự.")]
    public string Name { get; set; } = string.Empty;

    public string? Description { get; set; }

    [Range(0, 99999999, ErrorMessage = "Giá gói phải từ 0 đến 99.999.999 đồng.")]
    public float Price { get; set; }

    [JsonPropertyName("duration_days")]
    public short? LegacyDurationDays { get; set; }

    public short? DurationDays { get; set; }

    public string? Features { get; set; }
}
