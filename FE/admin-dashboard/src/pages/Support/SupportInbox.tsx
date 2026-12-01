import React, { useEffect, useMemo, useRef, useState } from "react";
import PageBreadcrumb from "../../components/common/PageBreadCrumb";
import PageMeta from "../../components/common/PageMeta";
import { useAuth } from "../../context/AuthContext";
import supportRealtimeService, {
  isFirebaseConfigured,
  SeekerFeedbackItem,
  SupportMessageItem,
  SupportSessionItem,
} from "../../services/supportRealtimeService";

type MainTab = "live_chat" | "feedbacks";
type SessionFilter = "all" | "waiting_support" | "active_support" | "ai_handling" | "resolved";
type RoleFilter = "all" | "JobSeeker" | "Employer";

const QUICK_REPLIES_FOR_SUPPORT = [
  "Xin chào! Mình là Chuyên viên Hỗ trợ TopJob. Mình đã xem lịch sử trao đổi với AI và sẵn sàng hỗ trợ bạn ngay ạ.",
  "Mình đã kiểm tra và phê duyệt hồ sơ Nhà tuyển dụng của quý công ty. Bạn vui lòng tải lại trang để đăng tin nhé!",
  "Về 4 gói dịch vụ (Standard 0đ, Plus 500k, Pro 1.125M, Ultra 2.25M), mình đã kích hoạt/kiểm tra quyền lợi trên tài khoản của bạn.",
  "Bài tuyển dụng của quý công ty đã được kiểm tra lại và khôi phục hiển thị công khai trên hệ thống TopJob.",
  "Cảm ơn bạn đã liên hệ TopJob! Nếu cần hỗ trợ thêm bất kỳ vấn đề nào, bạn cứ nhắn tại đây nhé.",
];

const QUICK_FEEDBACK_REPLIES = [
  "Cảm ơn bạn đã gửi góp ý quý báu cho TopJob! Đội ngũ phát triển sản phẩm đã ghi nhận và cập nhật cải tiến tính năng này.",
  "Chào bạn, bộ phận Hỗ trợ & Vận hành TopJob rất trân trọng phản hồi của bạn. Chúng tôi đã tối ưu lại trải nghiệm theo đề xuất của bạn!",
  "Cảm ơn bạn đã đồng hành cùng TopJob. Ý kiến đóng góp của bạn về công cụ CV & tìm kiếm việc làm đã được chuyển tới đội ngũ kỹ thuật xử lý.",
];

const FEEDBACK_TOPICS = [
  "Tất cả",
  "Công cụ tạo CV",
  "Công cụ tìm kiếm",
  "Tính năng/Giao diện trang web",
  "Thông báo việc làm",
  "Thông tin công ty",
  "Khác",
];

const SATISFACTION_META: Record<
  number,
  { label: string; emoji: string; badgeClass: string; stars: string }
> = {
  1: {
    label: "Rất tệ (1 sao)",
    emoji: "😞",
    badgeClass: "bg-rose-100 text-rose-800 border-rose-200",
    stars: "★☆☆☆☆",
  },
  2: {
    label: "Tệ (2 sao)",
    emoji: "😕",
    badgeClass: "bg-orange-100 text-orange-800 border-orange-200",
    stars: "★★☆☆☆",
  },
  3: {
    label: "Bình thường (3 sao)",
    emoji: "😊",
    badgeClass: "bg-amber-100 text-amber-800 border-amber-200",
    stars: "★★★☆☆",
  },
  4: {
    label: "Tốt (4 sao)",
    emoji: "😄",
    badgeClass: "bg-teal-100 text-teal-800 border-teal-200",
    stars: "★★★★☆",
  },
  5: {
    label: "Tuyệt vời (5 sao)",
    emoji: "😍",
    badgeClass: "bg-emerald-100 text-emerald-800 border-emerald-200",
    stars: "★★★★★",
  },
};

const getSessionStatusBadge = (status: string) => {
  switch (status) {
    case "waiting_support":
      return {
        label: "⏳ Chờ Người hỗ trợ",
        className: "bg-amber-100 text-amber-900 border border-amber-300 animate-pulse",
      };
    case "active_support":
      return {
        label: "💬 Đang hỗ trợ",
        className: "bg-blue-100 text-blue-800 border border-blue-200",
      };
    case "ai_handling":
      return {
        label: "🤖 AI đang xử lý",
        className: "bg-purple-100 text-purple-800 border border-purple-200",
      };
    case "resolved_by_ai":
      return {
        label: "✅ AI đã giải quyết",
        className: "bg-emerald-100 text-emerald-800 border border-emerald-200",
      };
    case "resolved":
      return {
        label: "✅ Đã giải quyết",
        className: "bg-emerald-100 text-emerald-800 border border-emerald-200",
      };
    default:
      return {
        label: status || "Đang mở",
        className: "bg-gray-100 text-gray-700 border border-gray-200",
      };
  }
};

