using System.Text.RegularExpressions;
using System.Text.Json;
using DoAnTotNghiep.Common;
using DoAnTotNghiep.Features.users.Packages;
using DoAnTotNghiep.Data;
using DoAnTotNghiep.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace DoAnTotNghiep.Features.admin.Support;

public class AiChatRequestDTO
{
    public string? SessionKey { get; set; }
    public int? UserId { get; set; }
    public string? UserName { get; set; }
    public string? UserEmail { get; set; }
    public string? UserRole { get; set; }
    public string? Message { get; set; }
}

public class EscalateSupportRequestDTO
{
    public string? SessionKey { get; set; }
    public string? Reason { get; set; }
    public int? UserId { get; set; }
    public string? UserName { get; set; }
    public string? UserEmail { get; set; }
    public string? UserRole { get; set; }
}

public class SatisfySupportRequestDTO
{
    public string? SessionKey { get; set; }
    public bool Satisfied { get; set; } = true;
}

public class SendSupportMessageDTO
{
    public string? SenderRole { get; set; }
    public string? SenderName { get; set; }
    public string? Content { get; set; }
    public int? UserId { get; set; }
    public string? UserEmail { get; set; }
    public string? UserRole { get; set; }
}

public class ReplyFeedbackDTO
{
    public string? ReplyContent { get; set; }
}

[ApiController]
public class SupportController : ControllerBase
{
    private readonly AppDbContext _context;

    public SupportController(AppDbContext context)
    {
        _context = context;
    }

    private async Task EnsureSchemaAndSampleDataAsync()
    {
        await DbSeeder.EnsureExtendedSchemaAsync(_context);

        if (!await _context.SupportSessions.AnyAsync())
        {
            var now = DateTime.Now;
            var sampleSeekerSession = new SupportSession
            {
                SessionKey = "demo-seeker-session-01",
                UserName = "Nguyễn Minh Anh (Ứng viên)",
                UserEmail = "minhanh.cv@gmail.com",
                UserRole = "JobSeeker",
                Status = "waiting_support",
                CreatedAt = now.AddMinutes(-25),
                UpdatedAt = now.AddMinutes(-5)
            };
            var sampleEmployerSession = new SupportSession
            {
                SessionKey = "demo-employer-session-02",
                UserName = "Công ty TNHH Giải pháp Số TechNova",
                UserEmail = "hr@technova.vn",
                UserRole = "Employer",
                Status = "ai_handling",
                CreatedAt = now.AddHours(-2),
                UpdatedAt = now.AddHours(-1)
            };

            _context.SupportSessions.AddRange(sampleSeekerSession, sampleEmployerSession);
            await _context.SaveChangesAsync();

            _context.SupportMessages.AddRange(
                new SupportMessage
                {
                    SessionId = sampleSeekerSession.SessionId,
                    SenderRole = "user",
                    SenderName = "Nguyễn Minh Anh",
                    Content = "Cho mình hỏi cách tối ưu CV để vượt qua vòng lọc tự động ATS và kết nối với chuyên viên tư vấn hồ sơ ạ?",
                    CreatedAt = now.AddMinutes(-24)
                },
                new SupportMessage
                {
                    SessionId = sampleSeekerSession.SessionId,
                    SenderRole = "ai",
                    SenderName = "Trợ lý AI TopJob",
                    Content = "Chào bạn Minh Anh! Để tối ưu CV chuẩn ATS trên TopJob:\n1. Truy cập mục **Hồ sơ & CV -> Tạo CV** và chọn mẫu CV tiêu chuẩn rõ ràng.\n2. Đưa các từ khóa kỹ năng (Skills) trùng khớp với mô tả công việc (JD) vào mục Kỹ năng & Kinh nghiệm.\n3. Sử dụng **Công cụ Đánh giá Năng lực AI** để kiểm tra độ phù hợp trước khi bấm Ứng tuyển.",
                    CreatedAt = now.AddMinutes(-24)
                },
                new SupportMessage
                {
                    SessionId = sampleSeekerSession.SessionId,
                    SenderRole = "ai",
                    SenderName = "Hệ thống Hỗ trợ TopJob",
                    Content = "Yêu cầu gặp Người hỗ trợ trực tiếp đã được gửi. Chuyên viên Hỗ trợ sẽ phản hồi ngay! (Lý do: Cần chuyên viên xem giúp bản CV vừa tải lên)",
                    CreatedAt = now.AddMinutes(-5)
                },
                new SupportMessage
                {
                    SessionId = sampleEmployerSession.SessionId,
                    SenderRole = "employer",
                    SenderName = "HR TechNova",
                    Content = "Tư vấn giúp mình sự khác nhau giữa gói Pro và gói Ultra cho doanh nghiệp tuyển dụng IT số lượng lớn.",
                    CreatedAt = now.AddHours(-2)
                },
                new SupportMessage
                {
                    SessionId = sampleEmployerSession.SessionId,
                    SenderRole = "ai",
                    SenderName = "Trợ lý AI TopJob",
                    Content = "Với các vị trí IT khó tuyển, hãy chọn một vị trí để kiểm tra hiệu quả trước. Pro phù hợp nếu bạn cần đẩy tin vào giờ vàng. Ultra đáng cân nhắc khi cần duy trì độ phủ cho một chiến dịch lớn. Bạn cần tuyển bao nhiêu người trong đợt này?",
                    CreatedAt = now.AddHours(-2)
                }
            );
            await _context.SaveChangesAsync();
        }
    }

