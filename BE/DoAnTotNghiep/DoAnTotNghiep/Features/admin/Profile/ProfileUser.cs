using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using DoAnTotNghiep.Features.admin.Accounts.DTO;
using DoAnTotNghiep.Features.admin.Profile.DTO;
using DoAnTotNghiep.Models;
using AutoMapper;
using Microsoft.AspNetCore.Authorization;

namespace DoAnTotNghiep.Features.admin.Profile
{
    [ApiController]
    [Authorize]
    [Route("api/profile")]
    public class ProfileUser : ControllerBase
    {
        private readonly AppDbContext _context;
        private readonly IMapper _mapper;

        public ProfileUser(AppDbContext context, IMapper mapper)
        {
            _context = context;
            _mapper = mapper;
        }

        [HttpGet("{id}")]
        public async Task<ActionResult<UserInfor>> Profile(int id)
        {
            int currentUserId = int.Parse(User.FindFirst("UserId")!.Value);
            if (id != currentUserId && !User.IsInRole("Admin")) return Forbid();
            var user = await _context.DomainUsers
                .AsNoTracking()
                .FirstOrDefaultAsync(u => u.UserId == id);

            if (user == null)
                return NotFound();

            var result = _mapper.Map<UserInfor>(user);

            var profile = await _context.UserProfiles.AsNoTracking().FirstOrDefaultAsync(p => p.UserId == id);
            var employer = await _context.Employers.AsNoTracking().Include(e => e.Industry).FirstOrDefaultAsync(e => e.UserId == id);
            var roles = await (from ur in _context.UserRoles join r in _context.Roles on ur.RoleId equals r.Id
                               where ur.UserId == user.IdentityUserId select r.Name).ToListAsync();
            return Ok(new
            {
                result.FullName,
                result.Avatar,
                result.Status,
                phone = profile?.Phone,
                address = profile?.Address,
                accountType = roles.Contains("Admin") ? "Admin" : roles.Contains("Employer") ? "Employer" : "JobSeeker",
                companyName = employer?.CompanyName,
                companyWebsite = employer?.CompanyWebsite,
                companyAddress = employer?.Address,
                companyPhone = employer?.Phone,
                companySize = employer?.CompanySize,
                nameIndustry = employer?.MainIndustry ?? employer?.Industry?.NameIndustry,
                mainIndustry = employer?.MainIndustry ?? employer?.Industry?.NameIndustry,
                businessSectors = employer?.BusinessSectors,
                vision = employer?.Vision,
                mission = employer?.Mission,
                foundedYear = employer?.FoundedYear,
                averageAge = employer?.AverageAge,
                mapEmbedUrl = employer?.MapEmbedUrl,
                latitude = employer?.Latitude,
                longitude = employer?.Longitude,
                companyBenefits = employer?.CompanyBenefits,
                companyImages = employer?.CompanyImages,
                logo = employer?.Logo,
                description = employer?.Description,
                approvalStatus = employer?.ApprovalStatus,
                isProfileCompleted = employer?.IsProfileCompleted ?? false
            });
        }

        [HttpPut]
        public async Task<IActionResult> Update(UpdateProfileDTO model)
        {
            int userId = int.Parse(User.FindFirst("UserId")!.Value);
            var user = await _context.DomainUsers.FindAsync(userId);
            if (user == null) return NotFound();
            user.FullName = model.FullName.Trim();
            user.UpdatedAt = DateTime.Now;
            var profile = await _context.UserProfiles.FirstOrDefaultAsync(p => p.UserId == userId);
            if (profile == null)
            {
                profile = new UserProfile { UserId = userId, CreatedAt = DateTime.Now };
                _context.UserProfiles.Add(profile);
            }
            profile.FullName = user.FullName; profile.Phone = model.Phone; profile.Address = model.Address;
            profile.UpdatedAt = DateTime.Now;
            var seeker = await _context.JobSeekers.FirstOrDefaultAsync(s => s.UserId == userId);
            if (seeker != null) { seeker.Phone = model.Phone; seeker.Address = model.Address; }
            await _context.SaveChangesAsync();
            return Ok(new { success = true, message = "Đã cập nhật hồ sơ." });
        }
    }
}
