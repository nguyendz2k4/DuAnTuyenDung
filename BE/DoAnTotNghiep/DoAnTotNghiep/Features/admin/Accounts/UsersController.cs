using DoAnTotNghiep.Common;
using DoAnTotNghiep.Features.admin.Accounts.DTO;
using DoAnTotNghiep.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.DependencyInjection;

namespace DoAnTotNghiep.Features.admin.Accounts;

[ApiController, Authorize(Roles = "Admin,Support")]
[Route("api/admin/users")]
public class UsersController : ControllerBase
{
    private readonly IAdminUserService _adminUserService;

    [ActivatorUtilitiesConstructor]
    public UsersController(IAdminUserService adminUserService)
    {
        _adminUserService = adminUserService;
    }

    public UsersController(AppDbContext context, UserManager<ApplicationUser>? userManager = null, IAdminUserService? adminUserService = null)
    {
        _adminUserService = adminUserService ?? new AdminUserService(context, userManager);
    }

    [Authorize(Roles = "Admin,Support")]
    [HttpGet]
    public async Task<IActionResult> GetUsers([FromQuery] bool includeDeleted = false)
    {
        return Ok(await _adminUserService.GetUsersAsync(includeDeleted));
    }

    [Authorize(Roles = "Admin,Support")]
    [HttpGet("{id:int}")]
    public async Task<IActionResult> Detail(int id)
    {
        var result = await _adminUserService.GetUserDetailAsync(id);
        if (result.Status == ServiceResultStatus.NotFound) return NotFound();
        return Ok(result.Data);
    }

    [Authorize(Roles = "Admin")]
    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id)
    {
        int userId = int.Parse(User.FindFirst("UserId")!.Value);
        var result = await _adminUserService.DeleteUserAsync(id, userId);

        return result.Status switch
        {
            ServiceResultStatus.Ok => Ok(result.Data),
            ServiceResultStatus.NotFound => NotFound(),
            _ => BadRequest(new { message = result.Message })
        };
    }

    [Authorize(Roles = "Admin")]
    [HttpPut("{id:int}/restore")]
    public async Task<IActionResult> Restore(int id)
    {
        var result = await _adminUserService.RestoreUserAsync(id);
        if (result.Status == ServiceResultStatus.NotFound) return NotFound();
        return Ok(result.Data);
    }

    [Authorize(Roles = "Admin")]
    [HttpPost("admins")]
    public async Task<IActionResult> CreateAdminAccount([FromForm] AccountsDTO model)
    {
        if (!ModelState.IsValid)
            return BadRequest(ModelState);

        var result = await _adminUserService.CreateAdminAccountAsync(model);
        return result.Status switch
        {
            ServiceResultStatus.Created => StatusCode(StatusCodes.Status201Created, result.Data),
            _ => BadRequest(result.ErrorData ?? new { message = result.Message })
        };
    }
}
