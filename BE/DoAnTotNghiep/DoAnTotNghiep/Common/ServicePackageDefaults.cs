using System.Text.Json;
using System.Text.Json.Nodes;
using DoAnTotNghiep.Models;
using Microsoft.EntityFrameworkCore;

namespace DoAnTotNghiep.Common
{
    public static class ServicePackageDefaults
    {
        public const int StandardFreePostLimit = 15;
        public const int DefaultDisplayDays = 30;

        public static List<ServicePackage> GetStandardizedPackages() => new()
        {
            new ServicePackage
            {
                Name = "Standard",
                Description = $"Giới hạn tối đa {StandardFreePostLimit} bài đăng, thời gian hiển thị 30 ngày/tin, hiển thị cơ bản (-- cho các tính năng đẩy top/AI nâng cao).",
                Price = 0f,
                DurationDays = 30,
                Features = "{\"code\":\"standard\",\"postLimit\":" + StandardFreePostLimit + ",\"displayDays\":30,\"serviceValidity\":\"--\",\"credits\":\"--\",\"creditsAmount\":0,\"featuredBox\":\"--\",\"topBadge\":\"--\",\"topMatchingRecommend\":\"--\",\"topCvRecommend\":\"--\",\"topRelatedJobs\":\"--\",\"topSearchResults\":\"--\",\"reTopGold\":\"--\",\"reTopNormal\":\"--\",\"jobAlert\":false,\"aiCv\":false,\"topAddons\":false,\"advancedTitle\":false,\"addonVisual\":false,\"warranty\":\"--\",\"peaceOfMindPackage\":false,\"priority\":10}"
            },
            new ServicePackage
            {
                Name = "Plus",
                Description = "Thời gian hiển thị 30 ngày, hiệu lực dịch vụ 02 tuần, tặng 60 Credits/3 tin, hiển thị TOP việc làm liên quan & tìm kiếm Nền vàng (Dưới nền xanh), đẩy top khung giờ thường 2 lần (Trong các tin nền vàng), tích hợp CV đề xuất bởi AI, Top Add-ons, Tiêu đề tin nâng cao.",
                Price = 10000f,
                DurationDays = 14,
                Features = "{\"code\":\"plus\",\"postLimit\":9999,\"displayDays\":30,\"serviceValidity\":\"02 tuần\",\"credits\":\"60 Credits/ 3 tin\",\"creditsAmount\":60,\"featuredBox\":\"--\",\"topBadge\":\"Nền vàng (Dưới nền xanh)\",\"topMatchingRecommend\":\"--\",\"topCvRecommend\":\"--\",\"topRelatedJobs\":\"Nền vàng (Dưới nền xanh)\",\"topSearchResults\":\"Nền vàng (Dưới nền xanh)\",\"reTopGold\":\"--\",\"reTopNormal\":\"2 lần (Trong các tin nền vàng)\",\"jobAlert\":false,\"aiCv\":true,\"topAddons\":true,\"advancedTitle\":true,\"addonVisual\":false,\"warranty\":\"--\",\"peaceOfMindPackage\":false,\"priority\":100}"
            },
            new ServicePackage
            {
                Name = "Pro",
                Description = "Thời gian hiển thị 30 ngày, hiệu lực 02 tuần, tặng 200 Credits, hiển thị TOP việc làm liên quan & tìm kiếm Nền xanh, đẩy top giờ vàng 1 lần & giờ thường 3 lần, có Thông báo việc làm (Top Job Alert), 4 tính năng nâng cao (bao gồm Add-on visual), bảo hành dịch vụ Dưới 15 CV + Gói An tâm tuyển dụng.",
                Price = 12000f,
                DurationDays = 14,
                Features = "{\"code\":\"pro\",\"postLimit\":9999,\"displayDays\":30,\"serviceValidity\":\"02 tuần\",\"credits\":\"200 Credits\",\"creditsAmount\":200,\"featuredBox\":\"--\",\"topBadge\":\"Nền xanh\",\"topMatchingRecommend\":\"--\",\"topCvRecommend\":\"--\",\"topRelatedJobs\":\"Nền xanh\",\"topSearchResults\":\"Nền xanh\",\"reTopGold\":\"1 lần\",\"reTopNormal\":\"3 lần\",\"jobAlert\":true,\"aiCv\":true,\"topAddons\":true,\"advancedTitle\":true,\"addonVisual\":true,\"warranty\":\"Dưới 15 CV\",\"peaceOfMindPackage\":true,\"priority\":200}"
            },
            new ServicePackage
            {
                Name = "Ultra",
                Description = "Thời gian hiển thị 30 ngày, hiệu lực 02 tuần, tặng 500 Credits, Box Việc làm tốt nhất, hiển thị Nền xanh ở toàn bộ 4 vị trí ưu tiên (Đề xuất phù hợp, Đề xuất theo CV, Việc làm liên quan, Kết quả tìm kiếm), đẩy top giờ vàng 14 lần & giờ thường 14 lần, đầy đủ tính năng AI & Visual, bảo hành dịch vụ Dưới 30 CV + Gói An tâm tuyển dụng.",
                Price = 14000f,
                DurationDays = 14,
                Features = "{\"code\":\"ultra\",\"postLimit\":9999,\"displayDays\":30,\"serviceValidity\":\"02 tuần\",\"credits\":\"500 Credits\",\"creditsAmount\":500,\"featuredBox\":\"Việc làm tốt nhất\",\"topBadge\":\"Nền xanh (4 vị trí ưu tiên)\",\"topMatchingRecommend\":\"Nền xanh\",\"topCvRecommend\":\"Nền xanh\",\"topRelatedJobs\":\"Nền xanh\",\"topSearchResults\":\"Nền xanh\",\"reTopGold\":\"14 lần\",\"reTopNormal\":\"14 lần\",\"jobAlert\":true,\"aiCv\":true,\"topAddons\":true,\"advancedTitle\":true,\"addonVisual\":true,\"warranty\":\"Dưới 30 CV\",\"peaceOfMindPackage\":true,\"priority\":500}"
            }
        };

