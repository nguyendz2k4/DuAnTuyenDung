using System.Text.RegularExpressions;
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
                    Content = "Chào Quý Doanh nghiệp! TopJob hiện cung cấp 4 gói dịch vụ tuyển dụng:\n• **Standard (0đ)**: Tối đa 3 tin tiêu chuẩn.\n• **Plus (500.000đ / 30 ngày)**: Không giới hạn tin đăng + Nhãn Nổi bật ưu tiên (Priority 100).\n• **Pro (1.125.000đ / 30 ngày)**: Đẩy top đầu trang chủ & trang ngành nghề (Priority 200) + Mở khóa kho CV ứng viên.\n• **Ultra (2.250.000đ / 30 ngày)**: Ưu tiên hiển thị cao nhất toàn hệ thống (Priority 500) + Banner thương hiệu VIP + Chuyên viên CSKH 1-1.",
                    CreatedAt = now.AddHours(-2)
                }
            );
            await _context.SaveChangesAsync();
        }
    }

    [AllowAnonymous]
    [HttpPost("api/support/ai-chat")]
    public async Task<IActionResult> AiChat([FromBody] AiChatRequestDTO request)
    {
        if (string.IsNullOrWhiteSpace(request.Message))
        {
            return BadRequest(new { success = false, message = "Nội dung tin nhắn không được để trống." });
        }

        await EnsureSchemaAndSampleDataAsync();

        var sessionKey = string.IsNullOrWhiteSpace(request.SessionKey)
            ? $"sess-{Guid.NewGuid():N}"
            : request.SessionKey.Trim();

        var now = DateTime.Now;
        var session = await _context.SupportSessions
            .FirstOrDefaultAsync(s => s.SessionKey == sessionKey);

        var normalizedRole = NormalizeUserRole(request.UserRole);

        if (session == null)
        {
            session = new SupportSession
            {
                SessionKey = sessionKey,
                UserId = request.UserId,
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
            if (request.UserId.HasValue) session.UserId = request.UserId;
            if (!string.IsNullOrWhiteSpace(request.UserName)) session.UserName = request.UserName.Trim();
            if (!string.IsNullOrWhiteSpace(request.UserEmail)) session.UserEmail = request.UserEmail.Trim();
            if (!string.IsNullOrWhiteSpace(request.UserRole)) session.UserRole = normalizedRole;
            if (session.Status == "resolved" || session.Status == "resolved_by_ai")
            {
                session.Status = "ai_handling";
            }
            session.UpdatedAt = now;
        }

        var senderRole = normalizedRole == "Employer" ? "employer" : "user";
        var userMessage = new SupportMessage
        {
            SessionId = session.SessionId,
            SenderRole = senderRole,
            SenderName = session.UserName ?? "Người dùng",
            Content = request.Message.Trim(),
            CreatedAt = now
        };
        _context.SupportMessages.Add(userMessage);

        var aiReplyText = GenerateSmartAiReply(request.Message.Trim(), normalizedRole, session.UserName);
        var aiMessage = new SupportMessage
        {
            SessionId = session.SessionId,
            SenderRole = "ai",
            SenderName = "Trợ lý AI TopJob",
            Content = aiReplyText,
            CreatedAt = now.AddSeconds(1)
        };
        _context.SupportMessages.Add(aiMessage);

        await _context.SaveChangesAsync();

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
        if (!await _context.SeekerFeedbacks.AnyAsync())
        {
            var firstSeeker = await _context.JobSeekers.AsNoTracking().FirstOrDefaultAsync();
            _context.SeekerFeedbacks.AddRange(
                new SeekerFeedback
                {
                    SeekerId = firstSeeker?.SeekerId,
                    Rating = 5,
                    Comment = "[Công cụ tạo CV] Mẫu CV hiện đại, xuất PDF sắc nét và gợi ý nội dung rất hữu ích cho sinh viên mới ra trường.",
                    CreatedAt = DateTime.Now.AddDays(-2)
                },
                new SeekerFeedback
                {
                    SeekerId = firstSeeker?.SeekerId,
                    Rating = 4,
                    Comment = "[Tìm kiếm việc làm] Bộ lọc việc làm theo tỉnh thành và mức lương rất nhanh, mong hệ thống bổ sung thêm nhiều việc làm Remote IT.",
                    CreatedAt = DateTime.Now.AddDays(-1)
                },
                new SeekerFeedback
                {
                    SeekerId = firstSeeker?.SeekerId,
                    Rating = 3,
                    Comment = "[Hỗ trợ ứng viên] Cần chuyên viên tư vấn thêm về cách phỏng vấn vị trí Content Marketing trong thời đại AI.",
                    CreatedAt = DateTime.Now.AddHours(-5)
                }
            );
            await _context.SaveChangesAsync();
        }

        var rawFeedbacks = await (from f in _context.SeekerFeedbacks.AsNoTracking()
                                  join s in _context.JobSeekers.AsNoTracking() on f.SeekerId equals s.SeekerId into sj
                                  from seeker in sj.DefaultIfEmpty()
                                  join u in _context.DomainUsers.AsNoTracking() on seeker.UserId equals u.UserId into uj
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
                                      Email = identityUser.Email ?? "ungvien@topjob.vn",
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

        int? targetUserId = null;
        if (feedback.SeekerId.HasValue)
        {
            var seeker = await _context.JobSeekers.AsNoTracking()
                .FirstOrDefaultAsync(s => s.SeekerId == feedback.SeekerId.Value);
            targetUserId = seeker?.UserId;
        }

        if (!targetUserId.HasValue)
        {
            var fallbackUser = await _context.DomainUsers.AsNoTracking()
                .Where(u => u.Status == 1)
                .OrderByDescending(u => u.UserId)
                .FirstOrDefaultAsync();
            targetUserId = fallbackUser?.UserId;
        }

        if (targetUserId.HasValue)
        {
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
        }

        return Ok(new
        {
            success = true,
            message = "Đã gửi phản hồi trực tiếp tới thông báo của ứng viên!"
        });
    }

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

    private static string GenerateSmartAiReply(string message, string userRole, string? userName)
    {
        var lower = message.ToLowerInvariant();
        var greeting = !string.IsNullOrWhiteSpace(userName) ? $"Chào **{userName}**!" : "Chào bạn!";

        if (lower.Contains("gói") || lower.Contains("bảng giá") || lower.Contains("standard") || lower.Contains("plus") || lower.Contains("pro") || lower.Contains("ultra") || lower.Contains("phí") || lower.Contains("dịch vụ"))
        {
            return $"{greeting} **Trợ lý AI TopJob** xin thông tin chi tiết **4 gói dịch vụ Tuyển dụng** hiện hành:\n\n" +
                   "1. **Gói Standard (Miễn phí - 0đ)**: Đăng tối đa **03 tin tuyển dụng tiêu chuẩn**, hiển thị công khai sau khi tài khoản được duyệt.\n" +
                   "2. **Gói Plus (500.000đ / 30 ngày)**: Đăng tin không giới hạn + gắn nhãn **Tin Nổi Bật (Priority 100)** thu hút ứng viên.\n" +
                   "3. **Gói Pro (1.125.000đ / 30 ngày)**: Ưu tiên đẩy Top đầu trang việc làm (**Priority 200**) + Mở khóa tính năng **Tìm kiếm & Xem kho CV ứng viên**.\n" +
                   "4. **Gói Ultra (2.250.000đ / 30 ngày)**: Ưu tiên hiển thị **VIP cao nhất toàn hệ thống (Priority 500)** + Quảng bá thương hiệu nổi bật + Chuyên viên CSKH hỗ trợ 1-1.\n\n" +
                   "💡 *Nhà tuyển dụng có thể đăng ký nâng cấp ngay tại mục **Đăng ký gói dịch vụ** trên thanh menu trái.*";
        }

        if (lower.Contains("cv") || lower.Contains("hồ sơ") || lower.Contains("sơ yếu lý lịch") || lower.Contains("ats"))
        {
            return $"{greeting} Để **Tạo & Tối ưu CV xin việc chuẩn HR** trên TopJob, bạn có thể thực hiện theo 3 bước:\n\n" +
                   "• **Bước 1**: Vào menu **Hồ sơ & CV -> Tạo CV**, chọn mẫu thiết kế phù hợp ngành nghề (IT, Marketing, Kinh doanh, Kế toán...).\n" +
                   "• **Bước 2**: Trình bày kinh nghiệm làm việc theo công thức **STAR** (Bối cảnh - Nhiệm vụ - Hành động - Kết quả định lượng bằng con số).\n" +
                   "• **Bước 3**: Sử dụng **Công cụ Đánh giá Năng lực AI** trên thanh menu **Công cụ** để chấm điểm độ khớp CV trước khi ứng tuyển.\n\n" +
                   "Nếu bạn cần chuyên viên góp ý trực tiếp cho bản CV của mình, hãy bấm nút **Gặp Người hỗ trợ trực tiếp** bên dưới nhé!";
        }

        if (lower.Contains("an toàn") || lower.Contains("lừa đảo") || lower.Contains("tìm việc") || lower.Contains("ứng tuyển"))
        {
            return $"{greeting} Dưới đây là **Cẩm nang Tìm việc an toàn & hiệu quả** trên TopJob:\n\n" +
                   "1. **Ưu tiên công ty đã xác thực**: Lựa chọn các tin tuyển dụng có thông tin địa chỉ, website rõ ràng và nhãn **PRO / Đã xác thực**.\n" +
                   "2. **Cảnh giác yêu cầu thu phí**: TopJob nghiêm cấm mọi hành vi thu phí đặt cọc, phí đồng phục hoặc làm nhiệm vụ nạp tiền.\n" +
                   "3. **Theo dõi trạng thái ứng tuyển**: Sau khi nộp CV, bạn sẽ nhận được thông báo trực tiếp qua chuông thông báo khi Nhà tuyển dụng xem hồ sơ hoặc mời phỏng vấn.";
        }

        if (lower.Contains("duyệt") || lower.Contains("nhắc nhở") || lower.Contains("gỡ") || lower.Contains("vi phạm") || lower.Contains("nhà tuyển dụng") || lower.Contains("công ty"))
        {
            return $"{greeting} Về **Quy trình Duyệt tài khoản & Kiểm duyệt tin đăng Nhà tuyển dụng**:\n\n" +
                   "• **Duyệt hồ sơ công ty**: Sau khi đăng ký Nhà tuyển dụng, bộ phận **Người hỗ trợ (Support) / Admin** sẽ xác minh thông tin doanh nghiệp trong vòng 2 - 4 giờ làm việc.\n" +
                   "• **Lý do tin đăng bị nhắc nhở hoặc gỡ**: Tin tuyển dụng thiếu mô tả công việc rõ ràng, mức lương không minh bạch hoặc yêu cầu thu phí ứng viên.\n" +
                   "• **Cách khôi phục**: Sau khi chỉnh sửa nội dung tin đúng quy định, bạn hãy bấm **Yêu cầu gặp Người hỗ trợ trực tiếp** để chuyên viên mở lại hiển thị ngay!";
        }

        if (lower.Contains("tài khoản") || lower.Contains("mật khẩu") || lower.Contains("đăng nhập") || lower.Contains("email"))
        {
            return $"{greeting} Về **Hướng dẫn Quản lý & Bảo mật Tài khoản**:\n\n" +
                   "• Bạn có thể cập nhật Họ tên, Số điện thoại, Ảnh đại diện và Địa chỉ tại mục **Thông tin cá nhân / Hồ sơ của tôi**.\n" +
                   "• Nếu muốn nâng cấp từ tài khoản Ứng viên lên **Nhà tuyển dụng**, hãy bấm nút **Đăng tuyển & tìm hồ sơ** ở góc phải màn hình và sử dụng đúng email đang đăng nhập.\n" +
                   "• Nếu gặp sự cố khóa tài khoản hoặc cần hỗ trợ kỹ thuật, hãy bấm **Gặp Người hỗ trợ trực tiếp** ngay bên dưới!";
        }

        if (userRole == "Employer")
        {
            return $"{greeting} Tôi là **Trợ lý AI TopJob** dành cho Nhà tuyển dụng. Tôi đã ghi nhận câu hỏi của bạn: *\"{message}\"*.\n\n" +
                   "Hiện tại hệ thống hỗ trợ tự động các vấn đề:\n" +
                   "• Tư vấn **4 gói dịch vụ Standard / Plus / Pro / Ultra**\n" +
                   "• Hỗ trợ **Duyệt hồ sơ doanh nghiệp & Kiểm duyệt tin đăng**\n" +
                   "• Hướng dẫn **Quản lý chiến dịch tuyển dụng & Lọc hồ sơ ứng viên**\n\n" +
                   "Nếu bạn cần **Chuyên viên Hỗ trợ TopJob** kiểm tra trực tiếp tài khoản doanh nghiệp của mình, vui lòng chọn **Chưa hài lòng — Yêu cầu gặp Người hỗ trợ trực tiếp** bên dưới!";
        }

        return $"{greeting} Tôi là **Trợ lý AI TopJob** (Phản hồi tự động 24/7). Với câu hỏi *\"{message}\"*, bạn có thể tham khảo nhanh:\n\n" +
               "• **Tìm việc làm mới nhất**: Sử dụng thanh tìm kiếm theo Ngành nghề & Tỉnh/Thành phố tại Trang chủ.\n" +
               "• **Tạo CV & Định hướng nghề nghiệp**: Khám phá mục **Hồ sơ & CV**, **Công cụ AI** và **Cẩm nang nghề nghiệp** trên thanh menu.\n\n" +
               "Nếu câu trả lời tự động chưa giải quyết đúng vấn đề riêng của bạn, hãy bấm nút **👎 Chưa hài lòng — Gặp Người hỗ trợ trực tiếp** ngay bên dưới để trò chuyện trực tiếp với Chuyên viên Hỗ trợ TopJob nhé!";
    }
}
