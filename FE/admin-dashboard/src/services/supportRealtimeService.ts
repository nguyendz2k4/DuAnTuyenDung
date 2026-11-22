import api, { API_BASE_URL } from "./apiConfig";

export type SupportSessionStatus =
  | "ai_handling"
  | "waiting_support"
  | "active_support"
  | "resolved_by_ai"
  | "resolved"
  | string;

export interface SupportMessageItem {
  messageId: number | string;
  sessionId?: number;
  sessionKey?: string;
  senderRole: "user" | "employer" | "ai" | "support" | "system" | string;
  senderName: string;
  content: string;
  createdAt: string;
}

export interface SupportSessionItem {
  sessionId?: number;
  sessionKey: string;
  userId?: number | string | null;
  userName: string;
  userEmail?: string;
  userRole: "JobSeeker" | "Employer" | "Guest" | string;
  status: SupportSessionStatus;
  lastMessage?: string;
  lastSenderRole?: string;
  messageCount?: number;
  createdAt: string;
  updatedAt: string;
}

export interface SeekerFeedbackItem {
  feedbackId: number;
  seekerId?: number | null;
  userId?: number | null;
  userName: string;
  userEmail: string;
  rating: number;
  topic: string;
  comment: string;
  rawComment?: string;
  createdAt: string;
  replied?: boolean;
  replyContent?: string;
}

export interface SendAiChatPayload {
  sessionKey: string;
  userId?: number | string | null;
  userName?: string;
  userEmail?: string;
  userRole?: "JobSeeker" | "Employer" | "Guest" | string;
  message: string;
}

export interface EscalatePayload {
  sessionKey: string;
  reason?: string;
}

export interface SatisfyPayload {
  sessionKey: string;
  satisfied: boolean;
}

export interface SendMessagePayload {
  senderRole: "user" | "employer" | "support" | "ai" | "system" | string;
  senderName: string;
  content: string;
}

const CHANNEL_NAME = "topjob_support_realtime";
const LOCAL_SESSIONS_KEY = "topjob_support_sessions_cache";
const LOCAL_MESSAGES_PREFIX = "topjob_support_messages_";
const LOCAL_FEEDBACK_REPLIES_KEY = "topjob_support_feedback_replies";

// Firebase Firestore REST configuration (optional, enabled when env vars are set)
const envObj = (import.meta as unknown as { env?: Record<string, string | undefined> }).env || {};
const FIREBASE_PROJECT_ID = envObj.VITE_FIREBASE_PROJECT_ID || "";
const FIREBASE_API_KEY = envObj.VITE_FIREBASE_API_KEY || "";

export const isFirebaseConfigured = (): boolean => {
  return Boolean(FIREBASE_PROJECT_ID && FIREBASE_API_KEY);
};

// BroadcastChannel singleton helper
let broadcastChannel: BroadcastChannel | null = null;
const getBroadcastChannel = (): BroadcastChannel | null => {
  if (typeof window === "undefined" || typeof BroadcastChannel === "undefined") {
    return null;
  }
  if (!broadcastChannel) {
    try {
      broadcastChannel = new BroadcastChannel(CHANNEL_NAME);
      broadcastChannel.addEventListener("message", (event: MessageEvent) => {
        const data = event?.data;
        if (!data || !data.sessionKey) return;
        if (Array.isArray(data.messages) && data.messages.length > 0) {
          saveLocalMessages(
            data.sessionKey,
            data.messages.map((m: any) => normalizeMessage(m, data.sessionKey))
          );
        }
        if (data.session) {
          const lastMsg =
            Array.isArray(data.messages) && data.messages.length > 0
              ? data.messages[data.messages.length - 1]
              : null;
          upsertLocalSession({
            ...normalizeSession(data.session),
            sessionKey: data.sessionKey,
            lastMessage: lastMsg?.content || data.session?.lastMessage,
            lastSenderRole: lastMsg?.senderRole || data.session?.lastSenderRole,
          });
        }
      });
    } catch {
      broadcastChannel = null;
    }
  }
  return broadcastChannel;
};

const emitRealtimeEvent = (payload: Record<string, unknown>) => {
  try {
    const bc = getBroadcastChannel();
    if (bc) {
      bc.postMessage({ ...payload, timestamp: Date.now() });
    }
    if (typeof window !== "undefined") {
      localStorage.setItem(
        "topjob_support_last_event",
        JSON.stringify({ ...payload, timestamp: Date.now() })
      );
    }
  } catch {
    // ignore broadcast errors
  }
};

// =============================================
// Firebase Firestore REST Helpers (No extra npm deps required)
// =============================================

