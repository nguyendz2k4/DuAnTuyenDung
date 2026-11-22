using DoAnTotNghiep.Common;
using DoAnTotNghiep.Features.users.Auth.DTO;
using DoAnTotNghiep.Models;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;

namespace DoAnTotNghiep.Features.users.Auth
{
    public class AuthService : IAuthService
    {
        private readonly UserManager<ApplicationUser> _userManager;
        private readonly SignInManager<ApplicationUser> _signInManager;
        private readonly AppDbContext _context;
        private readonly IConfiguration _configuration;

        public AuthService(
            UserManager<ApplicationUser> userManager,
            SignInManager<ApplicationUser> signInManager,
            AppDbContext context,
            IConfiguration configuration)
        {
            _userManager = userManager;
            _signInManager = signInManager;
            _context = context;
            _configuration = configuration;
        }

        public async Task<ServiceResult<RegisterResponseDTO>> RegisterAsync(RegisterRequestDTO model)
        {
            await using var transaction = await _context.Database.BeginTransactionAsync();
            try
            {
                var appUser = new ApplicationUser
                {
                    UserName = model.UserName,
                    Email = model.Email,
                    EmailConfirmed = true
                };

                var result = await _userManager.CreateAsync(appUser, model.Password);
                if (!result.Succeeded)
                {
                    return ServiceResult<RegisterResponseDTO>.BadRequest(
                        "Đăng ký không thành công.",
                        new { Errors = result.Errors.Select(e => e.Description) });
                }

                var roleResult = await _userManager.AddToRoleAsync(appUser, "JobSeeker");
                if (!roleResult.Succeeded)
                {
                    return ServiceResult<RegisterResponseDTO>.ServerError(
                        "Không thể gán quyền người dùng.",
                        new { Errors = roleResult.Errors.Select(e => e.Description) });
                }

                var domainUser = new User
                {
                    IdentityUserId = appUser.Id,
                    FullName = model.FullName,
                    Status = 1,
                    CreatedAt = DateTime.Now,
                    UpdatedAt = DateTime.Now,
                    LastLogin = DateTime.Now,
                    IsVerified = 1
                };

                _context.DomainUsers.Add(domainUser);
                await _context.SaveChangesAsync();

                _context.JobSeekers.Add(new JobSeeker { UserId = domainUser.UserId, FullName = model.FullName[..Math.Min(30, model.FullName.Length)] });
                _context.UserProfiles.Add(new UserProfile { UserId = domainUser.UserId, FullName = model.FullName, CreatedAt = DateTime.Now, UpdatedAt = DateTime.Now });
                await _context.SaveChangesAsync();

                await transaction.CommitAsync();

                var token = await GenerateJwtTokenAsync(appUser, domainUser);

                return ServiceResult<RegisterResponseDTO>.Ok(new RegisterResponseDTO
                {
                    Message = "Đăng ký thành công!",
                    UserId = domainUser.UserId,
                    Token = token,
                    User = new UserInfoDTO
                    {
                        Id = domainUser.UserId,
                        FullName = domainUser.FullName,
                        Email = appUser.Email,
                        UserName = appUser.UserName,
                        Avatar = domainUser.Avatar,
                        Role = "JobSeeker"
                    }
                });
            }
            catch (Exception ex)
            {
                await transaction.RollbackAsync();
                return ServiceResult<RegisterResponseDTO>.ServerError(
                    "Lỗi hệ thống: " + ex.Message,
                    new { Error = "Lỗi hệ thống: " + ex.Message });
            }
        }

