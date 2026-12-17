using DoAnTotNghiep.Common;

namespace DoAnTotNghiep.Features.users.Packages;

public interface IPackageService
{
    Task<int?> ResolveDomainUserIdAsync(int? claimUserId, string? identityId);
    Task<object> GetPackagesAsync();
    Task<ServiceResult<object>> CreatePackageAsync(SaveServicePackageDTO model, bool isAdmin);
    Task<ServiceResult<object>> UpdatePackageAsync(int id, SaveServicePackageDTO model, bool isAdmin);
    Task<ServiceResult<object>> DeletePackageAsync(int id, bool isAdmin);
    Task<ServiceResult<object>> StandardizePackagesAsync(bool isAdmin);
    Task<ServiceResult<object>> GetMySubscriptionAsync(int userId);
    Task<ServiceResult<object>> CancelPendingSubscriptionAsync(int transactionId, int userId);
    Task<ServiceResult<object>> CancelActiveSubscriptionAsync(int userId);
    Task<ServiceResult<object>> GetOrderAsync(int id, int userId);
    Task<ServiceResult<object>> RegisterAsync(RegisterPackageDTO model, int? userId, bool isAdmin);
}
