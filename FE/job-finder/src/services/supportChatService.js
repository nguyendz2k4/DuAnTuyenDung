import api from "./api";
import { getTabAuthUserRaw } from "../context/tabSession";

const SESSION_KEY_STORAGE = "topjob_support_session_key";
const SESSION_CACHE_PREFIX = "topjob_support_session_data_";
const BROADCAST_CHANNEL_NAME = "topjob_support_realtime";

const FIREBASE_PROJECT_ID = process.env.REACT_APP_FIREBASE_PROJECT_ID || "";
const FIREBASE_API_KEY = process.env.REACT_APP_FIREBASE_API_KEY || "";

let broadcastChannel = null;
try {
  if (typeof window !== "undefined" && "BroadcastChannel" in window) {
    broadcastChannel = new window.BroadcastChannel(BROADCAST_CHANNEL_NAME);
  }
} catch {
  broadcastChannel = null;
}

/**
 * Lấy thông tin người dùng hiện tại theo phiên của tab (ưu tiên sessionStorage trước localStorage)
 */
export function getCurrentUserContext() {
  try {
    const raw = getTabAuthUserRaw();
    if (!raw) {
      return {
        userId: null,
        userName: "Ứng viên Khách",
        userEmail: "",
        userRole: "Guest",
      };
    }
    const parsed = JSON.parse(raw);
    const rawRole = (
      parsed?.role ||
      parsed?.accountType ||
      parsed?.account_type ||
      parsed?.Role ||
      "JobSeeker"
    ).toString();
    const normalizedRole =
      rawRole.toLowerCase() === "employer"
        ? "Employer"
        : rawRole.toLowerCase() === "jobseeker"
        ? "JobSeeker"
        : rawRole || "JobSeeker";

    return {
      userId: parsed?.id || parsed?.userId || parsed?.user_id || parsed?.Id || null,
      userName:
        parsed?.full_name ||
        parsed?.fullName ||
        parsed?.FullName ||
        parsed?.name ||
        parsed?.email ||
        "Ứng viên TopJob",
      userEmail: parsed?.email || parsed?.Email || "",
      userRole: normalizedRole,
    };
  } catch {
    return {
      userId: null,
      userName: "Ứng viên Khách",
      userEmail: "",
      userRole: "Guest",
    };
  }
}

/**
 * Lấy hoặc khởi tạo sessionKey lưu trong localStorage
 */