        public async Task<ServiceResult<object>> RegisterEmployerAsync(
            EmployerRegisterRequestDTO model,
            bool isAuthenticated,
            string? loggedInIdentityId,
            string? loggedInEmail,
            int? loggedInDomainUserId)
        {
            if (!model.AgreeTerms)
            {
                return ServiceResult<object>.BadRequest("Vui lòng đồng ý với Chính sách quyền riêng tư và Điều khoản dịch vụ.");
            }

            var emailTrimmed = model.Email.Trim();

            ApplicationUser? loggedInAppUser = null;
            if (isAuthenticated)
            {
                if (!string.IsNullOrEmpty(loggedInIdentityId))
                {
                    loggedInAppUser = await _userManager.FindByIdAsync(loggedInIdentityId);
                }
                if (loggedInAppUser == null && !string.IsNullOrEmpty(loggedInEmail))
                {
                    loggedInAppUser = await _userManager.FindByEmailAsync(loggedInEmail);
                }
                if (loggedInAppUser == null && loggedInDomainUserId.HasValue)
                {
                    var existingDomain = await _context.DomainUsers.AsNoTracking()
                        .FirstOrDefaultAsync(u => u.UserId == loggedInDomainUserId.Value);
                    if (existingDomain != null && !string.IsNullOrEmpty(existingDomain.IdentityUserId))
                    {
                        loggedInAppUser = await _userManager.FindByIdAsync(existingDomain.IdentityUserId);
                    }
                }
            }

            var existingByEmail = await _userManager.FindByEmailAsync(emailTrimmed);

            if (loggedInAppUser != null)
            {
                if (!string.Equals(loggedInAppUser.Email?.Trim(), emailTrimmed, StringComparison.OrdinalIgnoreCase))
                {
                    return ServiceResult<object>.BadRequest(
                        $"Tài khoản đang đăng nhập ({loggedInAppUser.Email}) không trùng với email đăng ký ({emailTrimmed}). Vui lòng dùng đúng email đang đăng nhập để chuyển đổi sang vai trò Nhà tuyển dụng.");
                }

                if (!string.IsNullOrWhiteSpace(model.Password))
                {
                    if (model.Password.Length < 6)
                    {
                        return ServiceResult<object>.BadRequest("Mật khẩu phải có ít nhất 6 ký tự.");
                    }
                    if (!string.IsNullOrEmpty(model.ConfirmPassword) && model.Password != model.ConfirmPassword)
                    {
                        return ServiceResult<object>.BadRequest("Mật khẩu xác nhận không khớp.");
                    }
                }
            }
            else
            {
                if (existingByEmail != null)
                {
                    return ServiceResult<object>.BadRequest(
                        "Email này đã được đăng ký tài khoản trên hệ thống. Vui lòng đăng nhập bằng tài khoản có email này trước để gửi yêu cầu nâng cấp Nhà tuyển dụng.");
                }

                if (string.IsNullOrWhiteSpace(model.Password) || model.Password.Length < 6)
                {
                    return ServiceResult<object>.BadRequest("Mật khẩu phải có ít nhất 6 ký tự.");
                }

                if (!string.IsNullOrEmpty(model.ConfirmPassword) && model.Password != model.ConfirmPassword)
                {
                    return ServiceResult<object>.BadRequest("Mật khẩu xác nhận không khớp.");
                }
            }

            await using var transaction = await _context.Database.BeginTransactionAsync();
            try
            {
                var now = DateTime.Now;
                var fullName = model.FullName.Trim();
                var companyName = model.CompanyName.Trim();
                var phone = model.Phone.Trim();
                var gender = model.Gender.Trim();
                var fullAddress = $"{model.Ward.Trim()}, {model.WorkLocation.Trim()}";

                ApplicationUser appUser;
                User? domainUser;

                if (loggedInAppUser != null)
                {
                    appUser = loggedInAppUser;
                    appUser.EmailConfirmed = true;

                    if (!string.IsNullOrWhiteSpace(model.Password))
                    {
                        if (await _userManager.HasPasswordAsync(appUser))
                        {
                            var removePassResult = await _userManager.RemovePasswordAsync(appUser);
                            if (!removePassResult.Succeeded)
                            {
                                return ServiceResult<object>.BadRequest(
                                    "Không thể cập nhật mật khẩu.",
                                    new { Errors = removePassResult.Errors.Select(e => e.Description) });
                            }
                        }

                        var addPassResult = await _userManager.AddPasswordAsync(appUser, model.Password);
                        if (!addPassResult.Succeeded)
                        {
                            return ServiceResult<object>.BadRequest(
                                "Không thể thiết lập mật khẩu.",
                                new { Errors = addPassResult.Errors.Select(e => e.Description) });
                        }
                    }

                    var currentRoles = await _userManager.GetRolesAsync(appUser);
                    if (currentRoles.Count == 0)
                    {
                        await _userManager.AddToRoleAsync(appUser, "JobSeeker");
                    }

                    domainUser = await _context.DomainUsers.FirstOrDefaultAsync(u => u.IdentityUserId == appUser.Id);
                    if (domainUser == null)
                    {
                        domainUser = new User
                        {
                            IdentityUserId = appUser.Id,
                            FullName = fullName[..Math.Min(100, fullName.Length)],
                            Status = 1,
                            CreatedAt = now,
                            UpdatedAt = now,
                            LastLogin = now,
                            IsVerified = 1
                        };
                        _context.DomainUsers.Add(domainUser);
                        await _context.SaveChangesAsync();
                    }
                    else
                    {
                        domainUser.FullName = fullName[..Math.Min(100, fullName.Length)];
                        domainUser.Status = 1;
                        domainUser.IsVerified = 1;
                        domainUser.UpdatedAt = now;
                        domainUser.LastLogin = now;
                        await _context.SaveChangesAsync();
                    }
                }
                else
                {
                    appUser = new ApplicationUser
                    {
                        UserName = emailTrimmed,
                        Email = emailTrimmed,
                        EmailConfirmed = true
                    };

                    var result = await _userManager.CreateAsync(appUser, model.Password!);
                    if (!result.Succeeded)
                    {
                        return ServiceResult<object>.BadRequest(
                            "Không thể tạo tài khoản.",
                            new { Errors = result.Errors.Select(e => e.Description) });
                    }

                    var roleResult = await _userManager.AddToRoleAsync(appUser, "JobSeeker");
                    if (!roleResult.Succeeded)
                    {
                        return ServiceResult<object>.ServerError(
                            "Không thể gán quyền.",
                            new { Errors = roleResult.Errors.Select(e => e.Description) });
                    }

                    domainUser = new User
                    {
                        IdentityUserId = appUser.Id,
                        FullName = fullName[..Math.Min(100, fullName.Length)],
                        Status = 1,
                        CreatedAt = now,
                        UpdatedAt = now,
                        LastLogin = now,
                        IsVerified = 1
                    };

                    _context.DomainUsers.Add(domainUser);
                    await _context.SaveChangesAsync();
                }

                var userProfile = await _context.UserProfiles.FirstOrDefaultAsync(p => p.UserId == domainUser.UserId);
                if (userProfile == null)
                {
                    _context.UserProfiles.Add(new UserProfile
                    {
                        UserId = domainUser.UserId,
                        FullName = fullName[..Math.Min(255, fullName.Length)],
                        Phone = phone[..Math.Min(20, phone.Length)],
                        Address = fullAddress[..Math.Min(255, fullAddress.Length)],
                        Bio = $"Giới tính: {gender} | Công ty: {companyName}",
                        CreatedAt = now,
                        UpdatedAt = now
                    });
                }
                else
                {
                    userProfile.FullName = fullName[..Math.Min(255, fullName.Length)];
                    userProfile.Phone = phone[..Math.Min(20, phone.Length)];
                    userProfile.Address = fullAddress[..Math.Min(255, fullAddress.Length)];
                    userProfile.Bio = $"Giới tính: {gender} | Công ty: {companyName}";
                    userProfile.UpdatedAt = now;
                }

                var employer = await _context.Employers.FirstOrDefaultAsync(e => e.UserId == domainUser.UserId);
                if (employer == null)
                {
                    employer = new Employer
                    {
                        UserId = domainUser.UserId,
                        CompanyName = companyName[..Math.Min(100, companyName.Length)],
                        Phone = phone[..Math.Min(15, phone.Length)],
                        Address = fullAddress[..Math.Min(255, fullAddress.Length)],
                        Description = $"Đại diện tuyển dụng: {fullName} ({gender}) - Khu vực: {fullAddress}",
                        ApprovalStatus = "pending",
                        IsProfileCompleted = false
                    };
                    _context.Employers.Add(employer);
                }
                else
                {
                    employer.CompanyName = companyName[..Math.Min(100, companyName.Length)];
                    employer.Phone = phone[..Math.Min(15, phone.Length)];
                    employer.Address = fullAddress[..Math.Min(255, fullAddress.Length)];
                    if (string.IsNullOrWhiteSpace(employer.Description))
                    {
                        employer.Description = $"Đại diện tuyển dụng: {fullName} ({gender}) - Khu vực: {fullAddress}";
                    }
                    if (!string.Equals(employer.ApprovalStatus, "approved", StringComparison.OrdinalIgnoreCase))
                    {
                        employer.ApprovalStatus = "pending";
                    }
                }

                var adminUserIds = await (from u in _context.DomainUsers.AsNoTracking()
                                          join ur in _context.UserRoles.AsNoTracking() on u.IdentityUserId equals ur.UserId
                                          join r in _context.Roles.AsNoTracking() on ur.RoleId equals r.Id
                                          where u.Status == 1 && (r.Name == "Admin" || r.Name == "Support")
                                          select u.UserId).Distinct().ToListAsync();
                if (adminUserIds.Count == 0)
                {
                    var fallbackAdmin = await _context.DomainUsers.AsNoTracking()
                        .Where(u => u.Status == 1)
                        .OrderBy(u => u.UserId)
                        .FirstOrDefaultAsync()
                        ?? await _context.DomainUsers.AsNoTracking().OrderBy(u => u.UserId).FirstOrDefaultAsync();
                    if (fallbackAdmin != null)
                    {
                        adminUserIds.Add(fallbackAdmin.UserId);
                    }
                }
                foreach (var adminUserId in adminUserIds)
                {
                    _context.Notifications.Add(new Notification
                    {
                        UserId = adminUserId,
                        Type = "emp_register",
                        Title = $"Yêu cầu duyệt NTD: {companyName}",
                        Content = $"Người đại diện: {fullName} ({emailTrimmed}) | SĐT: {phone} | Địa chỉ: {fullAddress}",
                        IsRead = 0,
                        CreatedAt = now
                    });
                }

                await _context.SaveChangesAsync();
                await transaction.CommitAsync();

                var token = await GenerateJwtTokenAsync(appUser, domainUser);
                var primaryRole = await GetPrimaryRoleAsync(appUser);

                return ServiceResult<object>.Ok(new
                {
                    Message = "Đã gửi yêu cầu đăng ký Nhà tuyển dụng thành công! Tài khoản của bạn đang chờ Admin phê duyệt.",
                    UserId = domainUser.UserId,
                    Token = token,
                    User = new UserInfoDTO
                    {
                        Id = domainUser.UserId,
                        FullName = domainUser.FullName,
                        Email = appUser.Email,
                        UserName = appUser.UserName,
                        Avatar = domainUser.Avatar,
                        Role = string.IsNullOrEmpty(primaryRole) ? "JobSeeker" : primaryRole,
                        EmployerApprovalStatus = employer.ApprovalStatus,
                        IsProfileCompleted = employer.IsProfileCompleted
                    }
                });
            }
            catch (Exception ex)
            {
                await transaction.RollbackAsync();
                return ServiceResult<object>.ServerError(
                    "Lỗi hệ thống: " + ex.Message,
                    new { Error = "Lỗi hệ thống: " + ex.Message });
            }
        }

