using DoAnTotNghiep.Common;
using DoAnTotNghiep.Features.admin.Profile.DTO;
using DoAnTotNghiep.Features.users.Auth.DTO;
using DoAnTotNghiep.Models;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using System.Globalization;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using System.Text.RegularExpressions;

namespace DoAnTotNghiep.Features.users.Companies;

public class EmployerService : IEmployerService
{
    private readonly AppDbContext _context;
    private readonly UserManager<ApplicationUser>? _userManager;
    private readonly IConfiguration? _configuration;

    public EmployerService(
        AppDbContext context,
        UserManager<ApplicationUser>? userManager = null,
        IConfiguration? configuration = null)
    {
        _context = context;
        _userManager = userManager;
        _configuration = configuration;
    }

    private static string Truncate(string value, int maxLength)
    {
        var trimmed = value.Trim();
        return trimmed.Length <= maxLength ? trimmed : trimmed.Substring(0, maxLength);
    }

    public async Task<int?> ResolveDomainUserIdAsync(int? claimUserId, string? identityId)
    {
        if (claimUserId.HasValue)
            return claimUserId.Value;

        if (!string.IsNullOrEmpty(identityId))
        {
            var domainUser = await _context.DomainUsers.AsNoTracking()
                .FirstOrDefaultAsync(u => u.IdentityUserId == identityId);
            if (domainUser != null) return domainUser.UserId;
        }

        return null;
    }