const syncMessageToFirestore = async (
  sessionKey: string,
  message: SupportMessageItem,
  status?: string
): Promise<void> => {
  if (!isFirebaseConfigured() || !sessionKey) return;
  try {
    const baseUrl = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
      FIREBASE_PROJECT_ID
    )}/databases/(default)/documents`;

    // Upsert session metadata document
    if (status) {
      await fetch(
        `${baseUrl}/support_sessions/${encodeURIComponent(sessionKey)}?key=${encodeURIComponent(
          FIREBASE_API_KEY
        )}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            fields: {
              sessionKey: { stringValue: sessionKey },
              status: { stringValue: status },
              updatedAt: { stringValue: new Date().toISOString() },
            },
          }),
        }
      );
    }

    // Create message document in subcollection
    await fetch(
      `${baseUrl}/support_sessions/${encodeURIComponent(
        sessionKey
      )}/messages?key=${encodeURIComponent(FIREBASE_API_KEY)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fields: {
            messageId: { stringValue: String(message.messageId) },
            senderRole: { stringValue: message.senderRole },
            senderName: { stringValue: message.senderName },
            content: { stringValue: message.content },
            createdAt: { stringValue: message.createdAt || new Date().toISOString() },
          },
        }),
      }
    );
  } catch {
    // Fallback silently to Backend API + BroadcastChannel
  }
};

const fetchMessagesFromFirestore = async (
  sessionKey: string
): Promise<SupportMessageItem[] | null> => {
  if (!isFirebaseConfigured() || !sessionKey) return null;
  try {
    const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
      FIREBASE_PROJECT_ID
    )}/databases/(default)/documents/support_sessions/${encodeURIComponent(
      sessionKey
    )}/messages?pageSize=100&key=${encodeURIComponent(FIREBASE_API_KEY)}`;

    const res = await fetch(url);
    if (!res.ok) return null;
    const data = await res.json();
    if (!Array.isArray(data.documents)) return [];

    const items: SupportMessageItem[] = data.documents.map((doc: any, idx: number) => {
      const f = doc.fields || {};
      return {
        messageId: f.messageId?.stringValue || doc.name || `fs-${idx}`,
        sessionKey,
        senderRole: f.senderRole?.stringValue || "user",
        senderName: f.senderName?.stringValue || "Người dùng",
        content: f.content?.stringValue || "",
        createdAt: f.createdAt?.stringValue || new Date().toISOString(),
      };
    });

    items.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
    return items;
  } catch {
    return null;
  }
};

// =============================================
// Local Cache & Smart AI Fallback Helpers
// =============================================

