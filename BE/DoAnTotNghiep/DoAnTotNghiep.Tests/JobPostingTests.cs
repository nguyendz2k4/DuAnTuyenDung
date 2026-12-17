using DoAnTotNghiep.Features.users.Packages.Payments;
using System.ComponentModel.DataAnnotations;
using System.Text.Json;
using System.Security.Claims;
using AutoMapper;
using DoAnTotNghiep.Common;
using DoAnTotNghiep.Features.admin.JobPosts;
using DoAnTotNghiep.Features.admin.JobPosts.DTO;
using DoAnTotNghiep.Features.users.Auth;
using DoAnTotNghiep.Features.users.Auth.DTO;
using DoAnTotNghiep.Features.users.Companies;
using DoAnTotNghiep.Features.users.Jobs;
using DoAnTotNghiep.Features.users.Jobs.DTO;
using DoAnTotNghiep.Features.users.Packages;
using DoAnTotNghiep.Models;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Diagnostics;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Xunit;

namespace DoAnTotNghiep.Tests;

public class JobPostingTests
{
    private static IMapper Mapper() => new MapperConfiguration(c => { c.AddProfile<MappingCreatingJob>(); c.AddProfile<JobProfile>(); }).CreateMapper();
    private static CreateJobPostsDTO Request() => new()
    {
        Title = "Kỹ sư .NET", Description = "- Viết C#\r\n• Sử dụng .NET 8.0", Requirements = "1. Kinh nghiệm C#", Benefits = "Đào tạo",
        RequiredKnowledge = ".NET 8.0", RequiredSkills = "C#\nSQL", PreferredSkills = "Docker", ExtraBenefits = "Ăn trưa",
        Location = "Văn phòng Hà Nội\nTừ xa thứ Sáu", Province = "Hà Nội", WorkingTime = "8:30–17:30", SalaryRange = "Thỏa thuận",
        Quantity = 2, CategoryId = 1, RelatedCategoryIds = new() { 2, 2 }, Tags = "Backend, backend; .NET",
        WorkForm = "Toàn thời gian", JobType = "Kết hợp (Hybrid)", Education = "Đại học", Level = "Nhân viên", Deadline = JobPostRules.TodayInVietnam
    };

    [Fact]
    public void NormalizationPreservesDecimalsTechnologyNamesAndUrls()
    {
        Assert.Equal(".NET 8.0\n15.5 triệu\nhttps://example.com\nNode.js", JobPostRules.NormalizeList("- .NET 8.0\r\n15.5 triệu\r2. https://example.com\nNode.js", "Mô tả", out var error));
        Assert.Null(error);
        Assert.Equal("Backend\n.NET", JobPostRules.NormalizeTags("Backend, backend; .NET", out error));
        Assert.Null(error);
        JobPostRules.NormalizeList(new string('a', 501), "Mô tả", out error);
        Assert.NotNull(error);
    }

    [Fact]
    public void EmployerIdIsNotRequiredAndQuantityIsValidated()
    {
        var request = Request();
        var errors = new List<ValidationResult>();
        Assert.True(Validator.TryValidateObject(request, new ValidationContext(request), errors, true));
        request.Quantity = 0;
        Assert.False(Validator.TryValidateObject(request, new ValidationContext(request), errors, true));
        Assert.Contains(errors, e => e.MemberNames.Contains("Quantity"));
    }