    public async Task<object> GetProfileAsync(int userId)
    {
        var e = await _context.Employers.AsNoTracking()
            .Include(x => x.Industry)
            .FirstOrDefaultAsync(x => x.UserId == userId);

        if (e == null)
        {
            var domainUser = await _context.DomainUsers.AsNoTracking()
                .FirstOrDefaultAsync(u => u.UserId == userId);
            return new
            {
                employerId = 0,
                companyName = domainUser?.FullName ?? "Công ty mới",
                address = (string?)null,
                companyWebsite = (string?)null,
                companyAddress = (string?)null,
                companyPhone = (string?)null,
                description = (string?)null,
                companySize = (string?)null,
                vision = (string?)null,
                mission = (string?)null,
                foundedYear = (int?)null,
                averageAge = (string?)null,
                mainIndustry = (string?)null,
                businessSectors = (string?)null,
                mapEmbedUrl = (string?)null,
                latitude = (double?)null,
                longitude = (double?)null,
                companyBenefits = (string?)null,
                companyImages = (string?)null,
                logo = (string?)null,
                approvalStatus = "approved",
                isProfileCompleted = false,
                postCount = 0,
                applicationCount = 0,
                freePostLimit = 30,
                maxJobPosts = 30,
                remainingJobPosts = 30,
                currentPackageName = "Standard",
                currentPackage = new
                {
                    packageId = 0,
                    packageName = "Standard",
                    price = 0.0,
                    durationDays = 30,
                    startDate = (DateTime?)null,
                    endDate = (DateTime?)null,
                    remainingDays = 30,
                    status = "active",
                    isPaid = false,
                    maxJobPosts = 30,
                    usedJobPosts = 0,
                    remainingJobPosts = 30,
                    transactionId = (int?)null
                },
                pendingPackage = (object?)null
            };
        }

        int postCount = await _context.JobPosts.CountAsync(j => j.EmployerId == e.EmployerId);
        int applicationCount = await (from a in _context.Applications.AsNoTracking()
                                      join j in _context.JobPosts.AsNoTracking() on a.JobId equals j.JobId
                                      where j.EmployerId == e.EmployerId
                                      select a.ApplicationId).CountAsync();
        var now = DateTime.Now;
        var activePaidTx = await _context.Transactions.AsNoTracking()
            .Include(t => t.ServicePackage)
            .Where(t => t.UserId == e.UserId && t.Status == "completed" && t.Amount > 0 && t.ServicePackage != null && t.CreatedAt.HasValue && t.CreatedAt.Value.AddDays(t.ServicePackage.DurationDays ?? 0) >= now)
            .OrderByDescending(t => t.Amount)
            .ThenByDescending(t => t.CreatedAt)
            .FirstOrDefaultAsync();

        var activeEmployerPkg = await (from ep in _context.EmployerPackages.AsNoTracking()
                                       join p in _context.ServicePackages.AsNoTracking() on ep.PackageId equals p.PackageId
                                       where ep.EmployerId == e.EmployerId && ep.Status == "active" && ep.EndDate >= now
                                       orderby p.Price descending, ep.CreatedAt descending
                                       select new { ep, Package = p }).FirstOrDefaultAsync();

        var pendingTx = await _context.Transactions.AsNoTracking()
            .Include(t => t.ServicePackage)
            .Where(t => t.UserId == e.UserId && t.Status == "pending" && t.ServicePackage != null)
            .OrderByDescending(t => t.CreatedAt)
            .FirstOrDefaultAsync();

        string currentPackageName = activePaidTx?.ServicePackage?.Name
            ?? activeEmployerPkg?.Package?.Name
            ?? "Standard";
        int currentPackageId = activePaidTx?.PackageId
            ?? activeEmployerPkg?.ep.PackageId
            ?? 0;
        double currentPrice = activePaidTx != null
            ? (double)(activePaidTx.Amount ?? 0m)
            : (double)(activeEmployerPkg?.Package?.Price ?? 0);
        int durationDays = activePaidTx?.ServicePackage?.DurationDays
            ?? activeEmployerPkg?.Package?.DurationDays
            ?? 30;
        DateTime? startDate = activePaidTx?.CreatedAt ?? activeEmployerPkg?.ep.StartDate;
        DateTime? endDate = activePaidTx != null && activePaidTx.CreatedAt.HasValue
            ? activePaidTx.CreatedAt.Value.AddDays(activePaidTx.ServicePackage?.DurationDays ?? 14)
            : activeEmployerPkg?.ep.EndDate;
        int remainingDays = endDate.HasValue
            ? Math.Max(0, (int)Math.Ceiling((endDate.Value - now).TotalDays))
            : 30;
        bool isPaidPackage = activePaidTx != null || (activeEmployerPkg?.Package?.Price ?? 0) > 0;
        int maxJobPosts = isPaidPackage ? 9999 : 30;
        int remainingJobPosts = Math.Max(0, maxJobPosts - postCount);

        return new
        {
            employerId = e.EmployerId,
            companyName = e.CompanyName,
            address = e.Address,
            companyWebsite = e.CompanyWebsite,
            companyAddress = e.Address,
            companyPhone = e.Phone,
            description = e.Description,
            companySize = e.CompanySize,
            vision = e.Vision,
            mission = e.Mission,
            foundedYear = e.FoundedYear,
            averageAge = e.AverageAge,
            mainIndustry = e.MainIndustry ?? e.Industry?.NameIndustry,
            businessSectors = e.BusinessSectors,
            mapEmbedUrl = e.MapEmbedUrl,
            latitude = e.Latitude,
            longitude = e.Longitude,
            companyBenefits = e.CompanyBenefits,
            companyImages = e.CompanyImages,
            logo = e.Logo,
            approvalStatus = e.ApprovalStatus,
            isProfileCompleted = e.IsProfileCompleted,
            postCount,
            applicationCount,
            freePostLimit = 30,
            maxJobPosts,
            remainingJobPosts,
            currentPackageName,
            currentPackage = new
            {
                packageId = currentPackageId,
                packageName = currentPackageName,
                price = currentPrice,
                durationDays,
                startDate,
                endDate,
                remainingDays,
                status = "active",
                isPaid = isPaidPackage,
                maxJobPosts,
                usedJobPosts = postCount,
                remainingJobPosts,
                transactionId = activePaidTx?.TransactionId
            },
            pendingPackage = pendingTx == null ? null : new
            {
                transactionId = pendingTx.TransactionId,
                packageId = pendingTx.PackageId ?? 0,
                packageName = pendingTx.ServicePackage?.Name ?? "Gói dịch vụ",
                amount = pendingTx.Amount,
                durationDays = pendingTx.ServicePackage?.DurationDays ?? 14,
                createdAt = pendingTx.CreatedAt,
                status = pendingTx.Status
            }
        };
    }

