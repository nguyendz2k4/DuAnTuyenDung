using DoAnTotNghiep.Common;
using DoAnTotNghiep.Features.users.Auth.DTO;
using DoAnTotNghiep.Models;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.DependencyInjection;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;

namespace DoAnTotNghiep.Features.users.Auth
{
    [Route("api/auth")]
    [ApiController]
    public class AuthController : ControllerBase
    {
        private readonly IAuthService _authService;
        private readonly SignInManager<ApplicationUser> _signInManager;

        [ActivatorUtilitiesConstructor]
        public AuthController(IAuthService authService, SignInManager<ApplicationUser> signInManager)
        {
            _authService = authService;
            _signInManager = signInManager;
        }

        public AuthController(
            UserManager<ApplicationUser> userManager,
            SignInManager<ApplicationUser> signInManager,
            AppDbContext context,
            IConfiguration configuration,
            IAuthService? authService = null)
        {
            _signInManager = signInManager;
            _authService = authService ?? new AuthService(userManager, signInManager, context, configuration);
        }

        [HttpPost("register")]
        [ProducesResponseType(typeof(RegisterResponseDTO), StatusCodes.Status200OK)]
        [ProducesResponseType(typeof(ValidationProblemDetails), StatusCodes.Status400BadRequest)]
        [ProducesResponseType(StatusCodes.Status500InternalServerError)]
        public async Task<ActionResult<RegisterResponseDTO>> Register([FromBody] RegisterRequestDTO model)
        {
            if (!ModelState.IsValid) return BadRequest(ModelState);

            var result = await _authService.RegisterAsync(model);
            return result.Status switch
            {
                ServiceResultStatus.Ok => Ok(result.Data),
                ServiceResultStatus.InternalServerError => StatusCode(500, result.ErrorData ?? new { Error = result.Message }),
                _ => BadRequest(result.ErrorData ?? new { Message = result.Message })
            };
        }

        [HttpPost("register-employer")]
        [ProducesResponseType(typeof(LoginResponseDTO), StatusCodes.Status200OK)]
        [ProducesResponseType(StatusCodes.Status400BadRequest)]
        [ProducesResponseType(StatusCodes.Status500InternalServerError)]
        public async Task<IActionResult> RegisterEmployer([FromBody] EmployerRegisterRequestDTO model)
        {
            if (!ModelState.IsValid) return BadRequest(ModelState);

            bool isAuthenticated = User?.Identity?.IsAuthenticated == true;
            string? loggedInIdentityId = isAuthenticated
                ? (User!.FindFirstValue(ClaimTypes.NameIdentifier) ?? User!.FindFirstValue(JwtRegisteredClaimNames.Sub))
                : null;
            string? loggedInEmail = isAuthenticated ? User!.FindFirstValue(ClaimTypes.Email)?.Trim() : null;
            int? loggedInDomainUserId = isAuthenticated && int.TryParse(User!.FindFirstValue("UserId"), out var uid) ? uid : null;

            var result = await _authService.RegisterEmployerAsync(
                model,
                isAuthenticated,
                loggedInIdentityId,
                loggedInEmail,
                loggedInDomainUserId);

            return result.Status switch
            {
                ServiceResultStatus.Ok => Ok(result.Data),
                ServiceResultStatus.InternalServerError => StatusCode(500, result.ErrorData ?? new { Error = result.Message }),
                _ => BadRequest(result.ErrorData ?? new { Message = result.Message })
            };
        }

        [HttpPost("login")]
        [ProducesResponseType(typeof(LoginResponseDTO), StatusCodes.Status200OK)]
        [ProducesResponseType(StatusCodes.Status400BadRequest)]
        [ProducesResponseType(StatusCodes.Status401Unauthorized)]
        public async Task<ActionResult<LoginResponseDTO>> Login([FromBody] LoginRequestDTO model)
        {
            var result = await _authService.LoginAsync(model);
            return result.Status switch
            {
                ServiceResultStatus.Ok => Ok(result.Data),
                ServiceResultStatus.Unauthorized => Unauthorized(result.ErrorData ?? new { Message = result.Message }),
                _ => BadRequest(result.ErrorData ?? new { Message = result.Message })
            };
        }