    [Fact]
    public async Task CreateAndReadPreservesMainContractOwnershipAndRelatedCareers()
    {
        await using var db = new AppDbContext(new DbContextOptionsBuilder<AppDbContext>().UseInMemoryDatabase(Guid.NewGuid().ToString())
            .ConfigureWarnings(w => w.Ignore(InMemoryEventId.TransactionIgnoredWarning)).Options);
        db.Employers.Add(new Employer { EmployerId = 45, UserId = 7, CompanyName = "Công ty kiểm thử" });
        db.JobCategories.AddRange(new JobCategory { CategoryId = 1, Name = "IT" }, new JobCategory { CategoryId = 2, Name = "Phần mềm" });
        await db.SaveChangesAsync();
        var controller = new JobPostsController(Mapper(), db) { ControllerContext = new ControllerContext { HttpContext = new DefaultHttpContext {
            User = new ClaimsPrincipal(new ClaimsIdentity(new[] { new Claim("UserId", "7"), new Claim(ClaimTypes.Role, "Employer") }, "test")) } } };
        var request = Request(); request.EmployerId = 999;
        Assert.IsType<OkObjectResult>((await controller.JobPosts(request)).Result);
        var post = await db.JobPosts.SingleAsync();
        Assert.Equal(45, post.EmployerId);
        Assert.Equal((short?)1, post.IsApproved);
        Assert.Equal("active", post.Status);
        Assert.Equal(JobPostRules.TodayInVietnam, post.Deadline);
        Assert.Equal(2, await db.JobPostCategories.CountAsync());
        var detailController = new JobsController(db, Mapper());
        var detail = Assert.IsType<JobDto>(Assert.IsType<OkObjectResult>((await detailController.Detail(post.JobId)).Result).Value);
        Assert.Equal("Hà Nội", detail.Province); Assert.Equal(request.Location, detail.Location); Assert.Equal(request.ExtraBenefits, detail.ExtraBenefits);
        Assert.Equal("Backend\n.NET", detail.Tags); Assert.Equal(2, detail.RelatedCategories.Count);
        request = Request(); request.RelatedCategoryIds = new() { 999 };
        Assert.IsType<BadRequestObjectResult>((await controller.JobPosts(request)).Result);
        request = Request(); request.Deadline = JobPostRules.TodayInVietnam.AddDays(-1);
        Assert.IsType<BadRequestObjectResult>((await controller.JobPosts(request)).Result);
        Assert.Equal(1, await db.JobPosts.CountAsync());
    }