const getLocalMessages = (sessionKey: string): SupportMessageItem[] => {
  try {
    const raw = localStorage.getItem(`${LOCAL_MESSAGES_PREFIX}${sessionKey}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const saveLocalMessages = (sessionKey: string, messages: SupportMessageItem[]) => {
  try {
    localStorage.setItem(`${LOCAL_MESSAGES_PREFIX}${sessionKey}`, JSON.stringify(messages));
  } catch {
    // ignore storage quota errors
  }
};

const getLocalSessions = (): SupportSessionItem[] => {
  try {
    const raw = localStorage.getItem(LOCAL_SESSIONS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const upsertLocalSession = (session: Partial<SupportSessionItem> & { sessionKey: string }) => {
  try {
    const list = getLocalSessions();
    const idx = list.findIndex((s) => s.sessionKey === session.sessionKey);
    const now = new Date().toISOString();
    if (idx >= 0) {
      list[idx] = {
        ...list[idx],
        ...session,
        updatedAt: session.updatedAt || now,
      };
    } else {
      list.unshift({
        sessionKey: session.sessionKey,
        userId: session.userId ?? null,
        userName: session.userName || "Khách hàng TopJob",
        userEmail: session.userEmail || "",
        userRole: session.userRole || "Employer",
        status: session.status || "ai_handling",
        lastMessage: session.lastMessage || "",
        lastSenderRole: session.lastSenderRole || "user",
        messageCount: session.messageCount ?? 1,
        createdAt: session.createdAt || now,
        updatedAt: session.updatedAt || now,
      });
    }
    localStorage.setItem(LOCAL_SESSIONS_KEY, JSON.stringify(list));
  } catch {
    // ignore
  }
};

export const generateSmartAiFallbackReply = (question: string, userRole = "Employer"): string => {
  const q = question.toLowerCase();

  if (
    q.includes("gói") ||
    q.includes("standard") ||
    q.includes("plus") ||
    q.includes("pro") ||
    q.includes("ultra") ||
    q.includes("bảng giá") ||
    q.includes("chi phí")
  ) {
    return (
      "🤖 **Trợ lý AI TopJob xin tư vấn hệ thống 4 gói dịch vụ Tuyển dụng chuẩn hóa:**\n\n" +
      "1. **Gói Standard (Miễn phí - 0đ)**: Tối đa **30 bài đăng**, hiển thị 30 ngày/tin, phù hợp nhu cầu tuyển dụng cơ bản.\n" +
      "2. **Gói Plus (500.000đ / 14 ngày)**: Mở rộng hạn mức tin đăng, tặng **60 Top Credits**, hiển thị **Nền vàng** nổi bật, đẩy top 2 lần khung giờ thường và tích hợp AI đề xuất CV.\n" +
      "3. **Gói Pro (1.125.000đ / 14 ngày)**: Tặng **200 Top Credits**, hiển thị **Nền xanh** tại Việc làm liên quan & Tìm kiếm, đẩy top 1 lần khung giờ vàng + 3 lần giờ thường, có **Top Job Alert** và **Bảo hành dưới 15 CV**.\n" +
      "4. **Gói Ultra (2.250.000đ / 14 ngày)**: Đặc quyền cao nhất — Hiển thị trong **Box Việc làm tốt nhất**, phủ **Nền xanh toàn bộ 4 vị trí ưu tiên**, đẩy top 14 lần giờ vàng + 14 lần giờ thường, tặng **500 Credits** và **Bảo hành dưới 30 CV**.\n\n" +
      "👉 Quý Nhà tuyển dụng có thể đăng ký/nâng cấp trực tiếp tại mục **Đăng ký gói dịch vụ (TopCV Pro)** trên thanh menu trái!"
    );
  }

  if (
    q.includes("nhắc nhở") ||
    q.includes("gỡ") ||
    q.includes("vi phạm") ||
    q.includes("bài tuyển dụng") ||
    q.includes("hậu kiểm")
  ) {
    return (
      "🤖 **Về cơ chế hậu kiểm & lý do bài tuyển dụng bị nhắc nhở hoặc tạm gỡ:**\n\n" +
      "• Trên TopJob, Nhà tuyển dụng được **đăng tin trực tiếp (hiển thị ngay)** mà không phải chờ duyệt từng bài.\n" +
      "• Tuy nhiên, đội ngũ **Người hỗ trợ (Support) & Admin** thực hiện hậu kiểm thường xuyên. Bài đăng sẽ bị gửi nhắc nhở hoặc gỡ nếu:\n" +
      "  1. Thiếu thông tin mô tả công việc, yêu cầu ứng viên hoặc địa điểm làm việc cụ thể.\n" +
      "  2. Có dấu hiệu thu phí ứng viên trái quy định hoặc mức lương không minh bạch.\n" +
      "  3. Tiêu đề viết tắt khó hiểu hoặc trùng lặp spam.\n\n" +
      "💡 **Cách khắc phục:** Bạn hãy kiểm tra thông báo tại mục **Thông báo**, chỉnh sửa lại nội dung JD rõ ràng và yêu cầu Chuyên viên Hỗ trợ khôi phục hiển thị ngay!"
    );
  }

  if (
    q.includes("duyệt") ||
    q.includes("tài khoản") ||
    q.includes("công ty") ||
    q.includes("xác thực")
  ) {
    return (
      "🤖 **Quy trình duyệt tài khoản Nhà tuyển dụng & Hồ sơ Công ty:**\n\n" +
      "1. **Bước 1**: Hoàn thiện đầy đủ thông tin doanh nghiệp (Tên công ty, Mã số thuế, Địa chỉ, Website, Logo) tại trang **Thông tin công ty / Hồ sơ cá nhân**.\n" +
      "2. **Bước 2**: Đội ngũ **Người hỗ trợ (Support)** hoặc **Admin** sẽ kiểm tra và phê duyệt trong vòng **15 - 30 phút làm việc**.\n" +
      "3. **Bước 3**: Sau khi được duyệt (`Approved`), bạn có thể đăng tin tuyển dụng ngay lập tức và tiếp cận kho CV ứng viên.\n\n" +
      "Nếu bạn cần duyệt gấp, hãy bấm **\"Chưa hài lòng — Yêu cầu gặp Người hỗ trợ trực tiếp\"** bên dưới để chuyên viên duyệt ngay trên phiên chat này!"
    );
  }

  if (q.includes("cv") || q.includes("ứng viên") || q.includes("lọc") || q.includes("hồ sơ")) {
    return (
      "🤖 **Hướng dẫn quản lý & lọc CV ứng viên hiệu quả cho Nhà tuyển dụng:**\n\n" +
      "• Truy cập mục **Quản lý ứng tuyển (Application)** trên menu bên trái để xem toàn bộ danh sách ứng viên nộp đơn vào từng vị trí.\n" +
      "• Bạn có thể lọc nhanh ứng viên theo **Vị trí công việc**, **Trạng thái duyệt (Chờ duyệt / Đã duyệt / Từ chối)**, xem trực tiếp file CV đính kèm và gửi phản hồi phỏng vấn chỉ với 1 cú nhấp chuột.\n" +
      "• Đặc biệt, khi sử dụng gói **Plus / Pro / Ultra**, hệ thống **AI Matching** sẽ tự động chấm điểm mức độ phù hợp của CV với JD để bạn ưu tiên liên hệ ứng viên sáng giá nhất!"
    );
  }

  return userRole === "Employer"
    ? "🤖 **Trợ lý AI TopJob dành cho Nhà tuyển dụng xin chào bạn!**\n\n" +
        "Tôi đã ghi nhận câu hỏi của bạn: *\"" +
        question +
        "\"*.\n" +
        "Hệ thống TopJob hỗ trợ Nhà tuyển dụng đăng tin hiển thị ngay (tối đa 30 tin với gói Standard 0đ, hoặc mở rộng đẩy Top giờ vàng & bảo hành CV với gói Plus 500k, Pro 1.125M, Ultra 2.25M). Bạn có thể xem chi tiết tại mục **Quản lý tin đăng** hoặc **Đăng ký gói dịch vụ**.\n\n" +
        "Nếu bạn cần chuyên viên kiểm tra trực tiếp tài khoản hoặc hỗ trợ nghiệp vụ chuyên sâu, hãy bấm nút **Gặp Người hỗ trợ trực tiếp** ngay bên dưới nhé!"
    : "🤖 **Trợ lý AI TopJob xin chào!**\n\n" +
        "Tôi có thể hỗ trợ bạn về cách tạo CV chuyên nghiệp, tìm kiếm việc làm an toàn, định hướng nghề nghiệp AI và thông tin các gói dịch vụ tuyển dụng. Nếu bạn muốn trao đổi trực tiếp với Chuyên viên Hỗ trợ, vui lòng bấm nút chuyển tiếp bên dưới!";
};

// Normalize message object from Backend
const normalizeMessage = (raw: any, fallbackSessionKey?: string): SupportMessageItem => ({
  messageId:
    raw?.messageId ??
    raw?.MessageId ??
    raw?.id ??
    `msg-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
  sessionId: raw?.sessionId ?? raw?.SessionId,
  sessionKey: raw?.sessionKey ?? raw?.SessionKey ?? fallbackSessionKey,
  senderRole: (raw?.senderRole ?? raw?.SenderRole ?? "user").toLowerCase(),
  senderName: raw?.senderName ?? raw?.SenderName ?? "Người dùng",
  content: raw?.content ?? raw?.Content ?? "",
  createdAt: raw?.createdAt ?? raw?.CreatedAt ?? new Date().toISOString(),
});

// Normalize session object from Backend
const normalizeSession = (raw: any): SupportSessionItem => ({
  sessionId: raw?.sessionId ?? raw?.SessionId,
  sessionKey: String(raw?.sessionKey ?? raw?.SessionKey ?? ""),
  userId: raw?.userId ?? raw?.UserId ?? null,
  userName: raw?.userName ?? raw?.UserName ?? "Người dùng ẩn danh",
  userEmail: raw?.userEmail ?? raw?.UserEmail ?? "",
  userRole: raw?.userRole ?? raw?.UserRole ?? "JobSeeker",
  status: raw?.status ?? raw?.Status ?? "ai_handling",
  lastMessage:
    raw?.lastMessage?.content ??
    raw?.lastMessage?.Content ??
    (typeof raw?.lastMessage === "string" ? raw.lastMessage : undefined) ??
    raw?.LastMessage ??
    "Phiên hội thoại hỗ trợ",
  lastSenderRole:
    raw?.lastMessage?.senderRole ??
    raw?.lastMessage?.SenderRole ??
    raw?.lastSenderRole ??
    raw?.LastSenderRole ??
    "user",
  messageCount: raw?.messageCount ?? raw?.MessageCount ?? undefined,
  createdAt: raw?.createdAt ?? raw?.CreatedAt ?? new Date().toISOString(),
  updatedAt: raw?.updatedAt ?? raw?.UpdatedAt ?? new Date().toISOString(),
});

// Parse "[Topic] Feedback content" from SeekerFeedback comment
export const parseFeedbackComment = (
  rawComment?: string | null,
  explicitTopic?: string | null
): { topic: string; comment: string } => {
  const text = (rawComment || "").trim();
  if (explicitTopic && explicitTopic.trim()) {
    const prefix = `[${explicitTopic.trim()}]`;
    const clean = text.startsWith(prefix) ? text.slice(prefix.length).trim() : text;
    return { topic: explicitTopic.trim(), comment: clean || text };
  }
  const match = text.match(/^\[([^\]]+)\]\s*(.*)$/s);
  if (match) {
    return {
      topic: match[1].trim() || "Góp ý chung",
      comment: match[2].trim() || text,
    };
  }
  return {
    topic: "Tính năng/Giao diện trang web",
    comment: text || "Không có nội dung mô tả chi tiết.",
  };
};

