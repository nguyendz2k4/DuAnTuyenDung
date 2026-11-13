using DoAnTotNghiep.Common;
using DoAnTotNghiep.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.DependencyInjection;

namespace DoAnTotNghiep.Features.users.Applications;

[ApiController]
[Authorize]
[Route("api/applications")]
public class ApplicationsController : ControllerBase
{
    private readonly IApplicationService _applicationService;

    [ActivatorUtilitiesConstructor]
    public ApplicationsController(IApplicationService applicationService)
    {
        _applicationService = applicationService;
    }

    public ApplicationsController(AppDbContext context, IWebHostEnvironment environment, IApplicationService? applicationService = null)
    {
        _applicationService = applicationService ?? new ApplicationService(context, environment);
    }

    [HttpPost]
    [Authorize(Roles = "JobSeeker")]
    [RequestSizeLimit(6 * 1024 * 1024)]
    public async Task<IActionResult> Apply([FromForm] ApplyJobDTO model)
    {
        int userId = int.Parse(User.FindFirst("UserId")!.Value);
        var result = await _applicationService.ApplyAsync(model, userId);

        return result.Status switch
        {
            ServiceResultStatus.Ok => Ok(result.Data),
            ServiceResultStatus.NotFound => NotFound(new { message = result.Message }),
            ServiceResultStatus.Conflict => Conflict(new { message = result.Message }),
            _ => BadRequest(new { message = result.Message })
        };
    }

    [HttpGet]
    [Authorize(Roles = "JobSeeker")]
    public async Task<IActionResult> GetMine(int page = 1, int limit = 10, string? status = null, string? q = null)
    {
        int userId = int.Parse(User.FindFirst("UserId")!.Value);
        return Ok(await _applicationService.GetMineAsync(userId, page, limit, status, q));
    }

    [HttpGet("{id:int}/cv")]
    public async Task<IActionResult> DownloadCv(int id)
    {
        int userId = int.Parse(User.FindFirst("UserId")!.Value);
        bool isAdmin = User.IsInRole("Admin");
        var result = await _applicationService.GetCvForDownloadAsync(id, userId, isAdmin);

        return result.Status switch
        {
            ServiceResultStatus.Ok => PhysicalFile(result.Data!.FilePath, result.Data.ContentType, result.Data.FileName),
            ServiceResultStatus.Forbidden => Forbid(),
            _ => NotFound()
        };
    }
}