    [Fact]
    public async Task AdminCannotCreateJobPostButCanModeratePostsAndManageFourPackages()
    {
        await using var db = new AppDbContext(new DbContextOptionsBuilder<AppDbContext>().UseInMemoryDatabase(Guid.NewGuid().ToString())
            .ConfigureWarnings(w => w.Ignore(InMemoryEventId.TransactionIgnoredWarning)).Options);
        db.Employers.Add(new Employer { EmployerId = 45, UserId = 7, CompanyName = "Công ty kiểm thử" });
        db.JobCategories.AddRange(new JobCategory { CategoryId = 1, Name = "IT" }, new JobCategory { CategoryId = 2, Name = "Phần mềm" });
        await db.SaveChangesAsync();

        var adminJobController = new JobPostsController(Mapper(), db)
        {
            ControllerContext = new ControllerContext
            {
                HttpContext = new DefaultHttpContext
                {
                    User = new ClaimsPrincipal(new ClaimsIdentity(new[] { new Claim("UserId", "1"), new Claim(ClaimTypes.Role, "Admin") }, "test"))
                }
            }
        };

        // 1. Admin không thể đăng bài tuyển dụng
        var adminPostAttempt = await adminJobController.JobPosts(Request());
        var forbiddenResult = Assert.IsType<ObjectResult>(adminPostAttempt.Result);
        Assert.Equal(StatusCodes.Status403Forbidden, forbiddenResult.StatusCode);
        Assert.Equal(0, await db.JobPosts.CountAsync());

        // 2. Nhà tuyển dụng đăng bài -> hiển thị ngay không cần duyệt
        var employerJobController = new JobPostsController(Mapper(), db)
        {
            ControllerContext = new ControllerContext
            {
                HttpContext = new DefaultHttpContext
                {
                    User = new ClaimsPrincipal(new ClaimsIdentity(new[] { new Claim("UserId", "7"), new Claim(ClaimTypes.Role, "Employer") }, "test"))
                }
            }
        };
        Assert.IsType<OkObjectResult>((await employerJobController.JobPosts(Request())).Result);
        var post = await db.JobPosts.SingleAsync();
        Assert.Equal((short?)1, post.IsApproved);

        var detailController = new JobsController(db, Mapper());
        Assert.IsType<OkObjectResult>((await detailController.Detail(post.JobId)).Result);

        // 3. Admin nhắc nhở nhà tuyển dụng -> tạo thông báo job_warning
        Assert.IsType<OkObjectResult>(await adminJobController.RemindEmployer(post.JobId, new JobPostModerationDTO
        {
            Reason = "Vui lòng bổ sung mô tả công việc chi tiết hơn."
        }));
        Assert.True(await db.Notifications.AnyAsync(n => n.UserId == 7 && n.Type == "job_warning"));

        // 4. Admin gỡ bài vi phạm -> bài bị ẩn khỏi danh sách công khai + tạo thông báo job_violation
        Assert.IsType<OkObjectResult>(await adminJobController.RemoveViolatingPost(post.JobId, new JobPostModerationDTO
        {
            Reason = "Bài đăng có thông tin liên hệ sai quy định."
        }));
        var removedPost = await db.JobPosts.AsNoTracking().SingleAsync(j => j.JobId == post.JobId);
        Assert.Equal((short?)0, removedPost.IsApproved);
        Assert.Equal("violated", removedPost.Status);
        Assert.IsType<NotFoundObjectResult>((await detailController.Detail(post.JobId)).Result);
        Assert.True(await db.Notifications.AnyAsync(n => n.UserId == 7 && n.Type == "job_violation"));

        // 5. Admin khôi phục bài đăng -> hiển thị lại
        Assert.IsType<OkObjectResult>(await adminJobController.RestoreOrApprove(post.JobId));
        Assert.IsType<OkObjectResult>((await detailController.Detail(post.JobId)).Result);

        // 6. Admin chuẩn hóa 4 gói (Standard, Plus, Pro, Ultra) và tạo/cập nhật gói dịch vụ
        var pkgController = new PackagesController(db)
        {
            ControllerContext = new ControllerContext
            {
                HttpContext = new DefaultHttpContext
                {
                    User = new ClaimsPrincipal(new ClaimsIdentity(new[] { new Claim("UserId", "1"), new Claim(ClaimTypes.Role, "Admin") }, "test"))
                }
            }
        };
        Assert.IsType<OkObjectResult>(await pkgController.StandardizePackages());
        var packages = await db.ServicePackages.OrderBy(p => p.Price).ToListAsync();
        Assert.Equal(4, packages.Count);
        Assert.Equal(new[] { "Standard", "Plus", "Pro", "Ultra" }, packages.Select(p => p.Name).ToArray());
        Assert.Equal(new float?[] { 0f, 10000f, 12000f, 14000f }, packages.Select(p => p.Price).ToArray());

        // Admin không được đăng ký mua gói của Nhà tuyển dụng
        var adminBuyAttempt = await pkgController.Register(new RegisterPackageDTO { PackageId = packages[1].PackageId });
        var adminBuyForbidden = Assert.IsType<ObjectResult>(adminBuyAttempt);
        Assert.Equal(StatusCodes.Status403Forbidden, adminBuyForbidden.StatusCode);
    }

    [Fact]
    public void OldPostsDoNotInventContentOrDeadline()
    {
        var detail = Mapper().Map<JobDto>(new JobPost { Description = "Node.js và .NET 8.0" });
        Assert.Null(detail.Benefits); Assert.Null(detail.Deadline); Assert.Null(detail.ExtraBenefits); Assert.Empty(detail.RelatedCategories);
    }

