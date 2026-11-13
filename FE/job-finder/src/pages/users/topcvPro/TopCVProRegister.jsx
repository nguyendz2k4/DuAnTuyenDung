import { useState, useEffect, useCallback } from 'react';
import { FaCrown, FaCheck, FaTimes, FaExchangeAlt } from 'react-icons/fa';
import { useAuth } from '../../../context/AuthContext';
import jobService from '../../../services/jobService';
import { formatCurrency } from '../../../utils/formatters';
import './TopCVProRegister.scss';

export default function TopCVProRegister() {
    const { user } = useAuth();
    const [packages, setPackages] = useState([]);
    const [subscription, setSubscription] = useState(null);
    const [selectedPackage, setSelectedPackage] = useState(null);
    const [loading, setLoading] = useState(true);
    const [isProcessing, setIsProcessing] = useState(false);
    const [showPaymentModal, setShowPaymentModal] = useState(false);
    const [paymentMethod, setPaymentMethod] = useState('momo');
    const [showSuccessModal, setShowSuccessModal] = useState(false);
    const [successMessage, setSuccessMessage] = useState('');

    const fetchPackages = useCallback(async () => {
        try {
            const [data, subRes] = await Promise.all([
                jobService.getPackages(),
                user ? jobService.getMySubscription().catch(() => null) : Promise.resolve(null),
            ]);
            if (data?.success) {
                setPackages(data.data);
            } else if (Array.isArray(data)) {
                setPackages(data);
            }
            if (subRes?.success && subRes?.data) {
                setSubscription(subRes.data);
            }
        } catch (error) {
            console.error('Lỗi khi lấy danh sách gói:', error);
        } finally {
            setLoading(false);
        }
    }, [user]);

    useEffect(() => {
        fetchPackages();
    }, [fetchPackages]);

    useEffect(() => {
        if (!showPaymentModal && !showSuccessModal) return;
        const handleKeyDown = (e) => {
            if (e.key === 'Escape' && !isProcessing) {
                setShowPaymentModal(false);
                setShowSuccessModal(false);
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [showPaymentModal, showSuccessModal, isProcessing]);

    const handleSelectPackage = (pkg) => {
        setSelectedPackage(pkg);
        setShowPaymentModal(true);
    };

    const handleCloseModal = () => {
        if (isProcessing) return;
        setShowPaymentModal(false);
        setSelectedPackage(null);
    };

    const handlePayment = async () => {
        if (!user) {
            alert('⚠️ Vui lòng đăng nhập để đăng ký gói!');
            return;
        }

        const numericPrice = Number(selectedPackage?.price) || 0;
        setIsProcessing(true);

        try {
            const data = await jobService.registerPackage({
                userId: parseInt(user.id || user.user_id || user.userId),
                packageId: selectedPackage.package_id || selectedPackage.packageId,
                paymentMethod: numericPrice === 0 ? 'free' : paymentMethod,
                amount: numericPrice === 0 ? '0' : String(selectedPackage.price),
            });

            if (data?.success) {
                setShowPaymentModal(false);
                setSuccessMessage(
                    data?.message ||
                        (numericPrice === 0
                            ? 'Đã kích hoạt gói Standard (Miễn phí - tối đa 30 bài đăng, hiển thị 30 ngày/tin) thành công!'
                            : `Thanh toán thành công! Đã kích hoạt tự động gói ${selectedPackage.name} cho tài khoản của bạn ngay lập tức.`)
                );
                setShowSuccessModal(true);
                await fetchPackages();
            } else {
                alert(`⚠️ ${data?.message || 'Có lỗi xảy ra'}`);
            }
        } catch (error) {
            console.error('Lỗi thanh toán:', error);
            alert('⚠️ Có lỗi xảy ra. Vui lòng thử lại!');
        } finally {
            setIsProcessing(false);
        }
    };

    const handleCancelPending = async (pendingPkg) => {
        if (!window.confirm(`Bạn có chắc chắn muốn hủy yêu cầu đăng ký gói ${pendingPkg.packageName} để chọn gói khác?`)) {
            return;
        }
        setIsProcessing(true);
        try {
            const res = await jobService.cancelPendingSubscription(pendingPkg.transactionId);
            if (res?.success) {
                await fetchPackages();
            }
        } catch {
            alert('⚠️ Không thể hủy yêu cầu đăng ký gói.');
        } finally {
            setIsProcessing(false);
        }
    };

    const handleCancelActive = async (currentPkg) => {
        if (!window.confirm(`Bạn có chắc chắn muốn hủy gói ${currentPkg.packageName} đang dùng và chuyển về gói Standard (Miễn phí)?`)) {
            return;
        }
        setIsProcessing(true);
        try {
            const res = await jobService.cancelActiveSubscription();
            if (res?.success) {
                await fetchPackages();
            }
        } catch {
            alert('⚠️ Không thể hủy gói đang sử dụng.');
        } finally {
            setIsProcessing(false);
        }
    };

    if (loading) {
        return (
            <div className="topjob-premium-page">
                <div className="loading-state">
                    <div className="spinner"></div>
                    <p>Đang tải danh sách dịch vụ...</p>
                </div>
            </div>
        );
    }

    const currentPkg = subscription?.currentPackage || {
        packageName: 'Standard',
        price: 0,
        remainingDays: 30,
        usedJobPosts: 0,
        maxJobPosts: 30,
        remainingJobPosts: 30,
        isPaid: false,
    };
    const pendingPkg = subscription?.pendingPackage || null;

    return (
        <div className="topjob-premium-page">
            <div className="topjob-premium-container">
                {/* Header */}
                <div className="pro-header">
                    <div className="pro-badge">
                        <FaCrown className="crown-icon" />
                        <span>TopJob Premium</span>
                    </div>
                    <h1 className="pro-title">Nâng Tầm Tuyển Dụng Vượt Trội</h1>
                    <p className="pro-subtitle">
                        Đăng ký và kiểm soát các gói dịch vụ TopJob (Standard, Plus, Pro, Ultra) để tin tuyển dụng của bạn được ưu tiên hiển thị hàng đầu.
                    </p>
                </div>

                {/* Khối thông tin gói đang dùng */}
                {user && (
                    <div
                        style={{
                            background: '#ffffff',
                            border: '1px solid #a7f3d0',
                            borderRadius: '16px',
                            padding: '20px',
                            marginBottom: '28px',
                            boxShadow: '0 4px 16px rgba(16, 185, 129, 0.08)',
                        }}
                    >
                        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '16px' }}>
                            <div>
                                <div style={{ fontSize: '13px', color: '#64748b', fontWeight: 600 }}>
                                    GÓI DỊCH VỤ HIỆN TẠI CỦA BẠN
                                </div>
                                <div style={{ fontSize: '20px', fontWeight: 800, color: '#065f46', marginTop: '4px' }}>
                                    👑 Gói {currentPkg.packageName || 'Standard'}{' '}
                                    {currentPkg.isPaid ? `• Còn ${currentPkg.remainingDays ?? 14} ngày` : '• Miễn phí (0đ)'}
                                </div>
                                <div style={{ fontSize: '13px', color: '#334155', marginTop: '4px' }}>
                                    Số bài đã đăng:{' '}
                                    <strong>
                                        {currentPkg.usedJobPosts ?? 0} /{' '}
                                        {(currentPkg.maxJobPosts ?? 30) >= 9999 ? 'Không giới hạn' : `${currentPkg.maxJobPosts ?? 30} bài`}
                                    </strong>{' '}
                                    {(currentPkg.maxJobPosts ?? 30) < 9999 && (
                                        <span>(Còn lại {currentPkg.remainingJobPosts ?? 30} bài đăng)</span>
                                    )}
                                </div>
                            </div>
                            {currentPkg.isPaid && (
                                <button
                                    type="button"
                                    disabled={isProcessing}
                                    onClick={() => handleCancelActive(currentPkg)}
                                    style={{
                                        background: '#fff1f2',
                                        color: '#be123c',
                                        border: '1px solid #fecdd3',
                                        borderRadius: '10px',
                                        padding: '10px 16px',
                                        fontWeight: 700,
                                        fontSize: '13px',
                                        cursor: 'pointer',
                                    }}
                                >
                                    ✕ Hủy gói {currentPkg.packageName} (Về Standard)
                                </button>
                            )}
                        </div>

                        {pendingPkg && (
                            <div
                                style={{
                                    marginTop: '14px',
                                    padding: '12px 16px',
                                    borderRadius: '12px',
                                    background: '#fffbeb',
                                    border: '1px solid #fde68a',
                                    display: 'flex',
                                    flexWrap: 'wrap',
                                    justifyContent: 'space-between',
                                    alignItems: 'center',
                                    gap: '12px',
                                    fontSize: '13px',
                                    color: '#92400e',
                                }}
                            >
                                <div>
                                    ⏳ Bạn đang có yêu cầu đăng ký gói <strong>{pendingPkg.packageName}</strong> chờ xác nhận thanh toán. Nếu đổi ý, bạn có thể hủy hoặc chọn gói khác.
                                </div>
                                <button
                                    type="button"
                                    disabled={isProcessing}
                                    onClick={() => handleCancelPending(pendingPkg)}
                                    style={{
                                        background: '#e11d48',
                                        color: '#ffffff',
                                        border: 'none',
                                        borderRadius: '8px',
                                        padding: '8px 14px',
                                        fontWeight: 700,
                                        fontSize: '12px',
                                        cursor: 'pointer',
                                    }}
                                >
                                    ✕ Hủy yêu cầu đăng ký gói {pendingPkg.packageName}
                                </button>
                            </div>
                        )}
                    </div>
                )}

                {/* Packages Grid */}
                <div className="packages-grid">
                    {packages.map((pkg) => {
                        let features = {};
                        try {
                            features = pkg.features ? JSON.parse(pkg.features) : {};
                        } catch { /* ignore */ }

                        const highlights = Array.isArray(features.highlights) && features.highlights.length > 0
                            ? features.highlights
                            : [
                                `Thời gian hiển thị ${features.displayDays ?? 30} ngày/tin`,
                                `Hiệu lực dịch vụ: ${features.serviceValidity || `${pkg.duration_days || pkg.durationDays} ngày`}`,
                                `Giới hạn tối đa ${features.postLimit ?? 30} bài đăng`,
                            ];

                        return (
                            <div key={pkg.package_id || pkg.packageId} className="package-card">
                                <div className="package-header">
                                    <div className="package-name">
                                        <FaCrown className="crown-icon" />
                                        <h3>{pkg.name}</h3>
                                    </div>
                                    <p className="package-desc">{pkg.description}</p>
                                </div>

                                <div className="package-price">
                                    <div className="price-amount">
                                        {Number(pkg.price) === 0 ? 'Miễn phí (0đ)' : formatCurrency(pkg.price)}
                                    </div>
                                    <div className="price-duration">
                                        {pkg.duration_days || pkg.durationDays} ngày sử dụng
                                    </div>
                                </div>

                                <div className="package-features">
                                    {highlights.map((item, idx) => (
                                        <div key={idx} className="feature-item">
                                            <FaCheck className="check-icon" />
                                            <div>
                                                <p className="feature-title">{item}</p>
                                            </div>
                                        </div>
                                    ))}
                                </div>

                                <div className="package-action">
                                    <button
                                        type="button"
                                        onClick={() => handleSelectPackage(pkg)}
                                        className="btn-register-pkg"
                                    >
                                        {Number(pkg.price) === 0 ? 'Chọn gói Standard (0đ)' : `Chọn gói ${pkg.name}`}
                                    </button>
                                </div>
                            </div>
                        );
                    })}
                </div>

                {/* Modal Thanh Toán / Chọn Gói */}
                {showPaymentModal && selectedPackage && (
                    <div className="payment-modal-overlay" onClick={handleCloseModal}>
                        <div className="payment-modal" onClick={(e) => e.stopPropagation()}>
                            <button
                                type="button"
                                onClick={handleCloseModal}
                                className="close-btn"
                                title="Đóng và chọn gói khác"
                            >
                                <FaTimes size={20} />
                            </button>

                            <div className="modal-body">
                                <h3>Xác nhận lựa chọn gói</h3>
                                <p className="pkg-info">Bạn đang chọn gói: <strong>{selectedPackage.name}</strong></p>
                                <p className="pkg-price">
                                    Tổng thanh toán:{' '}
                                    <strong>
                                        {Number(selectedPackage.price) === 0
                                            ? 'Miễn phí (0đ)'
                                            : formatCurrency(selectedPackage.price)}
                                    </strong>
                                </p>

                                {/* Thanh đổi nhanh sang gói khác ngay trong modal */}
                                <div style={{ margin: '14px 0', padding: '12px', background: '#f8fafc', borderRadius: '10px', border: '1px solid #e2e8f0' }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', fontWeight: 700, color: '#334155', marginBottom: '8px' }}>
                                        <FaExchangeAlt />
                                        <span>Đổi nhanh sang gói khác:</span>
                                    </div>
                                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '8px' }}>
                                        {packages.map((opt) => {
                                            const optId = opt.package_id || opt.packageId;
                                            const selId = selectedPackage.package_id || selectedPackage.packageId;
                                            const active = optId === selId;
                                            return (
                                                <button
                                                    key={optId}
                                                    type="button"
                                                    onClick={() => setSelectedPackage(opt)}
                                                    style={{
                                                        padding: '8px 10px',
                                                        borderRadius: '8px',
                                                        border: active ? '2px solid #059669' : '1px solid #cbd5e1',
                                                        background: active ? '#ecfdf5' : '#ffffff',
                                                        color: active ? '#065f46' : '#334155',
                                                        fontWeight: 700,
                                                        fontSize: '12px',
                                                        cursor: 'pointer',
                                                    }}
                                                >
                                                    {opt.name} ({Number(opt.price) === 0 ? '0đ' : formatCurrency(opt.price)})
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>
                                
                                {Number(selectedPackage.price) > 0 && (
                                    <div className="payment-method-select">
                                        <p className="section-label">Phương thức thanh toán:</p>
                                        <div className="methods">
                                            <label className={`method-card ${paymentMethod === 'momo' ? 'active' : ''}`}>
                                                <input 
                                                    type="radio" 
                                                    name="method" 
                                                    value="momo" 
                                                    checked={paymentMethod === 'momo'} 
                                                    onChange={(e) => setPaymentMethod(e.target.value)} 
                                                />
                                                Ví MoMo
                                            </label>
                                            <label className={`method-card ${paymentMethod === 'atm' ? 'active' : ''}`}>
                                                <input 
                                                    type="radio" 
                                                    name="method" 
                                                    value="atm" 
                                                    checked={paymentMethod === 'atm'} 
                                                    onChange={(e) => setPaymentMethod(e.target.value)} 
                                                />
                                                Thẻ ATM / Banking
                                            </label>
                                        </div>
                                    </div>
                                )}
                            </div>

                            <div style={{ display: 'flex', gap: '10px', marginTop: '12px' }}>
                                <button
                                    type="button"
                                    onClick={handleCloseModal}
                                    disabled={isProcessing}
                                    style={{
                                        flex: 1,
                                        padding: '12px',
                                        borderRadius: '10px',
                                        border: '1px solid #cbd5e1',
                                        background: '#ffffff',
                                        color: '#334155',
                                        fontWeight: 700,
                                        cursor: 'pointer',
                                    }}
                                >
                                    ← Hủy / Chọn gói khác
                                </button>
                                <button
                                    type="button"
                                    onClick={handlePayment}
                                    disabled={isProcessing}
                                    className="btn-confirm"
                                    style={{ flex: 1, marginTop: 0 }}
                                >
                                    {isProcessing ? 'Đang kích hoạt...' : 'Thanh toán & Kích hoạt ngay'}
                                </button>
                            </div>
                        </div>
                    </div>
                )}

                {/* Success Modal */}
                {showSuccessModal && (
                    <div className="payment-modal-overlay" onClick={() => setShowSuccessModal(false)}>
                        <div className="payment-modal success" onClick={(e) => e.stopPropagation()}>
                            <div className="modal-body">
                                <FaCheck className="success-icon" />
                                <h3>Thành công!</h3>
                                <p>{successMessage || 'Gói dịch vụ đã được ghi nhận.'}</p>
                                <button
                                    type="button"
                                    onClick={() => setShowSuccessModal(false)}
                                    className="btn-confirm"
                                    style={{ marginTop: '16px' }}
                                >
                                    Đóng
                                </button>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
