using System.Text.Json;
using DoAnTotNghiep.Common;

namespace DoAnTotNghiep.Features.admin.Applications;

public sealed record HardFilterResult(string Key, string Label, string Status, string Reason);

public static class HardFilterEvaluator
{
    public static List<HardFilterResult> Evaluate(ScreeningRules rules, string? answersJson,
        string? submittedLocation, string? cvText, int? experienceMonths = null)
    {
        ScreeningAnswers answers;
        try { answers = ScreeningAnswers.Read(answersJson); }
        catch (JsonException) { answers = new(); }
        var results = new List<HardFilterResult>();
        void Add(string key, string label, bool? pass, string reason) =>
            results.Add(new(key, label, pass switch { true => "pass", false => "fail", null => "unknown" }, reason));

        foreach (var q in rules.Questions)
        {
            if (answers.Questions != null && answers.Labels?.GetValueOrDefault(q.Key) == q.Label &&
                answers.Questions.TryGetValue(q.Key, out var answer))
                Add("question." + q.Key, q.Label, answer == q.Expected, answer ? "Ứng viên trả lời Có." : "Ứng viên trả lời Không.");
            else Add("question." + q.Key, q.Label, null, "Chưa có câu trả lời cho câu hỏi này.");
        }
        if (rules.MaxSalary is decimal max)
            Add("salary", $"Lương kỳ vọng tối đa {max:N0} VND/tháng",
                answers.Salary is decimal salary ? salary <= max : null,
                answers.Salary.HasValue ? $"Ứng viên khai {answers.Salary:N0} VND/tháng." : "Thiếu mức lương kỳ vọng.");
        if (rules.MinYears is decimal min)
        {
            var months = answers.Years * 12 ?? experienceMonths;
            var reason = answers.Years.HasValue ? $"Ứng viên khai {answers.Years} năm."
                : experienceMonths.HasValue ? $"CV ghi nhận {experienceMonths} tháng." : "Chưa đủ dữ liệu về thời gian làm việc.";
            bool? pass = months is null ? null : months >= min * 12 ? true : answers.Years.HasValue ? false : null;
            Add("experience", $"Ít nhất {min} năm kinh nghiệm", pass, reason);
        }
        if (!string.IsNullOrWhiteSpace(rules.Location))
        {
            var actual = BooleanCvQuery.Normalize(submittedLocation ?? "");
            var target = BooleanCvQuery.Normalize(rules.Location);
            bool? pass = BooleanCvQuery.ContainsTerm(actual, target) ? true : null;
            var actualProvince = JobPostRules.Provinces.FirstOrDefault(p => BooleanCvQuery.ContainsTerm(actual, p));
            var targetProvince = JobPostRules.Provinces.FirstOrDefault(p => BooleanCvQuery.ContainsTerm(target, p));
            if (pass != true && actualProvince != null && targetProvince != null && actualProvince != targetProvince) pass = false;
            Add("location", "Địa điểm làm việc: " + rules.Location, pass,
                actual.Length == 0 ? "Thiếu địa điểm làm việc mong muốn." : $"Địa điểm ứng viên chọn: {submittedLocation}.");
        }
        if (!string.IsNullOrWhiteSpace(rules.BooleanQuery))
        {
            bool? pass = string.IsNullOrWhiteSpace(cvText) ? null : BooleanCvQuery.Matches(rules.BooleanQuery, cvText);
            Add("boolean", rules.BooleanQuery, pass, pass switch {
                true => "Văn bản CV khớp biểu thức tìm kiếm.",
                false => "Văn bản CV không khớp biểu thức tìm kiếm.",
                null => "Chưa đọc được toàn bộ văn bản CV."
            });
        }
        return results;
    }
}