    public async Task<object> UpdateProfileAsync(int userId, UpdateEmployerDTO model)
    {
        var employer = await _context.Employers.FirstOrDefaultAsync(e => e.UserId == userId);
        if (employer == null)
        {
            employer = new Employer { UserId = userId, ApprovalStatus = "approved" };
            _context.Employers.Add(employer);
        }

        if (!string.IsNullOrWhiteSpace(model.CompanyName))
        {
            employer.CompanyName = Truncate(model.CompanyName, 255);
        }
        if (model.CompanyWebsite != null) employer.CompanyWebsite = Truncate(model.CompanyWebsite, 255);
        if (model.CompanyAddress != null) employer.Address = Truncate(model.CompanyAddress, 255);
        else if (model.Address != null) employer.Address = Truncate(model.Address, 255);
        if (model.CompanyPhone != null) employer.Phone = Truncate(model.CompanyPhone, 15);
        if (model.Description != null) employer.Description = model.Description.Trim();
        if (model.CompanySize != null) employer.CompanySize = Truncate(model.CompanySize, 50);
        if (model.Vision != null) employer.Vision = model.Vision.Trim();
        if (model.Mission != null) employer.Mission = model.Mission.Trim();
        if (model.FoundedYear.HasValue) employer.FoundedYear = model.FoundedYear;
        if (model.AverageAge != null) employer.AverageAge = Truncate(model.AverageAge, 50);
        if (model.MainIndustry != null) employer.MainIndustry = Truncate(model.MainIndustry, 255);
        if (model.BusinessSectors != null) employer.BusinessSectors = Truncate(model.BusinessSectors, 1000);
        if (model.MapEmbedUrl != null) employer.MapEmbedUrl = Truncate(model.MapEmbedUrl, 1000);
        if (model.Latitude.HasValue) employer.Latitude = model.Latitude;
        if (model.Longitude.HasValue) employer.Longitude = model.Longitude;
        if (model.CompanyBenefits != null) employer.CompanyBenefits = model.CompanyBenefits.Trim();
        if (model.CompanyImages != null) employer.CompanyImages = model.CompanyImages.Trim();
        if (model.Logo != null) employer.Logo = Truncate(model.Logo, 255);

        employer.IsProfileCompleted = model.IsProfileCompleted ?? true;

        await _context.SaveChangesAsync();
        return new { success = true, isProfileCompleted = employer.IsProfileCompleted };
    }

