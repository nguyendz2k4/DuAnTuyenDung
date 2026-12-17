import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import './SePayCheckout.css';

const labels = {
    completed: 'Đã kích hoạt',
    review: 'Chờ admin kiểm tra',
    expired: 'Đã hết hạn',
    pending: 'Chờ chuyển khoản',
    cancelled: 'Đã hủy',
    closed: 'Đã xử lý, không kích hoạt',
};
const money = value => Number(value).toLocaleString('vi-VN') + 'đ';

export function PaymentHistory({ history = [], onOpen, onRefresh }) {
    const orders = history.filter(item => item.orderCode);
    const pending = orders.some(item => item.status === 'pending');
    const review = orders.some(item => item.status === 'review');
    useEffect(() => {
        if (!onRefresh || (!pending && !review)) return;
        const timer = setInterval(() => {
            if (!document.hidden) onRefresh();
        }, pending ? 10000 : 30000);
        return () => clearInterval(timer);
    }, [pending, review, onRefresh]);
    if (!orders.length) return null;
    return (
        <section className="sp-history">
            <h3>Giao dịch VietQR gần đây</h3>
            {orders.map(item => (
                <div className="sp-row" key={item.transactionId}>
                    <div>
                        <strong>{item.packageName} · {money(item.amount)}</strong>
                        <small>{item.orderCode}</small>
                    </div>
                    <button type="button" className={'sp-link sp-' + item.status} onClick={() => onOpen(item.transactionId)}>
                        {item.status === 'pending' ? 'Xem VietQR' : labels[item.status] || 'Xem đơn'} ›
                    </button>
                </div>
            ))}
        </section>
    );
}

function TransferField({ title, value, copyValue }) {
    const [hint, setHint] = useState('Sao chép');
    const copy = async () => {
        try {
            await navigator.clipboard.writeText(String(copyValue));
            setHint('Đã chép');
        } catch {
            setHint('Hãy chọn và sao chép');
        }
    };
    return (
        <div className="sp-row">
            <div><small>{title}</small><strong>{value}</strong></div>
            {copyValue !== undefined && <button type="button" className="sp-link" onClick={copy}>{hint}</button>}
        </div>
    );
}

