using System.Text;
using System.Text.Json;
using DoAnTotNghiep.Common;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace DoAnTotNghiep.Features.users.CareerTools;

[ApiController, Authorize(Roles = "JobSeeker,Candidate")]
[Route("api/career-ai")]
public class CareerAiController(InternalAiClient ai) : ControllerBase
{
    [HttpPost("{operation:regex(^(generate-skill-quiz|evaluate-skill-quiz|career-chat)$)}")]
    [RequestSizeLimit(2 * 1024 * 1024)]
    [ResponseCache(NoStore = true, Location = ResponseCacheLocation.None)]
    public Task<IActionResult> Post(string operation, [FromBody] JsonElement payload, CancellationToken cancellation)
    {
        return ai.PostAsync($"/internal/career/{operation.ToLowerInvariant()}",
            new StringContent(payload.GetRawText(), Encoding.UTF8, "application/json"), cancellation);
    }
}