export function getOrCreateSessionKey() {
  try {
    let key = localStorage.getItem(SESSION_KEY_STORAGE);
    if (!key || !key.trim()) {
      key = `topjob_sess_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
      localStorage.setItem(SESSION_KEY_STORAGE, key);
    }
    return key;
  } catch {
    return `topjob_sess_${Date.now()}`;
  }
}

/**
 * Tạo phiên hỗ trợ mới (khi người dùng bấm "Làm mới phiên / Quay lại hỏi AI")
 */
export function resetSessionKey() {
  const newKey = `topjob_sess_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
  try {
    localStorage.setItem(SESSION_KEY_STORAGE, newKey);
  } catch {
    // ignore storage errors
  }
  return newKey;
}

/**
 * Chuẩn hóa đối tượng tin nhắn từ Backend / Firestore / Local
 */
function normalizeMessage(msg, index = 0) {
  if (!msg) return null;
  const senderRole = (msg.senderRole || msg.SenderRole || "ai").toString().toLowerCase();
  const defaultSenderName =
    senderRole === "ai"
      ? "Trợ lý AI TopJob"
      : senderRole === "support"
      ? "Ms. Hương Nguyễn (Chuyên viên Hỗ trợ)"
      : senderRole === "system"
      ? "Hệ thống TopJob"
      : "Bạn";

  return {
    messageId:
      msg.messageId ||
      msg.MessageId ||
      msg.id ||
      `msg_${ msg.createdAt || msg.CreatedAt || Date.now() }_${index}`,
    sessionId: msg.sessionId || msg.SessionId || null,
    senderRole,
    senderName: msg.senderName || msg.SenderName || defaultSenderName,
    content: msg.content || msg.Content || "",
    createdAt: msg.createdAt || msg.CreatedAt || new Date().toISOString(),
  };
}

/**
 * Chuẩn hóa thông tin phiên hỗ trợ
 */
function normalizeSession(session, sessionKey) {
  const userCtx = getCurrentUserContext();
  if (!session) {
    return {
      sessionKey,
      status: "ai_handling",
      userName: userCtx.userName,
      userEmail: userCtx.userEmail,
      userRole: userCtx.userRole,
      updatedAt: new Date().toISOString(),
    };
  }
  return {
    sessionId: session.sessionId || session.SessionId || null,
    sessionKey: session.sessionKey || session.SessionKey || sessionKey,
    userId: session.userId ?? session.UserId ?? userCtx.userId,
    userName: session.userName || session.UserName || userCtx.userName,
    userEmail: session.userEmail || session.UserEmail || userCtx.userEmail,
    userRole: session.userRole || session.UserRole || userCtx.userRole,
    status: (session.status || session.Status || "ai_handling").toString(),
    createdAt: session.createdAt || session.CreatedAt || new Date().toISOString(),
    updatedAt: session.updatedAt || session.UpdatedAt || new Date().toISOString(),
  };
}

function readLocalCache(sessionKey) {
  try {
    const raw = localStorage.getItem(`${SESSION_CACHE_PREFIX}${sessionKey}`);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function writeLocalCache(sessionKey, data) {
  try {
    localStorage.setItem(`${SESSION_CACHE_PREFIX}${sessionKey}`, JSON.stringify(data));
  } catch {
    // ignore quota errors
  }
}

function notifyBroadcast(payload) {
  try {
    if (broadcastChannel) {
      broadcastChannel.postMessage({
        ...payload,
        timestamp: Date.now(),
      });
    }
  } catch {
    // ignore broadcast errors
  }
}

/**
 * Đồng bộ lên Firebase Firestore REST API nếu có cấu hình REACT_APP_FIREBASE_PROJECT_ID & REACT_APP_FIREBASE_API_KEY
 */
async function syncToFirestore(sessionKey, session, latestMessage) {
  if (!FIREBASE_PROJECT_ID || !FIREBASE_API_KEY) return;
  try {
    const baseUrl = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
      FIREBASE_PROJECT_ID
    )}/databases/(default)/documents`;

    // Cập nhật document session
    await fetch(
      `${baseUrl}/support_sessions/${encodeURIComponent(sessionKey)}?key=${encodeURIComponent(
        FIREBASE_API_KEY
      )}`,
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fields: {
            sessionKey: { stringValue: String(sessionKey) },
            status: { stringValue: String(session?.status || "ai_handling") },
            userName: { stringValue: String(session?.userName || "Ứng viên") },
            userEmail: { stringValue: String(session?.userEmail || "") },
            userRole: { stringValue: String(session?.userRole || "JobSeeker") },
            updatedAt: { stringValue: new Date().toISOString() },
          },
        }),
      }
    );

    if (latestMessage) {
      const msgId = String(
        latestMessage.messageId || `msg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`
      );
      await fetch(
        `${baseUrl}/support_sessions/${encodeURIComponent(
          sessionKey
        )}/messages?documentId=${encodeURIComponent(msgId)}&key=${encodeURIComponent(
          FIREBASE_API_KEY
        )}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            fields: {
              messageId: { stringValue: msgId },
              senderRole: { stringValue: String(latestMessage.senderRole || "user") },
              senderName: { stringValue: String(latestMessage.senderName || "Ứng viên") },
              content: { stringValue: String(latestMessage.content || "") },
              createdAt: {
                stringValue: String(latestMessage.createdAt || new Date().toISOString()),
              },
            },
          }),
        }
      );
    }
  } catch {
    // Non-blocking Firestore sync
  }
}

/**
 * Đọc thêm tin nhắn từ Firestore nếu có cấu hình
 */