    [AllowAnonymous]
    [HttpPost("api/support/ai-chat")]
    public async Task<IActionResult> AiChat([FromBody] AiChatRequestDTO request, [FromServices] InternalAiClient ai, CancellationToken cancellation)
    {
        if (string.IsNullOrWhiteSpace(request.Message))
        {
            return BadRequest(new { success = false, message = "Nội dung tin nhắn không được để trống." });
        }

        if (request.Message.Trim().Length > 4000)
            return BadRequest(new { message = "Mỗi tin nhắn hỗ trợ tối đa 4.000 ký tự." });

        await EnsureSchemaAndSampleDataAsync();

        var sessionKey = string.IsNullOrWhiteSpace(request.SessionKey)
            ? $"sess-{Guid.NewGuid():N}"
            : request.SessionKey.Trim();

        var sentAt = DateTime.Now;
        var session = await _context.SupportSessions.AsNoTracking()
            .FirstOrDefaultAsync(s => s.SessionKey == sessionKey, cancellation);

        bool member = User.IsInRole("Employer") || User.IsInRole("JobSeeker") || User.IsInRole("Candidate");
        var normalizedRole = member ? (User.IsInRole("Employer") ? "Employer" : "JobSeeker") : "Guest";
        int? userId = int.TryParse(User.FindFirst("UserId")?.Value, out var authenticatedId) ? authenticatedId : null;
        if (session != null && session.UserId != userId)
            return Conflict(new { message = "Phiên này thuộc tài khoản khác. Hãy mở phiên hỗ trợ mới." });
        if (session?.Status is "waiting_support" or "active_support")
            return Conflict(new { message = "Phiên đã chuyển sang chuyên viên. Hãy gửi câu hỏi trong khung hỗ trợ trực tiếp." });

        var senderRole = normalizedRole == "Employer" ? "employer" : "user";
        var historySessionId = session?.SessionId ?? 0;
        var recent = await _context.SupportMessages.AsNoTracking()
            .Where(m => m.SessionId == historySessionId && (m.SenderRole == senderRole || m.SenderRole == "ai"))
            .OrderByDescending(m => m.MessageId)
            .Select(m => new { role = m.SenderRole == "ai" ? "ai" : "user", content = m.Content.Length > 1500 ? m.Content.Substring(0, 1500) : m.Content })
            .Take(8).ToListAsync(cancellation);
        recent.Reverse();
        var packages = await PackageService.ReadCatalogAsync(_context);
        var payload = new
        {
            audience = normalizedRole, message = request.Message.Trim(), history = recent,
            packages = packages.Take(32).Select(p => new
            {
                name = p.Name ?? "", price = p.Price, durationDays = p.DurationDays,
                description = LimitDescription(p.Description)
            })
        };
        var route = member ? "/internal/support/chat" : "/internal/support/guest-chat";
        var result = await ai.PostAsync(route, JsonContent.Create(payload), cancellation);
        if (result is not ContentResult { StatusCode: 200, Content: { } json })
        {
            var status = result is ContentResult upstream ? upstream.StatusCode ?? 503 : 503;
            return StatusCode(status == 429 ? 429 : 503, new
            {
                message = status == 429 ? "Trợ lý đã hết lượt tư vấn. Bạn có thể chuyển sang chuyên viên hỗ trợ."
                    : "Trợ lý tạm thời chưa kết nối được. Bạn có thể gửi lại câu hỏi hoặc chuyển sang chuyên viên hỗ trợ."
            });
        }

        string? aiReplyText;
        try
        {
            using var document = JsonDocument.Parse(json);
            aiReplyText = document.RootElement.GetProperty("data").GetProperty("message").GetString()?.Trim();
        }
        catch (Exception ex) when (ex is JsonException or KeyNotFoundException or InvalidOperationException)
        {
            aiReplyText = null;
        }
        if (string.IsNullOrEmpty(aiReplyText) || aiReplyText.Length > 3000)
            return StatusCode(502, new { message = "Trợ lý chưa hoàn tất câu trả lời. Bạn hãy gửi lại câu hỏi." });

        // A support agent may have joined while the model was generating its answer.
        await using var transaction = _context.Database.IsRelational()
            ? await _context.Database.BeginTransactionAsync(System.Data.IsolationLevel.Serializable, cancellation) : null;
        session = await _context.SupportSessions.FirstOrDefaultAsync(s => s.SessionKey == sessionKey, cancellation);
        if (session != null && (session.UserId != userId || session.Status is "waiting_support" or "active_support"))
            return Conflict(new { message = "Phiên hỗ trợ đã thay đổi. Hãy kiểm tra hội thoại trước khi gửi tiếp." });
        var now = DateTime.Now;
        if (session == null)
        {
            session = new SupportSession
            {
                SessionKey = sessionKey,
                UserId = userId,
                UserName = string.IsNullOrWhiteSpace(request.UserName)
                    ? (normalizedRole == "Employer" ? "Nhà tuyển dụng" : "Ứng viên TopJob")
                    : request.UserName.Trim(),
                UserEmail = request.UserEmail?.Trim(),
                UserRole = normalizedRole,
                Status = "ai_handling",
                CreatedAt = now,
                UpdatedAt = now
            };
            _context.SupportSessions.Add(session);
            await _context.SaveChangesAsync();
        }
        else
        {
            if (!string.IsNullOrWhiteSpace(request.UserName)) session.UserName = request.UserName.Trim();
            if (!string.IsNullOrWhiteSpace(request.UserEmail)) session.UserEmail = request.UserEmail.Trim();
            session.UserRole = normalizedRole;
            if (session.Status == "resolved" || session.Status == "resolved_by_ai")
            {
                session.Status = "ai_handling";
            }
            session.UpdatedAt = now;
        }

        var userMessage = new SupportMessage
        {
            SessionId = session.SessionId,
            SenderRole = senderRole,
            SenderName = session.UserName ?? "Người dùng",
            Content = request.Message.Trim(),
            CreatedAt = sentAt
        };
        _context.SupportMessages.Add(userMessage);

        var aiMessage = new SupportMessage
        {
            SessionId = session.SessionId,
            SenderRole = "ai",
            SenderName = "Trợ lý AI TopJob",
            Content = aiReplyText,
            CreatedAt = now
        };
        _context.SupportMessages.Add(aiMessage);

        await _context.SaveChangesAsync(cancellation);
        if (transaction != null) await transaction.CommitAsync(cancellation);

        return Ok(new
        {
            success = true,
            sessionId = session.SessionId,
            sessionKey = session.SessionKey,
            status = session.Status,
            userMessage = MapMessageDto(userMessage),
            aiMessage = MapMessageDto(aiMessage),
            askSatisfaction = session.Status != "waiting_support" && session.Status != "active_support"
        });
    }

