using System.Text.RegularExpressions;

namespace DoAnTotNghiep.Common
{
    public static class JobPostRules
    {
        public static DateTime TodayInVietnam => DateTimeOffset.UtcNow.ToOffset(TimeSpan.FromHours(7)).Date;
        public const int MaxListItems = 30;
        public const int MaxItemLength = 500;
        public const int MaxTags = 10;
        public const int MaxTagLength = 50;

        public static readonly string[] Provinces =
        {
            "Hà Nội", "Hồ Chí Minh", "Đà Nẵng", "Hải Phòng", "Cần Thơ", "Huế",
            "An Giang", "Bắc Ninh", "Cà Mau", "Cao Bằng", "Đắk Lắk", "Điện Biên",
            "Đồng Nai", "Đồng Tháp", "Gia Lai", "Hà Tĩnh", "Hưng Yên", "Khánh Hòa",
            "Lai Châu", "Lâm Đồng", "Lạng Sơn", "Lào Cai", "Nghệ An", "Ninh Bình",
            "Phú Thọ", "Quảng Ngãi", "Quảng Ninh", "Quảng Trị", "Sơn La", "Tây Ninh",
            "Thái Nguyên", "Thanh Hóa", "Tuyên Quang", "Vĩnh Long",
        };

        public static readonly string[] NorthProvinces =
        {
            "Hà Nội", "Hải Phòng", "Bắc Ninh", "Hưng Yên", "Quảng Ninh", "Ninh Bình", "Phú Thọ",
            "Thái Nguyên", "Tuyên Quang", "Lào Cai", "Lạng Sơn", "Cao Bằng", "Lai Châu",
            "Điện Biên", "Sơn La", "Thanh Hóa", "Nghệ An", "Hà Tĩnh",
        };

        public static readonly string[] SouthProvinces =
        {
            "Hồ Chí Minh", "Đồng Nai", "Tây Ninh", "Cần Thơ", "Vĩnh Long", "Đồng Tháp", "An Giang", "Cà Mau",
        };

        private static readonly Regex BulletPrefix = new(@"^\s*(?:[-*•+–·]\s*|\d+[.)]\s+)", RegexOptions.Compiled);

        public static string? NormalizeList(string? raw, string fieldLabel, out string? error)
        {
            error = null;
            if (string.IsNullOrWhiteSpace(raw)) return null;

            var items = Regex.Split(raw, @"\r\n|\n|\r")
                .Select(line => BulletPrefix.Replace(line, "").Trim())
                .Where(line => line.Length > 0)
                .Distinct(StringComparer.OrdinalIgnoreCase)
                .ToList();

            if (items.Count == 0) return null;
            if (items.Count > MaxListItems)
                error = $"{fieldLabel} tối đa {MaxListItems} ý.";
            else if (items.Any(i => i.Length > MaxItemLength))
                error = $"Mỗi ý trong {fieldLabel.ToLowerInvariant()} tối đa {MaxItemLength} ký tự.";

            return string.Join("\n", items);
        }

        public static string? NormalizeTags(string? raw, out string? error)
        {
            error = null;
            if (string.IsNullOrWhiteSpace(raw)) return null;

            var tags = raw.Split(new[] { ',', ';', '\n', '\r' }, StringSplitOptions.RemoveEmptyEntries)
                .Select(t => t.Trim().TrimStart('#').Trim())
                .Where(t => t.Length > 0)
                .Distinct(StringComparer.OrdinalIgnoreCase)
                .ToList();

            if (tags.Count == 0) return null;
            if (tags.Count > MaxTags) error = $"Chỉ được gắn tối đa {MaxTags} tag.";
            else if (tags.Any(t => t.Length > MaxTagLength)) error = $"Mỗi tag tối đa {MaxTagLength} ký tự.";

            return string.Join("\n", tags);
        }

        public static string? ResolveProvince(string? province, string? location)
        {
            if (!string.IsNullOrWhiteSpace(province))
            {
                var value = province.Trim();
                return Provinces.FirstOrDefault(p => string.Equals(p, value, StringComparison.OrdinalIgnoreCase));
            }
            if (string.IsNullOrWhiteSpace(location)) return null;
            return Provinces.FirstOrDefault(p => location.Contains(p, StringComparison.OrdinalIgnoreCase));
        }
    }
}