    public async Task<ServiceResult<object>> ResolveMapUrlAsync(string? url)
    {
        if (string.IsNullOrWhiteSpace(url))
            return ServiceResult<object>.BadRequest("Thiếu đường dẫn bản đồ.");

        string raw = url.Trim();

        var iframeMatch = Regex.Match(raw, @"src\s*=\s*[""']([^""']+)[""']", RegexOptions.IgnoreCase);
        if (iframeMatch.Success)
        {
            raw = iframeMatch.Groups[1].Value.Trim();
        }

        if (raw.Contains("/maps/embed", StringComparison.OrdinalIgnoreCase) ||
            raw.Contains("output=embed", StringComparison.OrdinalIgnoreCase))
        {
            return ServiceResult<object>.Ok(new { success = true, embedUrl = raw, resolvedUrl = raw });
        }

        string expandedUrl = raw;

        if (Uri.TryCreate(raw, UriKind.Absolute, out var uri) &&
            (uri.Host.Contains("goo.gl", StringComparison.OrdinalIgnoreCase) ||
             uri.Host.Contains("g.co", StringComparison.OrdinalIgnoreCase) ||
             uri.Host.Contains("google.", StringComparison.OrdinalIgnoreCase)))
        {
            try
            {
                using var handler = new HttpClientHandler
                {
                    AllowAutoRedirect = true,
                    MaxAutomaticRedirections = 10
                };
                using var client = new HttpClient(handler)
                {
                    Timeout = TimeSpan.FromSeconds(8)
                };
                client.DefaultRequestHeaders.UserAgent.ParseAdd(
                    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36");

                using var response = await client.GetAsync(uri, HttpCompletionOption.ResponseHeadersRead);
                if (response.RequestMessage?.RequestUri != null)
                {
                    expandedUrl = response.RequestMessage.RequestUri.ToString();
                }
            }
            catch
            {
                // Giữ nguyên expandedUrl = raw nếu không kết nối mạng được
            }
        }

        double? lat = null;
        double? lng = null;
        string? placeQuery = null;

        var pinMatch = Regex.Match(expandedUrl, @"!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)");
        if (pinMatch.Success &&
            double.TryParse(pinMatch.Groups[1].Value, NumberStyles.Float, CultureInfo.InvariantCulture, out var pLat) &&
            double.TryParse(pinMatch.Groups[2].Value, NumberStyles.Float, CultureInfo.InvariantCulture, out var pLng))
        {
            lat = pLat;
            lng = pLng;
        }
        else
        {
            var atMatch = Regex.Match(expandedUrl, @"@(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)");
            if (atMatch.Success &&
                double.TryParse(atMatch.Groups[1].Value, NumberStyles.Float, CultureInfo.InvariantCulture, out var aLat) &&
                double.TryParse(atMatch.Groups[2].Value, NumberStyles.Float, CultureInfo.InvariantCulture, out var aLng))
            {
                lat = aLat;
                lng = aLng;
            }
        }

        var placeMatch = Regex.Match(expandedUrl, @"/maps/(?:place|search)/([^/@?#]+)", RegexOptions.IgnoreCase);
        if (placeMatch.Success)
        {
            placeQuery = Uri.UnescapeDataString(placeMatch.Groups[1].Value.Replace("+", " ")).Trim();
        }
        else
        {
            var qMatch = Regex.Match(expandedUrl, @"[?&](?:q|query)=([^&#]+)", RegexOptions.IgnoreCase);
            if (qMatch.Success)
            {
                placeQuery = Uri.UnescapeDataString(qMatch.Groups[1].Value.Replace("+", " ")).Trim();
            }
        }

        string embedUrl;
        if (lat.HasValue && lng.HasValue)
        {
            var coordStr = $"{lat.Value.ToString(CultureInfo.InvariantCulture)},{lng.Value.ToString(CultureInfo.InvariantCulture)}";
            embedUrl = $"https://maps.google.com/maps?q={coordStr}&hl=vi&z=16&output=embed";
        }
        else if (!string.IsNullOrWhiteSpace(placeQuery))
        {
            embedUrl = $"https://maps.google.com/maps?q={Uri.EscapeDataString(placeQuery)}&hl=vi&z=16&output=embed";
        }
        else
        {
            return ServiceResult<object>.Ok(new
            {
                success = false,
                embedUrl = "",
                resolvedUrl = expandedUrl,
                message = "Không thể trích xuất tọa độ từ đường dẫn rút gọn này. Vui lòng nhập địa chỉ hoặc tọa độ."
            });
        }

        return ServiceResult<object>.Ok(new
        {
            success = true,
            embedUrl,
            latitude = lat,
            longitude = lng,
            placeName = placeQuery,
            resolvedUrl = expandedUrl
        });
    }

    public async Task<ServiceResult<object>> UploadCompanyImageAsync(IFormFile? file)
    {
        if (file == null || file.Length == 0)
            return ServiceResult<object>.BadRequest("Vui lòng chọn tệp ảnh.");

        var ext = Path.GetExtension(file.FileName).ToLowerInvariant();
        if (file.Length > 5 * 1024 * 1024 || !new[] { ".jpg", ".jpeg", ".png", ".webp" }.Contains(ext))
            return ServiceResult<object>.BadRequest("Ảnh phải có định dạng JPG, PNG hoặc WEBP và dung lượng tối đa 5 MB.");

        var fileName = $"{Guid.NewGuid():N}{ext}";
        var uploadDir = Path.Combine("wwwroot", "uploads", "companies");
        Directory.CreateDirectory(uploadDir);
        var filePath = Path.Combine(uploadDir, fileName);
        await using (var stream = new FileStream(filePath, FileMode.Create))
        {
            await file.CopyToAsync(stream);
        }

        return ServiceResult<object>.Ok(new { success = true, url = $"/uploads/companies/{fileName}" });
    }

    public async Task<ServiceResult<object>> GetMyEmployerStatusAsync(int userId)
    {
        var domainUser = await _context.DomainUsers.AsNoTracking().FirstOrDefaultAsync(u => u.UserId == userId);
        if (domainUser == null)
            return ServiceResult<object>.NotFound();

        var employer = await _context.Employers.AsNoTracking().FirstOrDefaultAsync(e => e.UserId == userId);
        var roles = await (from ur in _context.UserRoles
                           join r in _context.Roles on ur.RoleId equals r.Id
                           where ur.UserId == domainUser.IdentityUserId
                           select r.Name).ToListAsync();

        if (employer != null
            && string.Equals(employer.ApprovalStatus, "approved", StringComparison.OrdinalIgnoreCase)
            && !roles.Any(r => string.Equals(r, "Admin", StringComparison.OrdinalIgnoreCase))
            && !roles.Any(r => string.Equals(r, "Employer", StringComparison.OrdinalIgnoreCase)))
        {
            roles.Add("Employer");
        }

        string primaryRole = roles.Any(r => string.Equals(r, "Admin", StringComparison.OrdinalIgnoreCase))
            ? "Admin"
            : roles.Any(r => string.Equals(r, "Employer", StringComparison.OrdinalIgnoreCase))
                ? "Employer"
                : roles.FirstOrDefault() ?? "JobSeeker";

        string? refreshedToken = null;
        if (_userManager != null && !string.IsNullOrEmpty(domainUser.IdentityUserId))
        {
            var appUser = await _userManager.FindByIdAsync(domainUser.IdentityUserId);
            if (appUser != null)
            {
                var claims = new List<Claim>
                {
                    new Claim(JwtRegisteredClaimNames.Sub, appUser.Id),
                    new Claim(JwtRegisteredClaimNames.Jti, Guid.NewGuid().ToString()),
                    new Claim(ClaimTypes.NameIdentifier, appUser.Id),
                    new Claim("UserId", domainUser.UserId.ToString()),
                    new Claim("FullName", domainUser.FullName ?? ""),
                    new Claim(ClaimTypes.Email, appUser.Email ?? "")
                };
                claims.AddRange(roles.Where(r => r != null).Distinct(StringComparer.OrdinalIgnoreCase).Select(role => new Claim(ClaimTypes.Role, role!)));

                var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(
                    _configuration?["Jwt:Key"] ?? "Day_La_Key_Bi_Mat_Cua_Ban_Phai_Rat_Dai_Nhe_@@@123"));
                var creds = new SigningCredentials(key, SecurityAlgorithms.HmacSha256);
                var jwt = new JwtSecurityToken(
                    _configuration?["Jwt:Issuer"] ?? "TuyenDungApp",
                    _configuration?["Jwt:Audience"] ?? "TuyenDungClient",
                    claims,
                    expires: DateTime.Now.AddDays(1),
                    signingCredentials: creds
                );
                refreshedToken = new JwtSecurityTokenHandler().WriteToken(jwt);
            }
        }

        return ServiceResult<object>.Ok(new
        {
            role = primaryRole,
            approvalStatus = employer?.ApprovalStatus,
            isProfileCompleted = employer?.IsProfileCompleted ?? false,
            companyName = employer?.CompanyName,
            token = refreshedToken
        });
    }