        public async Task<ServiceResult<LoginResponseDTO>> LoginAsync(LoginRequestDTO model)
        {
            var appUser = await _userManager.Users
                .AsNoTracking()
                .FirstOrDefaultAsync(u => u.Email == model.UserName || u.UserName == model.UserName);

            if (appUser == null)
                return ServiceResult<LoginResponseDTO>.Unauthorized("Tài khoản không tồn tại", new { Message = "Tài khoản không tồn tại" });

            var result = await _signInManager.CheckPasswordSignInAsync(appUser, model.Password, false);
            if (!result.Succeeded)
                return ServiceResult<LoginResponseDTO>.Unauthorized("Sai mật khẩu", new { Message = "Sai mật khẩu" });

            var userProfile = await _context.DomainUsers.FirstOrDefaultAsync(u => u.IdentityUserId == appUser.Id);
            if (userProfile == null)
                return ServiceResult<LoginResponseDTO>.BadRequest("Lỗi dữ liệu: Không tìm thấy hồ sơ người dùng.", new { Message = "Lỗi dữ liệu: Không tìm thấy hồ sơ người dùng." });

            if (userProfile.Status != 1)
                return ServiceResult<LoginResponseDTO>.Unauthorized("Tài khoản đã bị khóa hoặc xóa.", new { message = "Tài khoản đã bị khóa hoặc xóa." });

            var employer = await _context.Employers.AsNoTracking().FirstOrDefaultAsync(e => e.UserId == userProfile.UserId);
            if (employer != null && string.Equals(employer.ApprovalStatus, "approved", StringComparison.OrdinalIgnoreCase))
            {
                var trackedUser = await _userManager.FindByIdAsync(appUser.Id);
                if (trackedUser != null
                    && !await _userManager.IsInRoleAsync(trackedUser, "Admin")
                    && !await _userManager.IsInRoleAsync(trackedUser, "Employer"))
                {
                    await _userManager.AddToRoleAsync(trackedUser, "Employer");
                    appUser = trackedUser;
                }
            }

            var token = await GenerateJwtTokenAsync(appUser, userProfile);
            var role = await GetPrimaryRoleAsync(appUser);

            return ServiceResult<LoginResponseDTO>.Ok(new LoginResponseDTO
            {
                Token = token,
                User = new UserInfoDTO
                {
                    Id = userProfile.UserId,
                    FullName = userProfile.FullName,
                    Email = appUser.Email,
                    UserName = appUser.UserName,
                    Avatar = userProfile.Avatar,
                    Role = role,
                    EmployerApprovalStatus = employer?.ApprovalStatus,
                    IsProfileCompleted = employer?.IsProfileCompleted
                }
            });
        }

