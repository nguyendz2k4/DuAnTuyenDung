using DoAnTotNghiep.Common;
using DoAnTotNghiep.Features.users.Jobs.DTO;

namespace DoAnTotNghiep.Features.users.Jobs
{
    public interface IJobQueryService
    {
        Task<object> GetMatchingJobsAsync();
        Task<PagedResult<JobListDto>> GetJobsAsync(
            int page = 1,
            int limit = 12,
            string? location = null,
            string? search = null,
            string? salary = null,
            string? experience = null,
            string? education = null,
            int? categoryId = null);
        Task<ServiceResult<JobDto>> GetJobDetailAsync(int id);
    }
}
