using DoAnTotNghiep.Common;
using DoAnTotNghiep.Features.admin.Profile.DTO;
using DoAnTotNghiep.Features.users.Auth.DTO;

namespace DoAnTotNghiep.Features.users.Companies;

public interface IEmployerService
{
    Task<int?> ResolveDomainUserIdAsync(int? claimUserId, string? identityId);
    Task<object> GetProfileAsync(int userId);
    Task<object> UpdateProfileAsync(int userId, UpdateEmployerDTO model);
    Task<ServiceResult<object>> ResolveMapUrlAsync(string? url);
    Task<ServiceResult<object>> UploadCompanyImageAsync(IFormFile? file);
    Task<ServiceResult<object>> GetMyEmployerStatusAsync(int userId);
    Task<object> GetPendingEmployersAsync();
    Task<ServiceResult<object>> ApproveEmployerAsync(int id, int? userId = null);
    Task<ServiceResult<object>> RejectEmployerAsync(int id, int? userId = null);
    Task<object> SubmitContactInquiryAsync(EmployerContactInquiryDTO model);
}
