import { memo, useState, useRef, useEffect } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { FiBell, FiMessageCircle, FiUser, FiLogOut, FiBarChart2, FiCompass, FiBookOpen, FiTrendingUp, FiRefreshCw, FiUserPlus } from "react-icons/fi";
import { BsChevronDown, BsChevronUp } from "react-icons/bs";
import { IoIosSearch, IoIosList } from "react-icons/io";
import { useAuth } from "../../../../context/AuthContext";
import { ROUTES, getEmployerDashboardUrl } from "../../../../utils/router";
import JoblistDropdown from "./JoblistDropdown";
import BrandLogo from "../../../../components/common/BrandLogo";
import { resolveImageUrl } from "../../../../utils/imageUtils";
import "./style.scss";

const Header = () => {
    const [openMenu, setOpenMenu] = useState(false);
    const [showCategory, setShowCategory] = useState(false);
    const [showUserMenu, setShowUserMenu] = useState(false);
    const [showTools, setShowTools] = useState(false);
    const [avatarError, setAvatarError] = useState(false);
    const toolsRef = useRef(null);

    const { user: currentUser, isAuthenticated, logout, savedAccounts = [], switchAccount } = useAuth();
    const navigate = useNavigate();
    const [params] = useSearchParams();
    const query = params.get("search") || "";
    const [keyword, setKeyword] = useState(query);
    useEffect(() => { setKeyword(query); }, [query]);

    const submitSearch = (event) => {
        event.preventDefault();
        const search = keyword.trim();
        setKeyword(search);
        setShowCategory(false);
        navigate({ pathname: ROUTES.USER.HOME, search: search ? new URLSearchParams({ search }).toString() : "" });
    };
    const isEmployer = isAuthenticated &&
        String(currentUser?.role || currentUser?.account_type || "").toLowerCase() === "employer";
    const dashboardUrl = isEmployer ? getEmployerDashboardUrl("/") : null;
    const avatarSrc = currentUser?.avatar || currentUser?.Avatar || null;

    const otherAccounts = savedAccounts.filter((acc) => {
        if (!acc || !acc.token) return false;
        const accUser = acc.user || acc;
        if (currentUser?.id && accUser?.id) {
            return String(accUser.id) !== String(currentUser.id);
        }
        if (currentUser?.email && accUser?.email) {
            return String(accUser.email).toLowerCase() !== String(currentUser.email).toLowerCase();
        }
        return false;
    });

    useEffect(() => {
        setAvatarError(false);
    }, [avatarSrc]);

    const dropdownRef = useRef(null);
    const userMenuRef = useRef(null);

    const handleLogout = (e) => {
        if (e?.stopPropagation) e.stopPropagation();
        logout();
        setShowUserMenu(false);
        navigate(ROUTES.USER.LOGIN);
    };

    const handleSwitchAccount = (account, e) => {
        if (e?.stopPropagation) e.stopPropagation();
        switchAccount(account);
        setShowUserMenu(false);
    };

    const handleLoginAnotherAccount = (e) => {
        if (e?.stopPropagation) e.stopPropagation();
        logout();
        setShowUserMenu(false);
        navigate(ROUTES.USER.LOGIN);
    };

    // Đóng dropdown khi click ra ngoài
    useEffect(() => {
        const handleClickOutside = (event) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
                setShowCategory(false);
            }
            if (userMenuRef.current && !userMenuRef.current.contains(event.target)) {
                setShowUserMenu(false);
            }
            if (toolsRef.current && !toolsRef.current.contains(event.target)) setShowTools(false);
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    return (
        <header className="header-container">
            <div className="header-top">
                <div className="header-left">
                    <BrandLogo />
                </div>
                {/* NAVIGATION MENU */}
                <nav className="header-nav">
                    <div className="nav-item">
                        <div className="nav-title">
                            Việc làm <BsChevronDown className="icon-down" /> <BsChevronUp className="icon-up" />
                        </div>
                        <div className="dropdown-menu">
                            <Link to={ROUTES.USER.HOME} className="dropdown-item">Việc làm mới nhất</Link>
                            <Link to={ROUTES.CANDIDATE.FAVORITE_JOBS} className="dropdown-item">Việc làm đã lưu</Link>
                            <Link to={ROUTES.CANDIDATE.APPLIED_JOBS} className="dropdown-item">
                                Việc làm đã ứng tuyển
                            </Link>
                        </div>
                    </div>

                    <div className="nav-item">
                        <div className="nav-title">
                            Hồ sơ & CV <BsChevronDown className="icon-down" /> <BsChevronUp className="icon-up" />
                        </div>
                        <div className="dropdown-menu">
                            <Link to={ROUTES.CV?.TEMPLATES || "/cv/templates"} className="dropdown-item">
                                Mẫu CV xin việc
                            </Link>
                            <Link to={ROUTES.CV?.BUILDER || "/cv/builder"} className="dropdown-item">
                                Tạo CV online
                            </Link>
                            <Link to={`${ROUTES.CV?.BUILDER || "/cv/builder"}?tab=library`} className="dropdown-item">
                                Quản lý CV đã lưu
                            </Link>
                        </div>
                    </div>
                    <div ref={toolsRef} className={`nav-item nav-item--tools ${showTools ? 'is-open' : ''}`} onMouseEnter={() => setShowTools(true)} onMouseLeave={() => setShowTools(false)} onKeyDown={event => { if (event.key === 'Escape') { setShowTools(false); toolsRef.current?.querySelector('button')?.focus(); } }}>
                        <button type="button" className="nav-title" aria-expanded={showTools} aria-controls="career-tools-menu" onClick={event => setShowTools(value => event.detail === 0 ? !value : true)}>Công cụ <BsChevronDown className="icon-down" /></button>
                        <div className="dropdown-menu tools-dropdown" id="career-tools-menu">
                            <Link to={ROUTES.TOOLS.SKILL_ASSESSMENT} className="dropdown-item" onClick={() => setShowTools(false)}><FiBarChart2 /><span>Đánh giá năng lực chuyên môn<small>Kiểm tra kỹ năng, nhận lộ trình học</small></span></Link>
                            <Link to={ROUTES.TOOLS.CAREER_ORIENTATION} className="dropdown-item" onClick={() => setShowTools(false)}><FiCompass /><span>Định hướng nghề nghiệp AI<small>Khám phá hướng đi qua trò chuyện</small></span></Link>
                        </div>
                    </div>

                    <div className="nav-item nav-item--handbook">
                        <Link to={ROUTES.HANDBOOK?.MARKET_TRENDS || "/cam-nang/thi-truong-va-xu-huong-tuyen-dung"} className="nav-title nav-title--link">
                            Cẩm nang nghề nghiệp <BsChevronDown className="icon-down" /> <BsChevronUp className="icon-up" />
                        </Link>
                        <div className="dropdown-menu handbook-dropdown">
                            <Link
                                to={ROUTES.HANDBOOK?.MARKET_TRENDS || "/cam-nang/thi-truong-va-xu-huong-tuyen-dung"}
                                className="dropdown-item dropdown-item--featured"
                            >
                                <FiTrendingUp className="item-icon" />
                                <span>
                                    Thị trường và xu hướng tuyển dụng
                                    <small>Báo cáo &amp; xu hướng việc làm mới nhất</small>
                                </span>
                            </Link>
                            <Link to="/cam-nang/bi-kip-tim-viec" className="dropdown-item">
                                Bí kíp tìm việc
                            </Link>
                            <Link to="/cam-nang/dinh-huong-nghe-nghiep" className="dropdown-item">
                                Định hướng nghề nghiệp
                            </Link>
                            <Link to="/cam-nang/che-do-luong-thuong" className="dropdown-item">
                                Chế độ lương thưởng
                            </Link>
                            <Link to="/cam-nang/kien-thuc-chuyen-nganh" className="dropdown-item">
                                Kiến thức chuyên ngành
                            </Link>
                            <Link to="/cam-nang/hanh-trang-nghe-nghiep" className="dropdown-item">
                                Hành trang nghề nghiệp
                            </Link>
                        </div>
                    </div>
                </nav>

                {/* KHU VỰC TÀI KHOẢN VÀ ACTION */}
                <div className="header-icons">
                    <button className="icon-btn"><FiBell size={20} /></button>
                    <button className="icon-btn"><FiMessageCircle size={20} /></button>

                    {/* --- LOGIC HIỂN THỊ USER --- */}
                    {isAuthenticated && currentUser ? (
                        <>
                            {/* 1. Hiển thị Avatar & Menu User */}
                            <div className="user-account" ref={userMenuRef} onClick={() => setShowUserMenu(!showUserMenu)}>
                                <div className="avatar-wrapper">
                                    {avatarSrc && !avatarError ? (
                                        <img
                                            src={avatarSrc.startsWith("http") || avatarSrc.startsWith("data:") ? avatarSrc : resolveImageUrl(avatarSrc)}
                                            alt={currentUser.full_name || "Avt"}
                                            className="user-avatar-tiny"
                                            referrerPolicy="no-referrer"
                                            onError={() => setAvatarError(true)}
                                        />
                                    ) : (
                                        <div className="avatar-circle">
                                            {currentUser.full_name ? currentUser.full_name.charAt(0).toUpperCase() : "U"}
                                        </div>
                                    )}
                                    <div className="dropdown-badge">
                                        <BsChevronDown size={8} />
                                    </div>
                                </div>

                                {showUserMenu && (
                                    <div className="user-dropdown" onClick={(e) => e.stopPropagation()}>
                                        <div className="user-dropdown-item user-dropdown-profile">
                                            <strong>{currentUser.full_name}</strong>
                                            <div style={{ fontSize: '12px', color: '#666' }}>{currentUser.email}</div>
                                            <div className="tab-session-badge">
                                                Phiên độc lập trên Tab này •{" "}
                                                {isEmployer ? "Nhà tuyển dụng" : "Ứng viên"}
                                            </div>
                                        </div>

                                        {otherAccounts.length > 0 && (
                                            <div className="user-dropdown-switch-section" data-testid="quick-switch-accounts">
                                                <div className="switch-section-title">
                                                    <FiRefreshCw size={12} /> Chuyển nhanh tài khoản (Theo Tab)
                                                </div>
                                                {otherAccounts.map((acc) => {
                                                    const accUser = acc.user || acc;
                                                    const accName = acc.full_name || accUser.full_name || accUser.email || "Tài khoản";
                                                    const accEmail = acc.email || accUser.email || "";
                                                    const accRole = String(acc.role || accUser.role || "").toLowerCase();
                                                    return (
                                                        <button
                                                            type="button"
                                                            key={acc.key || `${acc.id}_${accEmail}`}
                                                            className="switch-account-btn"
                                                            onClick={(e) => handleSwitchAccount(acc, e)}
                                                            data-testid="quick-switch-account-item"
                                                        >
                                                            <span className="switch-account-avatar">
                                                                {accName.charAt(0).toUpperCase()}
                                                            </span>
                                                            <span className="switch-account-info">
                                                                <span className="switch-account-name">{accName}</span>
                                                                <span className="switch-account-meta">
                                                                    {accRole === "employer" ? "NTD" : "Ứng viên"}
                                                                    {accEmail ? ` • ${accEmail}` : ""}
                                                                </span>
                                                            </span>
                                                        </button>
                                                    );
                                                })}
                                            </div>
                                        )}

                                        <div
                                            className="user-dropdown-item switch-another-login"
                                            onClick={handleLoginAnotherAccount}
                                            data-testid="login-another-account-btn"
                                        >
                                            <FiUserPlus style={{ marginRight: 6 }} /> Đăng nhập tài khoản khác trên tab này
                                        </div>

                                        <div className="user-dropdown-item logout" onClick={handleLogout}>
                                            <FiLogOut style={{ marginRight: 5 }} /> Đăng xuất (Chỉ tab này)
                                        </div>
                                    </div>
                                )}
                            </div>

                            {/* 2. Vạch ngăn cách */}
                            <div className="divider-vertical"></div>

                            {/* 3. Phần Nhà Tuyển Dụng */}
                            <div className="employer-section">
                                <span className="emp-text">
                                    {isEmployer
                                        ? "Khu vực tuyển dụng"
                                        : currentUser.employerApprovalStatus === "pending"
                                        ? "Hồ sơ Nhà tuyển dụng"
                                        : "Bạn là nhà tuyển dụng?"}
                                </span>
                                {isEmployer ? (
                                    <a href={dashboardUrl} className="emp-link">
                                        Vào Dashboard »
                                    </a>
                                ) : currentUser.employerApprovalStatus === "pending" ? (
                                    <span className="emp-link" title="Yêu cầu Nhà tuyển dụng đang chờ Admin phê duyệt">
                                        ⏳ Chờ Admin duyệt
                                    </span>
                                ) : (
                                    <Link
                                        to={ROUTES.EMPLOYER_PORTAL.SOLUTIONS}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="emp-link"
                                    >
                                        Đăng ký ngay »
                                    </Link>
                                )}
                            </div>
                        </>
                    ) : (
                        /* TRƯỜNG HỢP 2: CHƯA ĐĂNG NHẬP */
                        <>
                            <Link to={ROUTES.USER.LOGIN} className="login-link">
                                <FiUser size={20} />
                                <span>Đăng nhập</span>
                            </Link>
                            <div className="divider-vertical"></div>
                            <div className="employer-section">
                                <span className="emp-text">Bạn là nhà tuyển dụng?</span>
                                <Link
                                    to={ROUTES.EMPLOYER_PORTAL.SOLUTIONS}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="emp-link"
                                >
                                    Đăng ký ngay »
                                </Link>
                            </div>
                        </>
                    )}

                    {/* Nút Mobile Menu */}
                    <button className="mobile-menu-btn" aria-label={openMenu ? "Đóng menu điều hướng" : "Mở menu điều hướng"} aria-expanded={openMenu} aria-controls="mobile-navigation" onClick={() => setOpenMenu(!openMenu)}>
                        <span></span><span></span><span></span>
                    </button>
                </div>
            </div>

            {openMenu && <nav className="mobile-nav" id="mobile-navigation" aria-label="Điều hướng trên điện thoại">
                {isEmployer && <a href={dashboardUrl}>Vào Dashboard nhà tuyển dụng</a>}
                <Link to={ROUTES.USER.HOME} onClick={() => setOpenMenu(false)}>Việc làm mới nhất</Link>
                <Link to={ROUTES.CV.TEMPLATES} onClick={() => setOpenMenu(false)}>Mẫu CV xin việc</Link>
                <Link to={ROUTES.CV.BUILDER} onClick={() => setOpenMenu(false)}>Tạo CV online</Link>
                <Link to={ROUTES.TOOLS.SKILL_ASSESSMENT} onClick={() => setOpenMenu(false)}><FiBarChart2 /> Đánh giá năng lực chuyên môn</Link>
                <Link to={ROUTES.TOOLS.CAREER_ORIENTATION} onClick={() => setOpenMenu(false)}><FiCompass /> Định hướng nghề nghiệp AI</Link>
                <Link to={ROUTES.HANDBOOK?.MARKET_TRENDS || "/cam-nang/thi-truong-va-xu-huong-tuyen-dung"} onClick={() => setOpenMenu(false)}><FiTrendingUp /> Thị trường và xu hướng tuyển dụng</Link>
                <Link to="/cam-nang/bi-kip-tim-viec" onClick={() => setOpenMenu(false)}><FiBookOpen /> Bí kíp tìm việc</Link>
                <Link to="/cam-nang/dinh-huong-nghe-nghiep" onClick={() => setOpenMenu(false)}><FiBookOpen /> Định hướng nghề nghiệp</Link>
                <Link to="/cam-nang/che-do-luong-thuong" onClick={() => setOpenMenu(false)}><FiBookOpen /> Chế độ lương thưởng</Link>
                <Link to="/cam-nang/kien-thuc-chuyen-nganh" onClick={() => setOpenMenu(false)}><FiBookOpen /> Kiến thức chuyên ngành</Link>
                <Link to="/cam-nang/hanh-trang-nghe-nghiep" onClick={() => setOpenMenu(false)}><FiBookOpen /> Hành trang nghề nghiệp</Link>
            </nav>}

            {/* Search bar */}
            <form className="header-search" role="search" ref={dropdownRef} onSubmit={submitSearch}
                onKeyDown={event => { if (event.key === "Escape") setShowCategory(false); }}>
                <div className="category-dropdown-wrapper">
                    <button type="button" className="category-btn" aria-label="Danh mục nghề" aria-expanded={showCategory} onClick={() => setShowCategory(!showCategory)}>
                        <IoIosList size={20} /> <span>Danh mục nghề</span>
                    </button>
                    {showCategory && (
                        <div className="category-dropdown-panel">
                            <JoblistDropdown onClose={() => { setKeyword(""); setShowCategory(false); }} />
                        </div>
                    )}
                </div>
                <input type="text" placeholder="Vị trí tuyển dụng, tên công ty" className="search-input"
                    value={keyword} onChange={event => setKeyword(event.target.value)} aria-label="Vị trí tuyển dụng, tên công ty" />

                <button type="submit" className="search-btn" aria-label="Tìm kiếm">
                    <IoIosSearch size={18} />
                    <span>Tìm kiếm</span>
                </button>
            </form>
        </header>
    );
};

export default memo(Header);
