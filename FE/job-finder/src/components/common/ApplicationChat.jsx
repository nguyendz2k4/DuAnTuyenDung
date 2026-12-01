import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { FiAlertCircle, FiBriefcase, FiMessageCircle, FiRefreshCw, FiSend, FiX } from 'react-icons/fi';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';
import './ApplicationChat.scss';

function messageTime(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const today = date.toDateString() === new Date().toDateString();
  return date.toLocaleString('vi-VN', {
    hour: '2-digit', minute: '2-digit',
    ...(today ? {} : { day: '2-digit', month: '2-digit', year: 'numeric' }),
  });
}

export default function ApplicationChat({ applicationId, receiverId, company, jobTitle, onClose }) {
  const { user } = useAuth();
  const userId = Number(user?.id || user?.user_id);
  const dialogRef = useRef(null);
  const historyRef = useRef(null);
  const [messages, setMessages] = useState([]);
  const [content, setContent] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [revision, setRevision] = useState(0);

  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      setLoading(true);
      setError('');
      try {
        const result = await api.get('/messages', {
          params: { user1: userId, user2: receiverId }, signal: controller.signal,
        });
        if (!controller.signal.aborted) setMessages(result.data);
      } catch {
        if (!controller.signal.aborted) setError('Không thể tải tin nhắn. Hãy thử tải lại.');
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }
    load();
    return () => controller.abort();
  }, [userId, receiverId, revision]);

  useEffect(() => {
    const history = historyRef.current;
    history.scrollTop = history.scrollHeight;
  }, [messages.length]);

  async function send(event) {
    event.preventDefault();
    const text = content.trim();
    if (!text || sending) return;
    setSending(true);
    setError('');
    try {
      await api.post('/messages', { application_id: applicationId, receiver_id: receiverId, content: text });
      setContent('');
      setRevision(current => current + 1);
    } catch {
      setError('Chưa gửi được tin nhắn. Bạn có thể gửi lại.');
    } finally {
      setSending(false);
    }
  }

  return (
    <dialog ref={dialogRef} className="application-chat" aria-labelledby="application-chat-title"
      onCancel={event => { event.preventDefault(); onClose(); }}>
      <header className="application-chat__header">
        <span className="application-chat__icon"><FiMessageCircle aria-hidden="true" /></span>
        <div className="application-chat__recipient">
          <h2 id="application-chat-title">Trao đổi về hồ sơ</h2>
          <p>{company || 'Nhà tuyển dụng'}</p>
        </div>
        <button type="button" onClick={onClose} aria-label="Đóng cuộc trò chuyện" title="Đóng">
          <FiX aria-hidden="true" />
        </button>
      </header>
      <div className="application-chat__context">
        {jobTitle && <span><FiBriefcase aria-hidden="true" />{jobTitle}</span>}
        <button type="button" disabled={loading || sending} onClick={() => setRevision(current => current + 1)}>
          <FiRefreshCw aria-hidden="true" /> Tải tin mới
        </button>
      </div>
      <div ref={historyRef} className="application-chat__history" role="log" aria-label="Lịch sử tin nhắn" aria-busy={loading}>
        {messages.map(message => {
          const mine = Number(message.sender_id) === userId;
          return (
            <div key={message.message_id} className={`application-chat__message${mine ? ' is-mine' : ''}`}>
              <div className="application-chat__byline">
                <strong>{mine ? 'Bạn' : 'Nhà tuyển dụng'}</strong>
                {message.created_at && <time dateTime={message.created_at}>{messageTime(message.created_at)}</time>}
              </div>
              <p>{message.content}</p>
            </div>
          );
        })}
        {messages.length === 0 && !error && (
          <p className="application-chat__empty">
            <FiMessageCircle aria-hidden="true" />{loading ? 'Đang tải tin nhắn…' : 'Chưa có tin nhắn.'}
          </p>
        )}
      </div>
      {error && <p className="application-chat__error" role="alert"><FiAlertCircle aria-hidden="true" />{error}</p>}
      <form className="application-chat__composer" onSubmit={send}>
        <input aria-label="Nội dung tin nhắn" placeholder="Nhập tin nhắn…" required maxLength={5000}
          value={content} readOnly={sending} onChange={event => setContent(event.target.value)} />
        <button type="submit" disabled={sending || !content.trim()}>
          <FiSend aria-hidden="true" />{sending ? 'Đang gửi…' : 'Gửi'}
        </button>
      </form>
    </dialog>
  );
}
