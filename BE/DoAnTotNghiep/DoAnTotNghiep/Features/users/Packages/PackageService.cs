using DoAnTotNghiep.Common;
using DoAnTotNghiep.Features.users.Packages.Payments;
using DoAnTotNghiep.Models;
using Microsoft.EntityFrameworkCore;

namespace DoAnTotNghiep.Features.users.Packages;

public class PackageService : IPackageService
{
    private readonly AppDbContext _context;

    private readonly SePayConnection _connection;

    public PackageService(AppDbContext context, SePayConnection? connection = null)
    {
        _connection = connection ?? new SePayConnection();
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

        if (model.Price is < 0 or > 99999999 || model.Price % 1 != 0)
            return ServiceResult<object>.BadRequest("Giá gói phải là số nguyên từ 0 đến 99.999.999 đồng.");
        if (string.Equals(name, "Standard", StringComparison.OrdinalIgnoreCase) && model.Price != 0)
            return ServiceResult<object>.BadRequest("Gói Standard luôn miễn phí.");

        var exists = await _context.ServicePackages.AnyAsync(p => p.Name != null && p.Name.ToLower() == name.ToLower());
        if (exists)
            return ServiceResult<object>.BadRequest($"Gói dịch vụ '{name}' đã tồn tại. Vui lòng chọn chỉnh sửa gói hiện có.");

        string defaultFeatures = string.IsNullOrWhiteSpace(model.Features)
            ? $"{{\"code\":\"{name.ToLowerInvariant()}\",\"postLimit\":{(model.Price == 0 ? ServicePackageDefaults.StandardFreePostLimit : 9999)},\"displayDays\":30,\"serviceValidity\":\"{(model.Price == 0 ? "--" : $"{duration} ngày")}\",\"credits\":\"--\",\"featuredBox\":\"--\",\"topBadge\":\"--\",\"topMatchingRecommend\":\"--\",\"topCvRecommend\":\"--\",\"topRelatedJobs\":\"--\",\"topSearchResults\":\"--\",\"reTopGold\":\"--\",\"reTopNormal\":\"--\",\"jobAlert\":false,\"aiCv\":false,\"topAddons\":false,\"advancedTitle\":false,\"addonVisual\":false,\"warranty\":\"--\",\"peaceOfMindPackage\":false,\"priority\":{(model.Price == 0 ? 10 : 100)}}}"
            : model.Features.Trim();

        var pkg = new ServicePackage
        {
            Name = name.Length > 30 ? name[..30] : name,
            Description = model.Description?.Trim(),
            Price = model.Price,
            DurationDays = duration,
            Features = defaultFeatures
        };

        ServicePackageDefaults.ApplyStandardPostLimit(pkg);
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

        if (model.Price is < 0 or > 99999999 || model.Price % 1 != 0)
            return ServiceResult<object>.BadRequest("Giá gói phải là số nguyên từ 0 đến 99.999.999 đồng.");
        if (string.Equals(name, "Standard", StringComparison.OrdinalIgnoreCase) && model.Price != 0)
            return ServiceResult<object>.BadRequest("Gói Standard luôn miễn phí.");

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
        ServicePackageDefaults.ApplyStandardPostLimit(pkg);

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
            message = $"Đã chuẩn hóa bảng giá 4 gói (Standard, Plus, Pro, Ultra). Gói Standard giới hạn {ServicePackageDefaults.StandardFreePostLimit} bài đăng.",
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
                (t.ActivatedAt ?? t.CreatedAt).Value.AddDays(t.ServicePackage.DurationDays ?? 0) >= now)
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
                orderCode = t.OrderCode,
                expiresAt = t.ExpiresAt,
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
            .OrderByDescending(t => t.CreatedAt).ThenByDescending(t => t.TransactionId)
            .Take(10)
            .Select(t => new
            {
                transactionId = t.TransactionId,
                orderCode = t.OrderCode,
                expiresAt = t.ExpiresAt,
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
        DateTime? startDate = activePaidTx?.ActivatedAt ?? activePaidTx?.CreatedAt ?? activeEmployerPkg?.ep.StartDate;
        DateTime? endDate = activePaidTx != null && activePaidTx.CreatedAt.HasValue
            ? (activePaidTx.ActivatedAt ?? activePaidTx.CreatedAt).Value.AddDays(activePaidTx.ServicePackage?.DurationDays ?? 14)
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
        await using var change = await PackagePayments.BeginAsync(_context);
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
        await change.CommitAsync();

        return ServiceResult<object>.Ok(new
        {
            success = true,
            message = $"Đã hủy yêu cầu đăng ký gói {pkgName}. Bạn có thể chọn gói khác bất kỳ lúc nào!"
        });
    }

    public async Task<ServiceResult<object>> CancelActiveSubscriptionAsync(int userId)
    {
        await using var change = await PackagePayments.BeginAsync(_context);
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
                (t.ActivatedAt ?? t.CreatedAt).Value.AddDays(t.ServicePackage.DurationDays ?? 0) >= now)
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
            message = $"Đã hủy gói {cancelledPkgName} và chuyển tài khoản về gói Standard (Miễn phí - tối đa {ServicePackageDefaults.StandardFreePostLimit} bài đăng, hiển thị 30 ngày/tin)."
        });
    }

    public async Task<ServiceResult<object>> GetOrderAsync(int id, int userId)
    {
        var order = await _context.Transactions.AsNoTracking().Include(t => t.ServicePackage)
            .SingleOrDefaultAsync(t => t.TransactionId == id && t.UserId == userId && t.OrderCode != null);
        return order == null ? ServiceResult<object>.NotFound("Không tìm thấy đơn.")
            : ServiceResult<object>.Ok(PackagePayments.Describe(order, _connection.Current));
    }

    public async Task<ServiceResult<object>> RegisterAsync(RegisterPackageDTO model, int? userId, bool isAdmin)
    {
        if (isAdmin) return ServiceResult<object>.Forbidden("Chỉ nhà tuyển dụng có thể mua gói.");
        if (!userId.HasValue) return ServiceResult<object>.Unauthorized("Vui lòng đăng nhập.");
        var uid = userId.Value;
        await using var change = await PackagePayments.BeginAsync(_context);
        var employer = await _context.Employers.SingleOrDefaultAsync(e => e.UserId == uid);
        if (employer == null) return ServiceResult<object>.Forbidden("Chỉ nhà tuyển dụng có thể mua gói.");

        var packageId = model.LegacyPackageId ?? model.PackageId;
        var package = await _context.ServicePackages.FindAsync(packageId);
        if (package == null) return ServiceResult<object>.NotFound("Gói dịch vụ không tồn tại.");
        if (package.Price is null or < 0 or > 99999999 || package.Price % 1 != 0 || package.DurationDays is not > 0)
            return ServiceResult<object>.BadRequest("Giá hoặc thời hạn gói không hợp lệ.");
        var free = package.Price == 0;
        var method = model.LegacyPaymentMethod ?? model.PaymentMethod;
        if (!free && method != "sepay")
            return ServiceResult<object>.BadRequest("Vui lòng thanh toán bằng VietQR qua SePay.");

        var now = PackagePayments.Now();
        var pending = await _context.Transactions.Include(t => t.ServicePackage)
            .Where(t => t.UserId == uid && t.Status == "pending").ToListAsync();
        var bank = _connection.Current;
        if (!free)
        {
            if (bank == null) return ServiceResult<object>.BadRequest(
                "Chưa kết nối được SePay với VietinBank. Vui lòng liên hệ quản trị viên.");
            var open = pending.FirstOrDefault(t => t.OrderCode != null);
            if (open != null)
            {
                if (open.ExpiresAt <= now || open.SePayAccountId != bank.Id)
                    return ServiceResult<object>.BadRequest("Đơn trước đang được đối soát. Vui lòng chờ và kiểm tra lại.");
                if (open.PackageId != packageId)
                    return ServiceResult<object>.BadRequest("Vui lòng hoàn tất hoặc hủy đơn đang chờ trước khi chọn gói khác.");
                return ServiceResult<object>.Ok(PackagePayments.Describe(open, bank));
            }
            if (await _context.EmployerPackages.AnyAsync(ep => ep.EmployerId == employer.EmployerId &&
                ep.PackageId == packageId && ep.Status == "active" && ep.EndDate >= now))
                return ServiceResult<object>.BadRequest("Gói này đang có hiệu lực.");
        }

        foreach (var previous in pending) previous.Status = "cancelled";
        await _context.SaveChangesAsync();
        var order = new Transaction
        {
            UserId = uid, PackageId = packageId, ServicePackage = package, CreatedAt = now,
            Amount = (decimal)package.Price.Value, Status = "pending",
            OrderCode = free ? null : "TD" + Convert.ToHexString(System.Security.Cryptography.RandomNumberGenerator.GetBytes(8)),
            SePayAccountId = free ? null : bank!.Id,
            ExpiresAt = free ? null : now.AddMinutes(15)
        };
        _context.Transactions.Add(order);
        await _context.SaveChangesAsync();
        if (free)
        {
            if (!await PackagePayments.ActivateAsync(_context, order, now))
                return ServiceResult<object>.BadRequest("Không thể kích hoạt gói miễn phí.");
            await _context.SaveChangesAsync();
        }
        await change.CommitAsync();
        if (!free) _connection.NotifyOrder();
        return ServiceResult<object>.Ok(PackagePayments.Describe(order, bank));
    }
}