    public async Task<object> GetPendingEmployersAsync()
    {
        var items = await (from e in _context.Employers.AsNoTracking()
                           join u in _context.DomainUsers.AsNoTracking() on e.UserId equals u.UserId
                           join identity in _context.Users.AsNoTracking() on u.IdentityUserId equals identity.Id into idGroup
                           from identity in idGroup.DefaultIfEmpty()
                           where e.ApprovalStatus == "pending" && u.Status != -1
                           orderby e.EmployerId descending
                           select new
                           {
                               employerId = e.EmployerId,
                               userId = e.UserId,
                               companyName = e.CompanyName,
                               fullName = u.FullName,
                               email = identity != null ? identity.Email : "",
                               phone = e.Phone,
                               address = e.Address,
                               description = e.Description,
                               approvalStatus = e.ApprovalStatus,
                               createdAt = u.CreatedAt
                           }).ToListAsync();

        return new { success = true, data = items };
    }

    public async Task<ServiceResult<object>> ApproveEmployerAsync(int id, int? userId = null)
    {
        var employer = await FindEmployerForModerationAsync(id, userId);
        if (employer == null)
            return ServiceResult<object>.NotFound("Không tìm thấy hồ sơ đăng ký Nhà tuyển dụng.");

        var wasAlreadyApproved = string.Equals(employer.ApprovalStatus, "approved", StringComparison.OrdinalIgnoreCase);
        employer.ApprovalStatus = "approved";

        var domainUser = await _context.DomainUsers.FirstOrDefaultAsync(u => u.UserId == employer.UserId);
        if (domainUser != null && !string.IsNullOrEmpty(domainUser.IdentityUserId))
        {
            if (_userManager != null)
            {
                var appUser = await _userManager.FindByIdAsync(domainUser.IdentityUserId);
                if (appUser != null)
                {
                    var currentRoles = await _userManager.GetRolesAsync(appUser);
                    var rolesToRemove = currentRoles
                        .Where(r => !string.Equals(r, "Employer", StringComparison.OrdinalIgnoreCase)
                                 && !string.Equals(r, "Admin", StringComparison.OrdinalIgnoreCase))
                        .ToList();
                    if (rolesToRemove.Count > 0)
                    {
                        await _userManager.RemoveFromRolesAsync(appUser, rolesToRemove);
                    }
                    if (!currentRoles.Any(r => string.Equals(r, "Employer", StringComparison.OrdinalIgnoreCase)))
                    {
                        await _userManager.AddToRoleAsync(appUser, "Employer");
                    }
                }
            }
            else
            {
                var employerRole = await _context.Roles.FirstOrDefaultAsync(r => r.Name == "Employer");
                var seekerRole = await _context.Roles.FirstOrDefaultAsync(r => r.Name == "JobSeeker");
                if (seekerRole != null)
                {
                    var oldLink = await _context.UserRoles.FirstOrDefaultAsync(ur => ur.UserId == domainUser.IdentityUserId && ur.RoleId == seekerRole.Id);
                    if (oldLink != null) _context.UserRoles.Remove(oldLink);
                }
                if (employerRole != null && !await _context.UserRoles.AnyAsync(ur => ur.UserId == domainUser.IdentityUserId && ur.RoleId == employerRole.Id))
                {
                    _context.UserRoles.Add(new IdentityUserRole<string> { UserId = domainUser.IdentityUserId, RoleId = employerRole.Id });
                }
            }

            if (!wasAlreadyApproved)
            {
                _context.Notifications.Add(new Notification
                {
                    UserId = domainUser.UserId,
                    Type = "employer_approved",
                    Title = "Tài khoản Nhà tuyển dụng đã được duyệt!",
                    Content = $"Yêu cầu đăng ký Nhà tuyển dụng cho công ty \"{employer.CompanyName}\" đã được Admin phê duyệt. Bạn có thể vào Bảng điều khiển Nhà tuyển dụng ngay bây giờ.",
                    IsRead = 0,
                    CreatedAt = DateTime.Now
                });
            }
        }

        await _context.SaveChangesAsync();
        return ServiceResult<object>.Ok(new
        {
            success = true,
            message = $"Đã phê duyệt yêu cầu Nhà tuyển dụng cho công ty \"{employer.CompanyName}\" thành công!",
            employerId = employer.EmployerId,
            userId = employer.UserId,
            companyName = employer.CompanyName,
            approvalStatus = employer.ApprovalStatus
        });
    }

