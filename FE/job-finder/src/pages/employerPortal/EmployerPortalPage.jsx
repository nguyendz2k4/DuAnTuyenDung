import jobService from "../../services/jobService";
import React, { useState, useEffect, useMemo } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  FiGlobe,
  FiCheck,
  FiPhoneCall,
  FiMail,
  FiMapPin,
  FiShield,
  FiCpu,
  FiTrendingUp,
  FiAward,
  FiUsers,
  FiLayers,
  FiHelpCircle,
  FiChevronDown,
  FiChevronUp,
  FiArrowRight,
  FiLock,
  FiUser,
  FiBriefcase,
  FiCheckCircle,
  FiAlertCircle,
  FiSearch,
  FiCopy,
  FiEye,
  FiEyeOff,
  FiInfo,
} from "react-icons/fi";
import { useAuth } from "../../context/AuthContext";
import authService from "../../services/authService";
import {
  fetchVietnamProvinces,
  fetchVietnamWardsByProvinceSlug,
} from "../../services/openAdminDataService";
import { ROUTES, getEmployerDashboardUrl } from "../../utils/router";
import {
  PORTAL_CONTENT,
  PRICING_PACKAGES,
  COMPARISON_SECTIONS,
  HOTLINE_LIST,
} from "./employerPortalData";
import "./EmployerPortal.scss";

const resolveActiveTab = (pathname) => {
  if (pathname.includes("/bao-gia")) return "pricing";
  if (pathname.includes("/lien-he")) return "contact";
  if (pathname.includes("/ho-tro")) return "support";
  if (pathname.includes("/dang-ky")) return "register";
  if (pathname.includes("/dang-nhap")) return "login";
  return "solutions";
};