        public async Task<ServiceResult<LoginResponseDTO>> LoginAdminAsync(LoginRequestDTO request)
        {
            var adminapp = await _userManager.FindByEmailAsync(request.UserName) ?? await _userManager.FindByNameAsync(request.UserName);
            if (adminapp == null)
                return ServiceResult<LoginResponseDTO>.BadRequest("Tài khoản không tồn tại.", new { Message = "Tài khoản không tồn tại." });

            var access = await _signInManager.CheckPasswordSignInAsync(adminapp, request.Password, false);
            if (!access.Succeeded)
                return ServiceResult<LoginResponseDTO>.Unauthorized("Tài khoản hoặc mật khẩu không chính xác!", new { Message = "Tài khoản hoặc mật khẩu không chính xác!" });

            var profile = await _context.DomainUsers.FirstOrDefaultAsync(u => u.IdentityUserId == adminapp.Id);
            if (profile == null)
                return ServiceResult<LoginResponseDTO>.Unauthorized("Không tìm thấy hồ sơ", new { Message = "Không tìm thấy hồ sơ" });

            if (profile.Status != 1)
                return ServiceResult<LoginResponseDTO>.Unauthorized("Tài khoản đã bị khóa hoặc xóa.", new { message = "Tài khoản đã bị khóa hoặc xóa." });

            var employer = await _context.Employers.AsNoTracking().FirstOrDefaultAsync(e => e.UserId == profile.UserId);
            bool isAdmin = await _userManager.IsInRoleAsync(adminapp, "Admin");
            bool isSupport = await _userManager.IsInRoleAsync(adminapp, "Support");
            bool isEmployer = await _userManager.IsInRoleAsync(adminapp, "Employer");

            if (!isAdmin && !isSupport && !isEmployer && employer != null && string.Equals(employer.ApprovalStatus, "approved", StringComparison.OrdinalIgnoreCase))
            {
                await _userManager.AddToRoleAsync(adminapp, "Employer");
                isEmployer = true;
            }

            if (!isAdmin && !isSupport && !isEmployer)
            {
                if (string.Equals(employer?.ApprovalStatus, "pending", StringComparison.OrdinalIgnoreCase))
                {
                    return ServiceResult<LoginResponseDTO>.Unauthorized(
                        "Yêu cầu đăng ký Nhà tuyển dụng của bạn đang chờ Admin phê duyệt.",
                        new { Message = "Yêu cầu đăng ký Nhà tuyển dụng của bạn đang chờ Admin phê duyệt." });
                }
                if (string.Equals(employer?.ApprovalStatus, "rejected", StringComparison.OrdinalIgnoreCase))
                {
                    return ServiceResult<LoginResponseDTO>.Unauthorized(
                        "Yêu cầu đăng ký Nhà tuyển dụng của bạn đã bị từ chối.",
                        new { Message = "Yêu cầu đăng ký Nhà tuyển dụng của bạn đã bị từ chối." });
                }
                return ServiceResult<LoginResponseDTO>.Unauthorized(
                    "Bạn không có quyền truy cập khu vực quản trị và tuyển dụng.",
                    new { Message = "Bạn không có quyền truy cập khu vực quản trị và tuyển dụng." });
            }

            if (!isAdmin && !isSupport && string.Equals(employer?.ApprovalStatus, "pending", StringComparison.OrdinalIgnoreCase))
            {
                return ServiceResult<LoginResponseDTO>.Unauthorized(
                    "Yêu cầu đăng ký Nhà tuyển dụng của bạn đang chờ Admin phê duyệt.",
                    new { Message = "Yêu cầu đăng ký Nhà tuyển dụng của bạn đang chờ Admin phê duyệt." });
            }

            var token = await GenerateJwtTokenAsync(adminapp, profile);
            var role = await GetPrimaryRoleAsync(adminapp);

            return ServiceResult<LoginResponseDTO>.Ok(new LoginResponseDTO
            {
                Token = token,
                User = new UserInfoDTO
                {
                    Id = profile.UserId,
                    FullName = profile.FullName,
                    Email = adminapp.Email,
                    UserName = adminapp.UserName,
                    Avatar = profile.Avatar,
                    Role = role,
                    EmployerApprovalStatus = employer?.ApprovalStatus,
                    IsProfileCompleted = employer?.IsProfileCompleted
                }
            });
        }