    [AllowAnonymous]
    [HttpPost("api/support/escalate")]
    public async Task<IActionResult> EscalateToHuman([FromBody] EscalateSupportRequestDTO request)
    {
        if (string.IsNullOrWhiteSpace(request.SessionKey))
        {
            return BadRequest(new { success = false, message = "Thiếu mã phiên hỗ trợ (sessionKey)." });
        }

        await EnsureSchemaAndSampleDataAsync();

        var now = DateTime.Now;
        var sessionKey = request.SessionKey.Trim();
        var session = await _context.SupportSessions.FirstOrDefaultAsync(s => s.SessionKey == sessionKey);

        if (session == null)
        {
            session = new SupportSession
            {
                SessionKey = sessionKey,
                UserId = request.UserId,
                UserName = string.IsNullOrWhiteSpace(request.UserName) ? "Người dùng TopJob" : request.UserName.Trim(),
                UserEmail = request.UserEmail?.Trim(),
                UserRole = NormalizeUserRole(request.UserRole),
                Status = "waiting_support",
                CreatedAt = now,
                UpdatedAt = now
            };
            _context.SupportSessions.Add(session);
            await _context.SaveChangesAsync();
        }
        else
        {
            if (request.UserId.HasValue) session.UserId = request.UserId;
            if (!string.IsNullOrWhiteSpace(request.UserName)) session.UserName = request.UserName.Trim();
            if (!string.IsNullOrWhiteSpace(request.UserEmail)) session.UserEmail = request.UserEmail.Trim();
            session.Status = "waiting_support";
            session.UpdatedAt = now;
        }

        var reasonNote = !string.IsNullOrWhiteSpace(request.Reason)
            ? $" (Ghi chú: {request.Reason.Trim()})"
            : string.Empty;

        var systemMessage = new SupportMessage
        {
            SessionId = session.SessionId,
            SenderRole = "ai",
            SenderName = "Hệ thống Hỗ trợ TopJob",
            Content = $"Yêu cầu gặp Người hỗ trợ trực tiếp đã được gửi. Chuyên viên Hỗ trợ sẽ phản hồi ngay!{reasonNote}",
            CreatedAt = now
        };
        _context.SupportMessages.Add(systemMessage);

        var supportAndAdminIds = await (from u in _context.DomainUsers.AsNoTracking()
                                        join ur in _context.UserRoles.AsNoTracking() on u.IdentityUserId equals ur.UserId
                                        join r in _context.Roles.AsNoTracking() on ur.RoleId equals r.Id
                                        where u.Status == 1 && (r.Name == "Support" || r.Name == "Admin")
                                        select u.UserId).Distinct().ToListAsync();

        foreach (var targetUserId in supportAndAdminIds)
        {
            _context.Notifications.Add(new Notification
            {
                UserId = targetUserId,
                Type = "support_chat",
                Title = $"Yêu cầu hỗ trợ trực tiếp: {session.UserName ?? "Người dùng"}",
                Content = $"{session.UserName ?? "Người dùng"} ({session.UserRole}) vừa yêu cầu gặp Chuyên viên Hỗ trợ trực tiếp.{reasonNote}",
                RelatedId = session.SessionId,
                IsRead = 0,
                CreatedAt = now
            });
        }

        await _context.SaveChangesAsync();

        return Ok(new
        {
            success = true,
            sessionId = session.SessionId,
            sessionKey = session.SessionKey,
            status = session.Status,
            systemMessage = MapMessageDto(systemMessage),
            message = "Đã kết nối tới phòng Hỗ trợ trực tuyến. Chuyên viên Hỗ trợ sẽ phản hồi bạn trong giây lát!"
        });
    }