        public static void ApplyStandardPostLimit(ServicePackage package)
        {
            if (!string.Equals(package.Name?.Trim(), "Standard", StringComparison.OrdinalIgnoreCase))
                return;

            package.Description = package.Description?.Replace("30 bài đăng", $"{StandardFreePostLimit} bài đăng");
            if (string.IsNullOrWhiteSpace(package.Features)) return;

            try
            {
                if (JsonNode.Parse(package.Features) is JsonObject features &&
                    features["postLimit"]?.ToJsonString() != StandardFreePostLimit.ToString())
                {
                    features["postLimit"] = StandardFreePostLimit;
                    package.Features = features.ToJsonString();
                }
            }
            catch (JsonException)
            {
                // Giữ nguyên mô tả tính năng cũ không phải JSON.
            }
        }

        public static async Task EnsureStandardPackagesAsync(AppDbContext context, bool forceOverwrite = false)
        {
            var defaults = GetStandardizedPackages();
            var existing = await context.ServicePackages.ToListAsync();
            bool changed = false;

            foreach (var item in defaults)
            {
                var found = existing.FirstOrDefault(p =>
                    string.Equals(p.Name?.Trim(), item.Name, StringComparison.OrdinalIgnoreCase));

                if (found == null)
                {
                    context.ServicePackages.Add(item);
                    changed = true;
                }
                else if (forceOverwrite)
                {
                    found.Name = item.Name;
                    found.Price = item.Price;
                    found.DurationDays = item.DurationDays;
                    found.Description = item.Description;
                    found.Features = item.Features;
                    changed = true;
                }
                else if (item.Name == "Standard")
                {
                    var previous = (found.Description, found.Features);
                    ApplyStandardPostLimit(found);
                    changed |= previous != (found.Description, found.Features);
                }
            }

            if (changed)
            {
                await context.SaveChangesAsync();
            }
        }
    }
}