        public async Task<ServiceResult<ExternalAuthResultDTO>> HandleGoogleCallbackAsync(
            string? email,
            string? fullName,
            string? googleId,
            string? avatar)
        {
            if (string.IsNullOrEmpty(email) || string.IsNullOrEmpty(googleId))
                return ServiceResult<ExternalAuthResultDTO>.BadRequest("Không lấy được thông tin email hoặc ID từ Google.");

            var appUser = await _userManager.FindByEmailAsync(email);
            User? domainUser = null;

            if (appUser == null)
            {
                using var transaction = await _context.Database.BeginTransactionAsync();
                try
                {
                    appUser = new ApplicationUser
                    {
                        UserName = email,
                        Email = email,
                        EmailConfirmed = true
                    };
                    var createResult = await _userManager.CreateAsync(appUser);
                    if (!createResult.Succeeded) throw new Exception("Không thể tạo tài khoản Identity");

                    var roleResult = await _userManager.AddToRoleAsync(appUser, "JobSeeker");
                    if (!roleResult.Succeeded) throw new Exception("Không thể gán role JobSeeker");

                    await _userManager.AddLoginAsync(appUser, new UserLoginInfo("Google", googleId, "Google"));

                    domainUser = new User
                    {
                        IdentityUserId = appUser.Id,
                        FullName = fullName,
                        GoogleId = googleId,
                        Avatar = avatar,
                        Status = 1,
                        IsVerified = 1,
                        CreatedAt = DateTime.Now,
                        UpdatedAt = DateTime.Now,
                        LastLogin = DateTime.Now
                    };
                    _context.DomainUsers.Add(domainUser);
                    await _context.SaveChangesAsync();

                    var userProfile = new UserProfile
                    {
                        UserId = domainUser.UserId,
                        FullName = fullName,
                        CreatedAt = DateTime.Now,
                        UpdatedAt = DateTime.Now
                    };
                    _context.UserProfiles.Add(userProfile);
                    await _context.SaveChangesAsync();

                    await transaction.CommitAsync();
                }
                catch (Exception ex)
                {
                    await transaction.RollbackAsync();
                    return ServiceResult<ExternalAuthResultDTO>.ServerError($"Lỗi lưu dữ liệu: {ex.Message}");
                }
            }
            else
            {
                domainUser = await _context.DomainUsers.FirstOrDefaultAsync(u => u.IdentityUserId == appUser.Id);
                if (domainUser != null)
                {
                    domainUser.LastLogin = DateTime.Now;
                    if (!string.IsNullOrEmpty(avatar))
                    {
                        domainUser.Avatar = avatar;
                    }
                    if (string.IsNullOrEmpty(domainUser.GoogleId))
                    {
                        domainUser.GoogleId = googleId;
                    }
                    await _context.SaveChangesAsync();
                }
            }

            if (domainUser == null)
            {
                return ServiceResult<ExternalAuthResultDTO>.Ok(new ExternalAuthResultDTO
                {
                    ShouldSignOutExternal = true,
                    RedirectUrl = $"http://localhost:3000/login?error={Uri.EscapeDataString("Lỗi đồng bộ dữ liệu người dùng.")}"
                });
            }

            if (domainUser.Status != 1)
            {
                return ServiceResult<ExternalAuthResultDTO>.Ok(new ExternalAuthResultDTO
                {
                    ShouldSignOutExternal = true,
                    RedirectUrl = $"http://localhost:3000/login?error={Uri.EscapeDataString("Tài khoản đã bị khóa hoặc xóa.")}"
                });
            }

            var token = await GenerateJwtTokenAsync(appUser, domainUser);
            var role = await GetPrimaryRoleAsync(appUser);
            var employer = await _context.Employers.AsNoTracking().FirstOrDefaultAsync(e => e.UserId == domainUser.UserId);

            var userInfo = new
            {
                Id = domainUser.UserId,
                FullName = domainUser.FullName,
                Email = appUser.Email,
                Role = role,
                Avatar = domainUser.Avatar,
                EmployerApprovalStatus = employer?.ApprovalStatus,
                IsProfileCompleted = employer?.IsProfileCompleted
            };

            var userStr = Uri.EscapeDataString(System.Text.Json.JsonSerializer.Serialize(userInfo));

            return ServiceResult<ExternalAuthResultDTO>.Ok(new ExternalAuthResultDTO
            {
                ShouldSignOutExternal = true,
                RedirectUrl = $"http://localhost:3000/google-callback?token={token}&user={userStr}"
            });
        }

