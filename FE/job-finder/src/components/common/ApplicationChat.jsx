import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';

export default function ApplicationChat({ applicationId, receiverId, onClose }) {
  const { user } = useAuth();
  const [messages, setMessages] = useState([]);
  const [content, setContent] = useState('');
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);
  const userId = Number(user?.id);
  const load = useCallback(async () => {
    try {
      const result = await api.get('/messages', { params: { user1: userId, user2: receiverId } });
      setMessages(result.data);
    } catch { setError('Không thể tải tin nhắn.'); }
  }, [userId, receiverId]);
  useEffect(() => { load(); }, [load]);
  const send = async event => {
    event.preventDefault(); if (!content.trim()) return;
    setSending(true); setError('');
    try {
      await api.post('/messages', { application_id: applicationId, receiver_id: receiverId, content });
      setContent(''); await load();
    } catch { setError('Không gửi được tin nhắn.'); }
    finally { setSending(false); }
  };
  return <section className="employer-card" aria-label="Trao đổi về hồ sơ">
    <h3>Trao đổi về hồ sơ</h3><button onClick={onClose}>Đóng</button><button onClick={load}>Tải tin mới</button>
    {error && <p role="alert">{error}</p>}
    {messages.map(m => <p key={m.message_id}><strong>{m.sender_id === userId ? 'Bạn' : 'Người nhận'}:</strong> {m.content}</p>)}
    {!messages.length && <p>Chưa có tin nhắn.</p>}
    <form onSubmit={send}><input aria-label="Nội dung tin nhắn" required maxLength={5000} value={content} onChange={e => setContent(e.target.value)} /><button disabled={sending}>Gửi</button></form>
  </section>;
}
