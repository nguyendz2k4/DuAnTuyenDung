import React, { useEffect, useRef, useState } from "react";
import PageBreadcrumb from "../../components/common/PageBreadCrumb";
import PageMeta from "../../components/common/PageMeta";
import { useAuth } from "../../context/AuthContext";
import supportRealtimeService, {
  isFirebaseConfigured,
  SupportMessageItem,
  SupportSessionStatus,
} from "../../services/supportRealtimeService";

const EMPLOYER_QUICK_PROMPTS = [
  {
    label: "💎 Tư vấn 4 gói Standard/Plus/Pro/Ultra",
    prompt:
      "Tư vấn chi tiết cho tôi về bảng giá và quyền lợi của 4 gói dịch vụ Standard, Plus, Pro và Ultra dành cho Nhà tuyển dụng.",
  },
  {
    label: "⚠️ Tại sao bài tuyển dụng bị nhắc nhở/gỡ?",
    prompt:
      "Tại sao bài tuyển dụng của công ty tôi bị gửi nhắc nhở hoặc tạm gỡ? Làm thế nào để khôi phục hiển thị?",
  },
  {
    label: "🏢 Quy trình duyệt tài khoản công ty",
    prompt:
      "Quy trình duyệt tài khoản Nhà tuyển dụng và xác thực thông tin công ty trên TopJob diễn ra như thế nào?",
  },
  {
    label: "📄 Cách lọc CV ứng viên hiệu quả",
    prompt:
      "Hướng dẫn tôi cách xem, lọc CV ứng viên và sử dụng tính năng AI đề xuất hồ sơ phù hợp.",
  },
];

const getOrCreateEmployerSessionKey = (userId?: string | number | null): string => {
  const storageKey = `topjob_employer_support_session_${userId || "guest"}`;
  const existing = localStorage.getItem(storageKey);
  if (existing) return existing;
  const created = `emp_${userId || "guest"}_${Date.now()}_${Math.random()
    .toString(36)
    .slice(2, 7)}`;
  localStorage.setItem(storageKey, created);
  return created;
};

