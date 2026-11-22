import { useEffect, useRef, useState } from "react";
import { LuSend, LuX } from "react-icons/lu";
import type { ApplicationItem } from "../../services/applicationService";
import messagingService from "../../services/messagingService";

interface MessageItem {
  message_id: number;
  sender_id: number;
  content: string;
  created_at: string;
}

export default function ApplicationChatDialog({ application, userId, onClose }: {
  application: ApplicationItem;
  userId: number;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [messages, setMessages] = useState<MessageItem[]>([]);
  const [draft, setDraft] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const receiverId = application.seeker_user_id;

  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => element?.close();
  }, []);

  useEffect(() => {
    if (!receiverId) return;
    let cancelled = false;
    messagingService.getMessages(userId, receiverId).then(({ data }) => {
      if (!data.success) throw new Error("Could not load messages");
      if (!cancelled) setMessages(data.data);
    }).catch(() => {
      if (!cancelled) setError("Không thể tải cuộc trò chuyện.");
    }).finally(() => {
      if (!cancelled) setLoading(false);
    });
    return () => { cancelled = true; };
  }, [receiverId, userId]);

  const send = async (event: React.FormEvent) => {
    event.preventDefault();
    const content = draft.trim();
    if (!content || !receiverId || loading || sending) return;
    setSending(true);
    setError("");
    try {
      const { data } = await messagingService.sendMessage({
        sender_id: userId,
        receiver_id: receiverId,
        application_id: application.application_id,
        content,
      });
      if (!data.success) throw new Error("Could not send message");
      setMessages((current) => [...current, {
        message_id: data.message_id, sender_id: userId, content, created_at: new Date().toISOString(),
      }]);
      setDraft("");
    } catch {
      setError("Không thể gửi tin nhắn. Vui lòng thử lại.");
    } finally {
      setSending(false);
    }
  };

  return (
    <dialog ref={dialog} aria-labelledby="application-chat-title" onCancel={onClose}
      className="m-auto max-h-[85dvh] w-[calc(100%-2rem)] max-w-xl overflow-hidden rounded-2xl bg-white p-0 text-gray-900 shadow-xl backdrop:bg-gray-950/55 dark:bg-gray-900 dark:text-white">
      <div className="flex max-h-[85dvh] flex-col">
        <header className="flex items-start justify-between gap-4 border-b border-gray-200 p-4 sm:p-5 dark:border-gray-800">
          <div className="min-w-0">
            <h2 id="application-chat-title" className="break-words text-lg font-semibold">{application.full_name || "Ứng viên"}</h2>
            <p className="break-words text-sm text-gray-500 dark:text-gray-400">{application.job_title}</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Đóng cuộc trò chuyện" className="rounded-lg p-2 text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800">
            <LuX className="size-5" aria-hidden="true" />
          </button>
        </header>
        <div className="min-h-40 flex-1 space-y-3 overflow-y-auto p-4 sm:p-5" role="log" aria-label="Nội dung cuộc trò chuyện">
          {loading && <p className="text-center text-sm text-gray-500 dark:text-gray-400">Đang tải tin nhắn…</p>}
          {!loading && !error && messages.length === 0 && <p className="text-center text-sm text-gray-500 dark:text-gray-400">Chưa có tin nhắn nào.</p>}
          {messages.map((message) => (
            <div key={message.message_id} className={`flex ${message.sender_id === userId ? "justify-end" : "justify-start"}`}>
              <div className={`max-w-[85%] rounded-xl px-3 py-2 ${message.sender_id === userId ? "bg-blue-700 text-white" : "bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-100"}`}>
                <p className="whitespace-pre-wrap break-words text-sm">{message.content}</p>
                <time dateTime={message.created_at} className="mt-1 block text-xs opacity-80">
                  {new Date(message.created_at).toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" })}
                </time>
              </div>
            </div>
          ))}
        </div>
        <form onSubmit={send} className="border-t border-gray-200 p-4 sm:p-5 dark:border-gray-800">
          {error && <p role="alert" className="mb-2 text-sm text-red-700 dark:text-red-300">{error}</p>}
          <div className="flex gap-2">
            <input type="text" maxLength={5000} aria-label="Nội dung tin nhắn" placeholder="Nhập tin nhắn…" value={draft} disabled={sending} onChange={(event) => setDraft(event.target.value)}
              className="min-w-0 flex-1 rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm dark:border-gray-700 dark:bg-gray-800" />
            <button type="submit" disabled={!draft.trim() || sending || loading} className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-3 py-2 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-50">
              <LuSend className="size-4" aria-hidden="true" /> Gửi
            </button>
          </div>
        </form>
      </div>
    </dialog>
  );
}
