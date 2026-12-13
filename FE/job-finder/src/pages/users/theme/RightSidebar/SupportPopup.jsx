import { useState, useEffect, useRef } from "react";
import {
  FiX,
  FiSend,
  FiRefreshCw,
  FiThumbsUp,
  FiThumbsDown,
  FiShield,
  FiFileText,
  FiLayers,
  FiUserCheck,
  FiHeadphones,
  FiCheckCircle,
} from "react-icons/fi";
import supportChatService from "../../../../services/supportChatService";
import "./popup.scss";

const QUICK_PROMPTS = [
  {
    id: "safe-job",
    label: "Hướng dẫn tìm việc an toàn",
    icon: FiShield,
  },
  {
    id: "cv-optimize",
    label: "Cách tạo & tối ưu CV xin việc",
    icon: FiFileText,
  },
  {
    id: "applications",
    label: "Nộp CV chưa có phản hồi, nên làm gì?",
    icon: FiLayers,
  },
  {
    id: "account-guide",
    label: "Hướng dẫn quản lý tài khoản",
    icon: FiUserCheck,
  },
];

function renderFormattedText(content) {
  if (!content) return null;
  const lines = String(content).split("\n");
  return lines.map((line, lineIdx) => {
    const parts = line.split(/(\*\*.*?\*\*)/g);
    return (
      <span key={lineIdx} className="msg-line">
        {parts.map((part, partIdx) => {
          if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
            return <strong key={partIdx}>{part.slice(2, -2)}</strong>;
          }
          return <span key={partIdx}>{part}</span>;
        })}
        {lineIdx < lines.length - 1 && <br />}
      </span>
    );
  });
}

