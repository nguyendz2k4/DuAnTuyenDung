using DoAnTotNghiep.Common;
using DoAnTotNghiep.Features.admin.JobPosts.DTO;

namespace DoAnTotNghiep.Features.admin.JobPosts
{
    public enum JobPostResultStatus
    {
        Ok = 200,
        BadRequest = 400,
        Forbidden = 403,
        NotFound = 404
    }

    public class CreateJobPostResponseDTO
    {
        public string Message { get; set; } = string.Empty;
        public int Id { get; set; }
        public short? IsApproved { get; set; }
        public string? Status { get; set; }
        public bool IsFeatured { get; set; }
    }

    public class JobPostServiceResult
    {
        public bool Success { get; set; }
        public JobPostResultStatus Status { get; set; }
        public string Message { get; set; } = string.Empty;
        public CreateJobPostResponseDTO? Data { get; set; }

        public static JobPostServiceResult Ok(CreateJobPostResponseDTO data) => new()
        {
            Success = true,
            Status = JobPostResultStatus.Ok,
            Message = data.Message,
            Data = data
        };

        public static JobPostServiceResult BadRequest(string message) => new()
        {
            Success = false,
            Status = JobPostResultStatus.BadRequest,
            Message = message
        };

        public static JobPostServiceResult NotFound(string message) => new()
        {
            Success = false,
            Status = JobPostResultStatus.NotFound,
            Message = message
        };

        public static JobPostServiceResult Forbidden(string message) => new()
        {
            Success = false,
            Status = JobPostResultStatus.Forbidden,
            Message = message
        };
    }

    public interface IJobPostService
    {
        Task<JobPostServiceResult> CreateJobPostAsync(
            CreateJobPostsDTO model,
            int userId,
            bool isAdmin = false,
            bool isEmployer = true);

        Task<object> GetEmployersAsync();
        Task<object> GetPostsAsync(int userId, bool isAdmin);
        Task<ServiceResult<object>> RemoveViolatingPostAsync(int id, bool isAdmin, JobPostModerationDTO? model = null);
        Task<ServiceResult<object>> RemindEmployerAsync(int id, bool isAdmin, JobPostModerationDTO? model = null);
        Task<ServiceResult<object>> RestoreOrApproveAsync(int id, bool isAdmin);
    }
}
