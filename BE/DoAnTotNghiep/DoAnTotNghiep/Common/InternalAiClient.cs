using System.Net;
using System.Text.Json;
using Microsoft.AspNetCore.Mvc;

namespace DoAnTotNghiep.Common;

public sealed class InternalAiClient(HttpClient http, IConfiguration configuration)
{
    internal static readonly JsonSerializerOptions Json = new(JsonSerializerDefaults.Web);

    public async Task<IActionResult> PostAsync(string path, HttpContent content, CancellationToken cancellation)
    {
        // The caller supplies only fixed service routes. Credentials never come from a browser.
        using var request = new HttpRequestMessage(HttpMethod.Post, path) { Content = content };
        string? token = configuration["AI_INTERNAL_TOKEN"];
        if (string.IsNullOrWhiteSpace(token))
            return Error(503, "ai_not_configured", "Chức năng AI nâng cao chưa được kích hoạt.");
        request.Headers.Add("X-AI-Internal-Token", token);
        try
        {
            using var response = await http.SendAsync(request, cancellation);
            if (response.StatusCode is HttpStatusCode.Unauthorized or HttpStatusCode.Forbidden)
                return Error(503, "ai_configuration_error", "Kết nối nội bộ đến dịch vụ AI chưa được cấu hình đúng.");
            if (response.Content.Headers.ContentType?.MediaType != "application/json")
                return Error(502, "ai_invalid_response", "Dịch vụ AI trả về phản hồi không hợp lệ.");
            return new ContentResult
            {
                StatusCode = (int)response.StatusCode,
                ContentType = "application/json; charset=utf-8",
                Content = await response.Content.ReadAsStringAsync(cancellation)
            };
        }
        catch (OperationCanceledException) when (!cancellation.IsCancellationRequested)
        {
            return Error(504, "ai_timeout", "Dịch vụ AI xử lý quá thời gian.");
        }
        catch (HttpRequestException)
        {
            return Error(503, "ai_unavailable", "Chưa kết nối được dịch vụ AI.");
        }
    }

    private static ObjectResult Error(int status, string code, string message) =>
        new(new { status = "error", code, message }) { StatusCode = status };
}
