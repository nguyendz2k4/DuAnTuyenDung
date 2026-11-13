using DoAnTotNghiep.Common;
using DoAnTotNghiep.Features.admin.Accounts.DTO;

namespace DoAnTotNghiep.Features.admin.Accounts;

public interface IAdminUserService
{
    Task<object> GetUsersAsync(bool includeDeleted = false);
    Task<ServiceResult<object>> GetUserDetailAsync(int id);
    Task<ServiceResult<object>> DeleteUserAsync(int id, int currentUserId);
    Task<ServiceResult<object>> RestoreUserAsync(int id);
    Task<ServiceResult<object>> CreateAdminAccountAsync(AccountsDTO model);
}