        [HttpPost("admin-login")]
        [ProducesResponseType(typeof(LoginResponseDTO), StatusCodes.Status200OK)]
        [ProducesResponseType(StatusCodes.Status400BadRequest)]
        [ProducesResponseType(StatusCodes.Status401Unauthorized)]
        public async Task<ActionResult<LoginResponseDTO>> LoginAdmin([FromBody] LoginRequestDTO request)
        {
            var result = await _authService.LoginAdminAsync(request);
            return result.Status switch
            {
                ServiceResultStatus.Ok => Ok(result.Data),
                ServiceResultStatus.Unauthorized => Unauthorized(result.ErrorData ?? new { Message = result.Message }),
                _ => BadRequest(result.ErrorData ?? new { Message = result.Message })
            };
        }

        [HttpGet("google-response")]
        public async Task<IActionResult> GoogleResponse()
        {
            var authenticateResult = await HttpContext.AuthenticateAsync(IdentityConstants.ExternalScheme);
            if (!authenticateResult.Succeeded)
                return BadRequest("Lỗi xác thực Google.");

            var claims = authenticateResult.Principal.Identities.FirstOrDefault()?.Claims;
            var email = claims?.FirstOrDefault(c => c.Type == ClaimTypes.Email)?.Value;
            var fullName = claims?.FirstOrDefault(c => c.Type == ClaimTypes.Name)?.Value;
            var googleId = claims?.FirstOrDefault(c => c.Type == ClaimTypes.NameIdentifier)?.Value;
            var avatar = authenticateResult.Principal.FindFirst("picture")?.Value
                ?? authenticateResult.Principal.FindFirst("urn:google:picture")?.Value
                ?? authenticateResult.Principal.FindFirst("http://schemas.xmlsoap.org/ws/2005/05/identity/claims/uri")?.Value;

            var result = await _authService.HandleGoogleCallbackAsync(email, fullName, googleId, avatar);
            if (result.Data?.ShouldSignOutExternal == true)
            {
                await HttpContext.SignOutAsync(IdentityConstants.ExternalScheme);
            }

            return result.Status switch
            {
                ServiceResultStatus.Ok => Redirect(result.Data!.RedirectUrl!),
                ServiceResultStatus.InternalServerError => StatusCode(500, result.Message),
                _ => BadRequest(result.Message)
            };
        }

        [HttpGet("google-login")]
        public IActionResult GoogleLogin()
        {
            var redirectUrl = Url.Action("GoogleResponse", "Auth");
            var properties = _signInManager.ConfigureExternalAuthenticationProperties("Google", redirectUrl);
            return Challenge(properties, "Google");
        }

        [HttpGet("facebook-login")]
        public async Task<IActionResult> FacebookLogin([FromServices] IAuthenticationSchemeProvider schemes)
        {
            if (await schemes.GetSchemeAsync("Facebook") == null)
                return StatusCode(503, new { message = "Chưa cấu hình App ID/App Secret để đăng nhập Facebook." });
            return Challenge(_signInManager.ConfigureExternalAuthenticationProperties("Facebook", Url.Action(nameof(FacebookResponse), "Auth")), "Facebook");
        }

        [HttpGet("facebook-response")]
        public async Task<IActionResult> FacebookResponse()
        {
            var info = await _signInManager.GetExternalLoginInfoAsync();
            var result = await _authService.HandleFacebookCallbackAsync(info);
            if (result.Data?.ShouldSignOutExternal == true)
            {
                await HttpContext.SignOutAsync(IdentityConstants.ExternalScheme);
            }

            return result.Status switch
            {
                ServiceResultStatus.Ok => Redirect(result.Data!.RedirectUrl!),
                ServiceResultStatus.Conflict => Conflict(new { message = result.Message }),
                ServiceResultStatus.InternalServerError => StatusCode(500, new { message = result.Message }),
                _ => BadRequest(new { message = result.Message })
            };
        }
    }
}