    public async Task<ServiceResult<object>> RejectEmployerAsync(int id, int? userId = null)
    {
        var employer = await FindEmployerForModerationAsync(id, userId);
        if (employer == null)
            return ServiceResult<object>.NotFound("Không tìm thấy hồ sơ đăng ký Nhà tuyển dụng.");

        var wasAlreadyRejected = string.Equals(employer.ApprovalStatus, "rejected", StringComparison.OrdinalIgnoreCase);
        employer.ApprovalStatus = "rejected";

        if (!wasAlreadyRejected)
        {
            _context.Notifications.Add(new Notification
            {
                UserId = employer.UserId,
                Type = "employer_rejected",
                Title = "Yêu cầu đăng ký Nhà tuyển dụng chưa được duyệt",
                Content = $"Yêu cầu đăng ký Nhà tuyển dụng cho công ty \"{employer.CompanyName}\" đã bị từ chối. Vui lòng kiểm tra lại thông tin doanh nghiệp.",
                IsRead = 0,
                CreatedAt = DateTime.Now
            });
        }

        await _context.SaveChangesAsync();
        return ServiceResult<object>.Ok(new
        {
            success = true,
            message = $"Đã từ chối yêu cầu Nhà tuyển dụng của công ty \"{employer.CompanyName}\".",
            employerId = employer.EmployerId,
            userId = employer.UserId,
            companyName = employer.CompanyName,
            approvalStatus = employer.ApprovalStatus
        });
    }