        public async Task<ServiceResult<ExternalAuthResultDTO>> HandleFacebookCallbackAsync(ExternalLoginInfo? info)
        {
            if (info == null || info.LoginProvider != "Facebook")
                return ServiceResult<ExternalAuthResultDTO>.BadRequest("Không xác thực được Facebook.");

            string? email = info.Principal.FindFirstValue(ClaimTypes.Email);
            if (string.IsNullOrWhiteSpace(email))
                return ServiceResult<ExternalAuthResultDTO>.BadRequest("Cần cấp quyền truy cập email để đăng nhập Facebook.");

            var identity = await _userManager.FindByLoginAsync("Facebook", info.ProviderKey);
            if (identity == null)
            {
                if (await _userManager.FindByEmailAsync(email) != null)
                    return ServiceResult<ExternalAuthResultDTO>.Conflict("Email đã được đăng ký. Vui lòng dùng cách đăng nhập trước đó.");

                await using var transaction = await _context.Database.BeginTransactionAsync();
                identity = new ApplicationUser { UserName = email, Email = email, EmailConfirmed = true };
                var result = await _userManager.CreateAsync(identity);
                if (!result.Succeeded)
                    return ServiceResult<ExternalAuthResultDTO>.BadRequest("Không tạo được tài khoản Facebook.");

                if (!(await _userManager.AddToRoleAsync(identity, "JobSeeker")).Succeeded ||
                    !(await _userManager.AddLoginAsync(identity, info)).Succeeded)
                    return ServiceResult<ExternalAuthResultDTO>.ServerError("Không liên kết được tài khoản Facebook.");

                string name = info.Principal.FindFirstValue(ClaimTypes.Name) ?? email;
                var domain = new User
                {
                    IdentityUserId = identity.Id,
                    FacebookId = info.ProviderKey,
                    FullName = name[..Math.Min(100, name.Length)],
                    Status = 1,
                    IsVerified = 1,
                    CreatedAt = DateTime.Now,
                    UpdatedAt = DateTime.Now
                };
                _context.DomainUsers.Add(domain);
                await _context.SaveChangesAsync();
                _context.JobSeekers.Add(new JobSeeker { UserId = domain.UserId, FullName = name[..Math.Min(30, name.Length)] });
                await _context.SaveChangesAsync();
                await transaction.CommitAsync();
            }

            var user = await _context.DomainUsers.FirstOrDefaultAsync(u => u.IdentityUserId == identity.Id);
            if (user == null || user.Status != 1)
            {
                return ServiceResult<ExternalAuthResultDTO>.Ok(new ExternalAuthResultDTO
                {
                    ShouldSignOutExternal = true,
                    RedirectUrl = $"http://localhost:3000/login?error={Uri.EscapeDataString("Tài khoản đã bị khóa hoặc xóa.")}"
                });
            }

            user.LastLogin = DateTime.Now;
            await _context.SaveChangesAsync();
            var token = await GenerateJwtTokenAsync(identity, user);
            var role = await GetPrimaryRoleAsync(identity);
            var employer = await _context.Employers.AsNoTracking().FirstOrDefaultAsync(e => e.UserId == user.UserId);
            var data = Uri.EscapeDataString(System.Text.Json.JsonSerializer.Serialize(new
            {
                Id = user.UserId,
                user.FullName,
                identity.Email,
                Role = role,
                user.Avatar,
                EmployerApprovalStatus = employer?.ApprovalStatus,
                IsProfileCompleted = employer?.IsProfileCompleted
            }));

            return ServiceResult<ExternalAuthResultDTO>.Ok(new ExternalAuthResultDTO
            {
                ShouldSignOutExternal = true,
                RedirectUrl = $"http://localhost:3000/google-callback?token={token}&user={data}"
            });
        }

