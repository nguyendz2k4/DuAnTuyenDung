using System.ComponentModel.DataAnnotations;
using Microsoft.AspNetCore.Mvc;

namespace DoAnTotNghiep.Features.users.Applications;

public class ApplyJobDTO
{
    [FromForm(Name = "job_id"), Range(1, int.MaxValue)]
    public int JobId { get; set; }
    [FromForm(Name = "full_name"), Required, StringLength(100)]
    public string FullName { get; set; } = "";
    [FromForm(Name = "email"), Required, EmailAddress, StringLength(100)]
    public string Email { get; set; } = "";
    [FromForm(Name = "phone"), Required, StringLength(20)]
    public string Phone { get; set; } = "";
    [FromForm(Name = "location"), Required, StringLength(255)]
    public string Location { get; set; } = "";
    [FromForm(Name = "cover_letter"), StringLength(5000)]
    public string? CoverLetter { get; set; }
    [FromForm(Name = "screening_answers"), StringLength(16000)]
    public string? ScreeningAnswers { get; set; }
    [FromForm(Name = "cv_file"), Required]
    public IFormFile CvFile { get; set; } = null!;
}
