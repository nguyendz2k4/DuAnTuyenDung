using System.ComponentModel.DataAnnotations;

namespace DoAnTotNghiep.Features.admin.Profile.DTO;

public class UpdateProfileDTO
{
    [Required, StringLength(100)]
    public string FullName { get; set; } = "";
    [StringLength(15)]
    public string? Phone { get; set; }
    [StringLength(255)]
    public string? Address { get; set; }
}

public class UpdateEmployerDTO
{
    public string? CompanyName { get; set; }

    public string? Position { get; set; }

    public string? CompanyWebsite { get; set; }

    public string? CompanyAddress { get; set; }

    public string? Address { get; set; }

    public string? CompanyPhone { get; set; }

    public string? Description { get; set; }

    public string? CompanySize { get; set; }

    public string? Vision { get; set; }

    public string? Mission { get; set; }

    public int? FoundedYear { get; set; }

    public string? AverageAge { get; set; }

    public string? MainIndustry { get; set; }

    public string? BusinessSectors { get; set; }

    public string? MapEmbedUrl { get; set; }

    public double? Latitude { get; set; }

    public double? Longitude { get; set; }

    public string? CompanyBenefits { get; set; }

    public string? CompanyImages { get; set; }

    public string? Logo { get; set; }

    public bool? IsProfileCompleted { get; set; }
}
