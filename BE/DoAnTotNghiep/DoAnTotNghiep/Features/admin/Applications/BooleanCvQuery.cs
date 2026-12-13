using System.Globalization;
using System.Text;
using System.Text.RegularExpressions;

namespace DoAnTotNghiep.Features.admin.Applications;

// Quoted phrases and literal skill names retain punctuation (C#, C++, .NET).
internal sealed class BooleanCvQuery
{
    private static readonly Regex Tokens = new(@"\G\s*(?:""(?<phrase>[^""]+)""|(?<symbol>[()])|(?<word>[^\s()""]+))");
    private static readonly Regex Whitespace = new(@"\s+");
    private readonly List<(string Kind, string Value)> _tokens = new();
    private readonly string _text;
    private int _index;

    internal static string Normalize(string value)
    {
        var characters = value.Normalize(NormalizationForm.FormD)
            .Where(c => CharUnicodeInfo.GetUnicodeCategory(c) != UnicodeCategory.NonSpacingMark);
        return Whitespace.Replace(new string(characters.ToArray()).ToLowerInvariant().Replace('đ', 'd'), " ").Trim();
    }

    internal static bool ContainsTerm(string normalized, string term)
    {
        var needle = Normalize(term);
        if (needle.Length == 0) return false;
        return Regex.IsMatch(normalized, @"(?<![\p{L}\p{N}_])" + Regex.Escape(needle) + @"(?![\p{L}\p{N}_+#])");
    }

    private BooleanCvQuery(string query, string text)
    {
        _text = Normalize(text);
        query = query.Trim();
        for (var offset = 0; offset < query.Length;)
        {
            var match = Tokens.Match(query, offset);
            if (!match.Success || _tokens.Count >= 128) throw Invalid();
            var word = match.Groups["word"].Value.ToUpperInvariant();
            if (match.Groups["phrase"].Success)
            {
                var phrase = match.Groups["phrase"].Value.Trim();
                if (phrase.Length == 0) throw Invalid();
                _tokens.Add(("term", phrase));
            }
            else if (match.Groups["symbol"].Success) _tokens.Add((match.Groups["symbol"].Value, ""));
            else if (word is "AND" or "OR" or "NOT") _tokens.Add((word, ""));
            else _tokens.Add(("term", match.Groups["word"].Value));
            offset += match.Length;
        }
    }

    internal static bool Matches(string query, string text)
    {
        var parser = new BooleanCvQuery(query, text);
        var value = parser.Or();
        if (parser._index != parser._tokens.Count) throw Invalid();
        return value;
    }

    private static FormatException Invalid() => new("Biểu thức Boolean không hợp lệ. Dùng AND, OR, NOT, ngoặc và cụm từ trong dấu ngoặc kép.");

    private bool Take(string kind)
    {
        if (_index >= _tokens.Count || _tokens[_index].Kind != kind) return false;
        _index++;
        return true;
    }

    private bool Or()
    {
        var value = And();
        while (Take("OR")) value |= And();
        return value;
    }

    private bool And()
    {
        var value = Unary();
        while (Take("AND")) value &= Unary();
        return value;
    }

    private bool Unary()
    {
        if (Take("NOT")) return !Unary();
        if (Take("("))
        {
            var value = Or();
            if (!Take(")")) throw Invalid();
            return value;
        }
        if (!Take("term")) throw Invalid();
        return ContainsTerm(_text, _tokens[_index - 1].Value);
    }
}