export default function SePayCheckout({ orderId, loadOrder, cancelOrder, onChange, onClose, onRenew }) {
    const modal = useRef(null);
    const [order, setOrder] = useState(null);
    const [offline, setOffline] = useState(false);
    const [imageFailed, setImageFailed] = useState(false);
    const [seconds, setSeconds] = useState(0);
    const [sent, setSent] = useState(false);
    const [cancelling, setCancelling] = useState(false);
    const cancel = async () => {
        if (!window.confirm('Chỉ hủy khi bạn chưa chuyển tiền. Xác nhận hủy đơn này?')) return;
        setCancelling(true);
        try {
            await cancelOrder(orderId);
            onClose();
        } catch {
            setCancelling(false);
            setOffline(true);
        }
    };
    useEffect(() => {
        const dialog = modal.current;
        if (dialog.showModal) dialog.showModal();
        else dialog.setAttribute('open', '');
        let stopped = false;
        let timeout;
        let clock;
        async function check() {
            try {
                const next = await loadOrder(orderId);
                if (stopped) return;
                if (next?.transactionId !== orderId || !labels[next.status]) throw new Error('Invalid order');
                setOffline(false);
                setOrder(next);
                clearInterval(clock);
                if (next.status !== 'pending') {
                    onChange();
                    return;
                }
                const end = Date.now() + next.secondsRemaining * 1000;
                const tick = () => setSeconds(Math.max(0, Math.ceil((end - Date.now()) / 1000)));
                tick();
                clock = setInterval(tick, 1000);
            } catch {
                if (!stopped) setOffline(true);
            }
            if (!stopped) timeout = setTimeout(check, 4000);
        }
        check();
        return () => {
            stopped = true;
            dialog.close?.();
            clearInterval(clock);
            clearTimeout(timeout);
        };
    }, [orderId, loadOrder, onChange]);

    const bank = order?.payment;
    const pending = order?.status === 'pending';
    const visible = pending && bank && seconds > 0 && !offline && !sent;
    const countdown = [Math.floor(seconds / 60), seconds % 60].map(n => String(n).padStart(2, '0')).join(':');
    return createPortal(
        <dialog className="sp-dialog" ref={modal} aria-labelledby="sp-title" onCancel={onClose}>
            <div className="sp-heading">
                <div>
                    <small>THANH TOÁN VIETQR</small>
                    <h2 id="sp-title">{order ? 'Gói ' + order.packageName + ' · ' + money(order.amount) : 'Kiểm tra đơn hàng'}</h2>
                </div>
                <button type="button" aria-label="Đóng" className="sp-cross" onClick={onClose}>×</button>
            </div>
            {offline ? <p role="alert">Chưa lấy được trạng thái đơn. Hệ thống đang thử lại. Nếu đã chuyển tiền, vui lòng không chuyển lần nữa.</p>
            : !order ? <p>Đang tải thông tin…</p>
            : visible ? (
                <>
                    <div className="sp-scan">
                        {imageFailed ? <p>Không tải được mã QR. Bạn có thể nhập thông tin bên dưới trong ứng dụng ngân hàng.</p>
                        : <img src={bank.qrUrl} alt="VietQR chuyển khoản đến VietinBank" referrerPolicy="no-referrer" onError={() => setImageFailed(true)} />}
                        <div>Thời gian còn lại <strong>{countdown}</strong></div>
                    </div>
                    <TransferField title={bank.bank} value={bank.account} copyValue={bank.account} />
                    <TransferField title="Chủ tài khoản" value={bank.holder} />
                    <TransferField title="Số tiền" value={money(order.amount)} copyValue={order.amount} />
                    <TransferField title="Nội dung chuyển khoản" value={bank.memo} copyValue={bank.memo} />
                    <p>Quét mã trong ứng dụng ngân hàng. Kiểm tra người nhận, giữ nguyên số tiền và nội dung. Gói tự kích hoạt khi hệ thống xác nhận tiền về.</p>
                    <div className="sp-row">
                        <button className="sp-link" type="button" onClick={cancel} disabled={cancelling}>Hủy đơn</button>
                        <button className="sp-link" type="button" onClick={() => setSent(true)} disabled={cancelling}>Tôi đã chuyển khoản</button>
                    </div>
                </>
            ) : (
                <div role="status" className={'sp-notice sp-' + order.status}>
                    <strong>{pending ? (sent ? 'Đang chờ xác nhận từ ngân hàng' : seconds === 0 ? 'Đã hết thời gian chuyển khoản' : 'Tạm dừng nhận thanh toán') : labels[order.status]}</strong>
                    {pending && <p>Đang đối soát. Vui lòng không chuyển thêm tiền.</p>}
                    {order.status === 'review' && <p>Giao dịch cần kiểm tra. Giữ lại biên lai và không chuyển tiền lần nữa.</p>}
                    {order.status === 'expired' && <p>Nếu chưa chuyển tiền, hãy tạo đơn mới. Khoản tiền đến muộn sẽ được quản trị viên kiểm tra.</p>}
                    {order.status === 'cancelled' && <p>Vui lòng không sử dụng lại mã QR của đơn này.</p>}
                    {(pending || order.status === 'expired') && <p>Nếu đã chuyển nhưng sai nội dung hoặc thiếu SEVQR, liên hệ quản trị viên kèm biên lai.</p>}
                    <small>Mã đơn {order.orderCode}</small>
                    {order.status === 'expired' && <button type="button" className="sp-renew" onClick={() => onRenew(order.packageId)}>Chọn lại gói để tạo mã mới</button>}
                </div>
            )}
            <button type="button" className="sp-done" onClick={onClose}>{pending ? 'Đóng và xem lại sau' : 'Đóng'}</button>
        </dialog>, document.body
    );
}