async function fetchFromFirestore(sessionKey) {
  if (!FIREBASE_PROJECT_ID || !FIREBASE_API_KEY) return null;
  try {
    const baseUrl = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
      FIREBASE_PROJECT_ID
    )}/databases/(default)/documents`;

    const [sessRes, msgRes] = await Promise.all([
      fetch(
        `${baseUrl}/support_sessions/${encodeURIComponent(sessionKey)}?key=${encodeURIComponent(
          FIREBASE_API_KEY
        )}`
      ),
      fetch(
        `${baseUrl}/support_sessions/${encodeURIComponent(
          sessionKey
        )}/messages?key=${encodeURIComponent(FIREBASE_API_KEY)}`
      ),
    ]);

    if (!sessRes.ok && !msgRes.ok) return null;

    let session = null;
    if (sessRes.ok) {
      const sessDoc = await sessRes.json();
      const f = sessDoc?.fields;
      if (f) {
        session = {
          sessionKey: f.sessionKey?.stringValue || sessionKey,
          status: f.status?.stringValue || "ai_handling",
          userName: f.userName?.stringValue || "Ứng viên",
          userEmail: f.userEmail?.stringValue || "",
          userRole: f.userRole?.stringValue || "JobSeeker",
          updatedAt: f.updatedAt?.stringValue || new Date().toISOString(),
        };
      }
    }

    let messages = [];
    if (msgRes.ok) {
      const msgList = await msgRes.json();
      const docs = Array.isArray(msgList?.documents) ? msgList.documents : [];
      messages = docs
        .map((doc, idx) => {
          const f = doc?.fields || {};
          return normalizeMessage(
            {
              messageId: f.messageId?.stringValue || `fs_${idx}`,
              senderRole: f.senderRole?.stringValue || "user",
              senderName: f.senderName?.stringValue || "",
              content: f.content?.stringValue || "",
              createdAt: f.createdAt?.stringValue || new Date().toISOString(),
            },
            idx
          );
        })
        .filter(Boolean)
        .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
    }

    return { session, messages };
  } catch {
    return null;
  }
}

/**
 * Kho tri thức AI thông minh dự phòng tại chỗ khi Backend chưa bật hoặc mạng gián đoạn
 */
export function generateSmartAiFallbackReply(userMessage) {
  const q = (userMessage || "").toLowerCase();

  if (q.includes("an toàn") || q.includes("lừa đảo") || q.includes("uy tín")) {
    return (
      "🛡️ **Hướng dẫn tìm việc an toàn trên TopJob:**\n" +
      "1. **Ưu tiên Nhà tuyển dụng đã xác thực**: Kiểm tra kỹ thông tin công ty, địa chỉ trụ sở và website chính thức trước khi ứng tuyển.\n" +
      "2. **Tuyệt đối KHÔNG nộp phí**: TopJob và các doanh nghiệp uy tín không bao giờ yêu cầu ứng viên đóng phí giữ chỗ, phí đồng phục hay nạp tiền làm nhiệm vụ.\n" +
      "3. **Cảnh giác phỏng vấn qua chat cá nhân**: Luôn trao đổi qua hệ thống TopJob hoặc email doanh nghiệp chính thống.\n" +
      "4. **Báo cáo vi phạm**: Nếu phát hiện tin tuyển dụng đáng ngờ, hãy bấm nút **Góp ý / Báo cáo** hoặc chuyển sang gặp **Chuyên viên Hỗ trợ** để TopJob khóa tin ngay lập tức!"
    );
  }

  if (q.includes("cv") || q.includes("hồ sơ") || q.includes("tối ưu") || q.includes("kỹ năng")) {
    return (
      "📄 **Bí kíp Tạo & Tối ưu CV chuẩn ATS trên TopJob:**\n" +
      "1. **Sử dụng Công cụ Tạo CV TopJob**: Truy cập mục *Hồ sơ & CV -> Tạo CV* để chọn mẫu thiết kế chuyên nghiệp theo từng ngành nghề.\n" +
      "2. **Tối ưu từ khóa công việc**: Đưa các kỹ năng cốt lõi trong phần *Yêu cầu ứng viên* của JD vào mục Kỹ năng và Kinh nghiệm làm việc.\n" +
      "3. **Đo lường thành tích bằng con số**: Thay vì viết chung chung, hãy nêu rõ kết quả (VD: *Tăng 35% hiệu suất*, *Tối ưu 20% chi phí*).\n" +
      "4. **Công cụ AI hỗ trợ**: Đừng quên trải nghiệm **Công cụ Đánh giá Năng lực AI** và **Định hướng Nghề nghiệp AI** ngay trên thanh menu Công cụ của TopJob!"
    );
  }

  if (
    q.includes("gói") ||
    q.includes("dịch vụ") ||
    q.includes("bảng giá") ||
    q.includes("standard") ||
    q.includes("plus") ||
    q.includes("pro") ||
    q.includes("ultra")
  ) {
    return (
      "💎 **Thông tin 4 Gói Dịch vụ Đăng tin Tuyển dụng tại TopJob:**\n" +
      "• **Gói Standard (0đ - Miễn phí)**: Đăng tin tuyển dụng cơ bản, tiếp cận nguồn ứng viên tiêu chuẩn trên hệ thống.\n" +
      "• **Gói Plus (500.000đ)**: Đẩy tin ưu tiên lên đầu danh sách ngành nghề, gắn nhãn nổi bật giúp tăng gấp đôi lượt xem.\n" +
      "• **Gói Pro (1.125.000đ)**: Hiển thị tại khu vực *Việc làm tốt nhất*, ưu tiên đề xuất cho ứng viên có hồ sơ phù hợp.\n" +
      "• **Gói Ultra (2.250.000đ)**: Vị trí VIP trang chủ, tích hợp AI Matching thông minh và hỗ trợ truyền thông thương hiệu tuyển dụng toàn diện."
    );
  }

  if (
    q.includes("tài khoản") ||
    q.includes("mật khẩu") ||
    q.includes("đăng nhập") ||
    q.includes("cập nhật") ||
    q.includes("duyệt")
  ) {
    return (
      "👤 **Hướng dẫn Quản lý Tài khoản trên TopJob:**\n" +
      "• **Ứng viên**: Nhấn vào ảnh đại diện ở góc phải trên cùng để cập nhật Thông tin cá nhân, Quản lý CV, xem Việc làm đã ứng tuyển và Việc làm đã lưu (biểu tượng Trái tim ❤️).\n" +
      "• **Đổi mật khẩu & Bảo mật**: Vào mục *Cài đặt bảo mật* để đổi mật khẩu định kỳ.\n" +
      "• **Nhà tuyển dụng**: Sau khi đăng ký hoặc nâng cấp tài khoản Nhà tuyển dụng, Chuyên viên Hỗ trợ TopJob sẽ xét duyệt hồ sơ doanh nghiệp trong vòng **2 - 4 giờ làm việc**."
    );
  }

  return (
    "🤖 **Trợ lý AI TopJob xin phản hồi:**\n" +
    `Mình đã ghi nhận câu hỏi của bạn về: *"${userMessage}"*.\n\n` +
    "• Nếu bạn đang tìm kiếm cơ hội nghề nghiệp mới, bạn có thể lọc việc làm theo ngành nghề/tỉnh thành tại **Trang chủ** hoặc tham khảo **Cẩm nang nghề nghiệp**.\n" +
    "• Nếu bạn cần kiểm tra hồ sơ cụ thể hoặc hỗ trợ chuyên sâu từ nhân sự vận hành, hãy bấm nút **👎 Chưa hài lòng — Gặp Người hỗ trợ trực tiếp** bên dưới để **Ms. Hương Nguyễn** kết nối hỗ trợ bạn ngay lập tức nhé!"
  );
}

/**
 * Lấy danh sách tin nhắn và trạng thái phiên hiện tại
 */
export async function getSessionMessages(sessionKey) {
  const activeKey = sessionKey || getOrCreateSessionKey();
  const cached = readLocalCache(activeKey);

  try {
    const res = await api.get(`/support/sessions/${encodeURIComponent(activeKey)}/messages`);
    const payload = res?.data || res;
    const rawSession = payload?.session || payload?.Session || null;
    const rawMessages = payload?.messages || payload?.Messages || [];

    if (rawSession || (Array.isArray(rawMessages) && rawMessages.length > 0)) {
      const normalizedSession = normalizeSession(rawSession, activeKey);
      const normalizedMessages = rawMessages
        .map((m, idx) => normalizeMessage(m, idx))
        .filter(Boolean);

      const state = {
        session: normalizedSession,
        messages: normalizedMessages,
      };
      writeLocalCache(activeKey, state);
      return state;
    }
  } catch {
    // Fallback to Firestore or local cache below
  }

  const firestoreData = await fetchFromFirestore(activeKey);
  if (firestoreData && (firestoreData.session || firestoreData.messages?.length > 0)) {
    const state = {
      session: normalizeSession(firestoreData.session || cached?.session, activeKey),
      messages:
        firestoreData.messages?.length > 0
          ? firestoreData.messages
          : cached?.messages || [],
    };
    writeLocalCache(activeKey, state);
    return state;
  }

  if (cached) {
    return {
      session: normalizeSession(cached.session, activeKey),
      messages: Array.isArray(cached.messages) ? cached.messages : [],
    };
  }

  const initialState = {
    session: normalizeSession(null, activeKey),
    messages: [],
  };
  writeLocalCache(activeKey, initialState);
  return initialState;
}

/**
 * Gửi câu hỏi cho Trợ lý AI TopJob (Bước 1)
 */
export async function sendAiChatMessage({ sessionKey, message }) {
  const activeKey = sessionKey || getOrCreateSessionKey();
  const userCtx = getCurrentUserContext();
  const cached = readLocalCache(activeKey) || {
    session: normalizeSession(null, activeKey),
    messages: [],
  };

  try {
    const res = await api.post("/support/ai-chat", {
      sessionKey: activeKey,
      userId: userCtx.userId,
      userName: userCtx.userName,
      userEmail: userCtx.userEmail,
      userRole: userCtx.userRole,
      message,
    });
    const payload = res?.data || res;

    const userMsg = normalizeMessage(
      payload?.userMessage || {
        senderRole: userCtx.userRole === "Employer" ? "employer" : "user",
        senderName: userCtx.userName,
        content: message,
        createdAt: new Date().toISOString(),
      },
      cached.messages.length
    );

    const aiMsg = normalizeMessage(
      payload?.aiMessage || {
        senderRole: "ai",
        senderName: "Trợ lý AI TopJob",
        content: payload?.reply || generateSmartAiFallbackReply(message),
        createdAt: new Date().toISOString(),
      },
      cached.messages.length + 1
    );

    const nextSession = normalizeSession(
      {
        ...cached.session,
        sessionId: payload?.sessionId || cached.session?.sessionId,
        sessionKey: activeKey,
        status: payload?.status || "ai_handling",
        updatedAt: new Date().toISOString(),
      },
      activeKey
    );

    // Đồng bộ lại từ server nếu có thể để lấy đầy đủ lịch sử
    let nextMessages = [...(cached.messages || []), userMsg, aiMsg];
    try {
      const latest = await api.get(`/support/sessions/${encodeURIComponent(activeKey)}/messages`);
      const latestPayload = latest?.data || latest;
      if (Array.isArray(latestPayload?.messages) && latestPayload.messages.length > 0) {
        nextMessages = latestPayload.messages
          .map((m, idx) => normalizeMessage(m, idx))
          .filter(Boolean);
      }
    } catch {
      // keep optimistic messages
    }

    const updated = {
      session: nextSession,
      messages: nextMessages,
      askSatisfaction: payload?.askSatisfaction !== false,
    };

    writeLocalCache(activeKey, updated);
    syncToFirestore(activeKey, nextSession, aiMsg);
    notifyBroadcast({
      type: "AI_CHAT_MESSAGE",
      sessionKey: activeKey,
      session: nextSession,
      messages: nextMessages,
    });

    return updated;
  } catch {
    // Fallback thông minh tại chỗ khi Backend chưa bật hoặc lỗi mạng
    const now = Date.now();
    const userMsg = normalizeMessage(
      {
        messageId: `local_u_${now}`,
        senderRole: userCtx.userRole === "Employer" ? "employer" : "user",
        senderName: userCtx.userName,
        content: message,
        createdAt: new Date(now).toISOString(),
      },
      cached.messages.length
    );

    const aiMsg = normalizeMessage(
      {
        messageId: `local_ai_${now + 1}`,
        senderRole: "ai",
        senderName: "Trợ lý AI TopJob",
        content: generateSmartAiFallbackReply(message),
        createdAt: new Date(now + 10).toISOString(),
      },
      cached.messages.length + 1
    );

    const nextSession = normalizeSession(
      {
        ...cached.session,
        sessionKey: activeKey,
        status: "ai_handling",
        updatedAt: new Date().toISOString(),
      },
      activeKey
    );
    const nextMessages = [...(cached.messages || []), userMsg, aiMsg];
    const updated = {
      session: nextSession,
      messages: nextMessages,
      askSatisfaction: true,
    };

    writeLocalCache(activeKey, updated);
    syncToFirestore(activeKey, nextSession, aiMsg);
    notifyBroadcast({
      type: "AI_CHAT_MESSAGE",
      sessionKey: activeKey,
      session: nextSession,
      messages: nextMessages,
    });

    return updated;
  }
}

/**
 * Đánh dấu hài lòng với câu trả lời của AI (Bước 2 - Hài lòng)
 */
export async function markAiSatisfied({ sessionKey, satisfied = true }) {
  const activeKey = sessionKey || getOrCreateSessionKey();
  const cached = readLocalCache(activeKey) || {
    session: normalizeSession(null, activeKey),
    messages: [],
  };

  try {
    await api.post("/support/satisfy", {
      sessionKey: activeKey,
      satisfied,
    });
  } catch {
    // fallback local update
  }

  const nextStatus = satisfied ? "resolved_by_ai" : "waiting_support";
  const nextSession = normalizeSession(
    {
      ...cached.session,
      status: nextStatus,
      updatedAt: new Date().toISOString(),
    },
    activeKey
  );

  const updated = {
    session: nextSession,
    messages: cached.messages || [],
  };

  writeLocalCache(activeKey, updated);
  syncToFirestore(activeKey, nextSession, null);
  notifyBroadcast({
    type: "SESSION_SATISFIED",
    sessionKey: activeKey,
    session: nextSession,
    messages: updated.messages,
  });

  return updated;
}

/**
 * Chuyển tiếp phiên chat sang Chuyên viên Hỗ trợ trực tiếp (Bước 2 -> Bước 3)
 */
export async function escalateToHuman({
  sessionKey,
  reason = "Người dùng yêu cầu gặp Chuyên viên Hỗ trợ trực tiếp",
}) {
  const activeKey = sessionKey || getOrCreateSessionKey();
  const cached = readLocalCache(activeKey) || {
    session: normalizeSession(null, activeKey),
    messages: [],
  };

  let nextMessages = [...(cached.messages || [])];
  let nextStatus = "waiting_support";

  try {
    const res = await api.post("/support/escalate", {
      sessionKey: activeKey,
      reason,
    });
    const payload = res?.data || res;
    if (payload?.status) {
      nextStatus = payload.status;
    }

    const latest = await api.get(`/support/sessions/${encodeURIComponent(activeKey)}/messages`);
    const latestPayload = latest?.data || latest;
    if (Array.isArray(latestPayload?.messages) && latestPayload.messages.length > 0) {
      nextMessages = latestPayload.messages
        .map((m, idx) => normalizeMessage(m, idx))
        .filter(Boolean);
    } else {
      nextMessages.push(
        normalizeMessage({
          messageId: `sys_esc_${Date.now()}`,
          senderRole: "support",
          senderName: "Ms. Hương Nguyễn (Chuyên viên Hỗ trợ)",
          content:
            "Yêu cầu gặp Người hỗ trợ trực tiếp đã được gửi. Chuyên viên Hỗ trợ Ms. Hương Nguyễn đã nhận thông báo và sẽ phản hồi bạn ngay tại khung chat này!",
          createdAt: new Date().toISOString(),
        })
      );
    }
  } catch {
    nextMessages.push(
      normalizeMessage({
        messageId: `sys_esc_${Date.now()}`,
        senderRole: "support",
        senderName: "Ms. Hương Nguyễn (Chuyên viên Hỗ trợ)",
        content:
          "Yêu cầu gặp Người hỗ trợ trực tiếp đã được gửi. Chuyên viên Hỗ trợ Ms. Hương Nguyễn sẽ phản hồi ngay! Bạn có thể để lại chi tiết vấn đề cần hỗ trợ bên dưới.",
        createdAt: new Date().toISOString(),
      })
    );
  }

  const nextSession = normalizeSession(
    {
      ...cached.session,
      status: nextStatus,
      updatedAt: new Date().toISOString(),
    },
    activeKey
  );

  const updated = {
    session: nextSession,
    messages: nextMessages,
  };

  writeLocalCache(activeKey, updated);
  syncToFirestore(
    activeKey,
    nextSession,
    nextMessages[nextMessages.length - 1] || null
  );
  notifyBroadcast({
    type: "SESSION_ESCALATED",
    sessionKey: activeKey,
    session: nextSession,
    messages: nextMessages,
  });

  return updated;
}

/**
 * Gửi tin nhắn trực tiếp trong phiên chat (khi đang kết nối với Người hỗ trợ)
 */
export async function sendSessionMessage(sessionKey, { senderRole, senderName, content }) {
  const activeKey = sessionKey || getOrCreateSessionKey();
  const userCtx = getCurrentUserContext();
  const role =
    senderRole || (userCtx.userRole === "Employer" ? "employer" : "user");
  const name = senderName || userCtx.userName;

  const cached = readLocalCache(activeKey) || {
    session: normalizeSession({ status: "waiting_support" }, activeKey),
    messages: [],
  };

  const optimisticMsg = normalizeMessage(
    {
      messageId: `msg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      senderRole: role,
      senderName: name,
      content,
      createdAt: new Date().toISOString(),
    },
    cached.messages.length
  );

  let nextMessages = [...(cached.messages || []), optimisticMsg];
  let nextSession = normalizeSession(
    {
      ...cached.session,
      status:
        cached.session?.status === "active_support"
          ? "active_support"
          : "waiting_support",
      updatedAt: new Date().toISOString(),
    },
    activeKey
  );

  try {
    await api.post(`/support/sessions/${encodeURIComponent(activeKey)}/messages`, {
      senderRole: role,
      senderName: name,
      content,
    });

    const latest = await api.get(`/support/sessions/${encodeURIComponent(activeKey)}/messages`);
    const latestPayload = latest?.data || latest;
    if (Array.isArray(latestPayload?.messages) && latestPayload.messages.length > 0) {
      nextMessages = latestPayload.messages
        .map((m, idx) => normalizeMessage(m, idx))
        .filter(Boolean);
    }
    if (latestPayload?.session) {
      nextSession = normalizeSession(latestPayload.session, activeKey);
    }
  } catch {
    // Keep optimistic message in local cache
  }

  const updated = {
    session: nextSession,
    messages: nextMessages,
  };

  writeLocalCache(activeKey, updated);
  syncToFirestore(activeKey, nextSession, optimisticMsg);
  notifyBroadcast({
    type: "NEW_SESSION_MESSAGE",
    sessionKey: activeKey,
    session: nextSession,
    messages: nextMessages,
    message: optimisticMsg,
  });

  return updated;
}