const getRoleBadge = (userRole: string) => {
  const normalized = (userRole || "").toLowerCase();
  if (normalized === "employer") {
    return {
      label: "🏢 Nhà tuyển dụng",
      className: "bg-indigo-100 text-indigo-800 border border-indigo-200",
    };
  }
  if (normalized === "jobseeker") {
    return {
      label: "👨‍🎓 Ứng viên",
      className: "bg-teal-100 text-teal-800 border border-teal-200",
    };
  }
  return {
    label: "👤 Khách vãng lai",
    className: "bg-gray-100 text-gray-700 border border-gray-200",
  };
};

const SupportInbox: React.FC = () => {
  const { user } = useAuth();
  const supportDisplayName = user?.fullName || "Chuyên viên Hỗ trợ TopJob";

  const [activeTab, setActiveTab] = useState<MainTab>("live_chat");
  const [bannerAlert, setBannerAlert] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  // =============================================
  // Tab 1 State: Live Chat & AI Escalation
  // =============================================
  const [sessions, setSessions] = useState<SupportSessionItem[]>([]);
  const [loadingSessions, setLoadingSessions] = useState<boolean>(true);
  const [statusFilter, setStatusFilter] = useState<SessionFilter>("all");
  const [roleFilter, setRoleFilter] = useState<RoleFilter>("all");
  const [sessionSearch, setSessionSearch] = useState<string>("");

  const [selectedSessionKey, setSelectedSessionKey] = useState<string>("");
  const [messages, setMessages] = useState<SupportMessageItem[]>([]);
  const [loadingMessages, setLoadingMessages] = useState<boolean>(false);
  const [replyInput, setReplyInput] = useState<string>("");
  const [sendingMessage, setSendingMessage] = useState<boolean>(false);
  const [resolvingSession, setResolvingSession] = useState<boolean>(false);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  // =============================================
  // Tab 2 State: Seeker Feedbacks Management
  // =============================================
  const [feedbacks, setFeedbacks] = useState<SeekerFeedbackItem[]>([]);
  const [feedbackLoadError, setFeedbackLoadError] = useState(false);
  const [loadingFeedbacks, setLoadingFeedbacks] = useState<boolean>(true);
  const [ratingFilter, setRatingFilter] = useState<number | "all">("all");
  const [topicFilter, setTopicFilter] = useState<string>("Tất cả");
  const [feedbackSearch, setFeedbackSearch] = useState<string>("");

  const [replyingFeedback, setReplyingFeedback] = useState<SeekerFeedbackItem | null>(null);
  const [feedbackReplyText, setFeedbackReplyText] = useState<string>("");
  const [submittingFeedbackReply, setSubmittingFeedbackReply] = useState<boolean>(false);

  // Fetch all sessions so we can compute accurate badge counts across statuses
  const fetchSessionsList = async (silent = false) => {
    if (!silent) setLoadingSessions(true);
    try {
      const res = await supportRealtimeService.getAdminSessions("all");
      const list = Array.isArray(res.data) ? res.data : [];
      setSessions(list);

      if (!selectedSessionKey && list.length > 0) {
        const urgent =
          list.find((s) => s.status === "waiting_support") ||
          list.find((s) => s.status === "active_support") ||
          list[0];
        if (urgent) {
          setSelectedSessionKey(urgent.sessionKey);
        }
      }
    } catch {
      // handled in service fallback
    } finally {
      if (!silent) setLoadingSessions(false);
    }
  };

  const fetchFeedbacksList = async () => {
    setLoadingFeedbacks(true);
    setFeedbackLoadError(false);
    try {
      const res = await supportRealtimeService.getFeedbacks();
      setFeedbacks(Array.isArray(res.data) ? res.data : []);
    } catch {
      setFeedbackLoadError(true);
    } finally {
      setLoadingFeedbacks(false);
    }
  };

  useEffect(() => {
    void fetchSessionsList();
    void fetchFeedbacksList();

    // Poll sessions list every 3s + listen to BroadcastChannel for instant updates
    const interval = setInterval(() => {
      void fetchSessionsList(true);
    }, 3000);

    let bc: BroadcastChannel | null = null;
    const onBroadcast = () => {
      void fetchSessionsList(true);
    };
    if (typeof window !== "undefined" && typeof BroadcastChannel !== "undefined") {
      try {
        bc = new BroadcastChannel("topjob_support_realtime");
        bc.addEventListener("message", onBroadcast);
      } catch {
        bc = null;
      }
    }

    return () => {
      clearInterval(interval);
      if (bc) {
        try {
          bc.removeEventListener("message", onBroadcast);
          bc.close();
        } catch {
          // ignore
        }
      }
    };
  }, []);

  // Subscribe to realtime messages of the currently selected session
  useEffect(() => {
    if (!selectedSessionKey) {
      setMessages([]);
      return;
    }

    setLoadingMessages(true);
    const unsubscribe = supportRealtimeService.subscribeToSession(
      selectedSessionKey,
      ({ session, messages: latestMessages }) => {
        setMessages(latestMessages);
        setLoadingMessages(false);
        if (session) {
          setSessions((prev) =>
            prev.map((item) =>
              item.sessionKey === session.sessionKey ? { ...item, ...session } : item
            )
          );
        }
      }
    );

    return () => {
      unsubscribe();
    };
  }, [selectedSessionKey]);

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length, selectedSessionKey]);

  const sessionCounts = useMemo(() => {
    let waiting = 0;
    let active = 0;
    let aiHandling = 0;
    let resolved = 0;

    sessions.forEach((s) => {
      if (s.status === "waiting_support") waiting++;
      else if (s.status === "active_support") active++;
      else if (s.status === "ai_handling") aiHandling++;
      else if (s.status === "resolved" || s.status === "resolved_by_ai") resolved++;
    });

    return {
      total: sessions.length,
      waiting,
      active,
      aiHandling,
      resolved,
    };
  }, [sessions]);

  const filteredSessions = useMemo(() => {
    const kw = sessionSearch.trim().toLowerCase();
    return sessions.filter((s) => {
      if (statusFilter !== "all") {
        if (statusFilter === "resolved") {
          if (s.status !== "resolved" && s.status !== "resolved_by_ai") return false;
        } else if (s.status !== statusFilter) {
          return false;
        }
      }

      if (roleFilter !== "all") {
        if ((s.userRole || "").toLowerCase() !== roleFilter.toLowerCase()) return false;
      }

      if (!kw) return true;
      return (
        (s.userName || "").toLowerCase().includes(kw) ||
        (s.userEmail || "").toLowerCase().includes(kw) ||
        (s.lastMessage || "").toLowerCase().includes(kw) ||
        (s.sessionKey || "").toLowerCase().includes(kw)
      );
    });
  }, [sessions, statusFilter, roleFilter, sessionSearch]);

  const selectedSession = useMemo(() => {
    return sessions.find((s) => s.sessionKey === selectedSessionKey) || null;
  }, [sessions, selectedSessionKey]);

  const handleSendSupportMessage = async (e?: React.FormEvent, presetText?: string) => {
    if (e) e.preventDefault();
    if (!selectedSessionKey) return;

    const textToSend = (presetText ?? replyInput).trim();
    if (!textToSend) return;

    setSendingMessage(true);
    if (!presetText) setReplyInput("");

    try {
      const res = await supportRealtimeService.sendSessionMessage(selectedSessionKey, {
        senderRole: "support",
        senderName: supportDisplayName,
        content: textToSend,
      });

      if (res.message) {
        setMessages((prev) => {
          const exists = prev.some((m) => String(m.messageId) === String(res.message.messageId));
          return exists ? prev : [...prev, res.message];
        });
      }

      setSessions((prev) =>
        prev.map((item) =>
          item.sessionKey === selectedSessionKey
            ? {
                ...item,
                status: "active_support",
                lastMessage: textToSend,
                lastSenderRole: "support",
                updatedAt: new Date().toISOString(),
              }
            : item
        )
      );
    } catch {
      setBannerAlert({
        type: "error",
        message: "Không thể gửi tin nhắn lúc này. Vui lòng thử lại.",
      });
    } finally {
      setSendingMessage(false);
    }
  };

  const handleResolveCurrentSession = async () => {
    if (!selectedSessionKey) return;
    setResolvingSession(true);
    try {
      await supportRealtimeService.resolveSession(selectedSessionKey);
      setSessions((prev) =>
        prev.map((item) =>
          item.sessionKey === selectedSessionKey
            ? { ...item, status: "resolved", updatedAt: new Date().toISOString() }
            : item
        )
      );
      setBannerAlert({
        type: "success",
        message: "Đã đánh dấu hoàn tất phiên hỗ trợ thành công!",
      });
    } catch {
      setBannerAlert({
        type: "error",
        message: "Không thể cập nhật trạng thái phiên hỗ trợ.",
      });
    } finally {
      setResolvingSession(false);
    }
  };

  // Filtered Feedbacks
  const filteredFeedbacks = useMemo(() => {
    const kw = feedbackSearch.trim().toLowerCase();
    return feedbacks.filter((fb) => {
      if (ratingFilter !== "all" && Number(fb.rating) !== ratingFilter) {
        return false;
      }
      if (
        topicFilter !== "Tất cả" &&
        (fb.topic || "").toLowerCase() !== topicFilter.toLowerCase()
      ) {
        return false;
      }
      if (!kw) return true;
      return (
        (fb.userName || "").toLowerCase().includes(kw) ||
        (fb.userEmail || "").toLowerCase().includes(kw) ||
        (fb.comment || "").toLowerCase().includes(kw) ||
        (fb.topic || "").toLowerCase().includes(kw)
      );
    });
  }, [feedbacks, ratingFilter, topicFilter, feedbackSearch]);

  const feedbackStats = useMemo(() => {
    const total = feedbacks.length;
    const avg =
      total > 0
        ? (
            feedbacks.reduce((sum, item) => sum + (Number(item.rating) || 4), 0) / total
          ).toFixed(1)
        : "0.0";
    const positive = feedbacks.filter((f) => (Number(f.rating) || 0) >= 4).length;
    const needsAttention = feedbacks.filter((f) => (Number(f.rating) || 0) <= 2).length;
    return { total, avg, positive, needsAttention };
  }, [feedbacks]);

  const openFeedbackReplyModal = (fb: SeekerFeedbackItem) => {
    setReplyingFeedback(fb);
    setFeedbackReplyText(fb.replyContent || QUICK_FEEDBACK_REPLIES[0]);
  };

  const handleConfirmFeedbackReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!replyingFeedback) return;
    const trimmed = feedbackReplyText.trim();
    if (!trimmed) return;

    setSubmittingFeedbackReply(true);
    try {
      const res = await supportRealtimeService.replyFeedback(
        replyingFeedback.feedbackId,
        trimmed
      );
      setFeedbacks((prev) =>
        prev.map((item) =>
          item.feedbackId === replyingFeedback.feedbackId
            ? { ...item, replied: true, replyContent: trimmed }
            : item
        )
      );
      setBannerAlert({
        type: "success",
        message:
          res.message ||
          `Đã gửi thông báo phản hồi trực tiếp tới ứng viên "${replyingFeedback.userName}".`,
      });
      setReplyingFeedback(null);
      setFeedbackReplyText("");
    } catch (err: any) {
      setBannerAlert({
        type: "error",
        message:
          err?.response?.data?.message ||
          "Không thể gửi phản hồi góp ý. Vui lòng kiểm tra kết nối.",
      });
    } finally {
      setSubmittingFeedbackReply(false);
    }
  };

  return (
    <div>
      <PageMeta
        title="Trung tâm Hỗ trợ & Góp ý | TopJob Vận hành & CSKH"
        description="Hộp thư Chat Hỗ trợ Trực tuyến (AI Escalation & Live Chat) và Quản lý Góp ý Sản phẩm"
      />
      <PageBreadcrumb pageTitle="Trung tâm Hỗ trợ & Góp ý (AI & Chuyên viên)" />

      {/* Header Banner */}
      <div className="mb-6 rounded-2xl border border-teal-200 bg-gradient-to-r from-teal-50 via-white to-emerald-50 p-5 shadow-sm">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600 px-3 py-1 text-xs font-bold text-white">
                <span className="h-2 w-2 rounded-full bg-white animate-ping" />
                Realtime Hybrid Support (AI + Chuyên viên)
              </span>
              <span className="inline-flex items-center rounded-full border border-teal-300 bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-800">
                {isFirebaseConfigured()
                  ? "🔥 Firebase Firestore + Backend Sync Active"
                  : "⚡ Realtime BroadcastChannel + Backend Sync (2.5s)"}
              </span>
            </div>
            <h2 className="mt-2 text-lg font-bold text-gray-900">
              Trung tâm Điều phối Hỗ trợ Trực tuyến & Chăm sóc Khách hàng TopJob
            </h2>
            <p className="mt-1 text-sm text-gray-600">
              Tiếp nhận các phiên chat chuyển tiếp khi Ứng viên hoặc Nhà tuyển dụng chưa hài lòng với câu trả lời của{" "}
              <strong>Trợ lý AI TopJob</strong>, đồng thời phản hồi trực tiếp các góp ý cải tiến sản phẩm.
            </p>
          </div>

          {/* 2 Main Tabs Switcher */}
          <div className="flex shrink-0 flex-wrap gap-2 rounded-xl bg-gray-100 p-1.5">
            <button
              type="button"
              onClick={() => setActiveTab("live_chat")}
              className={`flex items-center gap-2 rounded-lg px-4 py-2.5 text-xs font-bold transition ${
                activeTab === "live_chat"
                  ? "bg-emerald-600 text-white shadow-sm"
                  : "text-gray-700 hover:bg-white/70"
              }`}
            >
              <span>💬 Hộp thư Chat Hỗ trợ</span>
              {sessionCounts.waiting > 0 && (
                <span className="rounded-full bg-rose-500 px-2 py-0.5 text-[11px] font-extrabold text-white">
                  {sessionCounts.waiting} chờ
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("feedbacks")}
              className={`flex items-center gap-2 rounded-lg px-4 py-2.5 text-xs font-bold transition ${
                activeTab === "feedbacks"
                  ? "bg-emerald-600 text-white shadow-sm"
                  : "text-gray-700 hover:bg-white/70"
              }`}
            >
              <span>⭐ Quản lý Góp ý Sản phẩm</span>
              <span
                className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                  activeTab === "feedbacks"
                    ? "bg-emerald-800 text-white"
                    : "bg-gray-200 text-gray-700"
                }`}
              >
                {feedbacks.length}
              </span>
            </button>
          </div>
        </div>
      </div>

      {bannerAlert && (
        <div
          className={`mb-5 flex items-center justify-between rounded-xl border px-4 py-3 text-sm font-medium ${
            bannerAlert.type === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-rose-200 bg-rose-50 text-rose-800"
          }`}
        >
          <span>{bannerAlert.message}</span>
          <button
            type="button"
            onClick={() => setBannerAlert(null)}
            className="ml-4 text-xs font-bold underline"
          >
            Đóng
          </button>
        </div>
      )}

      {/* ================================================================= */}
      {/* TAB 1: HỘP THƯ CHAT HỖ TRỢ TRỰC TUYẾN (AI ESCALATION & LIVE CHAT) */}
      {/* ================================================================= */}
      {activeTab === "live_chat" && (
        <div>
          {/* Quick Status Filter Bar */}
          <div className="mb-5 flex flex-col gap-3 rounded-2xl border border-gray-200 bg-white p-4 shadow-sm lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap gap-2">
              {[
                { key: "all", label: `Tất cả (${sessionCounts.total})` },
                {
                  key: "waiting_support",
                  label: `⏳ Chờ Người hỗ trợ (${sessionCounts.waiting})`,
                },
                {
                  key: "active_support",
                  label: `💬 Đang hỗ trợ (${sessionCounts.active})`,
                },
                {
                  key: "ai_handling",
                  label: `🤖 AI đang xử lý (${sessionCounts.aiHandling})`,
                },
                {
                  key: "resolved",
                  label: `✅ Đã giải quyết (${sessionCounts.resolved})`,
                },
              ].map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setStatusFilter(tab.key as SessionFilter)}
                  className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                    statusFilter === tab.key
                      ? "bg-emerald-600 text-white shadow-sm"
                      : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <select
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value as RoleFilter)}
                className="rounded-xl border border-gray-300 bg-white px-3 py-2 text-xs font-semibold text-gray-700 focus:border-emerald-500 focus:outline-none"
              >
                <option value="all">Tất cả đối tượng (Ứng viên & NTD)</option>
                <option value="JobSeeker">👨‍🎓 Chỉ Ứng viên (JobSeeker)</option>
                <option value="Employer">🏢 Chỉ Nhà tuyển dụng (Employer)</option>
              </select>

              <input
                type="text"
                value={sessionSearch}
                onChange={(e) => setSessionSearch(e.target.value)}
                placeholder="Tìm tên, email, nội dung chat..."
                className="w-full rounded-xl border border-gray-300 px-3.5 py-2 text-xs focus:border-emerald-500 focus:outline-none sm:w-60"
              />

              <button
                type="button"
                onClick={() => fetchSessionsList(false)}
                className="rounded-xl border border-gray-200 bg-gray-50 px-3 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-100"
              >
                🔄 Làm mới
              </button>
            </div>
          </div>

          {/* 2-Column Split Layout */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            {/* LEFT COLUMN: Sessions List */}
            <div className="flex h-[680px] flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm lg:col-span-4">
              <div className="flex items-center justify-between border-b border-gray-100 bg-gray-50 px-4 py-3.5">
                <h3 className="text-sm font-bold text-gray-900">
                  Danh sách phiên hội thoại ({filteredSessions.length})
                </h3>
                <span className="text-[11px] font-medium text-emerald-700">
                  Tự động đồng bộ
                </span>
              </div>

              <div className="flex-1 divide-y divide-gray-100 overflow-y-auto">
                {loadingSessions ? (
                  <div className="p-8 text-center text-xs text-gray-500">
                    Đang tải danh sách phiên hỗ trợ...
                  </div>
                ) : filteredSessions.length === 0 ? (
                  <div className="p-8 text-center text-xs text-gray-500">
                    Chưa có phiên hỗ trợ nào khớp với bộ lọc hiện tại.
                  </div>
                ) : (
                  filteredSessions.map((session) => {
                    const isSelected = session.sessionKey === selectedSessionKey;
                    const statusBadge = getSessionStatusBadge(session.status);
                    const roleBadge = getRoleBadge(session.userRole);

                    return (
                      <button
                        key={session.sessionKey}
                        type="button"
                        onClick={() => setSelectedSessionKey(session.sessionKey)}
                        className={`w-full p-4 text-left transition ${
                          isSelected
                            ? "bg-emerald-50/90 border-l-4 border-l-emerald-600"
                            : session.status === "waiting_support"
                            ? "bg-amber-50/40 hover:bg-amber-50/70"
                            : "hover:bg-gray-50"
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="font-bold text-gray-900 text-sm truncate">
                            {session.userName || "Khách hàng TopJob"}
                          </div>
                          <span className="shrink-0 text-[11px] text-gray-400">
                            {session.updatedAt
                              ? new Date(session.updatedAt).toLocaleTimeString("vi-VN", {
                                  hour: "2-digit",
                                  minute: "2-digit",
                                })
                              : ""}
                          </span>
                        </div>

                        {session.userEmail && (
                          <div className="mt-0.5 truncate text-xs text-gray-500">
                            {session.userEmail}
                          </div>
                        )}

                        <div className="mt-2 flex flex-wrap items-center gap-1.5">
                          <span
                            className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-bold ${roleBadge.className}`}
                          >
                            {roleBadge.label}
                          </span>
                          <span
                            className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-bold ${statusBadge.className}`}
                          >
                            {statusBadge.label}
                          </span>
                        </div>

                        <p className="mt-2 line-clamp-2 text-xs text-gray-600">
                          {session.lastMessage || "Bấm để xem chi tiết lịch sử chat..."}
                        </p>
                      </button>
                    );
                  })
                )}
              </div>
            </div>

            {/* RIGHT COLUMN: Detailed Chat Window */}
            <div className="flex h-[680px] flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm lg:col-span-8">
              {!selectedSession ? (
                <div className="flex flex-1 flex-col items-center justify-center p-8 text-center">
                  <div className="flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50 text-3xl">
                    💬
                  </div>
                  <h4 className="mt-4 text-base font-bold text-gray-900">
                    Chọn một phiên hội thoại ở cột bên trái
                  </h4>
                  <p className="mt-1 max-w-md text-xs text-gray-500">
                    Xem toàn bộ lịch sử trao đổi giữa Ứng viên / Nhà tuyển dụng với Trợ lý AI TopJob và gửi tin nhắn hỗ trợ trực tiếp theo thời gian thực.
                  </p>
                </div>
              ) : (
                <>
                  {/* Conversation Header */}
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-200 bg-gray-50 px-5 py-3.5">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-base font-bold text-gray-900">
                          {selectedSession.userName || "Khách hàng TopJob"}
                        </h3>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                            getRoleBadge(selectedSession.userRole).className
                          }`}
                        >
                          {getRoleBadge(selectedSession.userRole).label}
                        </span>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                            getSessionStatusBadge(selectedSession.status).className
                          }`}
                        >
                          {getSessionStatusBadge(selectedSession.status).label}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs text-gray-500">
                        {selectedSession.userEmail
                          ? `Email: ${selectedSession.userEmail} • `
                          : ""}
                        Mã phiên: <code className="text-gray-700">{selectedSession.sessionKey}</code>
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      {selectedSession.status !== "resolved" && (
                        <button
                          type="button"
                          onClick={handleResolveCurrentSession}
                          disabled={resolvingSession}
                          className="rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white shadow-sm hover:bg-emerald-700 disabled:opacity-60"
                        >
                          {resolvingSession
                            ? "Đang xử lý..."
                            : "✅ Hoàn tất phiên hỗ trợ"}
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Messages Feed */}
                  <div className="flex-1 space-y-4 overflow-y-auto bg-slate-50/70 p-5">
                    {loadingMessages && messages.length === 0 ? (
                      <div className="py-12 text-center text-xs text-gray-500">
                        Đang tải lịch sử cuộc trò chuyện...
                      </div>
                    ) : messages.length === 0 ? (
                      <div className="py-12 text-center text-xs text-gray-500">
                        Chưa có tin nhắn nào trong phiên này. Bạn có thể gửi lời chào đầu tiên bên dưới!
                      </div>
                    ) : (
                      messages.map((msg) => {
                        const role = (msg.senderRole || "").toLowerCase();
                        const isSupport = role === "support";
                        const isAi = role === "ai";
                        const isCustomer = !isSupport && !isAi;

                        return (
                          <div
                            key={msg.messageId}
                            className={`flex flex-col ${
                              isSupport ? "items-end" : "items-start"
                            }`}
                          >
                            {/* Sender Role Tag */}
                            <div className="mb-1 flex items-center gap-1.5 px-1 text-[11px] font-semibold">
                              {isCustomer && (
                                <span className="text-indigo-700">
                                  {selectedSession.userRole === "Employer"
                                    ? "🏢 Nhà tuyển dụng"
                                    : "👨‍🎓 Ứng viên"}{" "}
                                  ({msg.senderName})
                                </span>
                              )}
                              {isAi && (
                                <span className="text-purple-700">
                                  🤖 Trợ lý AI TopJob
                                </span>
                              )}
                              {isSupport && (
                                <span className="text-emerald-700">
                                  👩‍💼 Người hỗ trợ ({msg.senderName})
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

                            {/* Message Bubble */}
                            <div
                              className={`max-w-[82%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-line shadow-sm ${
                                isSupport
                                  ? "bg-emerald-600 text-white rounded-br-none"
                                  : isAi
                                  ? "border border-purple-200 bg-purple-50/90 text-gray-800 rounded-bl-none"
                                  : "border border-gray-200 bg-white text-gray-900 rounded-bl-none"
                              }`}
                            >
                              {msg.content}
                            </div>
                          </div>
                        );
                      })
                    )}
                    <div ref={messagesEndRef} />
                  </div>

                  {/* Quick Replies Toolbar for Support Agent */}
                  <div className="border-t border-gray-200 bg-gray-50 px-4 py-2.5">
                    <div className="mb-1.5 text-[11px] font-bold uppercase text-gray-500">
                      ⚡ Câu trả lời nhanh cho Chuyên viên Hỗ trợ:
                    </div>
                    <div className="flex gap-2 overflow-x-auto pb-1">
                      {QUICK_REPLIES_FOR_SUPPORT.map((preset, index) => (
                        <button
                          key={index}
                          type="button"
                          onClick={() => setReplyInput(preset)}
                          className="shrink-0 rounded-full border border-teal-200 bg-white px-3 py-1 text-xs font-medium text-teal-800 hover:bg-teal-50 transition"
                        >
                          {preset.length > 52 ? `${preset.slice(0, 52)}...` : preset}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Composer Input */}
                  <form
                    onSubmit={(e) => handleSendSupportMessage(e)}
                    className="flex items-center gap-3 border-t border-gray-200 bg-white p-4"
                  >
                    <input
                      type="text"
                      value={replyInput}
                      onChange={(e) => setReplyInput(e.target.value)}
                      placeholder="Nhập nội dung phản hồi trực tiếp cho Ứng viên / Nhà tuyển dụng..."
                      className="flex-1 rounded-xl border border-gray-300 px-4 py-2.5 text-sm focus:border-emerald-500 focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={sendingMessage || !replyInput.trim()}
                      className="shrink-0 rounded-xl bg-emerald-600 px-5 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-emerald-700 disabled:opacity-50"
                    >
                      {sendingMessage ? "Đang gửi..." : "Gửi phản hồi ➤"}
                    </button>
                  </form>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* TAB 2: QUẢN LÝ GÓP Ý SẢN PHẨM (SEEKER_FEEDBACK)                    */}
      {/* ================================================================= */}
      {activeTab === "feedbacks" && (
        <div>
          {/* Summary Cards */}
          <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm">
              <div className="text-xs font-medium text-gray-500">Tổng số góp ý nhận được</div>
              <div className="mt-1 text-2xl font-bold text-gray-900">{feedbackStats.total}</div>
            </div>
            <div className="rounded-2xl border border-amber-200 bg-amber-50/50 p-4 shadow-sm">
              <div className="text-xs font-medium text-amber-800">Điểm hài lòng trung bình</div>
              <div className="mt-1 text-2xl font-bold text-amber-900">
                {feedbackStats.avg} / 5.0 ★
              </div>
            </div>
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-4 shadow-sm">
              <div className="text-xs font-medium text-emerald-700">
                Đánh giá Tốt & Tuyệt vời (4-5★)
              </div>
              <div className="mt-1 text-2xl font-bold text-emerald-800">
                {feedbackStats.positive}
              </div>
            </div>
            <div className="rounded-2xl border border-rose-200 bg-rose-50/50 p-4 shadow-sm">
              <div className="text-xs font-medium text-rose-700">
                Cần ưu tiên hỗ trợ (1-2★)
              </div>
              <div className="mt-1 text-2xl font-bold text-rose-800">
                {feedbackStats.needsAttention}
              </div>
            </div>
          </div>

          {/* Filter Bar */}
          <div className="mb-5 flex flex-col gap-3 rounded-2xl border border-gray-200 bg-white p-4 shadow-sm lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold text-gray-600">Mức độ hài lòng:</span>
              {[
                { val: "all" as const, label: "Tất cả" },
                { val: 5 as const, label: "😍 5 sao (Tuyệt vời)" },
                { val: 4 as const, label: "😄 4 sao (Tốt)" },
                { val: 3 as const, label: "😊 3 sao (Bình thường)" },
                { val: 2 as const, label: "😕 2 sao (Tệ)" },
                { val: 1 as const, label: "😞 1 sao (Rất tệ)" },
              ].map((item) => (
                <button
                  key={String(item.val)}
                  type="button"
                  onClick={() => setRatingFilter(item.val)}
                  className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                    ratingFilter === item.val
                      ? "bg-emerald-600 text-white shadow-sm"
                      : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <select
                value={topicFilter}
                onChange={(e) => setTopicFilter(e.target.value)}
                className="rounded-xl border border-gray-300 bg-white px-3 py-2 text-xs font-semibold text-gray-700 focus:border-emerald-500 focus:outline-none"
              >
                {FEEDBACK_TOPICS.map((topic) => (
                  <option key={topic} value={topic}>
                    {topic === "Tất cả" ? "Chủ đề: Tất cả" : `Chủ đề: ${topic}`}
                  </option>
                ))}
              </select>

              <input
                type="text"
                value={feedbackSearch}
                onChange={(e) => setFeedbackSearch(e.target.value)}
                placeholder="Tìm ứng viên, nội dung góp ý..."
                className="w-full rounded-xl border border-gray-300 px-3.5 py-2 text-xs focus:border-emerald-500 focus:outline-none sm:w-64"
              />
            </div>
          </div>

          {/* Feedbacks Table */}
          <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
            {loadingFeedbacks ? (
              <div className="p-8 text-center text-sm text-gray-500">
                Đang tải danh sách góp ý sản phẩm...
              </div>
            ) : feedbackLoadError ? (
              <div role="alert" className="p-8 text-center text-sm">Không thể tải góp ý.{" "}
                <button className="underline" onClick={fetchFeedbacksList}>Thử lại</button>
              </div>
            ) : filteredFeedbacks.length === 0 ? (
              <div className="p-8 text-center text-sm text-gray-500">
                Không có góp ý nào khớp với bộ lọc hiện tại.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-gray-200 bg-gray-50 text-xs font-semibold uppercase text-gray-600">
                    <tr>
                      <th className="px-4 py-3.5">Ứng viên góp ý</th>
                      <th className="px-4 py-3.5">Chủ đề</th>
                      <th className="px-4 py-3.5">Mức độ hài lòng</th>
                      <th className="px-4 py-3.5">Nội dung chi tiết</th>
                      <th className="px-4 py-3.5">Thời gian</th>
                      <th className="px-4 py-3.5 text-right">Hành động</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {filteredFeedbacks.map((fb) => {
                      const ratingNum = Math.min(5, Math.max(1, Number(fb.rating) || 4));
                      const meta = SATISFACTION_META[ratingNum] || SATISFACTION_META[4];

                      return (
                        <tr key={fb.feedbackId} className="hover:bg-gray-50/80">
                          <td className="px-4 py-3.5">
                            <div className="font-semibold text-gray-900">{fb.userName}</div>
                            {fb.userEmail && (
                              <div className="text-xs text-gray-500">{fb.userEmail}</div>
                            )}
                          </td>
                          <td className="px-4 py-3.5">
                            <span className="inline-flex items-center rounded-lg bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-800">
                              {fb.topic}
                            </span>
                          </td>
                          <td className="px-4 py-3.5">
                            <span
                              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-bold ${meta.badgeClass}`}
                            >
                              <span>{meta.emoji}</span>
                              <span>{meta.label}</span>
                            </span>
                          </td>
                          <td className="max-w-md px-4 py-3.5">
                            <p className="text-sm text-gray-800">{fb.comment}</p>
                            {fb.replyContent && (
                              <div className="mt-1.5 rounded-lg border border-emerald-200 bg-emerald-50/70 px-2.5 py-1.5 text-xs text-emerald-900">
                                <strong>Đã phản hồi:</strong> {fb.replyContent}
                              </div>
                            )}
                          </td>
                          <td className="px-4 py-3.5 text-xs text-gray-500">
                            {fb.createdAt
                              ? new Date(fb.createdAt).toLocaleString("vi-VN")
                              : "Mới đây"}
                          </td>
                          <td className="px-4 py-3.5 text-right">
                            <button
                              type="button"
                              onClick={() => openFeedbackReplyModal(fb)}
                              className={`rounded-xl px-3.5 py-2 text-xs font-bold shadow-sm transition ${
                                fb.replied
                                  ? "border border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
                                  : "bg-emerald-600 text-white hover:bg-emerald-700"
                              }`}
                            >
                              {fb.replied ? "✓ Gửi lại phản hồi" : "🔔 Phản hồi ứng viên"}
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Modal Phản hồi góp ý ứng viên */}
      {replyingFeedback && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <form
            onSubmit={handleConfirmFeedbackReply}
            className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl"
          >
            <div className="flex items-start justify-between border-b border-gray-100 pb-3">
              <div>
                <h3 className="text-lg font-bold text-gray-900">
                  Phản hồi góp ý tới Ứng viên
                </h3>
                <p className="mt-0.5 text-xs text-gray-500">
                  Thông báo sẽ được gửi trực tiếp tới chuông thông báo của{" "}
                  <strong className="text-gray-800">{replyingFeedback.userName}</strong>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setReplyingFeedback(null)}
                className="rounded-lg p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
              >
                ✕
              </button>
            </div>

            <div className="mt-4 rounded-xl bg-gray-50 p-3.5 text-xs text-gray-700">
              <div className="font-bold text-gray-900">
                Chủ đề: {replyingFeedback.topic}
              </div>
              <p className="mt-1 italic text-gray-600">"{replyingFeedback.comment}"</p>
            </div>

            <div className="mt-4">
              <label className="mb-1.5 block text-xs font-semibold uppercase text-gray-500">
                Chọn nhanh mẫu phản hồi
              </label>
              <div className="flex flex-col gap-1.5">
                {QUICK_FEEDBACK_REPLIES.map((preset, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setFeedbackReplyText(preset)}
                    className={`rounded-xl border px-3 py-2 text-left text-xs transition ${
                      feedbackReplyText === preset
                        ? "border-emerald-500 bg-emerald-50 font-medium text-emerald-900"
                        : "border-gray-200 bg-gray-50 text-gray-700 hover:bg-gray-100"
                    }`}
                  >
                    {preset}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-4">
              <label className="mb-1.5 block text-xs font-semibold uppercase text-gray-500">
                Nội dung phản hồi gửi ứng viên
              </label>
              <textarea
                rows={4}
                value={feedbackReplyText}
                onChange={(e) => setFeedbackReplyText(e.target.value)}
                placeholder="Nhập nội dung cảm ơn và phản hồi giải pháp cho ứng viên..."
                className="w-full rounded-xl border border-gray-300 p-3 text-sm focus:border-emerald-500 focus:outline-none"
                required
              />
            </div>

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setReplyingFeedback(null)}
                disabled={submittingFeedbackReply}
                className="rounded-xl border border-gray-300 bg-white px-4 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={submittingFeedbackReply}
                className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
              >
                {submittingFeedbackReply
                  ? "Đang gửi thông báo..."
                  : "🔔 Gửi thông báo cho Ứng viên"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export default SupportInbox;
