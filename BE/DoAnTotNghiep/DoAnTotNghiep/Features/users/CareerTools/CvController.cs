using DoAnTotNghiep.Common;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Text;
using System.Text.Json;

namespace DoAnTotNghiep.Features.users.CareerTools
{
    [ApiController]
    [Route("api/cv")]
    public class CvController : ControllerBase
    {
        private readonly IHttpClientFactory _httpClientFactory;

        public CvController(IHttpClientFactory httpClientFactory)
        {
            _httpClientFactory = httpClientFactory;
        }

        [Authorize(Roles = "JobSeeker,Candidate")]
        [HttpPost("{operation:regex(^(analyze|rewrite|draft)$)}")]
        [RequestSizeLimit(2 * 1024 * 1024)]
        [ResponseCache(NoStore = true, Location = ResponseCacheLocation.None)]
        public Task<IActionResult> Studio(string operation, [FromBody] JsonElement payload,
            [FromServices] InternalAiClient ai, CancellationToken cancellationToken)
        {
            return ai.PostAsync($"/internal/cv/{operation.ToLowerInvariant()}",
                new StringContent(payload.GetRawText(), Encoding.UTF8, "application/json"), cancellationToken);
        }

        [HttpPost("generate")]
        public async Task<IActionResult> GenerateCv(
            [FromBody] object cvData,
            CancellationToken cancellationToken)
        {
            using var client = _httpClientFactory.CreateClient();
            client.Timeout = TimeSpan.FromSeconds(90);
            using var jsonContent = new StringContent(
                JsonSerializer.Serialize(cvData),
                Encoding.UTF8,
                "application/json"
            );

            try
            {
                using var response = await client.PostAsync(
                    "http://127.0.0.1:5000/api/process-cv",
                    jsonContent,
                    cancellationToken
                );
                var result = await response.Content.ReadAsStringAsync(cancellationToken);

                return new ContentResult
                {
                    StatusCode = (int)response.StatusCode,
                    ContentType = response.Content.Headers.ContentType?.ToString()
                        ?? "application/json; charset=utf-8",
                    Content = result
                };
            }
            catch (OperationCanceledException) when (!cancellationToken.IsCancellationRequested)
            {
                return StatusCode(StatusCodes.Status504GatewayTimeout, new
                {
                    status = "error",
                    code = "service_timeout",
                    message = "Dịch vụ AI xử lý quá thời gian. Vui lòng thử lại."
                });
            }
            catch (HttpRequestException)
            {
                return StatusCode(StatusCodes.Status503ServiceUnavailable, new
                {
                    status = "error",
                    code = "service_unavailable",
                    message = "Chưa kết nối được dịch vụ AI. Vui lòng thử lại sau."
                });
            }
        }
    }
}