    [Fact]
    public async Task StandardAllowsPost15AndRejects16PerEmployer()
    {
        await using var db = new AppDbContext(new DbContextOptionsBuilder<AppDbContext>().UseInMemoryDatabase(Guid.NewGuid().ToString())
            .ConfigureWarnings(w => w.Ignore(InMemoryEventId.TransactionIgnoredWarning)).Options);
        db.Employers.Add(new Employer { EmployerId = 10, UserId = 99, CompanyName = "Công ty Standard" });
        db.JobCategories.Add(new JobCategory { CategoryId = 1, Name = "IT" });
        db.JobPosts.Add(new JobPost { JobId = 100, EmployerId = 20, Title = "Khác" });
        for (int i = 1; i <= 14; i++)
        {
            db.JobPosts.Add(new JobPost { JobId = i, EmployerId = 10, Title = $"Job {i}" });
        }
        await db.SaveChangesAsync();

        var controller = new JobPostsController(Mapper(), db)
        {
            ControllerContext = new ControllerContext
            {
                HttpContext = new DefaultHttpContext
                {
                    User = new ClaimsPrincipal(new ClaimsIdentity(new[] { new Claim("UserId", "99"), new Claim(ClaimTypes.Role, "Employer") }, "test"))
                }
            }
        };

        var request = Request();
        request.RelatedCategoryIds = new();
        Assert.IsType<OkObjectResult>((await controller.JobPosts(request)).Result);
        var blockedResult = await controller.JobPosts(request);
        Assert.IsType<BadRequestObjectResult>(blockedResult.Result);

        Assert.Equal(15, await db.JobPosts.CountAsync(j => j.EmployerId == 10));
        var profile = JsonSerializer.SerializeToElement(await new EmployerService(db).GetProfileAsync(99));
        Assert.Equal(15, profile.GetProperty("maxJobPosts").GetInt32());
        Assert.Equal(0, profile.GetProperty("remainingJobPosts").GetInt32());
        var subscription = await new PackageService(db).GetMySubscriptionAsync(99);
        var current = JsonSerializer.SerializeToElement(subscription.Data).GetProperty("data").GetProperty("currentPackage");
        Assert.Equal(15, current.GetProperty("maxJobPosts").GetInt32());
        Assert.Equal(0, current.GetProperty("remainingJobPosts").GetInt32());
        Assert.Equal(4, await db.ServicePackages.CountAsync());
    }

    [Fact]
    public async Task OnlyActivePaidPackageAllowsPostingAbove15()
    {
        await using var db = new AppDbContext(new DbContextOptionsBuilder<AppDbContext>().UseInMemoryDatabase(Guid.NewGuid().ToString())
            .ConfigureWarnings(w => w.Ignore(InMemoryEventId.TransactionIgnoredWarning)).Options);
        db.Employers.Add(new Employer { EmployerId = 10, UserId = 99 });
        db.JobCategories.AddRange(new JobCategory { CategoryId = 1, Name = "IT" }, new JobCategory { CategoryId = 2, Name = "Web" });
        db.JobPosts.AddRange(Enumerable.Range(1, 19).Select(i => new JobPost { EmployerId = 10, Title = $"Job {i}" }));
        db.ServicePackages.Add(new ServicePackage { PackageId = 1, Name = "Plus", Price = 10000, DurationDays = 14 });
        var tx = new Transaction { UserId = 99, PackageId = 1, Amount = 10000, CreatedAt = DateTime.Now, Status = "pending" };
        db.Transactions.Add(tx);
        await db.SaveChangesAsync();
        var service = new JobPostService(Mapper(), db);
        Assert.Equal(JobPostResultStatus.BadRequest, (await service.CreateJobPostAsync(Request(), 99)).Status);
        tx.Status = "completed";
        await db.SaveChangesAsync();
        Assert.True((await service.CreateJobPostAsync(Request(), 99)).Success);
        tx.CreatedAt = DateTime.Now.AddDays(-15);
        await db.SaveChangesAsync();
        Assert.Contains("15 tin", (await service.CreateJobPostAsync(Request(), 99)).Message);
        Assert.Equal(20, await db.JobPosts.CountAsync());
    }

    [Fact]
    public async Task ExistingStandardCatalogKeepsOtherFeaturesAndDisplayDuration()
    {
        await using var db = new AppDbContext(new DbContextOptionsBuilder<AppDbContext>().UseInMemoryDatabase(Guid.NewGuid().ToString()).Options);
        db.ServicePackages.Add(new ServicePackage
        {
            Name = "Standard", Price = 0, Description = "Tối đa 30 bài đăng, 30 ngày/tin",
            Features = """{"postLimit":30,"displayDays":30,"custom":true}"""
        });
        await db.SaveChangesAsync();
        await ServicePackageDefaults.EnsureStandardPackagesAsync(db);
        var standard = await db.ServicePackages.AsNoTracking().SingleAsync(p => p.Name == "Standard");
        Assert.Equal("Tối đa 15 bài đăng, 30 ngày/tin", standard.Description);
        var features = JsonSerializer.Deserialize<JsonElement>(standard.Features!);
        Assert.Equal(15, features.GetProperty("postLimit").GetInt32());
        Assert.Equal(30, features.GetProperty("displayDays").GetInt32());
        Assert.True(features.GetProperty("custom").GetBoolean());
    }

