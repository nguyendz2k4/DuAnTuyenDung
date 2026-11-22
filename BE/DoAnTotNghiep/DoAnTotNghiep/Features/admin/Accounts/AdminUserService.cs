using DoAnTotNghiep.Common;
using DoAnTotNghiep.Features.admin.Accounts.DTO;
using DoAnTotNghiep.Models;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

namespace DoAnTotNghiep.Features.admin.Accounts;

public class AdminUserService : IAdminUserService
{
    private readonly AppDbContext _context;
    private readonly UserManager<ApplicationUser>? _userManager;

    public AdminUserService(AppDbContext context, UserManager<ApplicationUser>? userManager = null)
    {
        _context = context;
        _userManager = userManager;
    }

    public async Task<object> GetUsersAsync(bool includeDeleted = false)
    {
        var users = await (from u in _context.DomainUsers.AsNoTracking()
                           join identity in _context.Users on u.IdentityUserId equals identity.Id
                           where includeDeleted || u.Status != -1
                           orderby u.UserId descending
                           select new { u.UserId, u.FullName, u.Avatar, u.Status, u.CreatedAt, identity.Email, identity.UserName, identity.Id }).ToListAsync();
        var roles = await (from ur in _context.UserRoles join r in _context.Roles on ur.RoleId equals r.Id select new { ur.UserId, r.Name }).ToListAsync();
        var employers = await _context.Employers.AsNoTracking().Select(e => new { e.UserId, e.EmployerId, e.CompanyName, e.ApprovalStatus }).ToListAsync();

        return users.Select(u =>
        {
            var emp = employers.FirstOrDefault(e => e.UserId == u.UserId);
            return new
            {
                user_id = u.UserId,
                full_name = u.FullName,
                avatar = u.Avatar,
                status = u.Status,
                created_at = u.CreatedAt,
                email = u.Email,
                username = u.UserName,
                account_type = roles.Any(r => r.UserId == u.Id && r.Name == "Admin")
                    ? "Admin"
                    : roles.Any(r => r.UserId == u.Id && r.Name == "Support")
                        ? "Support"
                        : roles.Any(r => r.UserId == u.Id && r.Name == "Employer")
                            ? "Employer"
                            : "JobSeeker",
                employer_id = emp?.EmployerId,
                company_name = emp?.CompanyName,
                employer_approval_status = emp?.ApprovalStatus
            };
        }).ToList();
    }

    public async Task<ServiceResult<object>> GetUserDetailAsync(int id)
    {
        var user = await _context.DomainUsers.AsNoTracking().FirstOrDefaultAsync(u => u.UserId == id && u.Status != -1);
        if (user == null)
            return ServiceResult<object>.NotFound();

        var identity = await _context.Users.FindAsync(user.IdentityUserId);
        var profile = await _context.UserProfiles.AsNoTracking().FirstOrDefaultAsync(p => p.UserId == id);
        var employer = await _context.Employers.AsNoTracking().FirstOrDefaultAsync(e => e.UserId == id);
        var seeker = await _context.JobSeekers.AsNoTracking().FirstOrDefaultAsync(s => s.UserId == id);

        return ServiceResult<object>.Ok(new
        {
            user_id = id,
            full_name = user.FullName,
            username = identity?.UserName,
            email = identity?.Email,
            status = user.Status,
            created_at = user.CreatedAt,
            phone = profile?.Phone ?? seeker?.Phone,
            address = profile?.Address ?? seeker?.Address,
            bio = profile?.Bio,
            education_level = seeker?.EducationLevel,
            experience_years = seeker?.ExperienceYears,
            skills = seeker?.Skills,
            company_name = employer?.CompanyName,
            company_website = employer?.CompanyWebsite,
            company_address = employer?.Address,
            company_phone = employer?.Phone,
            company_description = employer?.Description,
            employer_approval_status = employer?.ApprovalStatus
        });
    }

    public async Task<ServiceResult<object>> DeleteUserAsync(int id, int currentUserId)
    {
        if (id == currentUserId)
            return ServiceResult<object>.BadRequest("Không thể xóa tài khoản đang đăng nhập.");

        var user = await _context.DomainUsers.FindAsync(id);
        if (user == null || user.Status == -1)
            return ServiceResult<object>.NotFound();

        bool admin = await (from ur in _context.UserRoles
                            join r in _context.Roles on ur.RoleId equals r.Id
                            where ur.UserId == user.IdentityUserId && r.Name == "Admin"
                            select ur).AnyAsync();
        if (admin)
            return ServiceResult<object>.BadRequest("Không thể xóa tài khoản quản trị tại đây.");

        user.Status = -1;
        user.UpdatedAt = DateTime.Now;
        var jobs = await _context.JobPosts.Where(j => j.Employer!.UserId == id).ToListAsync();
        foreach (var job in jobs) job.Status = "closed";
        await _context.SaveChangesAsync();

        return ServiceResult<object>.Ok(new { success = true });
    }

    public async Task<ServiceResult<object>> RestoreUserAsync(int id)
    {
        var user = await _context.DomainUsers.FindAsync(id);
        if (user == null)
            return ServiceResult<object>.NotFound();

        user.Status = 1;
        user.UpdatedAt = DateTime.Now;
        await _context.SaveChangesAsync();

        return ServiceResult<object>.Ok(new { success = true });
    }

    public async Task<ServiceResult<object>> CreateAdminAccountAsync(AccountsDTO model)
    {
        await using var transaction = await _context.Database.BeginTransactionAsync();
        try
        {
            var emailExists = await _context.Users.AnyAsync(u => u.Email == model.Email);
            if (emailExists)
                return ServiceResult<object>.BadRequest("Email đã tồn tại!");

            var identityUser = new ApplicationUser
            {
                UserName = model.Email,
                Email = model.Email,
                EmailConfirmed = true
            };

            var result = await _userManager!.CreateAsync(identityUser, model.Password);
            if (!result.Succeeded)
                return ServiceResult<object>.BadRequest("Không thể tạo tài khoản.", result.Errors);

            var targetRole = string.Equals(model.Role?.Trim(), "Support", StringComparison.OrdinalIgnoreCase)
                ? "Support"
                : "Admin";

            if (!await _context.Roles.AnyAsync(r => r.Name == targetRole))
            {
                _context.Roles.Add(new IdentityRole
                {
                    Name = targetRole,
                    NormalizedName = targetRole.ToUpperInvariant()
                });
                await _context.SaveChangesAsync();
            }

            var roleResult = await _userManager.AddToRoleAsync(identityUser, targetRole);
            if (!roleResult.Succeeded)
                return ServiceResult<object>.BadRequest($"Không thể gán quyền {targetRole}.", roleResult.Errors);

            var newUser = new User
            {
                FullName = model.Username,
                IdentityUserId = identityUser.Id,
                Status = 1,
                CreatedAt = DateTime.Now,
                IsVerified = 1
            };

            _context.DomainUsers.Add(newUser);
            await _context.SaveChangesAsync();

            _context.UserProfiles.Add(new UserProfile
            {
                UserId = newUser.UserId,
                FullName = model.Username,
                CreatedAt = DateTime.Now,
                UpdatedAt = DateTime.Now
            });
            await _context.SaveChangesAsync();

            await transaction.CommitAsync();
            var roleLabel = targetRole == "Support" ? "Người hỗ trợ (Support)" : "Quản trị viên (Admin)";
            return ServiceResult<object>.Created(new
            {
                message = $"Tạo tài khoản {roleLabel} thành công.",
                userId = newUser.UserId,
                role = targetRole
            });
        }
        catch
        {
            await transaction.RollbackAsync();
            throw;
        }
    }
}