    [AllowAnonymous]
    [HttpPost("api/support/satisfy")]
    public async Task<IActionResult> Satisfy([FromBody] SatisfySupportRequestDTO request)
    {
        if (string.IsNullOrWhiteSpace(request.SessionKey))
        {
            return BadRequest(new { success = false, message = "Thiếu sessionKey." });
        }

        await EnsureSchemaAndSampleDataAsync();

        var session = await _context.SupportSessions
            .FirstOrDefaultAsync(s => s.SessionKey == request.SessionKey.Trim());

        if (session == null)
        {
            return Ok(new { success = true, status = "resolved_by_ai" });
        }

        if (request.Satisfied)
        {
            session.Status = "resolved_by_ai";
            session.UpdatedAt = DateTime.Now;
            await _context.SaveChangesAsync();
        }

        return Ok(new
        {
            success = true,
            sessionKey = session.SessionKey,
            status = session.Status
        });
    }

    [AllowAnonymous]
    [HttpGet("api/support/sessions/{sessionKey}/messages")]
    public async Task<IActionResult> GetSessionMessages(string sessionKey)
    {
        await EnsureSchemaAndSampleDataAsync();

        var session = await _context.SupportSessions.AsNoTracking()
            .FirstOrDefaultAsync(s => s.SessionKey == sessionKey);

        if (session == null)
        {
            return Ok(new
            {
                success = true,
                session = (object?)null,
                messages = Array.Empty<object>()
            });
        }

        var messages = await _context.SupportMessages.AsNoTracking()
            .Where(m => m.SessionId == session.SessionId)
            .OrderBy(m => m.MessageId)
            .ToListAsync();

        return Ok(new
        {
            success = true,
            session = new
            {
                sessionId = session.SessionId,
                sessionKey = session.SessionKey,
                userId = session.UserId,
                userName = session.UserName,
                userEmail = session.UserEmail,
                userRole = session.UserRole,
                status = session.Status,
                createdAt = session.CreatedAt,
                updatedAt = session.UpdatedAt
            },
            messages = messages.Select(MapMessageDto).ToList()
        });
    }