    [Fact]
    public async Task RegisterEmployerUpgradesLoggedInUserRoleWhenEmailMatchesAndBlocksOtherwise()
    {
        var services = new ServiceCollection();
        var dbName = Guid.NewGuid().ToString();
        services.AddLogging();
        services.AddDbContext<AppDbContext>(opt => opt.UseInMemoryDatabase(dbName)
            .ConfigureWarnings(w => w.Ignore(InMemoryEventId.TransactionIgnoredWarning)));
        services.AddIdentityCore<ApplicationUser>(options =>
        {
            options.Password.RequireNonAlphanumeric = false;
            options.Password.RequireUppercase = false;
            options.Password.RequireLowercase = false;
            options.Password.RequireDigit = false;
            options.Password.RequiredLength = 6;
        })
        .AddRoles<IdentityRole>()
        .AddSignInManager()
        .AddEntityFrameworkStores<AppDbContext>();
        services.AddAuthentication();

        await using var provider = services.BuildServiceProvider();
        var db = provider.GetRequiredService<AppDbContext>();
        var userManager = provider.GetRequiredService<UserManager<ApplicationUser>>();
        var signInManager = provider.GetRequiredService<SignInManager<ApplicationUser>>();
        var roleManager = provider.GetRequiredService<RoleManager<IdentityRole>>();

        await roleManager.CreateAsync(new IdentityRole("JobSeeker"));
        await roleManager.CreateAsync(new IdentityRole("Employer"));

        // 1. Tạo tài khoản người dùng bằng Google / Email trước (role JobSeeker)
        var existingAppUser = new ApplicationUser
        {
            UserName = "sinhvien@gmail.com",
            Email = "sinhvien@gmail.com",
            EmailConfirmed = true
        };
        await userManager.CreateAsync(existingAppUser);
        await userManager.AddToRoleAsync(existingAppUser, "JobSeeker");

        var existingDomainUser = new User
        {
            IdentityUserId = existingAppUser.Id,
            FullName = "Nguyễn Văn Sinh Viên",
            Status = 1,
            IsVerified = 1,
            CreatedAt = DateTime.Now,
            UpdatedAt = DateTime.Now
        };
        db.DomainUsers.Add(existingDomainUser);
        await db.SaveChangesAsync();
        db.UserProfiles.Add(new UserProfile
        {
            UserId = existingDomainUser.UserId,
            FullName = "Nguyễn Văn Sinh Viên",
            CreatedAt = DateTime.Now,
            UpdatedAt = DateTime.Now
        });
        await db.SaveChangesAsync();

        var config = new ConfigurationBuilder().AddInMemoryCollection(new Dictionary<string, string?>
        {
            ["Jwt:Key"] = "Day_La_Key_Bi_Mat_Cua_Ban_Phai_Rat_Dai_Nhe_@@@123",
            ["Jwt:Issuer"] = "TuyenDungApp",
            ["Jwt:Audience"] = "TuyenDungClient"
        }).Build();

        var dto = new EmployerRegisterRequestDTO
        {
            Email = "sinhvien@gmail.com",
            Password = "password123",
            ConfirmPassword = "password123",
            FullName = "Nguyễn Văn Sinh Viên",
            Gender = "Nam",
            Phone = "0384960867",
            CompanyName = "Đồ Án Tốt Nghiệp Studio",
            WorkLocation = "Hà Nội",
            Ward = "Ba Đình",
            AgreeTerms = true
        };

        // 2. Nếu chưa đăng nhập mà đăng ký bằng email đã tồn tại -> bị từ chối
        var unauthController = new AuthController(userManager, signInManager, db, config)
        {
            ControllerContext = new ControllerContext { HttpContext = new DefaultHttpContext() }
        };
        Assert.IsType<BadRequestObjectResult>(await unauthController.RegisterEmployer(dto));

        // 3. Nếu đang đăng nhập bằng tài khoản khác mà nhập email sinhvien@gmail.com -> bị từ chối
        var wrongUserController = new AuthController(userManager, signInManager, db, config)
        {
            ControllerContext = new ControllerContext
            {
                HttpContext = new DefaultHttpContext
                {
                    User = new ClaimsPrincipal(new ClaimsIdentity(new[]
                    {
                        new Claim(ClaimTypes.Email, "khac@gmail.com")
                    }, "jwt"))
                }
            }
        };
        // Tạo tạm user khac@gmail.com để mô phỏng người đang đăng nhập khác
        var otherUser = new ApplicationUser { UserName = "khac@gmail.com", Email = "khac@gmail.com", EmailConfirmed = true };
        await userManager.CreateAsync(otherUser);
        Assert.IsType<BadRequestObjectResult>(await wrongUserController.RegisterEmployer(dto));

        // 4. Nếu đang đăng nhập đúng bằng tài khoản sinhvien@gmail.com -> đổi role sang Employer thành công!
        var loggedInController = new AuthController(userManager, signInManager, db, config)
        {
            ControllerContext = new ControllerContext
            {
                HttpContext = new DefaultHttpContext
                {
                    User = new ClaimsPrincipal(new ClaimsIdentity(new[]
                    {
                        new Claim(ClaimTypes.NameIdentifier, existingAppUser.Id),
                        new Claim("UserId", existingDomainUser.UserId.ToString()),
                        new Claim(ClaimTypes.Email, "sinhvien@gmail.com"),
                        new Claim(ClaimTypes.Role, "JobSeeker")
                    }, "jwt"))
                }
            }
        };

        var okResult = Assert.IsType<OkObjectResult>(await loggedInController.RegisterEmployer(dto));
        Assert.NotNull(okResult.Value);

        // Khi vừa đăng ký xong, tài khoản phải ở trạng thái chờ Admin duyệt ("pending") và chưa được gán quyền Employer
        var pendingRoles = await userManager.GetRolesAsync(existingAppUser);
        Assert.Contains("JobSeeker", pendingRoles);
        Assert.DoesNotContain("Employer", pendingRoles);

        var employerRecord = await db.Employers.SingleOrDefaultAsync(e => e.UserId == existingDomainUser.UserId);
        Assert.NotNull(employerRecord);
        Assert.Equal("Đồ Án Tốt Nghiệp Studio", employerRecord!.CompanyName);
        Assert.Equal("pending", employerRecord.ApprovalStatus);
        Assert.False(employerRecord.IsProfileCompleted);

        // 5. Khi Admin phê duyệt yêu cầu Nhà tuyển dụng -> ApprovalStatus = "approved" và nhận quyền "Employer"
        var employerController = new EmployerController(db, userManager, config);
        var approveResult = Assert.IsType<OkObjectResult>(await employerController.ApproveEmployer(employerRecord.EmployerId));
        Assert.NotNull(approveResult.Value);

        var updatedRoles = await userManager.GetRolesAsync(existingAppUser);
        Assert.Contains("Employer", updatedRoles);
        Assert.DoesNotContain("JobSeeker", updatedRoles);

        var approvedRecord = await db.Employers.SingleAsync(e => e.EmployerId == employerRecord.EmployerId);
        Assert.Equal("approved", approvedRecord.ApprovalStatus);
    }

