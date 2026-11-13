using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using Microsoft.EntityFrameworkCore;

namespace DoAnTotNghiep.Models;

[Table("employers", Schema = "tuyendung")]
[Index("EmployerId", Name = "employers$employer_id", IsUnique = true)]
[Index("UserId", Name = "employers$user_id", IsUnique = true)]
[Index("IndustryId", Name = "industry_id")]
public partial class Employer
{
    [Key]
    [Column("employer_id")]
    public int EmployerId { get; set; }

    [Column("user_id")]
    public int UserId { get; set; }

    [Column("company_name")]
    [StringLength(100)]
    public string? CompanyName { get; set; }

    [Column("company_website")]
    [StringLength(255)]
    public string? CompanyWebsite { get; set; }

    [Column("company_size")]
    [StringLength(50)]
    public string? CompanySize { get; set; }

    [Column("industry_id")]
    public int? IndustryId { get; set; }

    [Column("phone")]
    [StringLength(15)]
    public string? Phone { get; set; }

    [Column("address")]
    [StringLength(255)]
    public string? Address { get; set; }

    [Column("description")]
    public string? Description { get; set; }

    [Column("logo")]
    [StringLength(255)]
    public string? Logo { get; set; }

    [Column("approval_status")]
    [StringLength(20)]
    public string ApprovalStatus { get; set; } = "approved";

    [Column("is_profile_completed")]
    public bool IsProfileCompleted { get; set; } = false;

    [Column("vision")]
    public string? Vision { get; set; }

    [Column("mission")]
    public string? Mission { get; set; }

    [Column("founded_year")]
    public int? FoundedYear { get; set; }

    [Column("average_age")]
    [StringLength(50)]
    public string? AverageAge { get; set; }

    [Column("main_industry")]
    [StringLength(255)]
    public string? MainIndustry { get; set; }

    [Column("business_sectors")]
    [StringLength(1000)]
    public string? BusinessSectors { get; set; }

    [Column("map_embed_url")]
    [StringLength(1000)]
    public string? MapEmbedUrl { get; set; }

    [Column("latitude")]
    public double? Latitude { get; set; }

    [Column("longitude")]
    public double? Longitude { get; set; }

    [Column("company_benefits")]
    public string? CompanyBenefits { get; set; }

    [Column("company_images")]
    public string? CompanyImages { get; set; }

    public virtual ICollection<JobPost> JobPosts { get; set; } = new List<JobPost>();
    [ForeignKey("IndustryId")]
    public virtual Industry? Industry { get; set; }
}