// =============================================
// Core Service API Functions
// =============================================

export const sendAiChatMessage = async (payload: SendAiChatPayload) => {
  const now = new Date().toISOString();
  const senderRole =
    (payload.userRole || "").toLowerCase() === "employer" ? "employer" : "user";

  try {
    const res = await api.post(`${API_BASE_URL}/api/support/ai-chat`, payload);
    const data = res.data || {};
    const userMsg = data.userMessage
      ? normalizeMessage(data.userMessage, payload.sessionKey)
      : {
          messageId: `u-${Date.now()}`,
          sessionKey: payload.sessionKey,
          senderRole,
          senderName: payload.userName || "Nhà tuyển dụng",
          content: payload.message,
          createdAt: now,
        };
    const aiMsg = data.aiMessage
      ? normalizeMessage(data.aiMessage, payload.sessionKey)
      : {
          messageId: `ai-${Date.now() + 1}`,
          sessionKey: payload.sessionKey,
          senderRole: "ai",
          senderName: "Trợ lý AI TopJob",
          content: generateSmartAiFallbackReply(payload.message, payload.userRole),
          createdAt: new Date(Date.now() + 200).toISOString(),
        };

    const existing = getLocalMessages(payload.sessionKey);
    const updated = [...existing, userMsg, aiMsg];
    saveLocalMessages(payload.sessionKey, updated);

    upsertLocalSession({
      sessionKey: payload.sessionKey,
      userId: payload.userId,
      userName: payload.userName || "Nhà tuyển dụng",
      userEmail: payload.userEmail || "",
      userRole: payload.userRole || "Employer",
      status: data.status || "ai_handling",
      lastMessage: aiMsg.content,
      lastSenderRole: "ai",
      updatedAt: aiMsg.createdAt,
    });

    void syncMessageToFirestore(payload.sessionKey, userMsg, data.status || "ai_handling");
    void syncMessageToFirestore(payload.sessionKey, aiMsg, data.status || "ai_handling");
    emitRealtimeEvent({
      type: "NEW_AI_CHAT",
      sessionKey: payload.sessionKey,
      status: data.status || "ai_handling",
    });

    return {
      success: true,
      sessionId: data.sessionId,
      sessionKey: data.sessionKey || payload.sessionKey,
      status: (data.status || "ai_handling") as SupportSessionStatus,
      userMessage: userMsg,
      aiMessage: aiMsg,
      askSatisfaction: data.askSatisfaction ?? true,
    };
  } catch {
    // Fallback when Backend is unreachable
    const userMsg: SupportMessageItem = {
      messageId: `u-${Date.now()}`,
      sessionKey: payload.sessionKey,
      senderRole,
      senderName: payload.userName || "Nhà tuyển dụng",
      content: payload.message,
      createdAt: now,
    };
    const aiMsg: SupportMessageItem = {
      messageId: `ai-${Date.now() + 1}`,
      sessionKey: payload.sessionKey,
      senderRole: "ai",
      senderName: "Trợ lý AI TopJob",
      content: generateSmartAiFallbackReply(payload.message, payload.userRole),
      createdAt: new Date(Date.now() + 300).toISOString(),
    };

    const existing = getLocalMessages(payload.sessionKey);
    const updated = [...existing, userMsg, aiMsg];
    saveLocalMessages(payload.sessionKey, updated);

    upsertLocalSession({
      sessionKey: payload.sessionKey,
      userId: payload.userId,
      userName: payload.userName || "Nhà tuyển dụng",
      userEmail: payload.userEmail || "",
      userRole: payload.userRole || "Employer",
      status: "ai_handling",
      lastMessage: aiMsg.content,
      lastSenderRole: "ai",
      updatedAt: aiMsg.createdAt,
    });

    void syncMessageToFirestore(payload.sessionKey, userMsg, "ai_handling");
    void syncMessageToFirestore(payload.sessionKey, aiMsg, "ai_handling");
    emitRealtimeEvent({
      type: "NEW_AI_CHAT",
      sessionKey: payload.sessionKey,
      status: "ai_handling",
    });

    return {
      success: true,
      sessionKey: payload.sessionKey,
      status: "ai_handling" as SupportSessionStatus,
      userMessage: userMsg,
      aiMessage: aiMsg,
      askSatisfaction: true,
    };
  }
};

