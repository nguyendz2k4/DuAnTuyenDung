using DoAnTotNghiep.Common;
using DoAnTotNghiep.Models;
using Microsoft.EntityFrameworkCore;

namespace DoAnTotNghiep.Features.users.Packages;

public class PackageService : IPackageService
{
    private readonly AppDbContext _context;

    public PackageService(AppDbContext context)
    {
        _context = context;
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

    internal static async Task<List<ServicePackage>> ReadCatalogAsync(AppDbContext context)
    {
        await ServicePackageDefaults.EnsureStandardPackagesAsync(context);
        return await context.ServicePackages.AsNoTracking()
            .OrderBy(p => p.Price)
            .ThenBy(p => p.PackageId)
            .ToListAsync();
    }

    public async Task<object> GetPackagesAsync()
    {
        var packages = await ReadCatalogAsync(_context);
        var data = packages.Select(p => new
            {
                package_id = p.PackageId,
                name = p.Name,
                description = p.Description,
                price = p.Price,
                duration_days = p.DurationDays,
                features = p.Features
            });

        return new { success = true, data };
    }

    public async Task<ServiceResult<object>> CreatePackageAsync(SaveServicePackageDTO model, bool isAdmin)
    {
        if (!isAdmin)
            return ServiceResult<object>.Forbidden("Chỉ Admin mới có quyền tạo gói dịch vụ.");

        var name = model.Name.Trim();
        if (string.IsNullOrWhiteSpace(name))
            return ServiceResult<object>.BadRequest("Tên gói dịch vụ không được để trống.");

        short duration = model.DurationDays ?? model.LegacyDurationDays ?? 30;
        if (duration <= 0)
            return ServiceResult<object>.BadRequest("Thời hạn hiệu lực của gói phải lớn hơn 0 ngày.");

        if (model.Price < 0)
            return ServiceResult<object>.BadRequest("Giá gói dịch vụ không được âm.");

        var exists = await _context.ServicePackages.AnyAsync(p => p.Name != null && p.Name.ToLower() == name.ToLower());
        if (exists)
            return ServiceResult<object>.BadRequest($"Gói dịch vụ '{name}' đã tồn tại. Vui lòng chọn chỉnh sửa gói hiện có.");

        string defaultFeatures = string.IsNullOrWhiteSpace(model.Features)
            ? $"{{\"code\":\"{name.ToLowerInvariant()}\",\"postLimit\":{(model.Price == 0 ? 30 : 9999)},\"displayDays\":30,\"serviceValidity\":\"{(model.Price == 0 ? "--" : $"{duration} ngày")}\",\"credits\":\"--\",\"featuredBox\":\"--\",\"topBadge\":\"--\",\"topMatchingRecommend\":\"--\",\"topCvRecommend\":\"--\",\"topRelatedJobs\":\"--\",\"topSearchResults\":\"--\",\"reTopGold\":\"--\",\"reTopNormal\":\"--\",\"jobAlert\":false,\"aiCv\":false,\"topAddons\":false,\"advancedTitle\":false,\"addonVisual\":false,\"warranty\":\"--\",\"peaceOfMindPackage\":false,\"priority\":{(model.Price == 0 ? 10 : 100)}}}"
            : model.Features.Trim();

        var pkg = new ServicePackage
        {
            Name = name.Length > 30 ? name[..30] : name,
            Description = model.Description?.Trim(),
            Price = model.Price,
            DurationDays = duration,
            Features = defaultFeatures
        };

        _context.ServicePackages.Add(pkg);
        await _context.SaveChangesAsync();

        return ServiceResult<object>.Ok(new
        {
            success = true,
            message = $"Đã tạo gói dịch vụ '{pkg.Name}' thành công!",
            data = new
            {
                package_id = pkg.PackageId,
                name = pkg.Name,
                description = pkg.Description,
                price = pkg.Price,
                duration_days = pkg.DurationDays,
                features = pkg.Features
            }
        });
    }

    public async Task<ServiceResult<object>> UpdatePackageAsync(int id, SaveServicePackageDTO model, bool isAdmin)
    {
        if (!isAdmin)
            return ServiceResult<object>.Forbidden("Chỉ Admin mới có quyền cập nhật gói dịch vụ.");

        var pkg = await _context.ServicePackages.FindAsync(id);
        if (pkg == null)
            return ServiceResult<object>.NotFound("Không tìm thấy gói dịch vụ.");

        var name = model.Name.Trim();
        if (string.IsNullOrWhiteSpace(name))
            return ServiceResult<object>.BadRequest("Tên gói dịch vụ không được để trống.");

        short duration = model.DurationDays ?? model.LegacyDurationDays ?? pkg.DurationDays ?? 30;
        if (duration <= 0)
            return ServiceResult<object>.BadRequest("Thời hạn hiệu lực của gói phải lớn hơn 0 ngày.");

        if (model.Price < 0)
            return ServiceResult<object>.BadRequest("Giá gói dịch vụ không được âm.");

        var duplicate = await _context.ServicePackages.AnyAsync(p => p.PackageId != id && p.Name != null && p.Name.ToLower() == name.ToLower());
        if (duplicate)
            return ServiceResult<object>.BadRequest($"Tên gói '{name}' đã tồn tại.");

        pkg.Name = name.Length > 30 ? name[..30] : name;
        pkg.Description = model.Description?.Trim();
        pkg.Price = model.Price;
        pkg.DurationDays = duration;
        if (!string.IsNullOrWhiteSpace(model.Features))
        {
            pkg.Features = model.Features.Trim();
        }

        await _context.SaveChangesAsync();

        return ServiceResult<object>.Ok(new
        {
            success = true,
            message = $"Đã cập nhật gói dịch vụ '{pkg.Name}' thành công!",
            data = new
            {
                package_id = pkg.PackageId,
                name = pkg.Name,
                description = pkg.Description,
                price = pkg.Price,
                duration_days = pkg.DurationDays,
                features = pkg.Features
            }
        });
    }

    public async Task<ServiceResult<object>> DeletePackageAsync(int id, bool isAdmin)
    {
        if (!isAdmin)
            return ServiceResult<object>.Forbidden("Chỉ Admin mới có quyền xóa gói dịch vụ.");

        var pkg = await _context.ServicePackages.FindAsync(id);
        if (pkg == null)
            return ServiceResult<object>.NotFound("Không tìm thấy gói dịch vụ.");

        bool inUse = await _context.Transactions.AnyAsync(t => t.PackageId == id)
                     || await _context.EmployerPackages.AnyAsync(ep => ep.PackageId == id);
        if (inUse)
        {
            return ServiceResult<object>.BadRequest(
                "Không thể xóa gói dịch vụ đã phát sinh giao dịch hoặc đang có nhà tuyển dụng sử dụng. Bạn có thể chỉnh sửa thông tin gói.");
        }

        _context.ServicePackages.Remove(pkg);
        await _context.SaveChangesAsync();
        return ServiceResult<object>.Ok(new { success = true, message = $"Đã xóa gói dịch vụ '{pkg.Name}'." });
    }

    public async Task<ServiceResult<object>> StandardizePackagesAsync(bool isAdmin)
    {
        if (!isAdmin)
            return ServiceResult<object>.Forbidden("Chỉ Admin mới có quyền chuẩn hóa bảng giá gói dịch vụ.");

        await ServicePackageDefaults.EnsureStandardPackagesAsync(_context, forceOverwrite: true);
        var data = await _context.ServicePackages.AsNoTracking()
            .OrderBy(p => p.Price)
            .ThenBy(p => p.PackageId)
            .Select(p => new
            {
                package_id = p.PackageId,
                name = p.Name,
                description = p.Description,
                price = p.Price,
                duration_days = p.DurationDays,
                features = p.Features
            })
            .ToListAsync();

        return ServiceResult<object>.Ok(new
        {
            success = true,
            message = "Đã chuẩn hóa bảng giá 4 gói (Standard, Plus, Pro, Ultra) và giới hạn 30 bài đăng thành công!",
            data
        });
    }

    public async Task<ServiceResult<object>> GetMySubscriptionAsync(int userId)
    {
        await ServicePackageDefaults.EnsureStandardPackagesAsync(_context);
        var now = DateTime.Now;

        var employer = await _context.Employers.AsNoTracking()
            .FirstOrDefaultAsync(e => e.UserId == userId);

        int usedJobPosts = employer != null
            ? await _context.JobPosts.CountAsync(j => j.EmployerId == employer.EmployerId)
            : 0;

        var activePaidTx = await _context.Transactions.AsNoTracking()
            .Include(t => t.ServicePackage)
            .Where(t =>
                t.UserId == userId &&
                t.Status == "completed" && !t.SubscriptionEnded &&
                t.Amount > 0 &&
                t.ServicePackage != null &&
                t.CreatedAt.HasValue &&
                t.CreatedAt.Value.AddDays(t.ServicePackage.DurationDays ?? 0) >= now)
            .OrderByDescending(t => t.Amount)
            .ThenByDescending(t => t.CreatedAt)
            .FirstOrDefaultAsync();

        var activeEmployerPkg = employer != null
            ? await (from ep in _context.EmployerPackages.AsNoTracking()
                     join p in _context.ServicePackages.AsNoTracking() on ep.PackageId equals p.PackageId
                     where ep.EmployerId == employer.EmployerId && ep.Status == "active" && ep.EndDate >= now
                     orderby p.Price descending, ep.CreatedAt descending
                     select new { ep, Package = p }).FirstOrDefaultAsync()
            : null;

        var standardPkg = await _context.ServicePackages.AsNoTracking()
            .FirstOrDefaultAsync(p => p.Price == 0 || (p.Name != null && p.Name.ToLower() == "standard"));

        var pendingTxs = await _context.Transactions.AsNoTracking()
            .Include(t => t.ServicePackage)
            .Where(t => t.UserId == userId && t.Status == "pending" && t.ServicePackage != null)
            .OrderByDescending(t => t.CreatedAt)
            .Select(t => new
            {
                transactionId = t.TransactionId,
                packageId = t.PackageId ?? 0,
                packageName = t.ServicePackage != null ? t.ServicePackage.Name : "Gói dịch vụ",
                amount = t.Amount,
                durationDays = t.ServicePackage != null ? (t.ServicePackage.DurationDays ?? 14) : 14,
                createdAt = t.CreatedAt,
                status = t.Status
            })
            .ToListAsync();

        var recentHistory = await _context.Transactions.AsNoTracking()
            .Include(t => t.ServicePackage)
            .Where(t => t.UserId == userId && t.ServicePackage != null)
            .OrderByDescending(t => t.CreatedAt)
            .Take(10)
            .Select(t => new
            {
                transactionId = t.TransactionId,
                packageId = t.PackageId ?? 0,
                packageName = t.ServicePackage != null ? t.ServicePackage.Name : "Gói dịch vụ",
                amount = t.Amount,
                durationDays = t.ServicePackage != null ? (t.ServicePackage.DurationDays ?? 30) : 30,
                createdAt = t.CreatedAt,
                status = t.Status
            })
            .ToListAsync();

        string currentPackageName = activePaidTx?.ServicePackage?.Name
            ?? activeEmployerPkg?.Package?.Name
            ?? standardPkg?.Name
            ?? "Standard";
        int currentPackageId = activePaidTx?.PackageId
            ?? activeEmployerPkg?.ep.PackageId
            ?? standardPkg?.PackageId
            ?? 0;
        double currentPrice = activePaidTx != null
            ? (double)(activePaidTx.Amount ?? 0m)
            : (double)(activeEmployerPkg?.Package?.Price ?? 0);
        int durationDays = activePaidTx?.ServicePackage?.DurationDays
            ?? activeEmployerPkg?.Package?.DurationDays
            ?? standardPkg?.DurationDays
            ?? 30;
        DateTime? startDate = activePaidTx?.CreatedAt ?? activeEmployerPkg?.ep.StartDate;
        DateTime? endDate = activePaidTx != null && activePaidTx.CreatedAt.HasValue
            ? activePaidTx.CreatedAt.Value.AddDays(activePaidTx.ServicePackage?.DurationDays ?? 14)
            : activeEmployerPkg?.ep.EndDate;
        int remainingDays = endDate.HasValue
            ? Math.Max(0, (int)Math.Ceiling((endDate.Value - now).TotalDays))
            : 30;
        bool isPaidPackage = activePaidTx != null || (activeEmployerPkg?.Package?.Price ?? 0) > 0;
        int maxJobPosts = isPaidPackage ? 9999 : ServicePackageDefaults.StandardFreePostLimit;
        int remainingJobPosts = Math.Max(0, maxJobPosts - usedJobPosts);

        return ServiceResult<object>.Ok(new
        {
            success = true,
            data = new
            {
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
                    usedJobPosts,
                    remainingJobPosts,
                    transactionId = activePaidTx?.TransactionId
                },
                pendingPackage = pendingTxs.FirstOrDefault(),
                pendingPackages = pendingTxs,
                history = recentHistory
            }
        });
    }

