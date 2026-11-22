using DoAnTotNghiep.Common;
using DoAnTotNghiep.Features.admin.Profile.DTO;
using DoAnTotNghiep.Features.users.Auth.DTO;
using DoAnTotNghiep.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.DependencyInjection;
using System.Security.Claims;

namespace DoAnTotNghiep.Features.users.Companies;

[ApiController]
[Route("api/employer")]
public class EmployerController : ControllerBase
{
    private readonly IEmployerService _employerService;

    [ActivatorUtilitiesConstructor]
    public EmployerController(IEmployerService employerService)
    {
        _employerService = employerService;
    }

    public EmployerController(
        AppDbContext context,
        UserManager<ApplicationUser>? userManager = null,
        IConfiguration? configuration = null,
        IEmployerService? employerService = null)
    {
        _employerService = employerService ?? new EmployerService(context, userManager, configuration);
    }

    private Task<int?> ResolveDomainUserIdAsync()
    {
        int? claimUserId = int.TryParse(User.FindFirst("UserId")?.Value, out var uid) ? uid : null;
        string? identityId = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
        return _employerService.ResolveDomainUserIdAsync(claimUserId, identityId);
    }

    [Authorize(Roles = "Admin,Employer")]
    [HttpGet("profile")]
    public async Task<IActionResult> GetProfile()
    {
        var userId = await ResolveDomainUserIdAsync();
        if (userId == null) return Unauthorized();

        return Ok(await _employerService.GetProfileAsync(userId.Value));
    }

    [Authorize(Roles = "Admin,Employer")]
    [HttpPut("profile")]
    public async Task<IActionResult> Update([FromBody] UpdateEmployerDTO model)
    {
        var userId = await ResolveDomainUserIdAsync();
        if (userId == null) return Unauthorized();

        return Ok(await _employerService.UpdateProfileAsync(userId.Value, model));
    }

    [AllowAnonymous]
    [HttpGet("resolve-map-url")]
    public async Task<IActionResult> ResolveMapUrl([FromQuery] string? url)
    {
        var result = await _employerService.ResolveMapUrlAsync(url);
        return MapResult(result);
    }

    [Authorize(Roles = "Admin,Employer")]
    [HttpPost("upload-image")]
    public async Task<IActionResult> UploadCompanyImage(IFormFile file)
    {
        var result = await _employerService.UploadCompanyImageAsync(file);
        return MapResult(result);
    }

    [Authorize]
    [HttpGet("my-status")]
    public async Task<IActionResult> GetMyEmployerStatus()
    {
        var userId = await ResolveDomainUserIdAsync();
        if (userId == null) return Unauthorized();

        var result = await _employerService.GetMyEmployerStatusAsync(userId.Value);
        if (result.Status == ServiceResultStatus.NotFound) return NotFound();
        return MapResult(result);
    }

    [Authorize(Roles = "Admin,Support")]
    [HttpGet("/api/admin/employers/pending")]
    public async Task<IActionResult> GetPendingEmployers()
    {
        return Ok(await _employerService.GetPendingEmployersAsync());
    }

    [Authorize(Roles = "Admin,Support")]
    [HttpPut("/api/admin/employers/{id:int}/approve")]
    public async Task<IActionResult> ApproveEmployer(int id, [FromQuery] int? userId = null)
    {
        var result = await _employerService.ApproveEmployerAsync(id, userId);
        return MapResult(result);
    }

    [Authorize(Roles = "Admin,Support")]
    [HttpPut("/api/admin/users/{userId:int}/approve-employer")]
    public Task<IActionResult> ApproveEmployerByUserId(int userId)
    {
        return ApproveEmployer(userId, userId);
    }

    [Authorize(Roles = "Admin,Support")]
    [HttpPut("/api/admin/employers/{id:int}/reject")]
    public async Task<IActionResult> RejectEmployer(int id, [FromQuery] int? userId = null)
    {
        var result = await _employerService.RejectEmployerAsync(id, userId);
        return MapResult(result);
    }

    [Authorize(Roles = "Admin,Support")]
    [HttpPut("/api/admin/users/{userId:int}/reject-employer")]
    public Task<IActionResult> RejectEmployerByUserId(int userId)
    {
        return RejectEmployer(userId, userId);
    }

    [AllowAnonymous]
    [HttpPost("inquiries")]
    public async Task<IActionResult> SubmitContactInquiry([FromBody] EmployerContactInquiryDTO model)
    {
        if (!ModelState.IsValid) return BadRequest(ModelState);
        return Ok(await _employerService.SubmitContactInquiryAsync(model));
    }

    private IActionResult MapResult(ServiceResult<object> result) => result.Status switch
    {
        ServiceResultStatus.Ok => Ok(result.Data),
        ServiceResultStatus.NotFound => string.IsNullOrEmpty(result.Message) ? NotFound() : NotFound(new { message = result.Message }),
        ServiceResultStatus.Forbidden => StatusCode(StatusCodes.Status403Forbidden, new { message = result.Message }),
        _ => BadRequest(new { message = result.Message })
    };
}