function formatMessageTime(isoString) {
  if (!isoString) return "Vừa xong";
  try {
    const date = new Date(isoString);
    if (Number.isNaN(date.getTime())) return "Vừa xong";
    return date.toLocaleTimeString("vi-VN", {
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "Vừa xong";
  }
}

export default function SupportPopup({ onClose }) {
  const [sessionKey, setSessionKey] = useState(() =>
    supportChatService.getOrCreateSessionKey()
  );
  const [session, setSession] = useState({
    sessionKey,
    status: "ai_handling",
  });
  const [messages, setMessages] = useState([]);
  const [sendError, setSendError] = useState("");
  const [inputText, setInputText] = useState("");
  const [sending, setSending] = useState(false);
  const [escalating, setEscalating] = useState(false);
  const [satisfiedFeedback, setSatisfiedFeedback] = useState(false);
  const messagesEndRef = useRef(null);

  const status = (session?.status || "ai_handling").toLowerCase();
  const isHumanMode =
    status === "waiting_support" || status === "active_support";

  const scrollToBottom = () => {
    if (
      messagesEndRef.current &&
      typeof messagesEndRef.current.scrollIntoView === "function"
    ) {
      messagesEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  };

  useEffect(() => {
    let active = true;
    supportChatService.getSessionMessages(sessionKey).then((state) => {
      if (!active || !state) return;
      setSession(state.session || { sessionKey, status: "ai_handling" });
      setMessages(Array.isArray(state.messages) ? state.messages : []);
      if ((state.session?.status || "").toLowerCase() === "resolved_by_ai") {
        setSatisfiedFeedback(true);
      }
    });

    const unsubscribe = supportChatService.subscribeToSession(
      sessionKey,
      (updatedState) => {
        if (!active || !updatedState) return;
        if (updatedState.session) {
          setSession(updatedState.session);
        }
        if (Array.isArray(updatedState.messages)) {
          setMessages(updatedState.messages);
        }
      }
    );

    return () => {
      active = false;
      unsubscribe?.();
    };
  }, [sessionKey]);

  useEffect(() => {
    scrollToBottom();
  }, [messages.length, status, satisfiedFeedback]);

  const handleSendQuestion = async (textToSend) => {
    const trimmed = (textToSend ?? inputText).trim();
    if (!trimmed || sending) return;

    setInputText("");
    setSendError("");
    setSending(true);

    try {
      if (isHumanMode) {
        const res = await supportChatService.sendSessionMessage(sessionKey, {
          content: trimmed,
        });
        if (res?.session) setSession(res.session);
        if (Array.isArray(res?.messages)) setMessages(res.messages);
      } else {
        setSatisfiedFeedback(false);
        const res = await supportChatService.sendAiChatMessage({
          sessionKey,
          message: trimmed,
        });
        if (res?.session) setSession(res.session);
        if (Array.isArray(res?.messages)) setMessages(res.messages);
      }
    } catch (error) {
      setInputText(trimmed);
      setSendError(error.response?.data?.message || "Chưa nhận được phản hồi. Bạn có thể gửi lại câu hỏi.");
    } finally {
      setSending(false);
    }
  };

  const handleMarkSatisfied = async () => {
    setSatisfiedFeedback(true);
    const res = await supportChatService.markAiSatisfied({
      sessionKey,
      satisfied: true,
    });
    if (res?.session) setSession(res.session);
  };

  const handleEscalateToHuman = async () => {
    if (escalating) return;
    setEscalating(true);
    setSatisfiedFeedback(false);
    try {
      const res = await supportChatService.escalateToHuman({
        sessionKey,
        reason:
          "Ứng viên chưa hài lòng với câu trả lời của AI và yêu cầu gặp Người hỗ trợ trực tiếp",
      });
      if (res?.session) setSession(res.session);
      if (Array.isArray(res?.messages)) setMessages(res.messages);
    } finally {
      setEscalating(false);
    }
  };

  const handleResetSession = () => {
    setSendError("");
    const newKey = supportChatService.resetSessionKey();
    setSessionKey(newKey);
    setSession({ sessionKey: newKey, status: "ai_handling" });
    setMessages([]);
    setSatisfiedFeedback(false);
    setInputText("");
  };

  const hasAiReply = messages.some(
    (m) => (m.senderRole || "").toLowerCase() === "ai"
  );

  return (
    <div className="popup-overlay" onClick={onClose}>
      <div
        className="popup-box support-chat-popup"
        onClick={(e) => e.stopPropagation()}
      >
        {/* HEADER */}
        <div
          className={`popup-header ${
            isHumanMode ? "human-mode" : "ai-mode"
          }`}
        >
          <div className="header-main">
            <div className="title">Trung tâm Hỗ trợ Ứng viên</div>
            <div className="mode-status">
              {isHumanMode
                ? "👩‍💼 Chuyên viên Hỗ trợ TopJob (Ms. Hương Nguyễn • Trực tuyến)"
                : "🤖 Trợ lý AI TopJob (Phản hồi tức thì 24/7)"}
            </div>
          </div>
          <div className="header-actions">
            <button
              type="button"
              className="reset-session-btn"
              onClick={handleResetSession}
              disabled={sending}
              title="Làm mới phiên / Quay lại hỏi AI"
            >
              <FiRefreshCw />
              <span>Làm mới phiên / Quay lại hỏi AI</span>
            </button>
            <button
              type="button"
              className="close-btn"
              onClick={onClose}
              aria-label="Đóng cửa sổ hỗ trợ"
            >
              <FiX />
            </button>
          </div>
        </div>

        {/* PROFILE / AGENT BANNER */}
        <div className="popup-profile">
          <div className="avatar-wrap">
            <img
              src="/img/support.png"
              alt="Support"
              onError={(e) => {
                e.currentTarget.style.display = "none";
              }}
            />
            <span className="online-dot" />
          </div>
          <div className="profile-info">
            {isHumanMode ? (
              <>
                <h3>Ms. Hương Nguyễn • Chuyên viên Hỗ trợ</h3>
                <p>
                  {status === "active_support"
                    ? "Đang trò chuyện trực tiếp cùng bạn (Realtime)"
                    : "Đã tiếp nhận yêu cầu • Bạn có thể nhắn tin trực tiếp bên dưới"}
                </p>
              </>
            ) : (
              <>
                <h3>Hệ thống Hỗ trợ Hybrid (AI & Chuyên viên)</h3>
                <p>
                  Bước 1: AI giải đáp tức thì • Bước 2: Chuyển gặp Ms. Hương
                  Nguyễn nếu cần
                </p>
              </>
            )}
          </div>
        </div>

        {/* QUICK PROMPTS */}
        <div className="quick-prompts-bar">
          <div className="quick-prompts-label">Chủ đề chọn nhanh:</div>
          <div className="quick-prompts-list">
            {QUICK_PROMPTS.map((item) => {
              const IconComp = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  className="quick-prompt-chip"
                  disabled={sending}
                  onClick={() => handleSendQuestion(item.label)}
                >
                  <IconComp className="chip-icon" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* CHAT MESSAGES AREA */}
        <div className="support-chat-body">
          {/* Welcome message mặc định */}
          <div className="chat-msg-row msg-ai">
            <div className="msg-avatar">🤖</div>
            <div className="msg-bubble-wrap">
              <div className="msg-sender-name">Trợ lý AI TopJob</div>
              <div className="msg-bubble">
                Xin chào! Mình là <strong>Trợ lý AI TopJob</strong>. Bạn hãy
                chọn một chủ đề phía trên hoặc nhập câu hỏi bên dưới để mình giải
                đáp ngay lập tức nhé!
              </div>
            </div>
          </div>

          {messages.map((msg, idx) => {
            const role = (msg.senderRole || "ai").toLowerCase();
            const isUser = role === "user" || role === "employer";
            const isSupport = role === "support";
            const isLastAiMessage =
              role === "ai" &&
              idx ===
                messages.map((m) => (m.senderRole || "").toLowerCase()).lastIndexOf("ai");

            return (
              <div key={msg.messageId || idx} className="chat-message-group">
                <div
                  className={`chat-msg-row ${
                    isUser
                      ? "msg-user"
                      : isSupport
                      ? "msg-support"
                      : "msg-ai"
                  }`}
                >
                  {!isUser && (
                    <div className="msg-avatar">
                      {isSupport ? "👩‍💼" : "🤖"}
                    </div>
                  )}
                  <div className="msg-bubble-wrap">
                    <div className="msg-sender-name">
                      {isUser
                        ? "Bạn"
                        : isSupport
                        ? msg.senderName ||
                          "Ms. Hương Nguyễn (Chuyên viên Hỗ trợ)"
                        : "Trợ lý AI TopJob"}
                      <span className="msg-time">
                        {formatMessageTime(msg.createdAt)}
                      </span>
                    </div>
                    <div className="msg-bubble">
                      {renderFormattedText(msg.content)}
                    </div>
                  </div>
                </div>

                {/* BƯỚC 2: KHUNG HỎI ĐỘ HÀI LÒNG NGAY BÊN DƯỚI CÂU TRẢ LỜI CỦA AI */}
                {isLastAiMessage && !isHumanMode && hasAiReply && (
                  <div className="ai-satisfaction-box">
                    <div className="satisfaction-question">
                      Bạn có hài lòng với câu trả lời của AI không?
                    </div>

                    {satisfiedFeedback ? (
                      <div className="satisfaction-thanks">
                        <FiCheckCircle /> Cảm ơn bạn! Rất vui vì câu trả lời của
                        AI đã hữu ích. Nếu vẫn cần gặp Chuyên viên, bạn có thể
                        bấm nút bên dưới bất cứ lúc nào.
                      </div>
                    ) : null}

                    <div className="satisfaction-actions">
                      <button
                        type="button"
                        className={`btn-satisfied ${
                          satisfiedFeedback ? "active" : ""
                        }`}
                        onClick={handleMarkSatisfied}
                      >
                        <FiThumbsUp /> 👍 Hài lòng
                      </button>

                      <button
                        type="button"
                        className="btn-escalate-human"
                        disabled={escalating}
                        onClick={handleEscalateToHuman}
                      >
                        <FiThumbsDown />{" "}
                        {escalating
                          ? "Đang kết nối Người hỗ trợ..."
                          : "👎 Chưa hài lòng — Gặp Người hỗ trợ trực tiếp"}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}

          {sending && (
            <div className="chat-msg-row msg-ai">
              <div className="msg-avatar">{isHumanMode ? "👩‍💼" : "🤖"}</div>
              <div className="msg-bubble-wrap">
                <div className="msg-bubble typing-indicator">
                  {isHumanMode
                    ? "Đang gửi tin nhắn tới Chuyên viên Hỗ trợ..."
                    : "Trợ lý AI TopJob đang soạn câu trả lời..."}
                </div>
              </div>
            </div>
          )}

          {status === "resolved" && (
            <div className="session-resolved-banner">
              ✅ Phiên hỗ trợ đã được Chuyên viên đánh dấu hoàn tất. Bạn có thể
              tiếp tục nhắn tin hoặc bấm{" "}
              <button type="button" onClick={handleResetSession} disabled={sending}>
                Làm mới phiên / Quay lại hỏi AI
              </button>
              .
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* DIRECT ESCALATE SHORTCUT WHEN NO AI MESSAGE YET */}
        {!isHumanMode && !hasAiReply && (
          <div className="direct-human-bar">
            <span>Cần gặp trực tiếp nhân viên CSKH?</span>
            <button
              type="button"
              className="direct-human-link"
              onClick={handleEscalateToHuman}
              disabled={escalating}
            >
              <FiHeadphones /> Kết nối Chuyên viên Hỗ trợ ngay
            </button>
          </div>
        )}

        {sendError && <p role="alert" className="support-send-error">{sendError}</p>}
        <form
          className="support-chat-input-bar"
          onSubmit={(e) => {
            e.preventDefault();
            handleSendQuestion(inputText);
          }}
        >
          <input
            type="text"
            value={inputText}
            maxLength={isHumanMode ? undefined : 4000}
            onChange={(e) => setInputText(e.target.value)}
            placeholder={
              isHumanMode
                ? "Nhập tin nhắn trao đổi trực tiếp với Chuyên viên Hỗ trợ..."
                : "Nhập câu hỏi cho Trợ lý AI TopJob..."
            }
            disabled={sending}
          />
          <button
            type="submit"
            className="send-msg-btn"
            disabled={sending || !inputText.trim()}
          >
            <FiSend />
            <span>Gửi</span>
          </button>
        </form>
      </div>
    </div>
  );
}