export const escalateToHuman = async ({ sessionKey, reason }: EscalatePayload) => {
  const sysContent =
    "Yêu cầu gặp Người hỗ trợ trực tiếp đã được gửi. Chuyên viên Hỗ trợ sẽ phản hồi ngay!";
  try {
    const res = await api.post(`${API_BASE_URL}/api/support/escalate`, {
      sessionKey,
      reason: reason || "Người dùng yêu cầu gặp Chuyên viên Hỗ trợ trực tiếp",
    });
    const data = res.data || {};
    const sysMsg: SupportMessageItem = data.systemMessage
      ? normalizeMessage(data.systemMessage, sessionKey)
      : {
          messageId: `sys-${Date.now()}`,
          sessionKey,
          senderRole: "support",
          senderName: "Hệ thống Hỗ trợ TopJob",
          content: data.message || sysContent,
          createdAt: new Date().toISOString(),
        };

    const existing = getLocalMessages(sessionKey);
    saveLocalMessages(sessionKey, [...existing, sysMsg]);
    upsertLocalSession({
      sessionKey,
      status: "waiting_support",
      lastMessage: sysMsg.content,
      lastSenderRole: "support",
      updatedAt: sysMsg.createdAt,
    });

    void syncMessageToFirestore(sessionKey, sysMsg, "waiting_support");
    emitRealtimeEvent({
      type: "SESSION_ESCALATED",
      sessionKey,
      status: "waiting_support",
    });

    return {
      success: true,
      status: "waiting_support" as SupportSessionStatus,
      message: data.message || sysContent,
      systemMessage: sysMsg,
    };
  } catch {
    const sysMsg: SupportMessageItem = {
      messageId: `sys-${Date.now()}`,
      sessionKey,
      senderRole: "support",
      senderName: "Hệ thống Hỗ trợ TopJob",
      content: sysContent,
      createdAt: new Date().toISOString(),
    };
    const existing = getLocalMessages(sessionKey);
    saveLocalMessages(sessionKey, [...existing, sysMsg]);
    upsertLocalSession({
      sessionKey,
      status: "waiting_support",
      lastMessage: sysMsg.content,
      lastSenderRole: "support",
      updatedAt: sysMsg.createdAt,
    });

    void syncMessageToFirestore(sessionKey, sysMsg, "waiting_support");
    emitRealtimeEvent({
      type: "SESSION_ESCALATED",
      sessionKey,
      status: "waiting_support",
    });

    return {
      success: true,
      status: "waiting_support" as SupportSessionStatus,
      message: sysContent,
      systemMessage: sysMsg,
    };
  }
};