    [AllowAnonymous]
    [HttpPost("api/support/sessions/{sessionKey}/messages")]
    public async Task<IActionResult> PostSessionMessage(string sessionKey, [FromBody] SendSupportMessageDTO request)
    {
        if (string.IsNullOrWhiteSpace(request.Content))
        {
            return BadRequest(new { success = false, message = "Nội dung tin nhắn không được để trống." });
        }

        await EnsureSchemaAndSampleDataAsync();

        var now = DateTime.Now;
        var session = await _context.SupportSessions
            .FirstOrDefaultAsync(s => s.SessionKey == sessionKey);

        var senderRole = (request.SenderRole ?? "user").Trim().ToLowerInvariant();

        if (session == null)
        {
            session = new SupportSession
            {
                SessionKey = sessionKey,
                UserId = request.UserId,
                UserName = string.IsNullOrWhiteSpace(request.SenderName) ? "Người dùng" : request.SenderName.Trim(),
                UserEmail = request.UserEmail?.Trim(),
                UserRole = NormalizeUserRole(request.UserRole),
                Status = senderRole == "support" ? "active_support" : "waiting_support",
                CreatedAt = now,
                UpdatedAt = now
            };
            _context.SupportSessions.Add(session);
            await _context.SaveChangesAsync();
        }
        else
        {
            if (senderRole == "support")
            {
                session.Status = "active_support";
            }
            else if (session.Status == "resolved" || session.Status == "resolved_by_ai")
            {
                session.Status = "waiting_support";
            }
            session.UpdatedAt = now;
        }

        var defaultSenderName = senderRole switch
        {
            "support" => "Chuyên viên Hỗ trợ TopJob",
            "ai" => "Trợ lý AI TopJob",
            "employer" => session.UserName ?? "Nhà tuyển dụng",
            _ => session.UserName ?? "Ứng viên"
        };

        var msg = new SupportMessage
        {
            SessionId = session.SessionId,
            SenderRole = senderRole,
            SenderName = string.IsNullOrWhiteSpace(request.SenderName) ? defaultSenderName : request.SenderName.Trim(),
            Content = request.Content.Trim(),
            CreatedAt = now
        };

        _context.SupportMessages.Add(msg);

        if (senderRole == "support" && session.UserId.HasValue)
        {
            _context.Notifications.Add(new Notification
            {
                UserId = session.UserId.Value,
                Type = "support_reply",
                Title = "Chuyên viên Hỗ trợ vừa phản hồi bạn",
                Content = msg.Content.Length > 200 ? msg.Content[..200] + "..." : msg.Content,
                RelatedId = session.SessionId,
                IsRead = 0,
                CreatedAt = now
            });
        }

        await _context.SaveChangesAsync();

        return Ok(new
        {
            success = true,
            sessionKey = session.SessionKey,
            status = session.Status,
            message = MapMessageDto(msg)
        });
    }

