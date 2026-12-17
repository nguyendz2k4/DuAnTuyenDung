using DoAnTotNghiep.Common;
using DoAnTotNghiep.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.DependencyInjection;
using System.Security.Claims;

namespace DoAnTotNghiep.Features.users.Packages;

[ApiController]
[Route("api/packages")]
public class PackagesController : ControllerBase
{
    private readonly IPackageService _packageService;

    [ActivatorUtilitiesConstructor]
    public PackagesController(IPackageService packageService)
    {
        _packageService = packageService;
    }

    public PackagesController(AppDbContext context, IPackageService? packageService = null)
    {
        _packageService = packageService ?? new PackageService(context);
    }

    private Task<int?> ResolveDomainUserIdAsync()
    {
        int? claimUserId = int.TryParse(User.FindFirst("UserId")?.Value, out var uid) ? uid : null;
        string? identityId = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
        return _packageService.ResolveDomainUserIdAsync(claimUserId, identityId);
    }

    [HttpGet]
    [HttpGet("/api/admin/packages")]
    public async Task<IActionResult> GetPackages() => Ok(await _packageService.GetPackagesAsync());

    [HttpPost]
    [HttpPost("/api/admin/packages")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> CreatePackage([FromBody] SaveServicePackageDTO model)
    {
        if (!ModelState.IsValid) return BadRequest(ModelState);
        var result = await _packageService.CreatePackageAsync(model, User.IsInRole("Admin"));
        return MapResult(result);
    }

    [HttpPut("{id:int}")]
    [HttpPut("/api/admin/packages/{id:int}")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> UpdatePackage(int id, [FromBody] SaveServicePackageDTO model)
    {
        if (!ModelState.IsValid) return BadRequest(ModelState);
        var result = await _packageService.UpdatePackageAsync(id, model, User.IsInRole("Admin"));
        return MapResult(result);
    }

    [HttpDelete("{id:int}")]
    [HttpDelete("/api/admin/packages/{id:int}")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> DeletePackage(int id)
    {
        var result = await _packageService.DeletePackageAsync(id, User.IsInRole("Admin"));
        return MapResult(result);
    }

    [HttpPost("standardize")]
    [HttpPost("/api/admin/packages/standardize")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> StandardizePackages()
    {
        var result = await _packageService.StandardizePackagesAsync(User.IsInRole("Admin"));
        return MapResult(result);
    }

    [HttpGet("my-subscription")]
    [Authorize]
    public async Task<IActionResult> GetMySubscription()
    {
        var userId = await ResolveDomainUserIdAsync();
        if (userId == null) return Unauthorized();

        var result = await _packageService.GetMySubscriptionAsync(userId.Value);
        return MapResult(result);
    }

    [HttpDelete("my-subscription/pending/{transactionId:int}")]
    [HttpPost("my-subscription/cancel-pending/{transactionId:int}")]
    [Authorize]
    public async Task<IActionResult> CancelPendingSubscription(int transactionId)
    {
        var userId = await ResolveDomainUserIdAsync();
        if (userId == null) return Unauthorized();

        var result = await _packageService.CancelPendingSubscriptionAsync(transactionId, userId.Value);
        return MapResult(result);
    }

    [HttpPost("my-subscription/cancel-active")]
    [Authorize]
    public async Task<IActionResult> CancelActiveSubscription()
    {
        var userId = await ResolveDomainUserIdAsync();
        if (userId == null) return Unauthorized();

        var result = await _packageService.CancelActiveSubscriptionAsync(userId.Value);
        return MapResult(result);
    }

    [HttpGet("orders/{id:int}"), Authorize(Roles = "Employer")]
    public async Task<IActionResult> GetOrder(int id)
    {
        var userId = await ResolveDomainUserIdAsync();
        return userId == null ? Unauthorized() : MapResult(await _packageService.GetOrderAsync(id, userId.Value));
    }

    [HttpPost("register"), Authorize(Roles = "Employer")]
    public async Task<IActionResult> Register(RegisterPackageDTO model)
    {
        bool isAdmin = User.IsInRole("Admin");
        var userId = isAdmin ? null : await ResolveDomainUserIdAsync();
        var result = await _packageService.RegisterAsync(model, userId, isAdmin);
        return MapResult(result);
    }

    private IActionResult MapResult(ServiceResult<object> result) => result.Status switch
    {
        ServiceResultStatus.Ok => Ok(result.Data),
        ServiceResultStatus.NotFound => NotFound(new { message = result.Message }),
        ServiceResultStatus.Forbidden => StatusCode(StatusCodes.Status403Forbidden, new { message = result.Message }),
        ServiceResultStatus.Unauthorized => Unauthorized(),
        _ => BadRequest(new { message = result.Message })
    };
}