export default function EmployerPortalPage() {
  const location = useLocation();
  const [pricingPackages, setPricingPackages] = useState(PRICING_PACKAGES);
  useEffect(() => {
    let mounted = true;
    jobService.getPackages().then(result => {
      if (!mounted || !Array.isArray(result?.data)) return;
      setPricingPackages(PRICING_PACKAGES.map(pkg => {
        const live = result.data.find(item => item.name?.trim().toLowerCase() === pkg.code);
        if (live?.price == null) return pkg;
        const price = Number(live.price);
        return {
          ...pkg, price,
          priceLabelVi: price ? price.toLocaleString("vi-VN") + "đ" : "Miễn phí",
          priceLabelEn: price ? price.toLocaleString("en-US") + " VND" : "Free",
        };
      }));
    }).catch(() => { /* Use the default catalog while the API is offline. */ });
    return () => { mounted = false; };
  }, []);
  const navigate = useNavigate();
  let auth = {};
  try {
    auth = useAuth() || {};
  } catch {
    auth = {};
  }
  const { user: currentUser, isAuthenticated, login: authLogin } = auth;
  const isEmployerLogged =
    Boolean(isAuthenticated) &&
    String(currentUser?.role || currentUser?.account_type || "").toLowerCase() === "employer";
  const loggedUserEmail = String(currentUser?.email || currentUser?.Email || "").trim();
  const loggedUserFullName = String(
    currentUser?.full_name || currentUser?.fullName || currentUser?.FullName || ""
  ).trim();

  const [lang, setLang] = useState(() => {
    try {
      return localStorage.getItem("employer_portal_lang") || "vi";
    } catch {
      return "vi";
    }
  });
  const [langMenuOpen, setLangMenuOpen] = useState(false);
  const [copiedPhone, setCopiedPhone] = useState("");
  const [faqQuery, setFaqQuery] = useState("");
  const [openFaqIndex, setOpenFaqIndex] = useState(0);

  // Contact form state
  const [contactForm, setContactForm] = useState({
    fullName: "",
    email: "",
    phone: "",
    province: "",
    inquiryType: "",
    note: "",
  });
  const [contactStatus, setContactStatus] = useState({ loading: false, error: "", success: "" });

  // Register form state
  const [regForm, setRegForm] = useState(() => ({
    email: loggedUserEmail || "",
    password: "",
    confirmPassword: "",
    fullName: loggedUserFullName || "",
    gender: "Nam",
    phone: "",
    companyName: "",
    workLocation: "",
    ward: "",
    agreeTerms: false,
    agreeMarketing: false,
    agreeAccuracy: false,
    agreeNoDuplicate: false,
  }));
  const isUpgradingLoggedAccount =
    Boolean(isAuthenticated && loggedUserEmail) &&
    regForm.email.trim().toLowerCase() === loggedUserEmail.toLowerCase();

  useEffect(() => {
    if (isAuthenticated && (loggedUserEmail || loggedUserFullName)) {
      setRegForm((prev) => ({
        ...prev,
        email: prev.email || loggedUserEmail,
        fullName: prev.fullName || loggedUserFullName,
      }));
    }
  }, [isAuthenticated, loggedUserEmail, loggedUserFullName]);
  const [showRegPassword, setShowRegPassword] = useState(false);
  const [showRegConfirm, setShowRegConfirm] = useState(false);
  const [regStatus, setRegStatus] = useState({ loading: false, error: "", success: "" });

  // Login form state
  const [loginData, setLoginData] = useState({ userName: "", password: "" });
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [loginStatus, setLoginStatus] = useState({ loading: false, error: "" });

  // Open Admin Data API state (Provinces & Wards)
  const [provinces, setProvinces] = useState([]);
  const [loadingProvinces, setLoadingProvinces] = useState(false);
  const [wards, setWards] = useState([]);
  const [loadingWards, setLoadingWards] = useState(false);

  const activeTab = resolveActiveTab(location.pathname);
  const t = PORTAL_CONTENT[lang] || PORTAL_CONTENT.vi;

  useEffect(() => {
    try {
      localStorage.setItem("employer_portal_lang", lang);
    } catch {
      // ignore storage errors
    }
  }, [lang]);

  useEffect(() => {
    if (typeof window !== "undefined" && typeof window.scrollTo === "function") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }, [activeTab]);

  // Fetch 34 provinces from https://api.openadmindata.org/api/v1/vn/province.json
  useEffect(() => {
    let isMounted = true;
    setLoadingProvinces(true);
    fetchVietnamProvinces()
      .then((list) => {
        if (isMounted) {
          setProvinces(Array.isArray(list) ? list : []);
        }
      })
      .catch(() => {
        if (isMounted) {
          setProvinces([]);
        }
      })
      .finally(() => {
        if (isMounted) {
          setLoadingProvinces(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, []);

  // Fetch wards dynamically from https://api.openadmindata.org/api/v1/vn/province/{slug}.json when workLocation changes
  useEffect(() => {
    let isMounted = true;
    if (!regForm.workLocation) {
      setWards([]);
      setLoadingWards(false);
      return () => {
        isMounted = false;
      };
    }

    const matchedProvince = provinces.find(
      (p) =>
        p.name_local === regForm.workLocation ||
        p.name_en === regForm.workLocation ||
        p.slug === regForm.workLocation
    );

    if (!matchedProvince?.slug) {
      setWards([]);
      setLoadingWards(false);
      return () => {
        isMounted = false;
      };
    }

    setLoadingWards(true);
    fetchVietnamWardsByProvinceSlug(matchedProvince.slug)
      .then((list) => {
        if (isMounted) {
          setWards(Array.isArray(list) ? list : []);
        }
      })
      .catch(() => {
        if (isMounted) {
          setWards([]);
        }
      })
      .finally(() => {
        if (isMounted) {
          setLoadingWards(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [regForm.workLocation, provinces]);

  const filteredFaqs = useMemo(() => {
    const q = faqQuery.trim().toLowerCase();
    if (!q) return t.support.faqs;
    return t.support.faqs.filter(
      (item) => item.q.toLowerCase().includes(q) || item.a.toLowerCase().includes(q)
    );
  }, [faqQuery, t.support.faqs]);

  const handleLanguageChange = (nextLang) => {
    setLang(nextLang);
    setLangMenuOpen(false);
  };

  const handleCopyPhone = (phone) => {
    if (navigator?.clipboard?.writeText) {
      navigator.clipboard.writeText(phone).catch(() => {});
    }
    setCopiedPhone(phone);
    setTimeout(() => setCopiedPhone(""), 2000);
  };

  const handleSelectPackageFromPricing = (pkg) => {
    if (pkg.code === "standard") {
      navigate(ROUTES.EMPLOYER_PORTAL.REGISTER);
      return;
    }
    setContactForm((prev) => ({
      ...prev,
      inquiryType: "Tôi muốn tìm hiểu thêm về các gói dịch vụ",
      note:
        lang === "vi"
          ? `Tôi quan tâm và muốn đăng ký gói ${pkg.name} (${pkg.priceLabelVi}).`
          : `I am interested in activating the ${pkg.name} package (${pkg.priceLabelEn}).`,
    }));
    navigate(ROUTES.EMPLOYER_PORTAL.CONTACT);
  };

  const handleContactSubmit = async (e) => {
    e.preventDefault();
    setContactStatus({ loading: false, error: "", success: "" });

    if (
      !contactForm.fullName.trim() ||
      !contactForm.email.trim() ||
      !contactForm.phone.trim() ||
      !contactForm.province ||
      !contactForm.inquiryType
    ) {
      setContactStatus({
        loading: false,
        error:
          lang === "vi"
            ? "Vui lòng điền đầy đủ họ tên, email, số điện thoại, tỉnh/thành phố và nhu cầu tư vấn."
            : "Please fill in your full name, email, phone number, province/city, and consultation need.",
        success: "",
      });
      return;
    }

    setContactStatus({ loading: true, error: "", success: "" });
    try {
      const res = await authService.submitEmployerInquiry(contactForm);
      if (!res?.success) throw new Error(res?.message);
      setContactStatus({
        loading: false,
        error: "",
        success:
          res?.message ||
          (lang === "vi"
            ? "Đã gửi yêu cầu tư vấn thành công! Chuyên viên tuyển dụng sẽ liên hệ với bạn sớm nhất."
            : "Your consultation request has been submitted! Our recruitment specialist will contact you shortly."),
      });
      setContactForm({
        fullName: "",
        email: "",
        phone: "",
        province: "",
        inquiryType: "",
        note: "",
      });
    } catch {
      setContactStatus({
        loading: false,
        success: "",
        error: lang === "vi"
          ? "Chưa gửi được yêu cầu tư vấn. Vui lòng thử lại."
          : "Your request could not be sent. Please try again.",
      });
    }
  };

  const handleRegisterChange = (e) => {
    const { name, value, type, checked } = e.target;
    setRegForm((prev) => {
      const next = {
        ...prev,
        [name]: type === "checkbox" ? checked : value,
      };
      if (name === "workLocation") {
        next.ward = "";
      }
      return next;
    });
  };

  const handleEmployerRegister = async (e) => {
    e.preventDefault();
    setRegStatus({ loading: false, error: "", success: "" });

    if (!regForm.email.trim()) {
      setRegStatus({ loading: false, error: "Vui lòng nhập email đăng nhập.", success: "" });
      return;
    }
    if (
      isAuthenticated &&
      loggedUserEmail &&
      regForm.email.trim().toLowerCase() !== loggedUserEmail.toLowerCase()
    ) {
      setRegStatus({
        loading: false,
        error: `Tài khoản đang đăng nhập (${loggedUserEmail}) không trùng với email đăng ký. Vui lòng dùng đúng email đang đăng nhập để chuyển đổi sang vai trò Nhà tuyển dụng.`,
        success: "",
      });
      return;
    }
    const hasPasswordInput = Boolean(regForm.password || regForm.confirmPassword);
    if (!isUpgradingLoggedAccount || hasPasswordInput) {
      if (!regForm.password || regForm.password.length < 6) {
        setRegStatus({ loading: false, error: "Mật khẩu phải có ít nhất 6 ký tự.", success: "" });
        return;
      }
      if (regForm.password !== regForm.confirmPassword) {
        setRegStatus({ loading: false, error: "Mật khẩu xác nhận không khớp.", success: "" });
        return;
      }
    }
    if (!regForm.fullName.trim()) {
      setRegStatus({ loading: false, error: "Vui lòng nhập họ và tên nhà tuyển dụng.", success: "" });
      return;
    }
    if (!regForm.phone.trim()) {
      setRegStatus({ loading: false, error: "Vui lòng nhập số điện thoại cá nhân.", success: "" });
      return;
    }
    if (!regForm.companyName.trim()) {
      setRegStatus({ loading: false, error: "Vui lòng nhập tên công ty.", success: "" });
      return;
    }
    if (!regForm.workLocation) {
      setRegStatus({ loading: false, error: "Vui lòng chọn địa điểm làm việc (Tỉnh/Thành phố).", success: "" });
      return;
    }
    if (!regForm.ward) {
      setRegStatus({ loading: false, error: "Vui lòng chọn Phường/Xã.", success: "" });
      return;
    }
    if (!regForm.agreeTerms || !regForm.agreeAccuracy || !regForm.agreeNoDuplicate) {
      setRegStatus({
        loading: false,
        error: "Vui lòng đọc và tích chọn đồng ý với đầy đủ các Quy định, Chính sách quyền riêng tư và Điều khoản bắt buộc.",
        success: "",
      });
      return;
    }

    setRegStatus({ loading: true, error: "", success: "" });
    try {
      const response = await authService.registerEmployer(regForm);
      const token = response?.token || response?.Token;
      const approvalStatus =
        response?.approvalStatus ||
        response?.ApprovalStatus ||
        response?.user?.employerApprovalStatus ||
        "pending";
      const userObj = response?.user || response?.User || {
        id: response?.userId || response?.UserId || 1,
        full_name: regForm.fullName.trim(),
        email: regForm.email.trim(),
        role: "JobSeeker",
        employerApprovalStatus: approvalStatus,
      };

      if (authLogin && token) {
        authLogin(token, {
          ...userObj,
          full_name: userObj.full_name || userObj.fullName || regForm.fullName.trim(),
          role: userObj.role || userObj.Role || "JobSeeker",
          employerApprovalStatus: userObj.employerApprovalStatus || approvalStatus,
        });
      }

      if (
        String(userObj.role || userObj.Role || "").toLowerCase() === "employer" &&
        approvalStatus === "approved"
      ) {
        window.location.assign(getEmployerDashboardUrl("/"));
      } else {
        setRegStatus({
          loading: false,
          error: "",
          success:
            response?.Message ||
            response?.message ||
            "Đã gửi yêu cầu đăng ký Nhà tuyển dụng thành công! Vui lòng chờ Admin phê duyệt để truy cập vào Dashboard Nhà tuyển dụng.",
        });
      }
    } catch (err) {
      const data = err?.response?.data;
      let errMsg = "Đăng ký tài khoản Nhà tuyển dụng thất bại. Vui lòng kiểm tra lại thông tin.";
      if (data?.errors) {
        errMsg = Object.values(data.errors).flat()[0] || errMsg;
      } else if (Array.isArray(data?.Errors) && data.Errors.length > 0) {
        errMsg = data.Errors[0];
      } else if (data?.Message || data?.message || data?.Error) {
        errMsg = data.Message || data.message || data.Error;
      }
      setRegStatus({ loading: false, error: errMsg, success: "" });
    }
  };

  const handleEmployerLogin = async (e) => {
    e.preventDefault();
    setLoginStatus({ loading: true, error: "" });
    try {
      const data = await authService.login(loginData.userName.trim(), loginData.password);
      if (authLogin) {
        authLogin(data.token, data.user);
      }
      const role = String(data.user?.role || data.user?.account_type || "").toLowerCase();
      if (role === "employer" || role === "admin") {
        window.location.assign(getEmployerDashboardUrl("/"));
      } else if (data.user?.employerApprovalStatus === "pending") {
        setLoginStatus({
          loading: false,
          error:
            "Yêu cầu đăng ký Nhà tuyển dụng của bạn đang chờ Admin phê duyệt. Sau khi được duyệt, bạn có thể bấm 'Vào dashboard' để quản lý tuyển dụng.",
        });
      } else {
        navigate(ROUTES.USER.HOME);
      }
    } catch (err) {
      const data = err?.response?.data;
      setLoginStatus({
        loading: false,
        error: data?.message || data?.Message || "Email hoặc mật khẩu không chính xác.",
      });
    }
  };

  const renderComparisonCell = (cell) => {
    if (!cell || cell.type === "dash") {
      return <span className="cmp-dash">--</span>;
    }
    if (cell.type === "check") {
      return (
        <span className="cmp-check" aria-label="Có hỗ trợ">
          <FiCheck />
        </span>
      );
    }
    if (cell.type === "green") {
      return (
        <span className="cmp-badge cmp-badge--green">
          {lang === "vi" ? cell.textVi : cell.textEn}
        </span>
      );
    }
    if (cell.type === "yellow") {
      return (
        <div className="cmp-stack">
          <span className="cmp-badge cmp-badge--yellow">
            {lang === "vi" ? cell.textVi : cell.textEn}
          </span>
          <small className="cmp-subtext">{lang === "vi" ? cell.subVi : cell.subEn}</small>
        </div>
      );
    }
    if (cell.type === "text-sub") {
      return (
        <div className="cmp-stack">
          <strong className="cmp-strong">{lang === "vi" ? cell.textVi : cell.textEn}</strong>
          <small className="cmp-subtext">{lang === "vi" ? cell.subVi : cell.subEn}</small>
        </div>
      );
    }
    if (cell.type === "warranty") {
      const raw = lang === "vi" ? cell.textVi : cell.textEn;
      return <strong className="cmp-warranty">{raw}</strong>;
    }
    if (cell.type === "limit") {
      return (
        <span className="cmp-badge cmp-badge--limit">
          {lang === "vi" ? cell.textVi : cell.textEn}
        </span>
      );
    }
    return <strong className="cmp-strong">{lang === "vi" ? cell.textVi : cell.textEn}</strong>;
  };

  return (
    <div className="employer-portal" data-testid="employer-portal-page">
      {/* HEADER & STICKY NAVBAR */}
      <header className="ep-header">
        <div className="ep-header__inner">
          <div className="ep-header__left">
            <Link to={ROUTES.EMPLOYER_PORTAL.SOLUTIONS} className="ep-brand">
              <div className="ep-brand__logo">
                <span className="ep-brand__mark">TJ</span>
              </div>
              <div className="ep-brand__text">
                <span className="ep-brand__name">TopJob</span>
                <span className="ep-brand__tag">{t.brandSubtitle}</span>
              </div>
            </Link>

            <nav className="ep-nav" aria-label="Điều hướng cổng nhà tuyển dụng">
              <Link
                to={ROUTES.EMPLOYER_PORTAL.SOLUTIONS}
                className={`ep-nav__link ${activeTab === "solutions" ? "is-active" : ""}`}
              >
                {t.nav.solutions}
              </Link>
              <Link
                to={ROUTES.EMPLOYER_PORTAL.PRICING}
                className={`ep-nav__link ${activeTab === "pricing" ? "is-active" : ""}`}
              >
                {t.nav.pricing}
              </Link>
              <Link
                to={ROUTES.EMPLOYER_PORTAL.CONTACT}
                className={`ep-nav__link ${activeTab === "contact" ? "is-active" : ""}`}
              >
                {t.nav.contact}
              </Link>
              <Link
                to={ROUTES.EMPLOYER_PORTAL.SUPPORT}
                className={`ep-nav__link ${activeTab === "support" ? "is-active" : ""}`}
              >
                {t.nav.support}
              </Link>
            </nav>
          </div>

          <div className="ep-header__right">
            {/* Language Switcher */}
            <div className="ep-lang">
              <button
                type="button"
                className="ep-lang__btn"
                onClick={() => setLangMenuOpen((prev) => !prev)}
                aria-expanded={langMenuOpen}
                aria-label="Chọn ngôn ngữ hiển thị"
                data-testid="ep-lang-toggle"
              >
                <FiGlobe className="ep-lang__icon" />
                <span className="ep-lang__code">{lang === "vi" ? "VN" : "EN"}</span>
                <span className="ep-lang__label">{t.nav.langLabel}</span>
                <FiChevronDown />
              </button>

              {langMenuOpen && (
                <div className="ep-lang__menu" role="menu">
                  <button
                    type="button"
                    role="menuitem"
                    className={`ep-lang__option ${lang === "vi" ? "is-selected" : ""}`}
                    onClick={() => handleLanguageChange("vi")}
                  >
                    <span className="ep-lang__badge">VN</span>
                    <span>Tiếng Việt</span>
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    className={`ep-lang__option ${lang === "en" ? "is-selected" : ""}`}
                    onClick={() => handleLanguageChange("en")}
                  >
                    <span className="ep-lang__badge">EN</span>
                    <span>English</span>
                  </button>
                </div>
              )}
            </div>

            {isEmployerLogged ? (
              <a href={getEmployerDashboardUrl("/")} className="ep-btn ep-btn--primary">
                <FiBriefcase />
                <span>{t.nav.dashboard}</span>
              </a>
            ) : currentUser?.employerApprovalStatus === "pending" ? (
              <span className="ep-btn ep-btn--outline" title="Yêu cầu Nhà tuyển dụng đang chờ Admin phê duyệt">
                ⏳ Chờ Admin duyệt NTD
              </span>
            ) : (
              <>
                <Link
                  to={ROUTES.EMPLOYER_PORTAL.LOGIN}
                  className={`ep-btn ep-btn--outline ${activeTab === "login" ? "is-active" : ""}`}
                >
                  {t.nav.login}
                </Link>
                <Link
                  to={ROUTES.EMPLOYER_PORTAL.REGISTER}
                  className={`ep-btn ep-btn--primary ${activeTab === "register" ? "is-active" : ""}`}
                >
                  {t.nav.register}
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* MAIN VIEW CONTENT */}
      <main className="ep-main">
        {/* ==================== TAB 1: GIẢI PHÁP (SOLUTIONS) ==================== */}
        {activeTab === "solutions" && (
          <div className="ep-view ep-view--solutions">
            {/* Hero Section */}
            <section className="ep-hero">
              <div className="ep-container ep-hero__grid">
                <div className="ep-hero__content">
                  <div className="ep-pill-badge">
                    <FiCpu />
                    <span>{t.hero.badge}</span>
                  </div>
                  <h1 className="ep-hero__title">{t.hero.title}</h1>
                  <p className="ep-hero__subtitle">{t.hero.subtitle}</p>
                  <div className="ep-hero__actions">
                    <Link to={ROUTES.EMPLOYER_PORTAL.REGISTER} className="ep-btn ep-btn--primary ep-btn--lg">
                      <span>{t.hero.ctaPrimary}</span>
                      <FiArrowRight />
                    </Link>
                    <Link to={ROUTES.EMPLOYER_PORTAL.PRICING} className="ep-btn ep-btn--ghost ep-btn--lg">
                      <span>{t.hero.ctaSecondary}</span>
                    </Link>
                  </div>

                  <div className="ep-hero__stats">
                    {t.hero.stats.map((st, idx) => (
                      <div key={idx} className="ep-stat-card">
                        <strong className="ep-stat-card__value">{st.value}</strong>
                        <span className="ep-stat-card__label">{st.label}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="ep-hero__visual" aria-hidden="true">
                  <div className="ep-visual-card ep-visual-card--main">
                    <div className="ep-visual-card__header">
                      <span className="ep-dot ep-dot--green" />
                      <strong>Toppy AI Recruitment Engine</strong>
                      <span className="ep-tag-green">98% Match</span>
                    </div>
                    <div className="ep-visual-card__body">
                      <div className="ep-candidate-preview">
                        <div className="ep-candidate-preview__avatar">SN</div>
                        <div>
                          <h4>Senior Fullstack Architect (8+ năm KN)</h4>
                          <p>Đề xuất tự động bởi AI • Khớp 14/14 kỹ năng cốt lõi</p>
                        </div>
                      </div>
                      <div className="ep-progress-bars">
                        <div className="ep-progress-row">
                          <span>Mức độ phù hợp JD (AI Matching)</span>
                          <strong>98%</strong>
                        </div>
                        <div className="ep-progress-track">
                          <div className="ep-progress-fill" style={{ width: "98%" }} />
                        </div>
                      </div>
                      <div className="ep-visual-pills">
                        <span>Nền xanh ưu tiên</span>
                        <span>Top Job Alert</span>
                        <span>Bảo hành CV</span>
                      </div>
                    </div>
                  </div>

                  <div className="ep-visual-card ep-visual-card--floating-top">
                    <FiAward className="ep-float-icon" />
                    <div>
                      <strong>Gói Pro & Ultra</strong>
                      <span>Đẩy top 14 lần khung giờ vàng</span>
                    </div>
                  </div>

                  <div className="ep-visual-card ep-visual-card--floating-bottom">
                    <FiLayers className="ep-float-icon" />
                    <div>
                      <strong>Truyền thông Tòa nhà & Thang máy</strong>
                      <span>12.000+ màn hình LCD phủ sóng toàn quốc</span>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* Section 1: Tuyển ứng viên phù hợp cùng với AI */}
            <section className="ep-section">
              <div className="ep-container">
                <div className="ep-section__head">
                  <span className="ep-section__tag">{t.solutions.aiSection.tag}</span>
                  <h2 className="ep-section__title">{t.solutions.aiSection.title}</h2>
                  <p className="ep-section__desc">{t.solutions.aiSection.desc}</p>
                </div>

                <div className="ep-grid-3">
                  {t.solutions.aiSection.cards.map((card, index) => (
                    <article key={index} className="ep-feature-card">
                      <div className="ep-feature-card__icon">
                        {index === 0 ? <FiCpu /> : index === 1 ? <FiUsers /> : <FiTrendingUp />}
                      </div>
                      <h3 className="ep-feature-card__title">{card.title}</h3>
                      <p className="ep-feature-card__desc">{card.desc}</p>
                      <div className="ep-feature-card__metric">
                        <FiCheckCircle />
                        <span>{card.metric}</span>
                      </div>
                    </article>
                  ))}
                </div>
              </div>
            </section>

            {/* Section 2: Tiện ích & Hệ sinh thái tuyển dụng */}
            <section className="ep-section ep-section--tinted">
              <div className="ep-container">
                <div className="ep-section__head">
                  <span className="ep-section__tag">{t.solutions.ecosystemSection.tag}</span>
                  <h2 className="ep-section__title">{t.solutions.ecosystemSection.title}</h2>
                  <p className="ep-section__desc">{t.solutions.ecosystemSection.desc}</p>
                </div>

                <div className="ep-bento-grid">
                  {t.solutions.ecosystemSection.items.map((item, idx) => (
                    <div key={idx} className="ep-bento-item">
                      <span className="ep-bento-item__number">0{idx + 1}</span>
                      <h3>{item.title}</h3>
                      <p>{item.desc}</p>
                    </div>
                  ))}
                </div>
              </div>
            </section>

            {/* Section 3: Giới thiệu dịch vụ trả phí chuyên nghiệp (Pro / Ultra) */}
            <section className="ep-section">
              <div className="ep-container">
                <div className="ep-pro-showcase">
                  <div className="ep-pro-showcase__info">
                    <span className="ep-section__tag">{t.solutions.proServiceSection.tag}</span>
                    <h2>{t.solutions.proServiceSection.title}</h2>
                    <p>{t.solutions.proServiceSection.desc}</p>
                    <ul className="ep-check-list">
                      {t.solutions.proServiceSection.perks.map((perk, idx) => (
                        <li key={idx}>
                          <span className="ep-check-list__icon">
                            <FiCheck />
                          </span>
                          <span>{perk}</span>
                        </li>
                      ))}
                    </ul>
                    <Link to={ROUTES.EMPLOYER_PORTAL.PRICING} className="ep-btn ep-btn--primary ep-btn--lg">
                      <span>{t.solutions.proServiceSection.cta}</span>
                      <FiArrowRight />
                    </Link>
                  </div>

                  <div className="ep-pro-showcase__cards">
                    {pricingPackages.map((pkg) => (
                      <div
                        key={pkg.code}
                        className={`ep-mini-pkg ${pkg.recommended ? "ep-mini-pkg--highlight" : ""}`}
                      >
                        <div className="ep-mini-pkg__top">
                          <strong>{pkg.name}</strong>
                          <span className="ep-mini-pkg__badge">
                            {lang === "vi" ? pkg.badgeVi : pkg.badgeEn}
                          </span>
                        </div>
                        <div className="ep-mini-pkg__price">
                          {lang === "vi" ? pkg.priceLabelVi : pkg.priceLabelEn}
                        </div>
                        <p className="ep-mini-pkg__sub">
                          {lang === "vi" ? pkg.subPriceVi : pkg.subPriceEn}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </section>

            {/* Section 4: NỀN TẢNG DÀNH RIÊNG CHO ỨNG VIÊN NHIỀU NĂM KINH NGHIỆM */}
            <section className="ep-section ep-section--senior">
              <div className="ep-container">
                <div className="ep-highlight-banner">
                  <div className="ep-highlight-banner__header">
                    <span className="ep-pill-badge ep-pill-badge--emerald">
                      <FiAward />
                      <span>{t.solutions.seniorPlatformSection.badge}</span>
                    </span>
                    <h2>{t.solutions.seniorPlatformSection.title}</h2>
                    <p>{t.solutions.seniorPlatformSection.subtitle}</p>
                  </div>

                  <div className="ep-grid-3">
                    {t.solutions.seniorPlatformSection.points.map((pt, idx) => (
                      <div key={idx} className="ep-senior-card">
                        <div className="ep-senior-card__badge">Senior / C-Level</div>
                        <h3>{pt.title}</h3>
                        <p>{pt.desc}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </section>

            {/* Section 5: CHIẾN DỊCH TRUYỀN THÔNG ĐẶC THÙ: TRUYỀN THÔNG TOÀ NHÀ, THANG MÁY */}
            <section className="ep-section">
              <div className="ep-container">
                <div className="ep-media-campaign">
                  <div className="ep-media-campaign__content">
                    <span className="ep-pill-badge">
                      <FiLayers />
                      <span>{t.solutions.mediaCampaignSection.badge}</span>
                    </span>
                    <h2>{t.solutions.mediaCampaignSection.title}</h2>
                    <p>{t.solutions.mediaCampaignSection.subtitle}</p>

                    <div className="ep-media-campaign__grid">
                      {t.solutions.mediaCampaignSection.highlights.map((item, idx) => (
                        <div key={idx} className="ep-media-stat">
                          <strong>{item.stat}</strong>
                          <p>{item.desc}</p>
                        </div>
                      ))}
                    </div>

                    <div className="ep-media-campaign__actions">
                      <Link to={ROUTES.EMPLOYER_PORTAL.CONTACT} className="ep-btn ep-btn--primary ep-btn--lg">
                        <span>
                          {lang === "vi"
                            ? "Nhận báo giá Chiến dịch Truyền thông Tòa nhà"
                            : "Request Building & Elevator Media Quote"}
                        </span>
                        <FiArrowRight />
                      </Link>
                    </div>
                  </div>
                </div>
              </div>
            </section>
          </div>
        )}

        {/* ==================== TAB 2: BÁO GIÁ (PRICING) ==================== */}
        {activeTab === "pricing" && (
          <div className="ep-view ep-view--pricing">
            <section className="ep-section">
              <div className="ep-container">
                <div className="ep-section__head">
                  <span className="ep-section__tag">{t.pricing.tag}</span>
                  <h1 className="ep-section__title">{t.pricing.title}</h1>
                  <p className="ep-section__desc">{t.pricing.subtitle}</p>
                </div>

                {/* 4 Pricing Cards: Standard, Plus, Pro, Ultra */}
                <div className="ep-pricing-grid">
                  {pricingPackages.map((pkg) => {
                    const highlights = lang === "vi" ? pkg.highlightsVi : pkg.highlightsEn;
                    return (
                      <article
                        key={pkg.code}
                        className={`ep-price-card ep-price-card--${pkg.tone} ${
                          pkg.recommended ? "is-popular" : ""
                        }`}
                        data-testid={`pricing-card-${pkg.code}`}
                      >
                        <div className="ep-price-card__top">
                          <span className="ep-price-card__badge">
                            {lang === "vi" ? pkg.badgeVi : pkg.badgeEn}
                          </span>
                          <h2 className="ep-price-card__name">{pkg.name}</h2>
                          <div className="ep-price-card__price">
                            {lang === "vi" ? pkg.priceLabelVi : pkg.priceLabelEn}
                          </div>
                          <p className="ep-price-card__sub">
                            {lang === "vi" ? pkg.subPriceVi : pkg.subPriceEn}
                          </p>
                        </div>

                        <ul className="ep-price-card__features">
                          {highlights.map((line, i) => (
                            <li key={i}>
                              <FiCheck className="ep-price-card__check" />
                              <span>{line}</span>
                            </li>
                          ))}
                        </ul>

                        <div className="ep-price-card__footer">
                          <button
                            type="button"
                            className={`ep-btn ${
                              pkg.recommended || pkg.code === "ultra"
                                ? "ep-btn--primary"
                                : "ep-btn--outline"
                            } ep-btn--full`}
                            onClick={() => handleSelectPackageFromPricing(pkg)}
                          >
                            {pkg.code === "standard" ? t.pricing.freeBtn : t.pricing.contactBtn}
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>

                {/* Detailed Feature Comparison Table matching uploaded screenshots */}
                <div className="ep-compare-block">
                  <div className="ep-compare-block__head">
                    <h2>{t.pricing.compareTitle}</h2>
                    <p>{t.pricing.compareSubtitle}</p>
                  </div>

                  <div className="ep-table-wrapper">
                    <table className="ep-compare-table">
                      <thead>
                        <tr>
                          <th className="ep-compare-table__criteria-head">
                            {lang === "vi" ? "Danh mục quyền lợi & tính năng" : "Features & Benefits"}
                          </th>
                          {pricingPackages.map((pkg) => (
                            <th key={pkg.code} className="ep-compare-table__pkg-head">
                              <div className="ep-compare-table__pkg-title">{pkg.name}</div>
                              <div className="ep-compare-table__pkg-price">
                                {lang === "vi" ? pkg.priceLabelVi : pkg.priceLabelEn}
                              </div>
                              <button
                                type="button"
                                className={`ep-table-cta ${
                                  pkg.code === "ultra" || pkg.code === "pro" ? "is-solid" : ""
                                }`}
                                onClick={() => handleSelectPackageFromPricing(pkg)}
                              >
                                {t.pricing.contactBtn}
                              </button>
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {COMPARISON_SECTIONS.map((sec, sIdx) => (
                          <React.Fragment key={sIdx}>
                            {sec.groupTitleVi && (
                              <tr className="ep-compare-table__group-row">
                                <td colSpan={5}>
                                  <span>
                                    {lang === "vi" ? sec.groupTitleVi : sec.groupTitleEn}
                                  </span>
                                  {(sec.groupTitleVi.includes("Top Job Alert") ||
                                    sec.groupTitleVi.includes("Bảo hành")) && (
                                    <FiInfo className="ep-info-icon" aria-hidden="true" />
                                  )}
                                </td>
                              </tr>
                            )}
                            {sec.rows.map((row, rIdx) => (
                              <tr key={rIdx}>
                                <td className="ep-compare-table__label">
                                  {lang === "vi" ? row.labelVi : row.labelEn}
                                </td>
                                {pricingPackages.map((pkg) => (
                                  <td key={pkg.code} className="ep-compare-table__value">
                                    {renderComparisonCell(row.values[pkg.code])}
                                  </td>
                                ))}
                              </tr>
                            ))}
                          </React.Fragment>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </section>
          </div>
        )}

        {/* ==================== TAB 3: LIÊN HỆ (CONTACT) ==================== */}
        {activeTab === "contact" && (
          <div className="ep-view ep-view--contact">
            <section className="ep-section">
              <div className="ep-container">
                <div className="ep-section__head">
                  <span className="ep-section__tag">{t.contact.tag}</span>
                  <h1 className="ep-section__title">{t.contact.title}</h1>
                  <p className="ep-section__desc">{t.contact.subtitle}</p>
                </div>

                <div className="ep-contact-layout">
                  {/* Left: Consultation Form */}
                  <div className="ep-contact-card">
                    <h2>{t.contact.formTitle}</h2>

                    {contactStatus.error && (
                      <div className="ep-alert ep-alert--error" role="alert">
                        <FiAlertCircle />
                        <span>{contactStatus.error}</span>
                      </div>
                    )}

                    {contactStatus.success && (
                      <div className="ep-alert ep-alert--success" role="status">
                        <FiCheckCircle />
                        <span>{contactStatus.success}</span>
                      </div>
                    )}

                    <form className="ep-form" onSubmit={handleContactSubmit}>
                      <div className="ep-form__group">
                        <label htmlFor="contact-fullName">{t.contact.fullNameLabel} *</label>
                        <input
                          id="contact-fullName"
                          type="text"
                          placeholder={t.contact.fullNamePlaceholder}
                          value={contactForm.fullName}
                          onChange={(e) =>
                            setContactForm({ ...contactForm, fullName: e.target.value })
                          }
                          required
                        />
                      </div>

                      <div className="ep-form__row">
                        <div className="ep-form__group">
                          <label htmlFor="contact-email">{t.contact.emailLabel} *</label>
                          <input
                            id="contact-email"
                            type="email"
                            placeholder={t.contact.emailPlaceholder}
                            value={contactForm.email}
                            onChange={(e) =>
                              setContactForm({ ...contactForm, email: e.target.value })
                            }
                            required
                          />
                        </div>

                        <div className="ep-form__group">
                          <label htmlFor="contact-phone">{t.contact.phoneLabel} *</label>
                          <input
                            id="contact-phone"
                            type="tel"
                            placeholder={t.contact.phonePlaceholder}
                            value={contactForm.phone}
                            onChange={(e) =>
                              setContactForm({ ...contactForm, phone: e.target.value })
                            }
                            required
                          />
                        </div>
                      </div>

                      <div className="ep-form__row">
                        <div className="ep-form__group">
                          <label htmlFor="contact-province">{t.contact.provinceLabel} *</label>
                          <select
                            id="contact-province"
                            value={contactForm.province}
                            onChange={(e) =>
                              setContactForm({ ...contactForm, province: e.target.value })
                            }
                            disabled={loadingProvinces}
                            required
                          >
                            <option value="">
                              {loadingProvinces
                                ? lang === "vi"
                                  ? "Đang tải Tỉnh / Thành phố..."
                                  : "Loading Provinces / Cities..."
                                : t.contact.provincePlaceholder}
                            </option>
                            {provinces.map((prov) => (
                              <option key={prov.slug || prov.id} value={prov.name_local}>
                                {lang === "en" ? prov.name_en || prov.name_local : prov.name_local}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="ep-form__group">
                          <label htmlFor="contact-inquiry">{t.contact.inquiryLabel} *</label>
                          <select
                            id="contact-inquiry"
                            value={contactForm.inquiryType}
                            onChange={(e) =>
                              setContactForm({ ...contactForm, inquiryType: e.target.value })
                            }
                            required
                          >
                            <option value="">{t.contact.inquiryPlaceholder}</option>
                            {t.contact.inquiryOptions.map((opt) => (
                              <option key={opt} value={opt}>
                                {opt}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      <div className="ep-form__group">
                        <label htmlFor="contact-note">{t.contact.noteLabel}</label>
                        <textarea
                          id="contact-note"
                          rows={3}
                          placeholder={t.contact.notePlaceholder}
                          value={contactForm.note}
                          onChange={(e) => setContactForm({ ...contactForm, note: e.target.value })}
                        />
                      </div>

                      <button
                        type="submit"
                        className="ep-btn ep-btn--primary ep-btn--lg ep-btn--full"
                        disabled={contactStatus.loading}
                      >
                        {contactStatus.loading ? t.contact.submittingBtn : t.contact.submitBtn}
                      </button>
                    </form>
                  </div>

                  {/* Right: Hotline List */}
                  <aside className="ep-hotline-panel">
                    <div className="ep-hotline-panel__header">
                      <span className="ep-hotline-panel__icon">
                        <FiPhoneCall />
                      </span>
                      <div>
                        <h2>{t.contact.hotlineTitle}</h2>
                        <p>{t.contact.hotlineSubtitle}</p>
                      </div>
                    </div>

                    <div className="ep-hotline-list">
                      {HOTLINE_LIST.map((item) => (
                        <div
                          key={item.phone}
                          className={`ep-hotline-item ${item.featured ? "is-featured" : ""}`}
                        >
                          <div className="ep-hotline-item__info">
                            <span className="ep-hotline-item__name">
                              {lang === "vi" ? item.nameVi : item.nameEn}
                            </span>
                            <a href={`tel:${item.phone}`} className="ep-hotline-item__number">
                              {item.phone}
                            </a>
                            <small className="ep-hotline-item__region">
                              {lang === "vi" ? item.regionVi : item.regionEn}
                            </small>
                          </div>

                          <div className="ep-hotline-item__actions">
                            <button
                              type="button"
                              className="ep-copy-btn"
                              onClick={() => handleCopyPhone(item.phone)}
                              title="Sao chép số điện thoại"
                            >
                              <FiCopy />
                              <span>{copiedPhone === item.phone ? "Đã chép" : "Sao chép"}</span>
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </aside>
                </div>
              </div>
            </section>
          </div>
        )}

        {/* ==================== TAB 4: HỖ TRỢ (SUPPORT) ==================== */}
        {activeTab === "support" && (
          <div className="ep-view ep-view--support">
            <section className="ep-section">
              <div className="ep-container">
                <div className="ep-section__head">
                  <span className="ep-section__tag">{t.support.tag}</span>
                  <h1 className="ep-section__title">{t.support.title}</h1>
                  <p className="ep-section__desc">{t.support.subtitle}</p>
                </div>

                <div className="ep-support-search">
                  <FiSearch className="ep-support-search__icon" />
                  <input
                    type="search"
                    placeholder={t.support.searchPlaceholder}
                    value={faqQuery}
                    onChange={(e) => setFaqQuery(e.target.value)}
                  />
                </div>

                <div className="ep-grid-4">
                  {t.support.categories.map((cat, idx) => (
                    <div key={idx} className="ep-support-card">
                      <div className="ep-support-card__icon">
                        <FiHelpCircle />
                      </div>
                      <h3>{cat.title}</h3>
                      <p>{cat.desc}</p>
                    </div>
                  ))}
                </div>

                <div className="ep-faq-list">
                  {filteredFaqs.map((item, idx) => {
                    const isOpen = openFaqIndex === idx;
                    return (
                      <div key={idx} className={`ep-faq-item ${isOpen ? "is-open" : ""}`}>
                        <button
                          type="button"
                          className="ep-faq-item__question"
                          onClick={() => setOpenFaqIndex(isOpen ? -1 : idx)}
                          aria-expanded={isOpen}
                        >
                          <span>{item.q}</span>
                          {isOpen ? <FiChevronUp /> : <FiChevronDown />}
                        </button>
                        {isOpen && <div className="ep-faq-item__answer">{item.a}</div>}
                      </div>
                    );
                  })}
                </div>
              </div>
            </section>
          </div>
        )}

        {/* ==================== TAB 5: ĐĂNG KÝ NHÀ TUYỂN DỤNG (REGISTER) ==================== */}
        {activeTab === "register" && (
          <div className="ep-view ep-view--register">
            <section className="ep-section">
              <div className="ep-container ep-register-container">
                <div className="ep-register-card">
                  <div className="ep-register-card__header">
                    <h1>{t.register.title}</h1>
                    <p>{t.register.subtitle}</p>
                  </div>

                  {/* Khối Quy định */}
                  <div className="ep-regulation-box" data-testid="employer-regulation-box">
                    <div className="ep-regulation-box__title">
                      <FiShield />
                      <h2>{t.register.regulationTitle}</h2>
                    </div>
                    <ul className="ep-regulation-box__list">
                      {t.register.regulations.map((rule, idx) => (
                        <li key={idx}>{rule}</li>
                      ))}
                    </ul>
                  </div>

                  {isAuthenticated && loggedUserEmail && (
                    <div
                      className="ep-alert ep-alert--success"
                      role="status"
                      data-testid="employer-upgrade-notice"
                      style={{ marginBottom: "16px" }}
                    >
                      <FiInfo />
                      <span>
                        {lang === "vi"
                          ? `Bạn đang đăng nhập với tài khoản ${loggedUserEmail}. Khi đăng ký bằng chính email này, hệ thống sẽ chuyển đổi trực tiếp tài khoản của bạn sang vai trò Nhà tuyển dụng (không bắt buộc email công ty và không bị giới hạn chức năng).`
                          : `You are signed in as ${loggedUserEmail}. Registering with this email will directly upgrade your account role to Employer (no company email required and no feature restrictions).`}
                      </span>
                    </div>
                  )}

                  {regStatus.error && (
                    <div className="ep-alert ep-alert--error" role="alert">
                      <FiAlertCircle />
                      <span>{regStatus.error}</span>
                    </div>
                  )}

                  {regStatus.success && (
                    <div
                      className="ep-alert ep-alert--success"
                      role="status"
                      data-testid="employer-register-pending-success"
                    >
                      <FiCheckCircle />
                      <span>{regStatus.success}</span>
                    </div>
                  )}

                  <form className="ep-form ep-register-form" onSubmit={handleEmployerRegister}>
                    {/* Phần 1: Tài khoản & Chính sách dữ liệu cá nhân */}
                    <div className="ep-form-section">
                      <h3 className="ep-form-section__title">
                        <FiLock />
                        <span>{t.register.accountSectionTitle}</span>
                      </h3>

                      <div className="ep-privacy-notice">
                        <p>
                          {t.register.privacyIntroPrefix}
                          <a
                            href="https://tuyendung.topcv.vn/privacy-policy"
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            {t.register.privacyLinkText}
                          </a>
                          {t.register.privacyIntroMiddle}
                          <a
                            href="https://tuyendung.topcv.vn/term-of-services"
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            {t.register.termsLinkText}
                          </a>
                          {t.register.privacyIntroSuffix}
                        </p>

                        <label className="ep-checkbox">
                          <input
                            type="checkbox"
                            name="agreeTerms"
                            checked={regForm.agreeTerms}
                            onChange={handleRegisterChange}
                          />
                          <span>{t.register.consentPurpose1}</span>
                        </label>

                        <label className="ep-checkbox">
                          <input
                            type="checkbox"
                            name="agreeMarketing"
                            checked={regForm.agreeMarketing}
                            onChange={handleRegisterChange}
                          />
                          <span>{t.register.consentPurpose2}</span>
                        </label>
                      </div>

                      <div className="ep-form__group">
                        <label htmlFor="emp-reg-email">{t.register.emailLabel}</label>
                        <div className="ep-input-wrap">
                          <FiMail className="ep-input-wrap__icon" />
                          <input
                            id="emp-reg-email"
                            type="email"
                            name="email"
                            placeholder={t.register.emailPlaceholder}
                            value={regForm.email}
                            onChange={handleRegisterChange}
                            required
                          />
                        </div>
                      </div>

                      <div className="ep-form__row">
                        <div className="ep-form__group">
                          <label htmlFor="emp-reg-password">{t.register.passwordLabel}</label>
                          <div className="ep-input-wrap">
                            <FiLock className="ep-input-wrap__icon" />
                            <input
                              id="emp-reg-password"
                              type={showRegPassword ? "text" : "password"}
                              name="password"
                              placeholder={t.register.passwordPlaceholder}
                              value={regForm.password}
                              onChange={handleRegisterChange}
                              required={!isUpgradingLoggedAccount}
                            />
                            <button
                              type="button"
                              className="ep-input-wrap__toggle"
                              onClick={() => setShowRegPassword((v) => !v)}
                              aria-label="Hiện hoặc ẩn mật khẩu"
                            >
                              {showRegPassword ? <FiEyeOff /> : <FiEye />}
                            </button>
                          </div>
                        </div>

                        <div className="ep-form__group">
                          <label htmlFor="emp-reg-confirm">{t.register.confirmPasswordLabel}</label>
                          <div className="ep-input-wrap">
                            <FiLock className="ep-input-wrap__icon" />
                            <input
                              id="emp-reg-confirm"
                              type={showRegConfirm ? "text" : "password"}
                              name="confirmPassword"
                              placeholder={t.register.confirmPasswordPlaceholder}
                              value={regForm.confirmPassword}
                              onChange={handleRegisterChange}
                              required={!isUpgradingLoggedAccount}
                            />
                            <button
                              type="button"
                              className="ep-input-wrap__toggle"
                              onClick={() => setShowRegConfirm((v) => !v)}
                              aria-label="Hiện hoặc ẩn mật khẩu xác nhận"
                            >
                              {showRegConfirm ? <FiEyeOff /> : <FiEye />}
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Phần 2: Thông tin nhà tuyển dụng */}
                    <div className="ep-form-section">
                      <h3 className="ep-form-section__title">
                        <FiBriefcase />
                        <span>{t.register.employerInfoTitle}</span>
                      </h3>

                      <div className="ep-form__row">
                        <div className="ep-form__group">
                          <label htmlFor="emp-reg-fullname">{t.register.fullNameLabel}</label>
                          <div className="ep-input-wrap">
                            <FiUser className="ep-input-wrap__icon" />
                            <input
                              id="emp-reg-fullname"
                              type="text"
                              name="fullName"
                              placeholder={t.register.fullNamePlaceholder}
                              value={regForm.fullName}
                              onChange={handleRegisterChange}
                              required
                            />
                          </div>
                        </div>

                        <div className="ep-form__group">
                          <span className="ep-label-text">{t.register.genderLabel}</span>
                          <div className="ep-gender-group" role="radiogroup" aria-label={t.register.genderLabel}>
                            <label
                              className={`ep-gender-option ${
                                regForm.gender === "Nam" ? "is-checked" : ""
                              }`}
                            >
                              <input
                                type="radio"
                                name="gender"
                                value="Nam"
                                checked={regForm.gender === "Nam"}
                                onChange={handleRegisterChange}
                              />
                              <span>{t.register.genderMale}</span>
                            </label>
                            <label
                              className={`ep-gender-option ${
                                regForm.gender === "Nữ" ? "is-checked" : ""
                              }`}
                            >
                              <input
                                type="radio"
                                name="gender"
                                value="Nữ"
                                checked={regForm.gender === "Nữ"}
                                onChange={handleRegisterChange}
                              />
                              <span>{t.register.genderFemale}</span>
                            </label>
                          </div>
                        </div>
                      </div>

                      <div className="ep-form__row">
                        <div className="ep-form__group">
                          <label htmlFor="emp-reg-phone">{t.register.phoneLabel}</label>
                          <div className="ep-input-wrap">
                            <FiPhoneCall className="ep-input-wrap__icon" />
                            <input
                              id="emp-reg-phone"
                              type="tel"
                              name="phone"
                              placeholder={t.register.phonePlaceholder}
                              value={regForm.phone}
                              onChange={handleRegisterChange}
                              required
                            />
                          </div>
                        </div>

                        <div className="ep-form__group">
                          <label htmlFor="emp-reg-company">{t.register.companyLabel}</label>
                          <div className="ep-input-wrap">
                            <FiBriefcase className="ep-input-wrap__icon" />
                            <input
                              id="emp-reg-company"
                              type="text"
                              name="companyName"
                              placeholder={t.register.companyPlaceholder}
                              value={regForm.companyName}
                              onChange={handleRegisterChange}
                              required
                            />
                          </div>
                        </div>
                      </div>

                      <div className="ep-form__row">
                        <div className="ep-form__group">
                          <label htmlFor="emp-reg-location">{t.register.workLocationLabel}</label>
                          <div className="ep-input-wrap">
                            <FiMapPin className="ep-input-wrap__icon" />
                            <select
                              id="emp-reg-location"
                              name="workLocation"
                              value={regForm.workLocation}
                              onChange={handleRegisterChange}
                              disabled={loadingProvinces}
                              required
                            >
                              <option value="">
                                {loadingProvinces
                                  ? lang === "vi"
                                    ? "Đang tải Tỉnh / Thành phố..."
                                    : "Loading Provinces / Cities..."
                                  : t.register.workLocationPlaceholder}
                              </option>
                              {provinces.map((prov) => (
                                <option key={prov.slug || prov.id} value={prov.name_local}>
                                  {lang === "en" ? prov.name_en || prov.name_local : prov.name_local}
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>

                        <div className="ep-form__group">
                          <label htmlFor="emp-reg-ward">{t.register.wardLabel}</label>
                          <div className="ep-input-wrap">
                            <FiMapPin className="ep-input-wrap__icon" />
                            <select
                              id="emp-reg-ward"
                              name="ward"
                              value={regForm.ward}
                              onChange={handleRegisterChange}
                              disabled={!regForm.workLocation || loadingWards}
                              required
                            >
                              <option value="">
                                {loadingWards
                                  ? lang === "vi"
                                    ? "Đang tải Phường / Xã..."
                                    : "Loading Wards / Communes..."
                                  : t.register.wardPlaceholder}
                              </option>
                              {wards.map((w) => (
                                <option key={w.slug || w.id} value={w.name_local}>
                                  {lang === "en" ? w.name_en || w.name_local : w.name_local}
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Phần 3: Các chính sách bắt buộc khác trước khi gửi */}
                    <div className="ep-form-section ep-form-section--policies">
                      <h3 className="ep-form-section__title">
                        <FiCheckCircle />
                        <span>{t.register.extraPoliciesTitle}</span>
                      </h3>

                      <label className="ep-checkbox">
                        <input
                          type="checkbox"
                          name="agreeAccuracy"
                          checked={regForm.agreeAccuracy}
                          onChange={handleRegisterChange}
                        />
                        <span>{t.register.policyAccuracy}</span>
                      </label>

                      <label className="ep-checkbox">
                        <input
                          type="checkbox"
                          name="agreeNoDuplicate"
                          checked={regForm.agreeNoDuplicate}
                          onChange={handleRegisterChange}
                        />
                        <span>{t.register.policyNoDuplicate}</span>
                      </label>
                    </div>

                    <button
                      type="submit"
                      className="ep-btn ep-btn--primary ep-btn--lg ep-btn--full"
                      disabled={regStatus.loading}
                    >
                      {regStatus.loading ? t.register.submittingBtn : t.register.submitBtn}
                    </button>

                    <div className="ep-auth-switch">
                      <span>{t.register.haveAccountText}</span>
                      <Link to={ROUTES.EMPLOYER_PORTAL.LOGIN}>{t.register.loginNowLink}</Link>
                    </div>
                  </form>
                </div>
              </div>
            </section>
          </div>
        )}

        {/* ==================== TAB 6: ĐĂNG NHẬP NHÀ TUYỂN DỤNG (LOGIN) ==================== */}
        {activeTab === "login" && (
          <div className="ep-view ep-view--login">
            <section className="ep-section">
              <div className="ep-container ep-login-container">
                <div className="ep-login-card">
                  <h1>{t.login.title}</h1>
                  <p>{t.login.subtitle}</p>

                  {loginStatus.error && (
                    <div className="ep-alert ep-alert--error" role="alert">
                      <FiAlertCircle />
                      <span>{loginStatus.error}</span>
                    </div>
                  )}

                  <form className="ep-form" onSubmit={handleEmployerLogin}>
                    <div className="ep-form__group">
                      <label htmlFor="emp-login-user">{t.login.userNameLabel}</label>
                      <div className="ep-input-wrap">
                        <FiMail className="ep-input-wrap__icon" />
                        <input
                          id="emp-login-user"
                          type="text"
                          placeholder={t.login.userNamePlaceholder}
                          value={loginData.userName}
                          onChange={(e) =>
                            setLoginData({ ...loginData, userName: e.target.value })
                          }
                          required
                        />
                      </div>
                    </div>

                    <div className="ep-form__group">
                      <label htmlFor="emp-login-pass">{t.login.passwordLabel}</label>
                      <div className="ep-input-wrap">
                        <FiLock className="ep-input-wrap__icon" />
                        <input
                          id="emp-login-pass"
                          type={showLoginPassword ? "text" : "password"}
                          placeholder={t.login.passwordPlaceholder}
                          value={loginData.password}
                          onChange={(e) =>
                            setLoginData({ ...loginData, password: e.target.value })
                          }
                          required
                        />
                        <button
                          type="button"
                          className="ep-input-wrap__toggle"
                          onClick={() => setShowLoginPassword((v) => !v)}
                          aria-label="Hiện hoặc ẩn mật khẩu"
                        >
                          {showLoginPassword ? <FiEyeOff /> : <FiEye />}
                        </button>
                      </div>
                    </div>

                    <button
                      type="submit"
                      className="ep-btn ep-btn--primary ep-btn--lg ep-btn--full"
                      disabled={loginStatus.loading}
                    >
                      {loginStatus.loading ? t.login.submittingBtn : t.login.submitBtn}
                    </button>

                    <div className="ep-auth-switch">
                      <span>{t.login.noAccountText}</span>
                      <Link to={ROUTES.EMPLOYER_PORTAL.REGISTER}>{t.login.registerNowLink}</Link>
                    </div>
                  </form>
                </div>
              </div>
            </section>
          </div>
        )}
      </main>

      {/* FOOTER */}
      <footer className="ep-footer">
        <div className="ep-container ep-footer__inner">
          <div className="ep-footer__brand">
            <strong>TopJob Business</strong>
            <p>
              {lang === "vi"
                ? "Hệ sinh thái Tuyển dụng Thông minh ứng dụng AI & Truyền thông đa kênh dành cho Doanh nghiệp Việt Nam."
                : "AI-Powered Recruitment Ecosystem & Omnichannel Employer Branding for Enterprises."}
            </p>
          </div>
          <div className="ep-footer__links">
            <Link to={ROUTES.EMPLOYER_PORTAL.SOLUTIONS}>{t.nav.solutions}</Link>
            <Link to={ROUTES.EMPLOYER_PORTAL.PRICING}>{t.nav.pricing}</Link>
            <Link to={ROUTES.EMPLOYER_PORTAL.CONTACT}>{t.nav.contact}</Link>
            <Link to={ROUTES.EMPLOYER_PORTAL.SUPPORT}>{t.nav.support}</Link>
            <Link to={ROUTES.USER.HOME}>
              {lang === "vi" ? "Trang tìm việc Ứng viên" : "Candidate Job Board"}
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