export const markAiSatisfied = async ({ sessionKey, satisfied }: SatisfyPayload) => {
  const nextStatus: SupportSessionStatus = satisfied ? "resolved_by_ai" : "waiting_support";
  try {
    const res = await api.post(`${API_BASE_URL}/api/support/satisfy`, {
      sessionKey,
      satisfied,
    });
    upsertLocalSession({
      sessionKey,
      status: res.data?.status || nextStatus,
    });
    emitRealtimeEvent({
      type: "SESSION_SATISFIED",
      sessionKey,
      status: res.data?.status || nextStatus,
    });
    return {
      success: true,
      status: (res.data?.status || nextStatus) as SupportSessionStatus,
      ...res.data,
    };
  } catch {
    upsertLocalSession({
      sessionKey,
      status: nextStatus,
    });
    emitRealtimeEvent({
      type: "SESSION_SATISFIED",
      sessionKey,
      status: nextStatus,
    });
    return {
      success: true,
      status: nextStatus,
    };
  }
};

export const getSessionMessages = async (sessionKey: string) => {
  try {
    const res = await api.get(
      `${API_BASE_URL}/api/support/sessions/${encodeURIComponent(sessionKey)}/messages`
    );
    const data = res.data || {};
    const rawMessages = Array.isArray(data.messages)
      ? data.messages
      : Array.isArray(data.data?.messages)
      ? data.data.messages
      : Array.isArray(data.data)
      ? data.data
      : [];

    const messages: SupportMessageItem[] = rawMessages.map((m: any) =>
      normalizeMessage(m, sessionKey)
    );
    const sessionRaw = data.session || data.data?.session || null;
    const session = sessionRaw ? normalizeSession(sessionRaw) : null;

    if (messages.length > 0) {
      saveLocalMessages(sessionKey, messages);
    }
    if (session) {
      upsertLocalSession(session);
    }

    return {
      success: true,
      session,
      messages: messages.length > 0 ? messages : getLocalMessages(sessionKey),
    };
  } catch {
    const fsMessages = await fetchMessagesFromFirestore(sessionKey);
    const localMessages = getLocalMessages(sessionKey);
    const merged = fsMessages && fsMessages.length >= localMessages.length ? fsMessages : localMessages;
    const localSession = getLocalSessions().find((s) => s.sessionKey === sessionKey) || null;
    return {
      success: true,
      session: localSession,
      messages: merged,
    };
  }
};