const EmployerSupportPage: React.FC = () => {
  const { user } = useAuth();
  const employerName = user?.fullName || "Nhà tuyển dụng TopJob";
  const employerEmail = user?.email || "";
  const employerId = user?.userId || null;

  const [sessionKey, setSessionKey] = useState<string>(() =>
    getOrCreateEmployerSessionKey(employerId)
  );
  const [sessionStatus, setSessionStatus] = useState<SupportSessionStatus>("ai_handling");
  const [messages, setMessages] = useState<SupportMessageItem[]>([]);
  const [inputMessage, setInputMessage] = useState<string>("");
  const [sending, setSending] = useState<boolean>(false);
  const [escalating, setEscalating] = useState<boolean>(false);
  const [showSatisfactionBox, setShowSatisfactionBox] = useState<boolean>(false);
  const [satisfiedFeedbackMessage, setSatisfiedFeedbackMessage] = useState<string | null>(
    null
  );

  const chatEndRef = useRef<HTMLDivElement | null>(null);

  const isHumanMode =
    sessionStatus === "waiting_support" || sessionStatus === "active_support";

  // Subscribe to session messages in real time
  useEffect(() => {
    if (!sessionKey) return;

    const unsubscribe = supportRealtimeService.subscribeToSession(
      sessionKey,
      ({ session, messages: syncedMessages }) => {
        if (session?.status) {
          setSessionStatus(session.status);
          if (
            session.status === "waiting_support" ||
            session.status === "active_support"
          ) {
            setShowSatisfactionBox(false);
          }
        }
        setMessages(syncedMessages);
      }
    );

    return () => {
      unsubscribe();
    };
  }, [sessionKey]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length, showSatisfactionBox, sessionStatus]);

  const handleSendQuestion = async (textToUse?: string) => {
    const content = (textToUse ?? inputMessage).trim();
    if (!content || sending) return;

    if (!textToUse) {
      setInputMessage("");
    }
    setSending(true);
    setSatisfiedFeedbackMessage(null);

    try {
      if (isHumanMode) {
        // Step 3: Realtime chat directly with human Support specialist
        const res = await supportRealtimeService.sendSessionMessage(sessionKey, {
          senderRole: "employer",
          senderName: employerName,
          content,
        });
        if (res.message) {
          setMessages((prev) => {
            const exists = prev.some(
              (m) => String(m.messageId) === String(res.message.messageId)
            );
            return exists ? prev : [...prev, res.message];
          });
        }
      } else {
        // Step 1: Chat with TopJob AI Assistant
        const res = await supportRealtimeService.sendAiChatMessage({
          sessionKey,
          userId: employerId,
          userName: employerName,
          userEmail: employerEmail,
          userRole: "Employer",
          message: content,
        });

        setSessionStatus(res.status || "ai_handling");
        setMessages((prev) => {
          const next = [...prev];
          if (
            res.userMessage &&
            !next.some((m) => String(m.messageId) === String(res.userMessage.messageId))
          ) {
            next.push(res.userMessage);
          }
          if (
            res.aiMessage &&
            !next.some((m) => String(m.messageId) === String(res.aiMessage.messageId))
          ) {
            next.push(res.aiMessage);
          }
          return next;
        });

        // Step 2: Prompt employer for satisfaction after AI reply
        setShowSatisfactionBox(true);
      }
    } finally {
      setSending(false);
    }
  };

  const handleMarkSatisfied = async () => {
    try {
      await supportRealtimeService.markAiSatisfied({
        sessionKey,
        satisfied: true,
      });
      setSessionStatus("resolved_by_ai");
      setShowSatisfactionBox(false);
      setSatisfiedFeedbackMessage(
        "🎉 Cảm ơn quý Nhà tuyển dụng đã đánh giá hài lòng! Nếu có thêm câu hỏi mới, bạn có thể tiếp tục nhắn bên dưới bất cứ lúc nào."
      );
    } catch {
      setShowSatisfactionBox(false);
    }
  };

  const handleEscalateToSupport = async () => {
    if (escalating) return;
    setEscalating(true);
    setSatisfiedFeedbackMessage(null);
    try {
      const res = await supportRealtimeService.escalateToHuman({
        sessionKey,
        reason: "Nhà tuyển dụng chưa hài lòng với câu trả lời AI và yêu cầu gặp Chuyên viên Hỗ trợ",
      });
      setSessionStatus(res.status || "waiting_support");
      setShowSatisfactionBox(false);
      if (res.systemMessage) {
        setMessages((prev) => {
          const exists = prev.some(
            (m) => String(m.messageId) === String(res.systemMessage.messageId)
          );
          return exists ? prev : [...prev, res.systemMessage];
        });
      }
    } finally {
      setEscalating(false);
    }
  };

  const handleStartNewSession = () => {
    const storageKey = `topjob_employer_support_session_${employerId || "guest"}`;
    const newKey = `emp_${employerId || "guest"}_${Date.now()}_${Math.random()
      .toString(36)
      .slice(2, 7)}`;
    localStorage.setItem(storageKey, newKey);
    setSessionKey(newKey);
    setSessionStatus("ai_handling");
    setMessages([]);
    setShowSatisfactionBox(false);
    setSatisfiedFeedbackMessage(null);
  };

  return (
    <div>
      <PageMeta
        title="Hỗ trợ Nhà tuyển dụng Trực tuyến (AI & Chuyên viên) | TopJob"
        description="Trung tâm hỗ trợ Nhà tuyển dụng 24/7 kết hợp Trợ lý AI TopJob và Chuyên viên CSKH Doanh nghiệp"
      />
      <PageBreadcrumb pageTitle="Hỗ trợ Nhà tuyển dụng Trực tuyến (AI & CSKH)" />

      {/* Top Process Banner */}
      <div className="mb-6 rounded-2xl border border-emerald-200 bg-gradient-to-r from-emerald-50 via-white to-teal-50 p-5 shadow-sm">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600 px-3 py-1 text-xs font-bold text-white">
                {isHumanMode
                  ? "👩‍💼 Đang kết nối Chuyên viên Hỗ trợ Doanh nghiệp"
                  : "🤖 Bước 1: Tư vấn tức thì cùng Trợ lý AI TopJob"}
              </span>
              <span className="inline-flex items-center rounded-full border border-teal-200 bg-white px-3 py-1 text-xs font-semibold text-teal-800">
                {isFirebaseConfigured()
                  ? "🔥 Đồng bộ Firebase Firestore Realtime"
                  : "⚡ Đồng bộ Realtime tức thì"}
              </span>
            </div>
            <h2 className="mt-2 text-lg font-bold text-gray-900">
              Trung tâm Hỗ trợ Nhà tuyển dụng Đa tầng (AI 24/7 & Chuyên viên Trực tuyến)
            </h2>
            <p className="mt-1 text-sm text-gray-600">
              <strong>Bước 1:</strong> Đặt câu hỏi cho Trợ lý AI TopJob •{" "}
              <strong>Bước 2:</strong> Đánh giá mức độ hài lòng •{" "}
              <strong>Bước 3:</strong> Chuyển tiếp gặp trực tiếp Chuyên viên Hỗ trợ ngay trên cùng khung chat nếu cần xử lý chuyên sâu.
            </p>
          </div>

          <button
            type="button"
            onClick={handleStartNewSession}
            className="shrink-0 rounded-xl border border-gray-300 bg-white px-4 py-2.5 text-xs font-bold text-gray-700 shadow-sm hover:bg-gray-50"
          >
            🔄 Làm mới phiên / Hỏi lại AI
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* MAIN CHAT WINDOW (8 COLS) */}
        <div className="flex h-[700px] flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm lg:col-span-8">
          {/* Chat Header */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-200 bg-gray-50 px-5 py-4">
            <div className="flex items-center gap-3">
              <div
                className={`flex h-11 w-11 items-center justify-center rounded-2xl text-xl shadow-sm ${
                  isHumanMode
                    ? "bg-emerald-600 text-white"
                    : "bg-purple-600 text-white"
                }`}
              >
                {isHumanMode ? "👩‍💼" : "🤖"}
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-base font-bold text-gray-900">
                    {isHumanMode
                      ? "Chuyên viên Hỗ trợ Doanh nghiệp TopJob"
                      : "Trợ lý AI TopJob (Phản hồi tức thì 24/7)"}
                  </h3>
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-600" />
                    Trực tuyến
                  </span>
                </div>
                <p className="text-xs text-gray-500">
                  {sessionStatus === "waiting_support"
                    ? "Đang chờ Chuyên viên Hỗ trợ tiếp nhận phiên chat của bạn..."
                    : sessionStatus === "active_support"
                    ? "Chuyên viên Hỗ trợ đang trao đổi trực tiếp với bạn"
                    : "Giải đáp tự động về 4 gói dịch vụ, duyệt công ty, hậu kiểm tin đăng & lọc CV"}
                </p>
              </div>
            </div>

            {!isHumanMode && (
              <button
                type="button"
                onClick={handleEscalateToSupport}
                disabled={escalating}
                className="rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs font-bold text-amber-900 hover:bg-amber-100"
              >
                👩‍💼 Gặp Người hỗ trợ ngay
              </button>
            )}
          </div>

          {/* Quick Question Prompts for Employer */}
          <div className="border-b border-gray-100 bg-slate-50/80 px-5 py-3">
            <div className="mb-2 text-[11px] font-bold uppercase text-gray-500">
              💡 Chủ đề câu hỏi nhanh dành cho Nhà tuyển dụng:
            </div>
            <div className="flex flex-wrap gap-2">
              {EMPLOYER_QUICK_PROMPTS.map((item, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => handleSendQuestion(item.prompt)}
                  disabled={sending}
                  className="rounded-xl border border-emerald-200 bg-white px-3 py-1.5 text-xs font-semibold text-emerald-800 shadow-sm transition hover:bg-emerald-50 disabled:opacity-50"
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          {/* Chat Messages Area */}
          <div className="flex-1 space-y-4 overflow-y-auto bg-gray-50/50 p-5">
            {/* Welcome Card */}
            <div className="flex items-start gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-purple-100 text-lg">
                🤖
              </div>
              <div className="max-w-[85%] rounded-2xl rounded-tl-none border border-purple-200 bg-white p-4 text-sm text-gray-800 shadow-sm">
                <div className="font-bold text-purple-900">
                  Xin chào Quý Nhà tuyển dụng {employerName}! 👋
                </div>
                <p className="mt-1 leading-relaxed text-gray-600">
                  Tôi là <strong>Trợ lý AI TopJob</strong>. Bạn có thể bấm chọn một trong các chủ đề nhanh phía trên hoặc nhập câu hỏi bất kỳ về{" "}
                  <strong>4 gói dịch vụ (Standard, Plus, Pro, Ultra)</strong>,{" "}
                  <strong>cơ chế hậu kiểm tin tuyển dụng</strong>, hoặc{" "}
                  <strong>quy trình duyệt công ty</strong>.
                </p>
              </div>
            </div>

            {/* Dynamic Conversation History */}
            {messages.map((msg) => {
              const role = (msg.senderRole || "").toLowerCase();
              const isEmployer = role === "employer" || role === "user";
              const isAi = role === "ai";

              return (
                <div
                  key={msg.messageId}
                  className={`flex flex-col ${
                    isEmployer ? "items-end" : "items-start"
                  }`}
                >
                  <div className="mb-1 flex items-center gap-1.5 px-1 text-[11px] font-semibold">
                    {isEmployer ? (
                      <span className="text-indigo-700">
                        🏢 Bạn ({msg.senderName || employerName})
                      </span>
                    ) : isAi ? (
                      <span className="text-purple-700">🤖 Trợ lý AI TopJob</span>
                    ) : (
                      <span className="text-emerald-700">
                        👩‍💼 Chuyên viên Hỗ trợ ({msg.senderName})
                      </span>
                    )}
                    <span className="font-normal text-gray-400">
                      •{" "}
                      {msg.createdAt
                        ? new Date(msg.createdAt).toLocaleTimeString("vi-VN", {
                            hour: "2-digit",
                            minute: "2-digit",
                          })
                        : ""}
                    </span>
                  </div>

                  <div
                    className={`max-w-[82%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-line shadow-sm ${
                      isEmployer
                        ? "bg-indigo-600 text-white rounded-br-none"
                        : isAi
                        ? "border border-purple-200 bg-purple-50/90 text-gray-800 rounded-bl-none"
                        : "border border-emerald-300 bg-emerald-50 text-gray-900 rounded-bl-none"
                    }`}
                  >
                    {msg.content}
                  </div>
                </div>
              );
            })}

            {/* STEP 2: AI Satisfaction Evaluation Box */}
            {showSatisfactionBox && !isHumanMode && (
              <div className="mx-auto mt-3 max-w-xl rounded-2xl border border-amber-300 bg-amber-50/90 p-4 shadow-sm">
                <div className="text-sm font-bold text-amber-950">
                  Bạn có hài lòng với câu trả lời của AI không?
                </div>
                <p className="mt-0.5 text-xs text-amber-800">
                  Nếu vấn đề của quý công ty cần kiểm tra tài khoản trực tiếp, hãy bấm nút gặp Người hỗ trợ để chuyển sang chat trực tiếp.
                </p>
                <div className="mt-3 flex flex-wrap gap-2.5">
                  <button
                    type="button"
                    onClick={handleMarkSatisfied}
                    className="rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white shadow-sm hover:bg-emerald-700"
                  >
                    👍 Hài lòng, đã giải quyết vấn đề
                  </button>
                  <button
                    type="button"
                    onClick={handleEscalateToSupport}
                    disabled={escalating}
                    className="rounded-xl bg-rose-600 px-3.5 py-2 text-xs font-bold text-white shadow-sm hover:bg-rose-700 disabled:opacity-60"
                  >
                    {escalating
                      ? "Đang kết nối Chuyên viên..."
                      : "👎 Chưa hài lòng — Yêu cầu gặp Người hỗ trợ trực tiếp"}
                  </button>
                </div>
              </div>
            )}

            {satisfiedFeedbackMessage && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-800">
                {satisfiedFeedbackMessage}
              </div>
            )}

            <div ref={chatEndRef} />
          </div>

          {/* Message Input Bar */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void handleSendQuestion();
            }}
            className="flex items-center gap-3 border-t border-gray-200 bg-white p-4"
          >
            <input
              type="text"
              value={inputMessage}
              onChange={(e) => setInputMessage(e.target.value)}
              placeholder={
                isHumanMode
                  ? "Nhập tin nhắn trao đổi trực tiếp với Chuyên viên Hỗ trợ..."
                  : "Nhập câu hỏi cho Trợ lý AI TopJob..."
              }
              className="flex-1 rounded-xl border border-gray-300 px-4 py-2.5 text-sm focus:border-emerald-500 focus:outline-none"
            />
            <button
              type="submit"
              disabled={sending || !inputMessage.trim()}
              className="shrink-0 rounded-xl bg-emerald-600 px-5 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-emerald-700 disabled:opacity-50"
            >
              {sending ? "Đang gửi..." : "Gửi tin nhắn ➤"}
            </button>
          </form>
        </div>

        {/* RIGHT SIDEBAR: PACKAGE QUICK REFERENCE & SUPPORT INFO (4 COLS) */}
        <div className="space-y-5 lg:col-span-4">
          {/* 3-Step Workflow Guide Card */}
          <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
            <h3 className="text-sm font-bold uppercase tracking-wide text-gray-900">
              Quy trình Hỗ trợ Thông minh 3 Bước
            </h3>
            <ol className="mt-3 space-y-3 text-xs text-gray-600">
              <li className="flex items-start gap-2.5">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-purple-100 font-bold text-purple-800">
                  1
                </span>
                <div>
                  <strong className="text-gray-900">Hỏi Trợ lý AI TopJob:</strong> Giải đáp tức thì 24/7 các quy định đăng tin, bảng giá gói dịch vụ và tính năng hệ thống.
                </div>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-amber-100 font-bold text-amber-800">
                  2
                </span>
                <div>
                  <strong className="text-gray-900">Đánh giá độ hài lòng:</strong> Xác nhận câu trả lời của AI đã giải quyết đúng nhu cầu của doanh nghiệp hay chưa.
                </div>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-100 font-bold text-emerald-800">
                  3
                </span>
                <div>
                  <strong className="text-gray-900">Chat Realtime cùng Chuyên viên:</strong> Chuyển tiếp lịch sử chat sang Chuyên viên Hỗ trợ để duyệt hồ sơ hoặc xử lý nghiệp vụ ngay lập tức.
                </div>
              </li>
            </ol>
          </div>

          {/* 4 Packages Reference Card */}
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50/40 p-5 shadow-sm">
            <h3 className="text-sm font-bold text-emerald-950">
              Bảng tóm tắt 4 Gói Dịch vụ Tuyển dụng
            </h3>
            <div className="mt-3 space-y-2.5 text-xs">
              <div className="rounded-xl border border-gray-200 bg-white p-3">
                <div className="flex items-center justify-between font-bold text-gray-900">
                  <span>Gói Standard</span>
                  <span className="text-emerald-700">Miễn phí (0đ)</span>
                </div>
                <p className="mt-1 text-gray-600">
                  Giới hạn tối đa 30 bài đăng • Hiển thị 30 ngày/tin.
                </p>
              </div>

              <div className="rounded-xl border border-amber-200 bg-white p-3">
                <div className="flex items-center justify-between font-bold text-gray-900">
                  <span>Gói Plus</span>
                  <span className="text-amber-700">500.000đ / 14 ngày</span>
                </div>
                <p className="mt-1 text-gray-600">
                  Tặng 60 Credits • Nền vàng nổi bật • Đẩy top 2 lần giờ thường • AI đề xuất CV.
                </p>
              </div>

              <div className="rounded-xl border border-emerald-300 bg-white p-3">
                <div className="flex items-center justify-between font-bold text-gray-900">
                  <span>Gói Pro</span>
                  <span className="text-emerald-700">1.125.000đ / 14 ngày</span>
                </div>
                <p className="mt-1 text-gray-600">
                  Tặng 200 Credits • Nền xanh ưu tiên • Đẩy top giờ vàng • Bảo hành dưới 15 CV.
                </p>
              </div>

              <div className="rounded-xl border border-purple-300 bg-white p-3">
                <div className="flex items-center justify-between font-bold text-gray-900">
                  <span>Gói Ultra</span>
                  <span className="text-purple-700">2.250.000đ / 14 ngày</span>
                </div>
                <p className="mt-1 text-gray-600">
                  Box Việc làm tốt nhất • Nền xanh 4 vị trí • 14 lần đẩy top giờ vàng • Bảo hành dưới 30 CV.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default EmployerSupportPage;