    [Authorize(Roles = "Admin,Support")]
    [HttpGet("api/admin/support/sessions")]
    public async Task<IActionResult> GetAdminSessions([FromQuery] string? status = null)
    {
        await EnsureSchemaAndSampleDataAsync();

        var query = _context.SupportSessions.AsNoTracking().AsQueryable();

        if (!string.IsNullOrWhiteSpace(status) && !string.Equals(status, "all", StringComparison.OrdinalIgnoreCase))
        {
            var st = status.Trim().ToLowerInvariant();
            if (st == "resolved")
            {
                query = query.Where(s => s.Status == "resolved" || s.Status == "resolved_by_ai");
            }
            else
            {
                query = query.Where(s => s.Status == st);
            }
        }

        var sessions = await query
            .OrderByDescending(s => s.Status == "waiting_support")
            .ThenByDescending(s => s.Status == "active_support")
            .ThenByDescending(s => s.UpdatedAt ?? s.CreatedAt)
            .ToListAsync();

        var sessionIds = sessions.Select(s => s.SessionId).ToList();
        var allMessages = await _context.SupportMessages.AsNoTracking()
            .Where(m => sessionIds.Contains(m.SessionId))
            .OrderBy(m => m.MessageId)
            .ToListAsync();

        var data = sessions.Select(s =>
        {
            var sessMsgs = allMessages.Where(m => m.SessionId == s.SessionId).ToList();
            var lastMsg = sessMsgs.LastOrDefault();
            return new
            {
                sessionId = s.SessionId,
                sessionKey = s.SessionKey,
                userId = s.UserId,
                userName = string.IsNullOrWhiteSpace(s.UserName) ? "Khách truy cập" : s.UserName,
                userEmail = s.UserEmail,
                userRole = string.IsNullOrWhiteSpace(s.UserRole) ? "JobSeeker" : s.UserRole,
                status = s.Status,
                createdAt = s.CreatedAt,
                updatedAt = s.UpdatedAt,
                messageCount = sessMsgs.Count,
                lastMessage = lastMsg != null ? lastMsg.Content : "Chưa có tin nhắn",
                lastSenderRole = lastMsg?.SenderRole,
                lastMessageAt = lastMsg?.CreatedAt ?? s.UpdatedAt
            };
        }).ToList();

        return Ok(new { success = true, data });
    }

    [Authorize(Roles = "Admin,Support")]
    [HttpPut("api/admin/support/sessions/{sessionKey}/resolve")]
    public async Task<IActionResult> ResolveSession(string sessionKey)
    {
        await EnsureSchemaAndSampleDataAsync();

        var session = await _context.SupportSessions
            .FirstOrDefaultAsync(s => s.SessionKey == sessionKey);

        if (session == null)
        {
            return NotFound(new { success = false, message = "Không tìm thấy phiên hỗ trợ." });
        }

        var now = DateTime.Now;
        session.Status = "resolved";
        session.UpdatedAt = now;

        _context.SupportMessages.Add(new SupportMessage
        {
            SessionId = session.SessionId,
            SenderRole = "support",
            SenderName = "Chuyên viên Hỗ trợ TopJob",
            Content = "✅ Phiên hỗ trợ đã được đánh dấu hoàn tất. Cảm ơn bạn đã đồng hành cùng TopJob! Nếu cần hỗ trợ thêm, bạn có thể nhắn tin bất cứ lúc nào.",
            CreatedAt = now
        });

        await _context.SaveChangesAsync();

        return Ok(new
        {
            success = true,
            sessionKey = session.SessionKey,
            status = session.Status,
            message = "Đã hoàn tất phiên hỗ trợ."
        });
    }

