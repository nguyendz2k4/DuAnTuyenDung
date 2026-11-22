using AutoMapper;
using DoAnTotNghiep.Common;
using DoAnTotNghiep.Features.admin.JobPosts.DTO;
using DoAnTotNghiep.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.DependencyInjection;

namespace DoAnTotNghiep.Features.admin.JobPosts
{
    public class JobPostModerationDTO
    {
        public string? Reason { get; set; }
        public string? Message { get; set; }
    }

    [ApiController]
    [Authorize(Roles = "Admin,Support,Employer")]
    [Route("api/admin/job-posts")]
    public class JobPostsController : ControllerBase
    {
        private readonly IJobPostService _jobPostService;

        [ActivatorUtilitiesConstructor]
        public JobPostsController(IJobPostService jobPostService)
        {
            _jobPostService = jobPostService;
        }

        public JobPostsController(IMapper mapper, AppDbContext context, IJobPostService? jobPostService = null)
        {
            _jobPostService = jobPostService ?? new JobPostService(mapper, context);
        }

        [HttpPost]
        [HttpPost("/api/employer/jobs")]
        [Authorize(Roles = "Employer")]
        public async Task<ActionResult<CreateJobPostsDTO>> JobPosts([FromForm] CreateJobPostsDTO model)
        {
            if (!ModelState.IsValid) return BadRequest(ModelState);
            try
            {
                if (!int.TryParse(User.FindFirst("UserId")?.Value, out var userId))
                    return Unauthorized();

                bool isAdmin = User.IsInRole("Admin") || User.IsInRole("Support");
                bool isEmployer = User.IsInRole("Employer");

                var result = await _jobPostService.CreateJobPostAsync(model, userId, isAdmin, isEmployer);

                return result.Status switch
                {
                    JobPostResultStatus.Ok => Ok(result.Data),
                    JobPostResultStatus.NotFound => NotFound(new { message = result.Message }),
                    JobPostResultStatus.Forbidden => StatusCode(StatusCodes.Status403Forbidden, new { message = result.Message }),
                    _ => BadRequest(new { message = result.Message })
                };
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { Message = "Lỗi server", error = ex.Message });
            }
        }

        [HttpGet("/api/admin/employers"), Authorize(Roles = "Admin,Support")]
        public async Task<IActionResult> Employers() => Ok(await _jobPostService.GetEmployersAsync());

        [HttpGet]
        public async Task<IActionResult> GetPosts()
        {
            int userId = int.Parse(User.FindFirst("UserId")!.Value);
            bool isAdminOrSupport = User.IsInRole("Admin") || User.IsInRole("Support");
            return Ok(await _jobPostService.GetPostsAsync(userId, isAdminOrSupport));
        }

        [HttpPut("{id:int}/remove"), Authorize(Roles = "Admin,Support")]
        [HttpPut("{id:int}/violate"), Authorize(Roles = "Admin,Support")]
        public async Task<IActionResult> RemoveViolatingPost(int id, [FromBody] JobPostModerationDTO? model = null)
        {
            bool isAdminOrSupport = User.IsInRole("Admin") || User.IsInRole("Support");
            var result = await _jobPostService.RemoveViolatingPostAsync(id, isAdminOrSupport, model);
            return MapResult(result);
        }

        [HttpPost("{id:int}/remind"), Authorize(Roles = "Admin,Support")]
        [HttpPost("{id:int}/warn"), Authorize(Roles = "Admin,Support")]
        public async Task<IActionResult> RemindEmployer(int id, [FromBody] JobPostModerationDTO? model = null)
        {
            bool isAdminOrSupport = User.IsInRole("Admin") || User.IsInRole("Support");
            var result = await _jobPostService.RemindEmployerAsync(id, isAdminOrSupport, model);
            return MapResult(result);
        }

        [HttpPut("{id:int}/restore"), Authorize(Roles = "Admin,Support")]
        [HttpPut("{id:int}/approve"), Authorize(Roles = "Admin,Support")]
        public async Task<IActionResult> RestoreOrApprove(int id)
        {
            bool isAdminOrSupport = User.IsInRole("Admin") || User.IsInRole("Support");
            var result = await _jobPostService.RestoreOrApproveAsync(id, isAdminOrSupport);
            return MapResult(result);
        }

        private IActionResult MapResult(ServiceResult<object> result) => result.Status switch
        {
            ServiceResultStatus.Ok => Ok(result.Data),
            ServiceResultStatus.NotFound => NotFound(new { message = result.Message }),
            ServiceResultStatus.Forbidden => StatusCode(StatusCodes.Status403Forbidden, new { message = result.Message }),
            _ => BadRequest(new { message = result.Message })
        };
    }
}