/**
 * Lắng nghe thay đổi Realtime của phiên hỗ trợ (BroadcastChannel + Storage Event + Polling 2.5s + Firestore)
 */
export function subscribeToSession(sessionKey, onUpdate) {
  const activeKey = sessionKey || getOrCreateSessionKey();
  let isDisposed = false;

  const handleBroadcast = (event) => {
    if (isDisposed) return;
    const data = event?.data;
    if (!data || data.sessionKey !== activeKey) return;
    if (data.session || data.messages) {
      const normalized = {
        session: normalizeSession(data.session, activeKey),
        messages: Array.isArray(data.messages)
          ? data.messages.map((m, i) => normalizeMessage(m, i)).filter(Boolean)
          : [],
      };
      writeLocalCache(activeKey, normalized);
      onUpdate?.(normalized);
    } else {
      getSessionMessages(activeKey).then((state) => {
        if (!isDisposed && state) onUpdate?.(state);
      });
    }
  };

  const handleStorage = (event) => {
    if (isDisposed) return;
    if (event.key === `${SESSION_CACHE_PREFIX}${activeKey}` && event.newValue) {
      try {
        const parsed = JSON.parse(event.newValue);
        onUpdate?.({
          session: normalizeSession(parsed.session, activeKey),
          messages: Array.isArray(parsed.messages)
            ? parsed.messages.map((m, i) => normalizeMessage(m, i)).filter(Boolean)
            : [],
        });
      } catch {
        // ignore parse error
      }
    }
  };

  if (broadcastChannel) {
    broadcastChannel.addEventListener("message", handleBroadcast);
  }
  if (typeof window !== "undefined") {
    window.addEventListener("storage", handleStorage);
  }

  const intervalId = setInterval(async () => {
    if (isDisposed) return;
    const state = await getSessionMessages(activeKey);
    if (!isDisposed && state) {
      onUpdate?.(state);
    }
  }, 2500);

  return () => {
    isDisposed = true;
    clearInterval(intervalId);
    if (broadcastChannel) {
      broadcastChannel.removeEventListener("message", handleBroadcast);
    }
    if (typeof window !== "undefined") {
      window.removeEventListener("storage", handleStorage);
    }
  };
}

const supportChatService = {
  getCurrentUserContext,
  getOrCreateSessionKey,
  resetSessionKey,
  getSessionMessages,
  sendAiChatMessage,
  markAiSatisfied,
  escalateToHuman,
  sendSessionMessage,
  subscribeToSession,
  generateSmartAiFallbackReply,
};

export default supportChatService;