    public async Task<object> SubmitContactInquiryAsync(EmployerContactInquiryDTO model)
    {
        var adminUserIds = await ResolveAdminUserIdsAsync();
        if (adminUserIds.Count > 0)
        {
            foreach (var adminUserId in adminUserIds)
            {
                _context.Notifications.Add(new Notification
                {
                    UserId = adminUserId,
                    Type = "employer_inquiry",
                    Title = $"Tư vấn NTD: {model.FullName.Trim()}",
                    Content = $"Họ tên: {model.FullName.Trim()} | Email: {model.Email.Trim()} | SĐT: {model.Phone.Trim()} | Tỉnh/TP: {model.Province.Trim()} | Nhu cầu: {model.InquiryType.Trim()}" +
                              (string.IsNullOrWhiteSpace(model.Note) ? "" : $" | Ghi chú: {model.Note.Trim()}"),
                    IsRead = 0,
                    CreatedAt = DateTime.Now
                });
            }
            await _context.SaveChangesAsync();
        }

        return new { success = true, message = "Đã gửi yêu cầu tư vấn thành công. Đội ngũ hỗ trợ sẽ liên hệ với bạn sớm nhất!" };
    }

    private async Task<Employer?> FindEmployerForModerationAsync(int id, int? userId = null)
    {
        if (userId.HasValue && userId.Value > 0)
        {
            var byExplicitUser = await _context.Employers
                .FirstOrDefaultAsync(e => e.EmployerId == id && e.UserId == userId.Value)
                ?? await _context.Employers
                .FirstOrDefaultAsync(e => e.UserId == userId.Value);
            if (byExplicitUser != null) return byExplicitUser;
        }

        var pendingByEmployerId = await _context.Employers
            .FirstOrDefaultAsync(e => e.EmployerId == id && e.ApprovalStatus == "pending");
        if (pendingByEmployerId != null) return pendingByEmployerId;

        var pendingByUserId = await _context.Employers
            .FirstOrDefaultAsync(e => e.UserId == id && e.ApprovalStatus == "pending");
        if (pendingByUserId != null) return pendingByUserId;

        var exactEmployerId = await _context.Employers
            .FirstOrDefaultAsync(e => e.EmployerId == id);
        if (exactEmployerId != null) return exactEmployerId;

        return await _context.Employers
            .FirstOrDefaultAsync(e => e.UserId == id);
    }

    private async Task<List<int>> ResolveAdminUserIdsAsync()
    {
        var adminUserIds = await (from u in _context.DomainUsers.AsNoTracking()
                                  join ur in _context.UserRoles.AsNoTracking() on u.IdentityUserId equals ur.UserId
                                  join r in _context.Roles.AsNoTracking() on ur.RoleId equals r.Id
                                  where u.Status == 1 && r.Name == "Admin"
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

        return adminUserIds;
    }
}
