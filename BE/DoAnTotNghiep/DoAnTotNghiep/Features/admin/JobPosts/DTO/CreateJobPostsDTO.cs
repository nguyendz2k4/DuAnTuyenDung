using System.ComponentModel.DataAnnotations;

namespace DoAnTotNghiep.Features.admin.JobPosts.DTO
{
    public class CreateJobPostsDTO
    {
        public int? EmployerId { get; set; }

        [Required(ErrorMessage = "Vui lòng nhập tiêu đề bài viết")]
        [StringLength(255)]
        public string? Title { get; set; }

        [Required(ErrorMessage = "Vui lòng chọn loại nghành nghề")]
        [Range(1, int.MaxValue)]
        public int? CategoryId { get; set; }

        public List<int> RelatedCategoryIds { get; set; } = new();

        [StringLength(1000)]
        public string? Tags { get; set; }

        [Required(ErrorMessage = "Vui lòng nhập mức lương")]
        [StringLength(255)]
        public string? SalaryRange { get; set; }

        [Required(ErrorMessage = "Vui lòng nhập trình độ/kinh nghiệm")]
        [StringLength(100)]
        public string? Level { get; set; }

        [StringLength(100)]
        public string? Experience { get; set; }

        [Required(ErrorMessage = "Vui lòng nhập trình độ học vấn yêu cầu")]
        [StringLength(100)]
        public string? Education { get; set; }

        [Required(ErrorMessage = "Vui lòng nhập số lượng ứng tuyển")]
        [Range(1, 100000)]
        public int? Quantity { get; set; }

        [Required(ErrorMessage = "Vui lòng chọn hình thức làm việc")]
        [StringLength(100)]
        public string? WorkForm { get; set; }

        [Required(ErrorMessage = "Vui lòng chọn loại hình công việc")]
        [StringLength(255)]
        public string? JobType { get; set; }

        [Required(ErrorMessage = "Vui lòng nhập mô tả công việc")]
        public string? Description { get; set; }

        [Required(ErrorMessage = "Vui lòng nhập yêu cầu công việc")]
        public string? Requirements { get; set; }

        public string? RequiredKnowledge { get; set; }

        [Required(ErrorMessage = "Vui lòng nhập ít nhất một kỹ năng bắt buộc")]
        public string? RequiredSkills { get; set; }

        public string? PreferredSkills { get; set; }

        public string? Benefits { get; set; }
        public string? ExtraBenefits { get; set; }

        [StringLength(100)]
        public string? Province { get; set; }

        [Required(ErrorMessage = "Vui lòng nhập địa điểm")]
        public string? Location { get; set; }

        public string? WorkingTime { get; set; }

        [Required(ErrorMessage = "Vui lòng nhập ngày hết hạn")]
        public DateTime? Deadline { get; set; }

        public string? Images { get; set; }
        public IFormFile? ImageFile { get; set; }
        public short? IsApproved { get; set; }
        public bool IsFeatured { get; set; }
    }
}