    [Fact]
    public async Task Employer_Can_View_Switch_And_Cancel_Subscription_Package()
    {
        await using var db = new AppDbContext(new DbContextOptionsBuilder<AppDbContext>()
            .UseInMemoryDatabase(Guid.NewGuid().ToString())
            .ConfigureWarnings(w => w.Ignore(InMemoryEventId.TransactionIgnoredWarning))
            .Options);
        db.Employers.Add(new Employer { EmployerId = 1, UserId = 1, CompanyName = "Công ty Test" });
        await db.SaveChangesAsync();
        await ServicePackageDefaults.EnsureStandardPackagesAsync(db, forceOverwrite: true);

        var plusPkg = await db.ServicePackages.SingleAsync(p => p.Name == "Plus");
        var proPkg = await db.ServicePackages.SingleAsync(p => p.Name == "Pro");

        var connection = new SePayConnection();
        var account = new ReceivingAccount(Guid.NewGuid(), "12345", "Test");
        connection.Verified(account);
        var pkgController = new PackagesController(db, new PackageService(db, connection))
        {
            ControllerContext = new ControllerContext
            {
                HttpContext = new DefaultHttpContext
                {
                    User = new ClaimsPrincipal(new ClaimsIdentity(new[]
                    {
                        new Claim("UserId", "1"),
                        new Claim(ClaimTypes.Role, "Employer")
                    }, "test"))
                }
            }
        };

        Assert.IsType<OkObjectResult>(await pkgController.Register(new RegisterPackageDTO
        {
            PackageId = plusPkg.PackageId, PaymentMethod = "sepay"
        }));
        var plusTx = await db.Transactions.SingleAsync(t => t.UserId == 1 && t.PackageId == plusPkg.PackageId);
        Assert.Equal("pending", plusTx.Status);
        Assert.Empty(db.EmployerPackages);
        await PackagePayments.RecordAsync(db, account, new IncomingCredit(Guid.NewGuid(), account.Id, account.Number,
            10000, $"SEVQR {plusTx.OrderCode}", DateTime.Now));
        Assert.Equal("completed", plusTx.Status);
        var activePlusEmpPkg = await db.EmployerPackages.SingleAsync(ep => ep.EmployerId == 1 && ep.PackageId == plusPkg.PackageId);
        Assert.Equal("active", activePlusEmpPkg.Status);

        Assert.IsType<OkObjectResult>(await pkgController.Register(new RegisterPackageDTO
        {
            PackageId = proPkg.PackageId, PaymentMethod = "sepay"
        }));
        Assert.Equal("active", activePlusEmpPkg.Status);
        var pendingPro = await db.Transactions.SingleAsync(t => t.PackageId == proPkg.PackageId);
        await PackagePayments.RecordAsync(db, account, new IncomingCredit(Guid.NewGuid(), account.Id, account.Number,
            12000, $"SEVQR {pendingPro.OrderCode}", DateTime.Now));
        await db.Entry(plusTx).ReloadAsync();
        await db.Entry(activePlusEmpPkg).ReloadAsync();
        Assert.Equal("completed", plusTx.Status);
        Assert.True(plusTx.SubscriptionEnded);
        Assert.Equal("cancelled", activePlusEmpPkg.Status);

        var proTx = await db.Transactions.SingleAsync(t => t.UserId == 1 && t.PackageId == proPkg.PackageId && t.Status == "completed");
        var activeProEmpPkg = await db.EmployerPackages.SingleAsync(ep => ep.EmployerId == 1 && ep.PackageId == proPkg.PackageId && ep.Status == "active");
        Assert.NotNull(activeProEmpPkg);

        // 2b. Khi đã có gói Pro nhưng đăng tin KHÔNG tích chọn IsFeatured -> KHÔNG tự động gắn Tin nổi bật (không tạo JobPostFeature)
        db.JobCategories.AddRange(new JobCategory { CategoryId = 1, Name = "IT" }, new JobCategory { CategoryId = 2, Name = "Phần mềm" });
        await db.SaveChangesAsync();
        var jobController = new JobPostsController(Mapper(), db)
        {
            ControllerContext = pkgController.ControllerContext
        };
        var normalPostReq = Request();
        normalPostReq.IsFeatured = false;
        Assert.IsType<OkObjectResult>((await jobController.JobPosts(normalPostReq)).Result);
        Assert.Equal(0, await db.JobPostFeatures.CountAsync());

        // Khi tích chọn IsFeatured = true -> tạo JobPostFeature với priority của gói Pro (200)
        var featuredPostReq = Request();
        featuredPostReq.IsFeatured = true;
        Assert.IsType<OkObjectResult>((await jobController.JobPosts(featuredPostReq)).Result);
        var createdFeature = await db.JobPostFeatures.SingleAsync();
        Assert.Equal("pro", createdFeature.FeatureType);
        Assert.Equal(200, createdFeature.Priority);

        // 3. Nhà tuyển dụng bấm hủy gói Pro đang dùng -> chuyển về gói Standard (Miễn phí)
        Assert.IsType<OkObjectResult>(await pkgController.CancelActiveSubscription());
        await db.Entry(proTx).ReloadAsync();
        await db.Entry(activeProEmpPkg).ReloadAsync();
        Assert.Equal("completed", proTx.Status);
        Assert.True(proTx.SubscriptionEnded);
        Assert.Equal("cancelled", activeProEmpPkg.Status);
    }

