using DoAnTotNghiep.Common;
using DoAnTotNghiep.Features.users.Auth.DTO;
using Microsoft.AspNetCore.Identity;

namespace DoAnTotNghiep.Features.users.Auth
{
    public class ExternalAuthResultDTO
    {
        public bool ShouldSignOutExternal { get; set; }
        public string? RedirectUrl { get; set; }
    }

    public interface IAuthService
    {
        Task<ServiceResult<RegisterResponseDTO>> RegisterAsync(RegisterRequestDTO model);
        Task<ServiceResult<object>> RegisterEmployerAsync(
            EmployerRegisterRequestDTO model,
            bool isAuthenticated,
            string? loggedInIdentityId,
            string? loggedInEmail,
            int? loggedInDomainUserId);
        Task<ServiceResult<LoginResponseDTO>> LoginAsync(LoginRequestDTO model);
        Task<ServiceResult<LoginResponseDTO>> LoginAdminAsync(LoginRequestDTO request);
        Task<ServiceResult<ExternalAuthResultDTO>> HandleGoogleCallbackAsync(
            string? email,
            string? fullName,
            string? googleId,
            string? avatar);
        Task<ServiceResult<ExternalAuthResultDTO>> HandleFacebookCallbackAsync(ExternalLoginInfo? info);
    }
}