    [Authorize(Roles = "Admin,Support")]
    [HttpGet("api/admin/support/feedbacks")]
    public async Task<IActionResult> GetFeedbacks()
    {
        var rawFeedbacks = await (from f in _context.SeekerFeedbacks.AsNoTracking()
                                  join s in _context.JobSeekers.AsNoTracking() on f.SeekerId equals s.SeekerId into sj
                                  from seeker in sj.DefaultIfEmpty()
                                  join u in _context.DomainUsers.AsNoTracking() on (f.SenderUserId ?? (int?)seeker.UserId) equals u.UserId into uj
                                  from domainUser in uj.DefaultIfEmpty()
                                  join idUser in _context.Users.AsNoTracking() on domainUser.IdentityUserId equals idUser.Id into iuj
                                  from identityUser in iuj.DefaultIfEmpty()
                                  orderby f.FeedbackId descending
                                  select new
                                  {
                                      f.FeedbackId,
                                      f.SeekerId,
                                      f.Rating,
                                      f.Comment,
                                      f.CreatedAt,
                                      UserId = (int?)domainUser.UserId,
                                      FullName = domainUser.FullName ?? seeker.FullName ?? "Ứng viên TopJob",
                                      Email = identityUser.Email ?? "",
                                      ReplyContent = _context.Notifications
                                          .Where(n => n.Type == "feedback_reply" && n.RelatedId == f.FeedbackId && n.UserId == domainUser.UserId)
                                          .OrderByDescending(n => n.NotificationId).Select(n => n.Content).FirstOrDefault(),
                                      Phone = seeker.Phone
                                  }).ToListAsync();

        var data = rawFeedbacks.Select(f =>
        {
            string topic = "Góp ý chung";
            string cleanComment = f.Comment ?? string.Empty;
            var match = Regex.Match(cleanComment, @"^\[(.*?)\]\s*(.*)$", RegexOptions.Singleline);
            if (match.Success)
            {
                topic = match.Groups[1].Value.Trim();
                cleanComment = match.Groups[2].Value.Trim();
            }

            return new
            {
                feedbackId = f.FeedbackId,
                seekerId = f.SeekerId,
                userId = f.UserId,
                fullName = f.FullName,
                email = f.Email,
                phone = f.Phone,
                rating = f.Rating ?? 5,
                topic,
                comment = cleanComment,
                rawComment = f.Comment,
                replyContent = f.ReplyContent,
                createdAt = f.CreatedAt
            };
        }).ToList();

        return Ok(new { success = true, data });
    }

    [Authorize(Roles = "Admin,Support")]
    [HttpPost("api/admin/support/feedbacks/{id:int}/reply")]
    public async Task<IActionResult> ReplyFeedback(int id, [FromBody] ReplyFeedbackDTO request)
    {
        if (string.IsNullOrWhiteSpace(request.ReplyContent))
        {
            return BadRequest(new { success = false, message = "Nội dung phản hồi không được để trống." });
        }

        var feedback = await _context.SeekerFeedbacks.AsNoTracking()
            .FirstOrDefaultAsync(f => f.FeedbackId == id);

        if (feedback == null)
        {
            return NotFound(new { success = false, message = "Không tìm thấy góp ý này." });
        }

        var targetUserId = feedback.SenderUserId ?? await _context.JobSeekers
            .Where(s => s.SeekerId == feedback.SeekerId)
            .Select(s => (int?)s.UserId).FirstOrDefaultAsync();
        if (targetUserId == null || !await _context.DomainUsers.AnyAsync(u => u.UserId == targetUserId && u.Status == 1))
            return Conflict(new { success = false, message = "Không xác định được tài khoản đang hoạt động của người gửi góp ý." });

        _context.Notifications.Add(new Notification
        {
            UserId = targetUserId.Value,
            Type = "feedback_reply",
            Title = "Phản hồi góp ý từ Bộ phận Hỗ trợ TopJob",
            Content = request.ReplyContent.Trim(),
            RelatedId = feedback.FeedbackId,
            IsRead = 0,
            CreatedAt = DateTime.Now
        });
        await _context.SaveChangesAsync();

        return Ok(new
        {
            success = true,
            message = "Đã gửi phản hồi trực tiếp tới thông báo của ứng viên!"
        });
    }

    private static string LimitDescription(string? text) => text is { Length: > 1000 } ? text[..1000] : text ?? "";

    private static string NormalizeUserRole(string? role)
    {
        if (string.IsNullOrWhiteSpace(role)) return "JobSeeker";
        if (string.Equals(role.Trim(), "Employer", StringComparison.OrdinalIgnoreCase)) return "Employer";
        if (string.Equals(role.Trim(), "Guest", StringComparison.OrdinalIgnoreCase)) return "Guest";
        return "JobSeeker";
    }

    private static object MapMessageDto(SupportMessage m) => new
    {
        messageId = m.MessageId,
        sessionId = m.SessionId,
        senderRole = m.SenderRole,
        senderName = m.SenderName,
        content = m.Content,
        createdAt = m.CreatedAt
    };

}
