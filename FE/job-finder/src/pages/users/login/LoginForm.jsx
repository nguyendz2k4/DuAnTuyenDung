import React, { useState } from "react";
import { useNavigate, useLocation, Link } from "react-router-dom";
import { FiAlertCircle, FiBriefcase, FiChevronRight, FiCode, FiCornerUpLeft, FiEye, FiEyeOff, FiGitBranch, FiGrid, FiLock, FiUser } from "react-icons/fi";
import { FcGoogle } from "react-icons/fc";
import { FaFacebook } from "react-icons/fa";
import BrandLogo from "../../../components/common/BrandLogo";
import "./LoginForm.scss";
import { useAuth } from "../../../context/AuthContext";
import authService from "../../../services/authService";
import { ROUTES, getEmployerDashboardUrl } from "../../../utils/router";

export default function LoginForm() {
    const [userName, setUserName] = useState("");
    const [password, setPassword] = useState("");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [showPassword, setShowPassword] = useState(false);

    const navigate = useNavigate();
    const location = useLocation();
    const { login, savedAccounts = [], switchAccount } = useAuth();
    const urlError = new URLSearchParams(location.search).get("error") || "";
    const displayError = error || urlError;

    // Nếu được redirect từ ProtectedRoute, lấy URL gốc để quay lại sau khi login
    const redirectTo = location.state?.redirectTo || ROUTES.USER.HOME;

    const handleQuickSwitchAccount = (acc) => {
        if (!acc || !acc.token) return;
        if (switchAccount) {
            switchAccount(acc);
        } else {
            login(acc.token, acc.user || acc);
        }
        const accUser = acc.user || acc;
        const role = String(accUser?.role || accUser?.account_type || "").toLowerCase();
        if (role === "employer") {
            window.location.assign(getEmployerDashboardUrl("/"));
        } else {
            navigate(redirectTo);
        }
    };

    const handleLogin = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError("");

        try {
            const data = await authService.login(userName, password);

            // Lưu vào AuthContext (tự động sync localStorage)
            login(data.token, data.user);
            const role = String(data.user?.role || data.user?.account_type || "").toLowerCase();
            if (role === "employer") {
                window.location.assign(getEmployerDashboardUrl("/"));
            } else {
                navigate(redirectTo);
            }
        } catch (err) {
            if (err.response && err.response.data) {
                const data = err.response.data;
                setError(data.message || data.title || "Đăng nhập thất bại");
            } else {
                setError("Không thể kết nối đến máy chủ");
            }
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    const loginWithGoogle = () => {
        window.location.href = authService.getGoogleLoginUrl();
    };

    const loginWithFacebook = () => {
        window.location.href = authService.getFacebookLoginUrl();
    };

    return (
        <div className="job-login">
            <header className="job-login__header">
                <div className="job-login__bar">
                    <BrandLogo size="large" />
                    <nav className="job-login__actions" aria-label="Điều hướng đăng nhập">
                        <button className="job-login__back" type="button" onClick={() => navigate(-1)} aria-label="Trở về">
                            <FiCornerUpLeft aria-hidden="true" /><span>Trở về</span>
                        </button>
                        <Link className="job-login__employer" to={ROUTES.EMPLOYER_PORTAL.SOLUTIONS}
                            target="_blank" rel="noopener noreferrer">
                            <FiBriefcase aria-hidden="true" /> Nhà tuyển dụng
                        </Link>
                    </nav>
                </div>
            </header>

            <main className="job-login__main">
                <aside className="job-login__cover" aria-labelledby="login-cover-title">
                    <div className="job-login__cover-copy">
                        <h2 id="login-cover-title">Tìm công việc<br /><em>phù hợp với bạn.</em></h2>
                        <p>Khám phá vị trí đang tuyển và kết nối với nhà tuyển dụng trên TopJob.</p>
                    </div>
                    <div className="job-login__art" aria-hidden="true" />
                    <div className="job-login__motifs" aria-hidden="true">
                        <FiCode className="job-login__code" />
                        <FiGitBranch className="job-login__branch" />
                        <FiGrid className="job-login__grid-icon" />
                    </div>
                </aside>

                <section className="job-login__panel" aria-labelledby="login-title">
                    <FiCode className="job-login__mobile-code" aria-hidden="true" />
                    <h1 id="login-title">Đăng nhập</h1>
                    <p className="job-login__intro">Chào mừng bạn trở lại TopJob.</p>

                    {displayError && <div className="job-login__error" role="alert">
                        <FiAlertCircle aria-hidden="true" /><span>{displayError}</span>
                    </div>}

                    <form className="job-login__form" onSubmit={handleLogin}>
                        <div>
                            <label htmlFor="login-username">Email hoặc tên đăng nhập</label>
                            <div className="job-login__field">
                                <FiUser aria-hidden="true" />
                                <input id="login-username" name="username" type="text" autoComplete="username"
                                    placeholder="Email hoặc tên đăng nhập" value={userName}
                                    onChange={(e) => setUserName(e.target.value)} disabled={loading} required />
                            </div>
                        </div>
                        <div>
                            <label htmlFor="login-password">Mật khẩu</label>
                            <div className="job-login__field">
                                <FiLock aria-hidden="true" />
                                <input id="login-password" name="password" type={showPassword ? "text" : "password"}
                                    autoComplete="current-password" placeholder="Nhập mật khẩu" value={password}
                                    onChange={(e) => setPassword(e.target.value)} disabled={loading} required />
                                <button type="button" className="job-login__toggle"
                                    onClick={() => setShowPassword(!showPassword)}
                                    aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}>
                                    {showPassword ? <FiEyeOff aria-hidden="true" /> : <FiEye aria-hidden="true" />}
                                </button>
                            </div>
                        </div>
                        <button className="job-login__submit" type="submit" disabled={loading}>
                            {loading ? "Đang đăng nhập…" : "Đăng nhập"}
                        </button>
                    </form>

                    {Array.isArray(savedAccounts) && savedAccounts.length > 0 && (
                        <div className="job-login__accounts" data-testid="login-saved-accounts">
                            <p>Tiếp tục với tài khoản đã lưu</p>
                            {savedAccounts.map((acc) => {
                                const accUser = acc.user || acc;
                                const name = acc.full_name || accUser.full_name || accUser.email || "Tài khoản";
                                const email = acc.email || accUser.email || "";
                                const role = String(acc.role || accUser.role || "").toLowerCase();
                                return (
                                    <button key={acc.key || `${acc.id}_${email}`} type="button" disabled={loading}
                                        onClick={() => handleQuickSwitchAccount(acc)}>
                                        <span className="job-login__avatar" aria-hidden="true">{name.charAt(0).toUpperCase()}</span>
                                        <span className="job-login__account-text">
                                            <strong>{name}</strong>
                                            <small>{role === "employer" ? "Nhà tuyển dụng" : "Ứng viên"}{email && ` · ${email}`}</small>
                                        </span>
                                        <FiChevronRight aria-hidden="true" />
                                    </button>
                                );
                            })}
                        </div>
                    )}

                    <div className="job-login__divider">Hoặc đăng nhập bằng</div>
                    <div className="job-login__social">
                        <button type="button" onClick={loginWithGoogle} disabled={loading}>
                            <FcGoogle aria-hidden="true" />Google
                        </button>
                        <button type="button" onClick={loginWithFacebook} disabled={loading}>
                            <FaFacebook aria-hidden="true" color="#1877f2" />Facebook
                        </button>
                    </div>
                    <p className="job-login__signup">Bạn chưa có tài khoản? <Link to={ROUTES.USER.REGISTER}>Tạo tài khoản</Link></p>
                </section>
            </main>

            <footer className="job-login__footer">
                <div className="job-login__bar">
                    <small>© {new Date().getFullYear()} TopJob</small>
                    <nav aria-label="Tài nguyên nghề nghiệp">
                        <Link to={ROUTES.USER.HOME}>Tìm việc làm</Link>
                        <Link to={ROUTES.CV.TEMPLATES}>Mẫu CV</Link>
                        <Link to={ROUTES.HANDBOOK.HOME}>Cẩm nang nghề nghiệp</Link>
                    </nav>
                </div>
            </footer>
        </div>
    );
}
