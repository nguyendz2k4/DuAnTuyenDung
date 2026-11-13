using System.ComponentModel.DataAnnotations;

namespace DoAnTotNghiep.Features.users.Auth.DTO
{
    public class RegisterRequestDTO
    {
        [Required(ErrorMessage = "Email là bắt buộc")]
        [EmailAddress(ErrorMessage = "Email không hợp lệ")]
        public required string Email { get; set; }

        [Required(ErrorMessage = "Tên đăng nhập là bắt buộc")]
        public required string UserName { get; set; }

        [Required(ErrorMessage = "Mật khẩu là bắt buộc")]
        public required string Password { get; set; }

        [Required(ErrorMessage = "Họ tên là bắt buộc")]
        [StringLength(100)]
        public required string FullName { get; set; }
    }

    public class RegisterResponseDTO
    {
        public string Message { get; set; } = string.Empty;
        public int UserId { get; set; }
        public string? Token { get; set; }
        public UserInfoDTO? User { get; set; }
    }

    public class EmployerRegisterRequestDTO
    {
        [Required(ErrorMessage = "Email đăng nhập là bắt buộc")]
        [EmailAddress(ErrorMessage = "Email không hợp lệ")]
        public required string Email { get; set; }

        public string? Password { get; set; }

        public string? ConfirmPassword { get; set; }

        [Required(ErrorMessage = "Họ và tên là bắt buộc")]
        [StringLength(100)]
        public required string FullName { get; set; }

        [Required(ErrorMessage = "Vui lòng chọn giới tính")]
        [StringLength(20)]
        public required string Gender { get; set; }

        [Required(ErrorMessage = "Số điện thoại cá nhân là bắt buộc")]
        [StringLength(15)]
        public required string Phone { get; set; }

        [Required(ErrorMessage = "Tên công ty là bắt buộc")]
        [StringLength(100)]
        public required string CompanyName { get; set; }

        [Required(ErrorMessage = "Địa điểm làm việc (Tỉnh/Thành phố) là bắt buộc")]
        [StringLength(100)]
        public required string WorkLocation { get; set; }

        [Required(ErrorMessage = "Phường/Xã là bắt buộc")]
        [StringLength(100)]
        public required string Ward { get; set; }

        public bool AgreeTerms { get; set; }
        public bool AgreeMarketing { get; set; }
        public bool AgreeAccuracy { get; set; }
    }

    public class EmployerContactInquiryDTO
    {
        [Required(ErrorMessage = "Vui lòng nhập họ và tên")]
        [StringLength(100)]
        public required string FullName { get; set; }

        [Required(ErrorMessage = "Vui lòng nhập email")]
        [EmailAddress(ErrorMessage = "Email không hợp lệ")]
        public required string Email { get; set; }

        [Required(ErrorMessage = "Vui lòng nhập số điện thoại")]
        [StringLength(20)]
        public required string Phone { get; set; }

        [Required(ErrorMessage = "Vui lòng chọn Tỉnh/Thành phố")]
        [StringLength(100)]
        public required string Province { get; set; }

        [Required(ErrorMessage = "Vui lòng chọn nhu cầu tư vấn")]
        [StringLength(200)]
        public required string InquiryType { get; set; }

        [StringLength(1000)]
        public string? Note { get; set; }
    }
}
