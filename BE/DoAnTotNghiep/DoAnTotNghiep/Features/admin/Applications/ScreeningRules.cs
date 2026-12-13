using System.Text.Json;
using System.Text.Json.Serialization;
using System.Text.RegularExpressions;

namespace DoAnTotNghiep.Features.admin.Applications;

public sealed record ScreeningQuestion(string Key, string Label, [property: JsonRequired] bool Expected);

public sealed class ScreeningRules
{
    internal static readonly JsonSerializerOptions Json = new(JsonSerializerDefaults.Web);
    public List<ScreeningQuestion> Questions { get; init; } = new();
    public decimal? MaxSalary { get; init; }
    public decimal? MinYears { get; init; }
    public string Location { get; init; } = "";
    public string BooleanQuery { get; init; } = "";

    public static ScreeningRules Parse(string? json) => string.IsNullOrWhiteSpace(json)
        ? new() : JsonSerializer.Deserialize<ScreeningRules>(json, Json) ?? new();

    public string? Validate()
    {
        if (MaxSalary is < 0 or > 1_000_000_000_000 || MinYears is < 0 or > 80)
            return "Mức lương hoặc số năm kinh nghiệm nằm ngoài phạm vi cho phép.";
        if (Questions is null || Questions.Count > 20 || Questions.Any(q => q is null || q.Key is null ||
            !Regex.IsMatch(q.Key, @"\A[A-Za-z0-9_-]{1,64}\z") ||
            string.IsNullOrWhiteSpace(q.Label) || q.Label.Length > 300))
            return "Cho phép tối đa 20 câu hỏi có mã hợp lệ và nội dung tối đa 300 ký tự.";
        if (Questions.Select(q => q.Key).Distinct().Count() != Questions.Count)
            return "Mỗi câu hỏi cần có mã riêng.";
        if (Location is null || Location.Length > 255 || BooleanQuery is null || BooleanQuery.Length > 1000)
            return "Địa điểm hoặc biểu thức tìm kiếm quá dài.";
        try { if (!string.IsNullOrWhiteSpace(BooleanQuery)) BooleanCvQuery.Matches(BooleanQuery, ""); }
        catch (FormatException ex) { return ex.Message; }
        return null;
    }
}

public sealed class ScreeningAnswers
{
    public Dictionary<string, bool> Questions { get; init; } = new();
    public Dictionary<string, string> Labels { get; set; } = new();
    public decimal? Salary { get; init; }
    public decimal? Years { get; init; }

    internal static ScreeningAnswers Read(string? raw) => string.IsNullOrWhiteSpace(raw)
        ? new() : JsonSerializer.Deserialize<ScreeningAnswers>(raw, ScreeningRules.Json) ?? new();

    internal static string? Prepare(ScreeningRules rules, string? raw, out string? saved)
    {
        saved = null;
        ScreeningAnswers answers;
        try { answers = Read(raw); }
        catch (JsonException) { return "Câu trả lời sàng lọc sai định dạng."; }
        if (answers.Questions is null || rules.Questions.Any(q => !answers.Questions.ContainsKey(q.Key)) ||
            answers.Questions.Keys.Except(rules.Questions.Select(q => q.Key)).Any())
            return "Bộ câu hỏi đã thay đổi hoặc còn thiếu câu trả lời. Vui lòng mở lại mẫu ứng tuyển.";
        if (answers.Labels is { Count: > 0 } &&
            rules.Questions.Any(q => answers.Labels.GetValueOrDefault(q.Key) != q.Label))
            return "Nội dung câu hỏi đã thay đổi. Vui lòng mở lại mẫu ứng tuyển.";
        if (answers.Salary is < 0 or > 1_000_000_000_000 || (rules.MaxSalary.HasValue && answers.Salary is null))
            return "Vui lòng nhập mức lương mong muốn hợp lệ (VND/tháng).";
        if (answers.Years is < 0 or > 80 || (rules.MinYears.HasValue && answers.Years is null))
            return "Vui lòng nhập số năm kinh nghiệm từ 0 đến 80.";
        answers.Labels = rules.Questions.ToDictionary(q => q.Key, q => q.Label);
        if (answers.Questions.Count > 0 || answers.Salary.HasValue || answers.Years.HasValue)
            saved = JsonSerializer.Serialize(answers, ScreeningRules.Json);
        return null;
    }
}