    public async Task<ServiceResult<object>> CancelPendingSubscriptionAsync(int transactionId, int userId)
    {
        var tx = await _context.Transactions
            .Include(t => t.ServicePackage)
            .FirstOrDefaultAsync(t => t.TransactionId == transactionId && t.UserId == userId);

        if (tx == null)
            return ServiceResult<object>.NotFound("Không tìm thấy yêu cầu đăng ký gói dịch vụ này.");

        if (tx.Status != "pending")
            return ServiceResult<object>.BadRequest("Chỉ có thể hủy yêu cầu đăng ký gói đang ở trạng thái chờ thanh toán.");

        var pkgName = tx.ServicePackage?.Name ?? "dịch vụ";
        tx.Status = "cancelled";
        await _context.SaveChangesAsync();

        return ServiceResult<object>.Ok(new
        {
            success = true,
            message = $"Đã hủy yêu cầu đăng ký gói {pkgName}. Bạn có thể chọn gói khác bất kỳ lúc nào!"
        });
    }

    public async Task<ServiceResult<object>> CancelActiveSubscriptionAsync(int userId)
    {
        await using var change = await _context.Database.BeginTransactionAsync(System.Data.IsolationLevel.Serializable);
        var now = DateTime.Now;
        var employer = await _context.Employers.FirstOrDefaultAsync(e => e.UserId == userId);

        var activePaidTxs = await _context.Transactions
            .Include(t => t.ServicePackage)
            .Where(t =>
                t.UserId == userId &&
                t.Status == "completed" && !t.SubscriptionEnded &&
                t.Amount > 0 &&
                t.ServicePackage != null &&
                t.CreatedAt.HasValue &&
                t.CreatedAt.Value.AddDays(t.ServicePackage.DurationDays ?? 0) >= now)
            .ToListAsync();

        var activeEmployerPkgs = employer != null
            ? await (from ep in _context.EmployerPackages
                     join p in _context.ServicePackages on ep.PackageId equals p.PackageId
                     where ep.EmployerId == employer.EmployerId && ep.Status == "active"
                     select new { ep, Package = p }).ToListAsync()
            : new();

        var pendingTxs = await _context.Transactions
            .Where(t => t.UserId == userId && t.Status == "pending")
            .ToListAsync();

        string cancelledPkgName = activePaidTxs.FirstOrDefault()?.ServicePackage?.Name
            ?? activeEmployerPkgs.FirstOrDefault(x => (x.Package?.Price ?? 0) > 0)?.Package?.Name
            ?? "hiện tại";

        foreach (var tx in activePaidTxs)
        {
            tx.SubscriptionEnded = true;
        }

        foreach (var ptx in pendingTxs)
        {
            ptx.Status = "cancelled";
        }

        foreach (var item in activeEmployerPkgs)
        {
            if ((item.Package?.Price ?? 0) > 0)
            {
                item.ep.Status = "cancelled";
                item.ep.EndDate = now;
            }
        }

        if (employer != null)
        {
            var employerJobIds = await _context.JobPosts
                .Where(j => j.EmployerId == employer.EmployerId)
                .Select(j => j.JobId)
                .ToListAsync();

            if (employerJobIds.Count > 0)
            {
                var activeFeatures = await _context.JobPostFeatures
                    .Where(f => employerJobIds.Contains(f.JobId) && f.EndDate > now)
                    .ToListAsync();
                foreach (var feat in activeFeatures)
                {
                    feat.EndDate = now;
                }
            }
        }

        await _context.SaveChangesAsync();
        await change.CommitAsync();

        return ServiceResult<object>.Ok(new
        {
            success = true,
            message = $"Đã hủy gói {cancelledPkgName} và chuyển tài khoản về gói Standard (Miễn phí - tối đa 30 bài đăng, hiển thị 30 ngày/tin)."
        });
    }