    [Fact]
    public async Task ApproveEmployer_Does_Not_Collide_When_EmployerId_Equals_Another_Row_UserId()
    {
        var services = new ServiceCollection();
        services.AddLogging();
        services.AddDbContext<AppDbContext>(options =>
            options.UseInMemoryDatabase(Guid.NewGuid().ToString())
                   .ConfigureWarnings(w => w.Ignore(InMemoryEventId.TransactionIgnoredWarning)));
        services.AddIdentityCore<ApplicationUser>()
            .AddRoles<IdentityRole>()
            .AddEntityFrameworkStores<AppDbContext>();

        await using var provider = services.BuildServiceProvider();
        var db = provider.GetRequiredService<AppDbContext>();
        var userManager = provider.GetRequiredService<UserManager<ApplicationUser>>();
        var roleManager = provider.GetRequiredService<RoleManager<IdentityRole>>();

        await roleManager.CreateAsync(new IdentityRole("JobSeeker"));
        await roleManager.CreateAsync(new IdentityRole("Employer"));
        await roleManager.CreateAsync(new IdentityRole("Admin"));

        var appUser3 = new ApplicationUser { Id = "id-user-3", UserName = "emp1@test.com", Email = "emp1@test.com", EmailConfirmed = true };
        var appUser5 = new ApplicationUser { Id = "id-user-5", UserName = "viettel@test.com", Email = "viettel@test.com", EmailConfirmed = true };
        await userManager.CreateAsync(appUser3);
        await userManager.CreateAsync(appUser5);
        await userManager.AddToRoleAsync(appUser3, "Employer");
        await userManager.AddToRoleAsync(appUser5, "JobSeeker");

        db.DomainUsers.AddRange(
            new User { UserId = 3, IdentityUserId = appUser3.Id, FullName = "Võ Trung Nguyên", Status = 1, IsVerified = 1 },
            new User { UserId = 5, IdentityUserId = appUser5.Id, FullName = "Võ Thị Phương Thảo", Status = 1, IsVerified = 1 }
        );
        // Tái hiện chính xác dữ liệu thực tế gây lỗi:
        // Row 1: EmployerId = 1, UserId = 3 (đã approved)
        // Row 2: EmployerId = 3, UserId = 5 (đang pending - EmployerId = 3 trùng với UserId = 3 của Row 1)
        db.Employers.AddRange(
            new Employer { EmployerId = 1, UserId = 3, CompanyName = "Công ty 1", ApprovalStatus = "approved" },
            new Employer { EmployerId = 3, UserId = 5, CompanyName = "VIETTEL TP.HCM", ApprovalStatus = "pending" }
        );
        await db.SaveChangesAsync();

        var controller = new EmployerController(db, userManager);

        // Khi Admin bấm duyệt EmployerId = 3 -> phải duyệt đúng hồ sơ EmployerId = 3 (UserId = 5), không chạm vào EmployerId = 1 (UserId = 3)
        var res = Assert.IsType<OkObjectResult>(await controller.ApproveEmployer(3));
        Assert.NotNull(res.Value);

        var emp3 = await db.Employers.SingleAsync(e => e.EmployerId == 3);
        Assert.Equal("approved", emp3.ApprovalStatus);

        var roles5 = await userManager.GetRolesAsync(appUser5);
        Assert.Contains("Employer", roles5);
        Assert.DoesNotContain("JobSeeker", roles5);

        // Chỉ gửi đúng 1 thông báo cho UserId = 5, và 0 thông báo cho UserId = 3
        Assert.Equal(1, await db.Notifications.CountAsync(n => n.UserId == 5 && n.Type == "employer_approved"));
        Assert.Equal(0, await db.Notifications.CountAsync(n => n.UserId == 3 && n.Type == "employer_approved"));
    }
}
