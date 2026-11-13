using AutoMapper;
using DoAnTotNghiep.Common;
using DoAnTotNghiep.Features.users.Jobs.DTO;
using DoAnTotNghiep.Models;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.DependencyInjection;

namespace DoAnTotNghiep.Features.users.Jobs
{
    [ApiController]
    [Route("api/jobs")]
    public class JobsController : ControllerBase
    {
        private readonly IJobQueryService _jobQueryService;

        [ActivatorUtilitiesConstructor]
        public JobsController(IJobQueryService jobQueryService)
        {
            _jobQueryService = jobQueryService;
        }

        public JobsController(AppDbContext context, IMapper? mapper = null, IJobQueryService? jobQueryService = null)
        {
            _jobQueryService = jobQueryService ?? new JobQueryService(context, mapper);
        }

        [HttpGet("matching")]
        public async Task<IActionResult> GetMatchingJobs()
        {
            return Ok(await _jobQueryService.GetMatchingJobsAsync());
        }

        [HttpGet]
        public async Task<ActionResult<PagedResult<JobListDto>>> GetJob(
            int page = 1,
            int limit = 12,
            string? location = null,
            string? search = null,
            string? salary = null,
            string? experience = null,
            string? education = null,
            int? category_id = null)
        {
            var result = await _jobQueryService.GetJobsAsync(
                page, limit, location, search, salary, experience, education, category_id);
            return Ok(result);
        }

        [HttpGet("{id:int}")]
        public async Task<ActionResult<JobDto>> Detail(int id)
        {
            var result = await _jobQueryService.GetJobDetailAsync(id);
            if (result.Status == ServiceResultStatus.NotFound)
                return NotFound(new { message = result.Message });
            return Ok(result.Data);
        }
    }
}