    public async Task<ServiceResult<object>> RegisterAsync(RegisterPackageDTO model, int? userId, bool isAdmin)
    {
        if (isAdmin)
            return ServiceResult<object>.Forbidden("Tài khoản Admin không đăng ký mua gói dịch vụ tuyển dụng.");

        if (!userId.HasValue)
            return ServiceResult<object>.Unauthorized("Vui lòng đăng nhập.");

        int uid = userId.Value;
        int packageId = model.LegacyPackageId ?? model.PackageId;
        string? method = model.LegacyPaymentMethod ?? model.PaymentMethod;
        var package = await _context.ServicePackages.FindAsync(packageId);
        if (package == null)
            return ServiceResult<object>.NotFound("Gói dịch vụ không tồn tại.");

        if (package.Price == null || package.Price < 0 || package.DurationDays <= 0 || package.DurationDays == null)
            return ServiceResult<object>.BadRequest("Gói dịch vụ chưa được cấu hình đầy đủ.");

        bool isFree = package.Price == 0;
        if (!isFree && !new[] { "momo", "bank", "banking", "bank_transfer", "vnpay", "credit_card", "card", "atm" }.Contains(method))
            return ServiceResult<object>.BadRequest("Phương thức thanh toán không hợp lệ.");

        await using var dbTransaction = await _context.Database.BeginTransactionAsync(System.Data.IsolationLevel.Serializable);
        var now = DateTime.Now;

        var oldTransactions = await _context.Transactions
            .Where(t => t.UserId == uid && (t.Status == "pending" || (t.Status == "completed" && !t.SubscriptionEnded && t.PackageId != packageId)))
            .ToListAsync();
        foreach (var oldTx in oldTransactions)
        {
            if (oldTx.Status == "completed") oldTx.SubscriptionEnded = true;
            else oldTx.Status = "cancelled";
        }
        if (oldTransactions.Count > 0)
        {
            await _context.SaveChangesAsync();
        }

        string targetStatus = "completed";
        var transaction = await _context.Transactions.FirstOrDefaultAsync(t =>
            t.UserId == uid &&
            t.PackageId == packageId &&
            t.Status == targetStatus && !t.SubscriptionEnded &&
            t.CreatedAt.HasValue &&
            t.CreatedAt.Value.AddDays(package.DurationDays.Value) >= now);

        if (transaction == null)
        {
            transaction = new Transaction
            {
                UserId = uid,
                PackageId = packageId,
                Amount = (decimal)package.Price.Value,
                Status = targetStatus,
                CreatedAt = now
            };
            _context.Transactions.Add(transaction);
            await _context.SaveChangesAsync();
        }

        var employer = await _context.Employers.FirstOrDefaultAsync(e => e.UserId == uid);
        if (employer != null)
        {
            var oldActiveEmployerPkgs = await _context.EmployerPackages
                .Where(ep => ep.EmployerId == employer.EmployerId && ep.Status == "active" && ep.PackageId != packageId)
                .ToListAsync();
            foreach (var oldEp in oldActiveEmployerPkgs)
            {
                oldEp.Status = "cancelled";
                oldEp.EndDate = now;
            }

            var existingActivePkg = await _context.EmployerPackages.FirstOrDefaultAsync(ep =>
                ep.EmployerId == employer.EmployerId &&
                ep.PackageId == packageId &&
                ep.Status == "active" &&
                ep.EndDate >= now);

            if (existingActivePkg == null)
            {
                _context.EmployerPackages.Add(new EmployerPackage
                {
                    EmployerId = employer.EmployerId,
                    PackageId = packageId,
                    StartDate = now,
                    EndDate = now.AddDays(package.DurationDays.Value),
                    Status = "active",
                    CreatedAt = now
                });
            }

            await _context.SaveChangesAsync();
        }

        await dbTransaction.CommitAsync();
        return ServiceResult<object>.Ok(new
        {
            success = true,
            transaction_id = transaction.TransactionId,
            status = transaction.Status,
            message = isFree
                ? "Đã kích hoạt gói Standard (Miễn phí - tối đa 30 bài đăng, hiển thị 30 ngày/tin) thành công!"
                : $"Thanh toán thành công! Đã kích hoạt tự động gói {package.Name} (hiệu lực {package.DurationDays} ngày) cho tài khoản của bạn."
        });
    }
}
