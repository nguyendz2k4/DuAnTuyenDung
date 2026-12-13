using DoAnTotNghiep.Features.admin.Applications;
using Xunit;

namespace DoAnTotNghiep.Tests;

public class HardFilterTests
{
    private const string Query = """ "C#" AND ".NET" AND ("SQL Server" OR "PostgreSQL") """;

    [Theory]
    [InlineData("C# .NET 8, PostgreSQL", "pass")]
    [InlineData(".NET, C# and SQL\nServer", "pass")]
    [InlineData("C++ .NET 8 and SQL Server", "fail")]
    [InlineData("C# and internet and PostgreSQL", "fail")]
    [InlineData(null, "unknown")]
    public void PhrasesRespectLiteralSkillNamesAndMissingText(string? text, string expected)
    {
        var rules = new ScreeningRules { BooleanQuery = Query };
        Assert.Null(rules.Validate());
        Assert.Equal(expected, Assert.Single(HardFilterEvaluator.Evaluate(rules, null, null, text)).Status);
    }

    [Theory]
    [InlineData("X AND")]
    [InlineData("A OR (B")]
    [InlineData("A B")]
    [InlineData("NOT \"\"")]
    [InlineData("C# OR OR SQL")]
    public void InvalidBooleanRejectedWhenSavingRules(string query) =>
        Assert.NotNull(new ScreeningRules { BooleanQuery = query }.Validate());

    [Fact]
    public void LegacyAnswersAndIncompleteTimelineStayUnknown()
    {
        var rules = new ScreeningRules { Questions = [new("onsite", "On site?", true)], MaxSalary = 100,
            MinYears = 2, Location = "Hà Nội", BooleanQuery = "NOT Java AND (SQL OR PostgreSQL)" };
        var old = HardFilterEvaluator.Evaluate(rules, null, "Văn phòng", null, 6);
        Assert.All(old, item => Assert.Equal("unknown", item.Status));
        const string answered = """{"questions":{"onsite":false},"labels":{"onsite":"On site?"},"salary":90,"years":2}""";
        var actual = HardFilterEvaluator.Evaluate(rules, answered, "Ha Noi", "PostgreSQL and JavaScript");
        Assert.Equal(new[] { "fail", "pass", "pass", "pass", "pass" }, actual.Select(x => x.Status));
        var changed = new ScreeningRules { Questions = [new("onsite", "A different question?", true)] };
        Assert.Equal("unknown", Assert.Single(HardFilterEvaluator.Evaluate(changed, answered, null, "")).Status);
    }
}