export const sendSessionMessage = async (
  sessionKey: string,
  { senderRole, senderName, content }: SendMessagePayload
) => {
  const now = new Date().toISOString();
  const nextStatus: SupportSessionStatus =
    senderRole === "support" ? "active_support" : "waiting_support";

  try {
    const res = await api.post(
      `${API_BASE_URL}/api/support/sessions/${encodeURIComponent(sessionKey)}/messages`,
      {
        senderRole,
        senderName,
        content,
      }
    );
    const data = res.data || {};
    const msgRaw = data.message || data.data || {
      messageId: `msg-${Date.now()}`,
      sessionKey,
      senderRole,
      senderName,
      content,
      createdAt: now,
    };
    const msg = normalizeMessage(msgRaw, sessionKey);

    const existing = getLocalMessages(sessionKey);
    const updatedMessages = [...existing, msg];
    saveLocalMessages(sessionKey, updatedMessages);
    upsertLocalSession({
      sessionKey,
      status: data.status || nextStatus,
      lastMessage: msg.content,
      lastSenderRole: msg.senderRole,
      updatedAt: msg.createdAt,
    });
    const currentSession = getLocalSessions().find((s) => s.sessionKey === sessionKey);

    void syncMessageToFirestore(sessionKey, msg, data.status || nextStatus);
    emitRealtimeEvent({
      type: "NEW_SESSION_MESSAGE",
      sessionKey,
      session: currentSession,
      messages: updatedMessages,
      message: msg,
      status: data.status || nextStatus,
    });

    return {
      success: true,
      message: msg,
      status: (data.status || nextStatus) as SupportSessionStatus,
    };
  } catch {
    const msg: SupportMessageItem = {
      messageId: `msg-${Date.now()}`,
      sessionKey,
      senderRole,
      senderName,
      content,
      createdAt: now,
    };
    const existing = getLocalMessages(sessionKey);
    const updatedMessages = [...existing, msg];
    saveLocalMessages(sessionKey, updatedMessages);
    upsertLocalSession({
      sessionKey,
      status: nextStatus,
      lastMessage: msg.content,
      lastSenderRole: msg.senderRole,
      updatedAt: msg.createdAt,
    });
    const currentSession = getLocalSessions().find((s) => s.sessionKey === sessionKey);

    void syncMessageToFirestore(sessionKey, msg, nextStatus);
    emitRealtimeEvent({
      type: "NEW_SESSION_MESSAGE",
      sessionKey,
      session: currentSession,
      messages: updatedMessages,
      message: msg,
      status: nextStatus,
    });

    return {
      success: true,
      message: msg,
      status: nextStatus,
    };
  }
};

