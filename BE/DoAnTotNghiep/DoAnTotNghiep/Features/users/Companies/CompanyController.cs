using DoAnTotNghiep.Models;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace DoAnTotNghiep.Features.users.Companies
{
    [ApiController]
    [Route("api/companies")]
    public class CompanyController : ControllerBase
    {
        private readonly AppDbContext _context;

        public CompanyController(AppDbContext context)
        {
            _context = context;
        }

        [HttpGet]
        public async Task<ActionResult<List<CompanyListDto>>> GetEmployers()
        {
            var result = await _context.JobPosts
                .AsNoTracking()
                .Where(j => j.EmployerId != null)
                .GroupBy(j => new
                {
                    j.EmployerId,
                    CompanyName = j.Employer != null ? j.Employer.CompanyName : null,
                    Logo = j.Employer != null ? j.Employer.Logo : null
                })
                .Select(g => new CompanyListDto
                {
                    EmployerId = g.Key.EmployerId,
                    CompanyName = g.Key.CompanyName,
                    CompanyLogo = !string.IsNullOrWhiteSpace(g.Key.Logo)
                        ? g.Key.Logo
                        : g.Where(x => x.Images != null && x.Images != "").Select(x => x.Images).FirstOrDefault(),
                    JobCount = g.Count()
                })
                .ToListAsync();

            return Ok(result);
        }
    }
}