        private async Task<string> GenerateJwtTokenAsync(ApplicationUser appUser, User userProfile)
        {
            var claims = new List<Claim>
            {
                new Claim(JwtRegisteredClaimNames.Sub, appUser.Id),
                new Claim(JwtRegisteredClaimNames.Jti, Guid.NewGuid().ToString()),
                new Claim(ClaimTypes.NameIdentifier, appUser.Id),
                new Claim("UserId", userProfile.UserId.ToString()),
                new Claim("FullName", userProfile.FullName ?? ""),
                new Claim(ClaimTypes.Email, appUser.Email ?? "")
            };

            var roles = await _userManager.GetRolesAsync(appUser);
            claims.AddRange(roles.Select(role => new Claim(ClaimTypes.Role, role)));

            var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(
                _configuration["Jwt:Key"] ?? "Day_La_Key_Bi_Mat_Cua_Ban_Phai_Rat_Dai_Nhe_@@@123"));
            var creds = new SigningCredentials(key, SecurityAlgorithms.HmacSha256);
            var expires = DateTime.Now.AddDays(1);

            var token = new JwtSecurityToken(
                _configuration["Jwt:Issuer"] ?? "TuyenDungApp",
                _configuration["Jwt:Audience"] ?? "TuyenDungClient",
                claims,
                expires: expires,
                signingCredentials: creds
            );

            return new JwtSecurityTokenHandler().WriteToken(token);
        }

        private async Task<string> GetPrimaryRoleAsync(ApplicationUser appUser)
        {
            var roles = await _userManager.GetRolesAsync(appUser);
            if (roles.Any(r => string.Equals(r, "Admin", StringComparison.OrdinalIgnoreCase)))
                return "Admin";
            if (roles.Any(r => string.Equals(r, "Support", StringComparison.OrdinalIgnoreCase)))
                return "Support";
            if (roles.Any(r => string.Equals(r, "Employer", StringComparison.OrdinalIgnoreCase)))
                return "Employer";
            return roles.FirstOrDefault() ?? string.Empty;
        }
    }
}
