using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using DoAnTotNghiep.Models;

namespace DoAnTotNghiep.Features.admin.Applications;

public record ScreeningCriterion(string Id, string Label, string Priority, string Category);
public record JobContext(string Title, string Description, string Industry);
public record ScreeningEvidence(string Id, string Label, string Priority, string Status, string Relation, string Quote, string Note);
public record ScreeningSnapshot(int ScoringVersion, JobContext Context, List<ScreeningCriterion> Criteria, string? HardRules)
{
    public static readonly JsonSerializerOptions Json = new(JsonSerializerDefaults.Web);

    public static ScreeningSnapshot ForJob(JobPost job)
    {
        var criteria = ReviewCriterion.ForJob(job).Select(c =>
            new ScreeningCriterion(c.Id, c.Label, c.Priority, c.Priority == "preferred" ? "preferred_skill" :
                c.Label.StartsWith("Kinh nghiệm:", StringComparison.OrdinalIgnoreCase) ? "experience" : "required_skill"))
            .ToList();
        var context = new JobContext(job.Title ?? "", job.Description ?? "", job.Category?.Name ?? "");
        var field = string.Join(" · ", new[] { context.Title, context.Industry }.Where(s => s.Length > 0));
        if (field.Length > 0) criteria.Add(new("domain", field, "required", "industry"));
        return new(1, context, criteria, job.ScreeningRulesJson);
    }

    public string Fingerprint() => Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(JsonSerializer.Serialize(this, Json))));
    public static T Read<T>(string json) => JsonSerializer.Deserialize<T>(json, Json)!;
    public static string Write<T>(T value) => JsonSerializer.Serialize(value, Json);
}

public static class ScreeningScoring
{
    private static int Weight(string category) => category switch
    {
        "required_skill" => 35, "experience" => 25, "preferred_skill" => 25, "industry" => 15,
        _ => throw new InvalidDataException("Nhóm tiêu chí không hợp lệ.")
    };

    public static (int? Score, List<ScreeningEvidence> Rows, string[] Summary) Evaluate(
        ScreeningSnapshot snapshot, JsonElement results)
    {
        if (results.ValueKind != JsonValueKind.Array || results.GetArrayLength() != snapshot.Criteria.Count)
            throw new InvalidDataException("Kết quả AI chưa đủ tiêu chí.");
        var byId = new Dictionary<string, JsonElement>();
        foreach (var row in results.EnumerateArray())
            if (!byId.TryAdd(Field(row, "id"), row)) throw new InvalidDataException("Trùng mã tiêu chí.");
        var rows = new List<ScreeningEvidence>();
        var totals = new Dictionary<string, (decimal Points, int Count)>();
        foreach (var criterion in snapshot.Criteria)
        {
            if (!byId.TryGetValue(criterion.Id, out var row)) throw new InvalidDataException("Thiếu tiêu chí.");
            var status = Field(row, "status");
            var relation = Field(row, "strength");
            var quote = Field(row, "quote");
            if (status is not ("evidence" or "not_found" or "verify")) throw new InvalidDataException("Trạng thái bằng chứng không hợp lệ.");
            if (status == "evidence" && (string.IsNullOrWhiteSpace(quote) || relation is not ("exact" or "equivalent" or "related")))
                throw new InvalidDataException("Bằng chứng thiếu đoạn trích hoặc quan hệ kỹ năng.");
            decimal points = status != "evidence" ? 0 : relation == "related" ? 0.5m : 1;
            var total = totals.GetValueOrDefault(criterion.Category);
            totals[criterion.Category] = (total.Points + points, total.Count + 1);
            rows.Add(new(criterion.Id, criterion.Label, criterion.Priority, status,
                status == "evidence" ? relation : "none", quote, Field(row, "rationale")));
        }
        decimal weights = totals.Keys.Sum(Weight);
        if (weights == 0) throw new InvalidDataException("Tin tuyển dụng chưa có tiêu chí chấm.");
        int? score = rows.Any(r => r.Priority == "required" && r.Status == "verify") ? null :
            (int)Math.Round(totals.Sum(p => Weight(p.Key) * p.Value.Points / p.Value.Count) * 100 / weights,
                MidpointRounding.AwayFromZero);
        var strongest = rows.Where(r => r.Status == "evidence" && r.Relation is "exact" or "equivalent");
        var related = rows.Where(r => r.Status == "evidence" && r.Relation == "related");
        var gaps = rows.Where(r => r.Status != "evidence");
        string Names(IEnumerable<ScreeningEvidence> matches) => string.Join(", ", matches.Select(r => r.Label).Take(3));
        var summary = new[] {
            strongest.Any() ? $"Bằng chứng phù hợp trực tiếp hoặc tương đương: {Names(strongest)}." : "Chưa ghi nhận bằng chứng phù hợp trực tiếp hoặc tương đương.",
            related.Any() ? $"Kỹ năng liên quan: {Names(related)}." : $"Đã đối chiếu {rows.Count} tiêu chí của tin tuyển dụng.",
            gaps.Any() ? $"Chưa đủ bằng chứng: {Names(gaps)}." : "Các tiêu chí đều có bằng chứng trong CV."
        };
        return (score, rows, summary);
    }

    public static string Field(JsonElement row, string key) => row.TryGetProperty(key, out var value) &&
        value.ValueKind == JsonValueKind.String ? value.GetString()! : "";
}
