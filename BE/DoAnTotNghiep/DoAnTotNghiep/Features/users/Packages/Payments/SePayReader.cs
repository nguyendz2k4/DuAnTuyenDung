using System.Globalization;
using System.Net;
using System.Net.Http.Headers;
using System.Text.Json;
using System.Text.Json.Serialization;

namespace DoAnTotNghiep.Features.users.Packages.Payments;

public sealed class SePayReader(HttpClient http, IConfiguration config)
{
    private static readonly JsonSerializerOptions JsonOptions = new(JsonSerializerDefaults.Web)
    {
        PropertyNamingPolicy = JsonNamingPolicy.SnakeCaseLower
    };
    private sealed record Bank(Guid Id, string AccountNumber, string AccountHolderName, string BankBin, string BankShortName, int Active);
    private sealed record Row(Guid Id, Guid BankAccountId, string AccountNumber, string TransferType, decimal AmountIn,
        string? TransactionContent, string TransactionDate);
    private sealed record Pagination(int LastPage);
    private sealed record Metadata(Pagination Pagination);
    private sealed record Page<T>(string Status, List<T> Data, Metadata Meta);
    public sealed class RateLimit(TimeSpan delay) : Exception
    {
        public TimeSpan Delay { get; } = delay;
    }

    private async IAsyncEnumerable<T> ReadPages<T>(string path,
        [System.Runtime.CompilerServices.EnumeratorCancellation] CancellationToken ct)
    {
        for (int i = 1; ; i++)
        {
            if (i > 1) await Task.Delay(400, ct);
            using var request = new HttpRequestMessage(HttpMethod.Get, path + $"&page={i}&per_page=100");
            request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", config["SePay:ApiToken"]);
            using var response = await http.SendAsync(request, ct);
            if (response.StatusCode == HttpStatusCode.TooManyRequests)
                throw new RateLimit(response.Headers.RetryAfter?.Delta ?? TimeSpan.FromMinutes(1));
            response.EnsureSuccessStatusCode();
            var body = await response.Content.ReadFromJsonAsync<Page<T>>(JsonOptions, ct);
            if (body?.Status != "success" || body.Data == null || body.Meta?.Pagination is null)
                throw new InvalidDataException("SePay response is incomplete.");
            foreach (var item in body.Data) yield return item;
            if (i >= body.Meta.Pagination.LastPage) yield break;
        }
    }

    public async Task<ReceivingAccount> VerifyAsync(CancellationToken ct)
    {
        var number = config["SePay:AccountNumber"]?.Trim();
        if (string.IsNullOrEmpty(number) || !number.All(char.IsAsciiDigit)) throw new InvalidDataException();
        await foreach (var bank in ReadPages<Bank>("bank-accounts?q=" + number, ct))
        {
            if (bank.Active == 1 && bank.AccountNumber == number && bank.Id != Guid.Empty &&
                (bank.BankBin == "970415" || string.Equals(bank.BankShortName, "VietinBank", StringComparison.OrdinalIgnoreCase)))
                return new(bank.Id, number, bank.AccountHolderName);
        }
        throw new InvalidDataException("VietinBank account is not linked.");
    }

    public async IAsyncEnumerable<IncomingCredit> CreditsAsync(ReceivingAccount bank, DateTime from,
        [System.Runtime.CompilerServices.EnumeratorCancellation] CancellationToken ct)
    {
        var local = TimeZoneInfo.ConvertTimeBySystemTimeZoneId(DateTime.SpecifyKind(from, DateTimeKind.Local), "Asia/Ho_Chi_Minh");
        var start = Uri.EscapeDataString(local.ToString("yyyy-MM-dd HH:mm:ss", CultureInfo.InvariantCulture));
        var path = $"transactions?bank_account_id={bank.Id}&transfer_type=in&transaction_date_from={start}" +
            "&transaction_date_sort=asc&timestamp_format=iso8601&fields=id,bank_account_id,account_number,transfer_type,amount_in,transaction_content,transaction_date";
        await foreach (var row in ReadPages<Row>(path, ct))
        {
            if (row.TransferType != "in" || row.BankAccountId != bank.Id || row.AccountNumber != bank.Number) continue;
            if (row.Id == Guid.Empty || row.AmountIn <= 0 || row.TransactionContent == null)
                throw new InvalidDataException("SePay credit is incomplete.");
            var timestamp = row.TransactionDate;
            if (timestamp.Length == 19) timestamp += "+07:00";
            var received = DateTimeOffset.Parse(timestamp, CultureInfo.InvariantCulture).LocalDateTime;
            yield return new(row.Id, row.BankAccountId, row.AccountNumber, row.AmountIn, row.TransactionContent, received);
        }
    }
}
