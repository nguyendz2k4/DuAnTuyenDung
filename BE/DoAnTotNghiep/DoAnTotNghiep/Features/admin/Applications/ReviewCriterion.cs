using DoAnTotNghiep.Common;
using DoAnTotNghiep.Models;

namespace DoAnTotNghiep.Features.admin.Applications;

public record CustomCriterion(string Label, string Priority);
public record ReviewRequest(string Source, List<CustomCriterion>? Criteria);
public record ReviewCriterion(string Id, string Label, string Priority)
{
    public const int MaxCount = 20;

    public static List<ReviewCriterion> ForJob(JobPost job)
    {
        var fields = new (string? Text, string Priority)[]
        {
            (job.RequiredSkills, "required"), (job.RequiredKnowledge, "required"),
            (job.Requirements, "required"),
            (AsQualification("Kinh nghiệm", job.Experience), "required"),
            (AsQualification("Học vấn", job.Education), "required"),
            (AsQualification("Cấp bậc", job.Level), "required"), (job.PreferredSkills, "preferred")
        };
        var seen = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
        var result = new List<ReviewCriterion>();
        foreach (var (text, priority) in fields)
        {
            var normalized = JobPostRules.NormalizeList(text, "Tiêu chí", out _);
            if (normalized is null) continue;
            foreach (var label in normalized.Split('\n'))
                if (seen.Add(label))
                    result.Add(new ReviewCriterion($"j{result.Count + 1}", label, priority));
        }
        return result;
    }

    private static string? AsQualification(string label, string? value)
    {
        var text = value?.Trim();
        if (string.IsNullOrEmpty(text) ||
            text.Equals("Không yêu cầu kinh nghiệm", StringComparison.OrdinalIgnoreCase) ||
            text.Equals("Không yêu cầu", StringComparison.OrdinalIgnoreCase))
            return null;
        return $"{label}: {text}";
    }

    public static bool ValidCustom(List<CustomCriterion>? items) =>
        items is { Count: > 0 and <= MaxCount } &&
        items.All(c => c != null && !string.IsNullOrWhiteSpace(c.Label) &&
            c.Label.Trim().Length <= JobPostRules.MaxItemLength && c.Priority is "required" or "preferred") &&
        items.Select(c => c.Label.Trim()).Distinct(StringComparer.OrdinalIgnoreCase).Count() == items.Count;
}
