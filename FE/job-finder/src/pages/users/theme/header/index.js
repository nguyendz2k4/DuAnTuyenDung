import { memo, useState, useRef, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { FiBell, FiMessageCircle, FiUser, FiLogOut, FiBarChart2, FiCompass } from "react-icons/fi";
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

    let auth = {};
    try {
        auth = useAuth() || {};
    } catch {
        auth = {};
    }
    const currentUser = auth.user || null;
    const isAuthenticated = Boolean(auth.isAuthenticated);
    const logout = auth.logout || (() => {});
    const avatarSrc = currentUser?.avatar || currentUser?.Avatar || null;

    useEffect(() => {
        setAvatarError(false);
    }, [avatarSrc]);

    const dropdownRef = useRef(null);
    const userMenuRef = useRef(null);

    let navigate = () => {};
    try {
        navigate = useNavigate();
    } catch {
        navigate = () => {};
    }

    const handleLogout = () => {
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
                                    <div className="user-dropdown">
                                        <div className="user-dropdown-item">
                                            <strong>{currentUser.full_name}</strong>
                                            <div style={{ fontSize: '12px', color: '#666' }}>{currentUser.email}</div>
                                        </div>
                                        <div className="user-dropdown-item logout" onClick={handleLogout}>
                                            <FiLogOut style={{ marginRight: 5 }} /> Đăng xuất
                                        </div>
                                    </div>
                                )}
                            </div>

                            {/* 2. Vạch ngăn cách */}
                            <div className="divider-vertical"></div>

                            {/* 3. Phần Nhà Tuyển Dụng */}
                            <div className="employer-section">
                                <span className="emp-text">
                                    {String(currentUser.role || currentUser.account_type || "").toLowerCase() === "employer"
                                        ? "Khu vực tuyển dụng"
                                        : currentUser.employerApprovalStatus === "pending"
                                        ? "Hồ sơ Nhà tuyển dụng"
                                        : "Bạn là nhà tuyển dụng?"}
                                </span>
                                {String(currentUser.role || currentUser.account_type || "").toLowerCase() === "employer" ? (
                                    <a href={getEmployerDashboardUrl("/")} className="emp-link">
                                        Vào dashboard »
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
                <Link to={ROUTES.USER.HOME} onClick={() => setOpenMenu(false)}>Việc làm mới nhất</Link>
                <Link to={ROUTES.CV.TEMPLATES} onClick={() => setOpenMenu(false)}>Mẫu CV xin việc</Link>
                <Link to={ROUTES.CV.BUILDER} onClick={() => setOpenMenu(false)}>Tạo CV online</Link>
                <Link to={ROUTES.TOOLS.SKILL_ASSESSMENT} onClick={() => setOpenMenu(false)}><FiBarChart2 /> Đánh giá năng lực chuyên môn</Link>
                <Link to={ROUTES.TOOLS.CAREER_ORIENTATION} onClick={() => setOpenMenu(false)}><FiCompass /> Định hướng nghề nghiệp AI</Link>
            </nav>}

            {/* Search bar */}
            <div className="header-search" ref={dropdownRef}>
                <div className="category-dropdown-wrapper">
                    <button className="category-btn" onClick={() => setShowCategory(!showCategory)}>
                        <IoIosList size={20} /> <span>Danh mục Nghề</span>
                    </button>
                    {showCategory && (
                        <div className="category-dropdown-panel">
                            <JoblistDropdown onClose={() => setShowCategory(false)} />
                        </div>
                    )}
                </div>
                <input type="text" placeholder="Vị trí tuyển dụng, tên công ty" className="search-input" />

                <button className="search-btn">
                    <IoIosSearch size={18} />
                    <span>Tìm kiếm</span>
                </button>
            </div>
        </header>
    );
};

export default memo(Header);