export const getAdminSessions = async (statusFilter?: string) => {
  try {
    const params: Record<string, string> = {};
    if (statusFilter && statusFilter !== "all") {
      params.status = statusFilter;
    }
    const res = await api.get(`${API_BASE_URL}/api/admin/support/sessions`, { params });
    const data = res.data || {};
    const rawList = Array.isArray(data.data)
      ? data.data
      : Array.isArray(data.sessions)
      ? data.sessions
      : Array.isArray(data)
      ? data
      : [];

    const normalized = rawList.map(normalizeSession);

    // Merge with local sessions created in browser tabs if not yet in list
    const localList = getLocalSessions();
    const byKey = new Map<string, SupportSessionItem>();
    normalized.forEach((s: SupportSessionItem) => {
      if (s.sessionKey) byKey.set(s.sessionKey, s);
    });
    localList.forEach((loc) => {
      if (loc.sessionKey && !byKey.has(loc.sessionKey)) {
        byKey.set(loc.sessionKey, loc);
      }
    });

    let merged = Array.from(byKey.values()).sort(
      (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
    );

    if (statusFilter && statusFilter !== "all") {
      merged = merged.filter((item) => {
        if (statusFilter === "resolved") {
          return item.status === "resolved" || item.status === "resolved_by_ai";
        }
        return item.status === statusFilter;
      });
    }

    return {
      success: true,
      data: merged,
    };
  } catch {
    const localList = getLocalSessions();
    const filtered =
      statusFilter && statusFilter !== "all"
        ? localList.filter((item) =>
            statusFilter === "resolved"
              ? item.status === "resolved" || item.status === "resolved_by_ai"
              : item.status === statusFilter
          )
        : localList;

    return {
      success: true,
      data: filtered,
    };
  }
};

export const resolveSession = async (sessionKey: string) => {
  try {
    const res = await api.put(
      `${API_BASE_URL}/api/admin/support/sessions/${encodeURIComponent(sessionKey)}/resolve`
    );
    upsertLocalSession({
      sessionKey,
      status: "resolved",
      updatedAt: new Date().toISOString(),
    });
    emitRealtimeEvent({
      type: "SESSION_RESOLVED",
      sessionKey,
      status: "resolved",
    });
    return {
      success: true,
      status: "resolved" as SupportSessionStatus,
      ...res.data,
    };
  } catch {
    upsertLocalSession({
      sessionKey,
      status: "resolved",
      updatedAt: new Date().toISOString(),
    });
    emitRealtimeEvent({
      type: "SESSION_RESOLVED",
      sessionKey,
      status: "resolved",
    });
    return {
      success: true,
      status: "resolved" as SupportSessionStatus,
    };
  }
};

const getLocalFeedbackReplies = (): Record<number, string> => {
  try {
    const raw = localStorage.getItem(LOCAL_FEEDBACK_REPLIES_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
};

const saveLocalFeedbackReply = (feedbackId: number, replyContent: string) => {
  try {
    const current = getLocalFeedbackReplies();
    current[feedbackId] = replyContent;
    localStorage.setItem(LOCAL_FEEDBACK_REPLIES_KEY, JSON.stringify(current));
  } catch {
    // ignore
  }
};

export const getFeedbacks = async (): Promise<{
  success: boolean;
  data: SeekerFeedbackItem[];
}> => {
  const localReplies = getLocalFeedbackReplies();
  try {
    const res = await api.get(`${API_BASE_URL}/api/admin/support/feedbacks`);
    const data = res.data || {};
    const rawList = Array.isArray(data.data)
      ? data.data
      : Array.isArray(data.feedbacks)
      ? data.feedbacks
      : Array.isArray(data)
      ? data
      : [];

    const items: SeekerFeedbackItem[] = rawList.map((item: any, idx: number) => {
      const feedbackId = Number(item.feedbackId ?? item.FeedbackId ?? item.id ?? idx + 1);
      const rawComment = item.comment ?? item.Comment ?? item.feedback ?? "";
      const parsed = parseFeedbackComment(rawComment, item.topic ?? item.Topic);
      const replyContent = item.replyContent || localReplies[feedbackId] || undefined;

      return {
        feedbackId,
        seekerId: item.seekerId ?? item.SeekerId ?? null,
        userId: item.userId ?? item.UserId ?? null,
        userName:
          item.userName ??
          item.UserName ??
          item.fullName ??
          item.FullName ??
          item.seekerName ??
          `Ứng viên #${item.seekerId ?? feedbackId}`,
        userEmail: item.userEmail ?? item.UserEmail ?? item.email ?? item.Email ?? "",
        rating: Number(item.rating ?? item.Rating ?? 4) || 4,
        topic: parsed.topic,
        comment: parsed.comment,
        rawComment,
        createdAt: item.createdAt ?? item.CreatedAt ?? new Date().toISOString(),
        replied: Boolean(item.replied || replyContent),
        replyContent,
      };
    });

    return {
      success: true,
      data: items,
    };
  } catch {
    return {
      success: true,
      data: [],
    };
  }
};

export const replyFeedback = async (feedbackId: number, replyContent: string) => {
  saveLocalFeedbackReply(feedbackId, replyContent);
  try {
    const res = await api.post(
      `${API_BASE_URL}/api/admin/support/feedbacks/${feedbackId}/reply`,
      { replyContent }
    );
    return {
      success: true,
      message:
        res.data?.message || "Đã gửi phản hồi trực tiếp tới chuông thông báo của ứng viên!",
      ...res.data,
    };
  } catch (error: any) {
    throw error;
  }
};

export interface SessionRealtimeUpdate {
  session: SupportSessionItem | null;
  messages: SupportMessageItem[];
}

export const subscribeToSession = (
  sessionKey: string,
  callback: (data: SessionRealtimeUpdate) => void
): (() => void) => {
  let active = true;

  const pullLatest = async () => {
    if (!active || !sessionKey) return;
    try {
      const result = await getSessionMessages(sessionKey);
      if (active) {
        callback({
          session: result.session,
          messages: result.messages || [],
        });
      }
    } catch {
      // ignore polling errors
    }
  };

  // Initial fetch
  void pullLatest();

  // 1. BroadcastChannel listener for instant cross-tab updates
  let bc: BroadcastChannel | null = null;
  const handleBroadcast = (event: MessageEvent) => {
    if (!active) return;
    const payload = event.data;
    if (!payload || !payload.sessionKey || payload.sessionKey === sessionKey) {
      void pullLatest();
    }
  };

  if (typeof window !== "undefined" && typeof BroadcastChannel !== "undefined") {
    try {
      bc = new BroadcastChannel(CHANNEL_NAME);
      bc.addEventListener("message", handleBroadcast);
    } catch {
      bc = null;
    }
  }

  // 2. Storage event listener for cross-window fallback
  const handleStorage = (event: StorageEvent) => {
    if (!active) return;
    if (
      event.key === "topjob_support_last_event" ||
      event.key === `${LOCAL_MESSAGES_PREFIX}${sessionKey}`
    ) {
      void pullLatest();
    }
  };
  if (typeof window !== "undefined") {
    window.addEventListener("storage", handleStorage);
  }

  // 3. Fast polling interval (2.5s) syncing Backend + Firestore
  const intervalId = setInterval(() => {
    void pullLatest();
  }, 2500);

  return () => {
    active = false;
    clearInterval(intervalId);
    if (bc) {
      try {
        bc.removeEventListener("message", handleBroadcast);
        bc.close();
      } catch {
        // ignore
      }
    }
    if (typeof window !== "undefined") {
      window.removeEventListener("storage", handleStorage);
    }
  };
};

const supportRealtimeService = {
  isFirebaseConfigured,
  sendAiChatMessage,
  escalateToHuman,
  markAiSatisfied,
  getSessionMessages,
  sendSessionMessage,
  getAdminSessions,
  resolveSession,
  getFeedbacks,
  replyFeedback,
  subscribeToSession,
  parseFeedbackComment,
};

export default supportRealtimeService;
