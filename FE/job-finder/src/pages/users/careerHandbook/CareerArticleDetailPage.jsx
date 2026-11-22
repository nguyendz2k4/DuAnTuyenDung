import React, { useState, useEffect, useMemo, useRef } from "react";
import { Link, useParams, useNavigate } from "react-router-dom";
import {
    FiChevronRight,
    FiChevronDown,
    FiChevronUp,
    FiList,
    FiLink,
    FiSearch,
    FiMapPin,
    FiFileText,
    FiFolder,
    FiEdit3,
    FiAward,
    FiMail,
    FiBarChart2,
    FiCompass,
    FiCheck,
} from "react-icons/fi";
import { FaFacebookF, FaLinkedinIn, FaTwitter } from "react-icons/fa";
import articleService, {
    FALLBACK_CATEGORIES,
    FALLBACK_ARTICLES,
} from "../../../services/articleService";
import { ROUTES } from "../../../utils/router";
import "./CareerHandbook.scss";

const ORDERED_PILLS = [
    { name: "Định hướng nghề nghiệp", slug: "dinh-huong-nghe-nghiep" },
    { name: "Bí kíp tìm việc", slug: "bi-kip-tim-viec" },
    { name: "Chế độ lương thưởng", slug: "che-do-luong-thuong" },
    { name: "Kiến thức chuyên ngành", slug: "kien-thuc-chuyen-nganh" },
    { name: "Hành trang nghề nghiệp", slug: "hanh-trang-nghe-nghiep" },
    {
        name: "Thị trường và xu hướng tuyển dụng",
        slug: "thi-truong-va-xu-huong-tuyen-dung",
    },
];

const VIETNAMESE_DAYS = [
    "Chủ Nhật",
    "Thứ Hai",
    "Thứ Ba",
    "Thứ Tư",
    "Thứ Năm",
    "Thứ Sáu",
    "Thứ Bảy",
];

const formatFullVietnameseDateTime = (dateStr) => {
    if (!dateStr) return "Thứ Ba, 10/11/2026, 15:19";
    try {
        const d = new Date(dateStr);
        if (Number.isNaN(d.getTime())) return "Thứ Ba, 10/11/2026, 15:19";
        const dayName = VIETNAMESE_DAYS[d.getDay()];
        const day = String(d.getDate()).padStart(2, "0");
        const month = String(d.getMonth() + 1).padStart(2, "0");
        const year = d.getFullYear();
        const hours = String(d.getHours()).padStart(2, "0");
        const minutes = String(d.getMinutes()).padStart(2, "0");
        return `${dayName}, ${day}/${month}/${year}, ${hours}:${minutes}`;
    } catch {
        return "Thứ Ba, 10/11/2026, 15:19";
    }
};

/**
 * Tự động trích xuất danh sách thẻ <h2>, <h3> từ nội dung HTML để tạo Mục lục
 * và gắn id cố định vào từng thẻ để bấm vào cuộn mượt (scrollIntoView).
 */
const processHtmlWithToc = (rawHtml = "") => {
    if (!rawHtml) return { html: "", toc: [] };
    const toc = [];
    let index = 0;

    const processedHtml = rawHtml.replace(
        /<(h[23])([^>]*)>([\s\S]*?)<\/\1>/gi,
        (match, tagName, attrs, innerHtml) => {
            const level = tagName.toLowerCase() === "h2" ? 2 : 3;
            const plainText = innerHtml
                .replace(/<[^>]+>/g, "")
                .replace(/&amp;/g, "&")
                .replace(/&nbsp;/g, " ")
                .trim();
            const headingId = `toc-heading-${index++}`;
            if (plainText) {
                toc.push({
                    id: headingId,
                    text: plainText,
                    level,
                });
            }
            const cleanAttrs = attrs.replace(/\sid=["'][^"']*["']/i, "");
            return `<${tagName}${cleanAttrs} id="${headingId}">${innerHtml}</${tagName}>`;
        }
    );

    return { html: processedHtml, toc };
};

const SUPPORT_DOCS = [
    {
        label: "Sơ yếu lý lịch",
        icon: FiFileText,
        link: ROUTES.CV?.TEMPLATES || "/cv/templates",
    },
    {
        label: "Hồ sơ xin việc",
        icon: FiFolder,
        link: ROUTES.CV?.TEMPLATES || "/cv/templates",
    },
    {
        label: "Mẫu đơn xin việc",
        icon: FiEdit3,
        link: ROUTES.CV?.BUILDER || "/cv/builder",
    },
    {
        label: "Cách viết CV",
        icon: FiAward,
        link: ROUTES.CV?.BUILDER || "/cv/builder",
    },
    {
        label: "Cách gửi Email xin việc",
        icon: FiMail,
        link: "/cam-nang/bi-kip-tim-viec",
    },
];

const CareerArticleDetailPage = () => {
    const { slug } = useParams();
    const navigate = useNavigate();
    const tocBoxRef = useRef(null);

    const [categories, setCategories] = useState(FALLBACK_CATEGORIES);
    const [article, setArticle] = useState(
        () =>
            FALLBACK_ARTICLES.find((a) => a.slug === slug) ||
            FALLBACK_ARTICLES[3] ||
            FALLBACK_ARTICLES[0]
    );
    const [tocOpen, setTocOpen] = useState(true);
    const [copiedLink, setCopiedLink] = useState(false);

    // State cho khung "Tìm việc ngay" bên phải
    const [jobKeyword, setJobKeyword] = useState("");
    const [jobLocation, setJobLocation] = useState("");

    useEffect(() => {
        window.scrollTo({ top: 0, behavior: "smooth" });
    }, [slug]);

    useEffect(() => {
        let mounted = true;
        const fetchDetail = async () => {
            try {
                const [catRes, detailRes] = await Promise.all([
                    articleService.getCategories(),
                    articleService.getArticleDetail(slug),
                ]);
                if (!mounted) return;
                if (Array.isArray(catRes?.data) && catRes.data.length > 0) {
                    setCategories(catRes.data);
                }
                if (detailRes?.data) {
                    setArticle(detailRes.data);
                }
            } catch {
                if (mounted) {
                    const fallback =
                        FALLBACK_ARTICLES.find((a) => a.slug === slug) ||
                        FALLBACK_ARTICLES[3] ||
                        FALLBACK_ARTICLES[0];
                    setArticle(fallback);
                }
            }
        };
        fetchDetail();
        return () => {
            mounted = false;
        };
    }, [slug]);

    const pillCategories = useMemo(() => {
        return ORDERED_PILLS.map((pill) => {
            const matched = categories.find(
                (c) =>
                    c.slug === pill.slug ||
                    c.description === pill.slug ||
                    c.name?.toLowerCase() === pill.name.toLowerCase()
            );
            return matched ? { ...matched, slug: pill.slug, name: pill.name } : pill;
        });
    }, [categories]);

    const { html: processedContent, toc: tocItems } = useMemo(
        () => processHtmlWithToc(article?.content || ""),
        [article?.content]
    );

    const handleScrollToHeading = (headingId) => {
        const target = document.getElementById(headingId);
        if (target && typeof target.scrollIntoView === "function") {
            target.scrollIntoView({ behavior: "smooth", block: "start" });
        }
    };

    const handleScrollToTocBox = () => {
        setTocOpen(true);
        if (tocBoxRef.current && typeof tocBoxRef.current.scrollIntoView === "function") {
            tocBoxRef.current.scrollIntoView({ behavior: "smooth", block: "center" });
        }
    };

    const handleCopyLink = () => {
        const url = window.location.href;
        if (navigator?.clipboard?.writeText) {
            navigator.clipboard.writeText(url).catch(() => {});
        }
        setCopiedLink(true);
        setTimeout(() => setCopiedLink(false), 2000);
    };

    const handleShareSocial = (platform) => {
        const url = encodeURIComponent(window.location.href);
        const title = encodeURIComponent(article?.title || "Cẩm nang nghề nghiệp TopCV");
        let shareUrl = "";
        if (platform === "facebook") {
            shareUrl = `https://www.facebook.com/sharer/sharer.php?u=${url}`;
        } else if (platform === "linkedin") {
            shareUrl = `https://www.linkedin.com/sharing/share-offsite/?url=${url}`;
        } else if (platform === "twitter") {
            shareUrl = `https://twitter.com/intent/tweet?url=${url}&text=${title}`;
        }
        if (shareUrl) {
            window.open(shareUrl, "_blank", "noopener,noreferrer,width=600,height=500");
        }
    };

    const handleQuickJobSearch = (e) => {
        e.preventDefault();
        const params = new URLSearchParams();
        if (jobKeyword.trim()) params.set("keyword", jobKeyword.trim());
        if (jobLocation.trim()) params.set("location", jobLocation.trim());
        const queryString = params.toString();
        navigate(queryString ? `${ROUTES.USER.HOME}?${queryString}` : ROUTES.USER.HOME);
    };

    const activeCategorySlug =
        article?.categorySlug || "thi-truong-va-xu-huong-tuyen-dung";
    const activeCategoryName =
        article?.categoryName || "Thị trường và xu hướng tuyển dụng";

    const relatedArticles = useMemo(() => {
        if (Array.isArray(article?.relatedArticles) && article.relatedArticles.length > 0) {
            return article.relatedArticles;
        }
        return FALLBACK_ARTICLES.filter((a) => a.slug !== article?.slug).slice(0, 3);
    }, [article]);

    return (
        <div className="career-handbook-page career-article-detail-page">
            {/* 1. Thanh Category Pills ngang trên cùng */}
            <div className="handbook-category-bar">
                <div className="handbook-container">
                    <div
                        className="category-pills-scroll"
                        role="tablist"
                        aria-label="Danh mục Cẩm nang nghề nghiệp"
                    >
                        {pillCategories.map((cat) => {
                            const isActive = cat.slug === activeCategorySlug;
                            return (
                                <button
                                    key={cat.slug}
                                    type="button"
                                    role="tab"
                                    aria-selected={isActive}
                                    className={`category-pill ${isActive ? "is-active" : ""}`}
                                    onClick={() => navigate(`/cam-nang/${cat.slug}`)}
                                >
                                    {cat.name}
                                </button>
                            );
                        })}
                    </div>
                </div>
            </div>

            <div className="handbook-container handbook-detail-container">
                {/* 2. Breadcrumb đầy đủ 4 cấp chuẩn Ảnh mẫu 2 */}
                <nav className="handbook-breadcrumb" aria-label="Breadcrumb">
                    <Link to={ROUTES.USER.HOME} className="breadcrumb-link">
                        Trang chủ
                    </Link>
                    <FiChevronRight className="breadcrumb-sep" />
                    <Link to={ROUTES.HANDBOOK.HOME} className="breadcrumb-link">
                        Cẩm nang nghề nghiệp
                    </Link>
                    <FiChevronRight className="breadcrumb-sep" />
                    <Link
                        to={`/cam-nang/${activeCategorySlug}`}
                        className="breadcrumb-link"
                    >
                        {activeCategoryName}
                    </Link>
                    <FiChevronRight className="breadcrumb-sep" />
                    <span className="breadcrumb-current">{article?.title}</span>
                </nav>

                {/* 3. Layout 3 phần chuẩn Ảnh mẫu 2 & 3 */}
                <div className="article-detail-three-col">
                    {/* Cột 1: Sticky Share Bar bên trái (5 nút tròn dọc) */}
                    <aside
                        className="article-share-sidebar"
                        aria-label="Chia sẻ bài viết và điều hướng nhanh"
                    >
                        <div className="share-sticky-group">
                            <button
                                type="button"
                                className={`share-circle-btn ${copiedLink ? "is-copied" : ""}`}
                                onClick={handleCopyLink}
                                title={copiedLink ? "Đã sao chép liên kết!" : "Sao chép liên kết"}
                                aria-label="Sao chép liên kết bài viết"
                            >
                                {copiedLink ? <FiCheck /> : <FiLink />}
                            </button>
                            <button
                                type="button"
                                className="share-circle-btn"
                                onClick={() => handleShareSocial("facebook")}
                                title="Chia sẻ lên Facebook"
                                aria-label="Chia sẻ lên Facebook"
                            >
                                <FaFacebookF />
                            </button>
                            <button
                                type="button"
                                className="share-circle-btn"
                                onClick={() => handleShareSocial("linkedin")}
                                title="Chia sẻ lên LinkedIn"
                                aria-label="Chia sẻ lên LinkedIn"
                            >
                                <FaLinkedinIn />
                            </button>
                            <button
                                type="button"
                                className="share-circle-btn"
                                onClick={() => handleShareSocial("twitter")}
                                title="Chia sẻ lên Twitter"
                                aria-label="Chia sẻ lên Twitter"
                            >
                                <FaTwitter />
                            </button>
                            <button
                                type="button"
                                className="share-circle-btn toc-jump-btn"
                                onClick={handleScrollToTocBox}
                                title="Cuộn nhanh tới Mục lục"
                                aria-label="Cuộn nhanh tới Mục lục"
                            >
                                <FiList />
                            </button>
                        </div>
                    </aside>

                    {/* Cột 2: Nội dung chính bài viết (Giữa) */}
                    <main className="article-main-column">
                        <h1 className="article-detail-title">{article?.title}</h1>

                        <div className="article-detail-meta">
                            <Link
                                to={`/cam-nang/${activeCategorySlug}`}
                                className="meta-category-label"
                            >
                                {activeCategoryName.toUpperCase()}
                            </Link>
                            <span className="meta-datetime">
                                {formatFullVietnameseDateTime(article?.createdAt)}
                            </span>
                        </div>

                        {/* Khung "Mục lục" thu/mở (Collapsible Table of Contents) */}
                        {tocItems.length > 0 && (
                            <div
                                ref={tocBoxRef}
                                id="article-toc-box"
                                className={`article-toc-box ${tocOpen ? "is-open" : "is-collapsed"}`}
                            >
                                <button
                                    type="button"
                                    className="toc-header-btn"
                                    onClick={() => setTocOpen((prev) => !prev)}
                                    aria-expanded={tocOpen}
                                >
                                    <span className="toc-title-left">
                                        <FiList className="toc-list-icon" />
                                        <strong>Mục lục</strong>
                                    </span>
                                    <span className="toc-chevron-icon">
                                        {tocOpen ? <FiChevronUp /> : <FiChevronDown />}
                                    </span>
                                </button>

                                {tocOpen && (
                                    <ul className="toc-items-list">
                                        {tocItems.map((item) => (
                                            <li
                                                key={item.id}
                                                className={`toc-item toc-level-${item.level}`}
                                            >
                                                <button
                                                    type="button"
                                                    className="toc-link-btn"
                                                    onClick={() =>
                                                        handleScrollToHeading(item.id)
                                                    }
                                                >
                                                    {item.text}
                                                </button>
                                            </li>
                                        ))}
                                    </ul>
                                )}
                            </div>
                        )}

                        {/* Đoạn mở đầu tóm tắt in nghiêng nhẹ nếu có */}
                        {article?.summary && (
                            <p className="article-lead-summary">{article.summary}</p>
                        )}

                        {/* Nội dung bài viết (article-body) chứa H2/H3, ảnh + figcaption và Bảng so sánh xanh lá */}
                        <div
                            className="article-body"
                            dangerouslySetInnerHTML={{ __html: processedContent }}
                        />

                        {/* Bài viết liên quan cuối bài */}
                        {relatedArticles.length > 0 && (
                            <section className="related-articles-box">
                                <h2 className="related-heading">Bài viết liên quan</h2>
                                <div className="related-grid">
                                    {relatedArticles.map((rel) => (
                                        <Link
                                            key={rel.articleId || rel.slug}
                                            to={`/cam-nang/bai-viet/${rel.slug}`}
                                            className="related-item-card"
                                        >
                                            <img
                                                src={rel.thumbnailUrl}
                                                alt={rel.title}
                                                loading="lazy"
                                            />
                                            <div className="related-info">
                                                <span className="related-cat">
                                                    {rel.categoryName}
                                                </span>
                                                <h4>{rel.title}</h4>
                                            </div>
                                        </Link>
                                    ))}
                                </div>
                            </section>
                        )}
                    </main>

                    {/* Cột 3: Sticky Sidebar bên phải (Chuẩn Ảnh mẫu 2 & 3) */}
                    <aside className="article-right-sidebar">
                        <div className="sidebar-sticky-stack">
                            {/* Khung 1 — "Tìm việc ngay" */}
                            <div className="sidebar-widget search-job-widget">
                                <h3 className="widget-title">Tìm việc ngay</h3>
                                <form
                                    className="quick-job-search-form"
                                    onSubmit={handleQuickJobSearch}
                                >
                                    <div className="input-with-icon">
                                        <FiSearch className="field-icon" />
                                        <input
                                            type="text"
                                            value={jobKeyword}
                                            onChange={(e) => setJobKeyword(e.target.value)}
                                            placeholder="Vị trí tuyển dụng, tên công ty"
                                            aria-label="Vị trí tuyển dụng, tên công ty"
                                        />
                                    </div>
                                    <div className="input-with-icon">
                                        <FiMapPin className="field-icon" />
                                        <select
                                            value={jobLocation}
                                            onChange={(e) => setJobLocation(e.target.value)}
                                            aria-label="Chọn tỉnh/thành phố"
                                        >
                                            <option value="">Tất cả tỉnh/thành phố</option>
                                            <option value="Hà Nội">Hà Nội</option>
                                            <option value="Hồ Chí Minh">TP. Hồ Chí Minh</option>
                                            <option value="Đà Nẵng">Đà Nẵng</option>
                                            <option value="Remote">Làm việc từ xa (Remote)</option>
                                        </select>
                                    </div>
                                    <button type="submit" className="quick-search-submit-btn">
                                        Tìm kiếm ngay
                                    </button>
                                </form>
                            </div>

                            {/* Khung 2 — "Tài liệu hỗ trợ tìm việc" */}
                            <div className="sidebar-widget support-docs-widget">
                                <h3 className="widget-title">Tài liệu hỗ trợ tìm việc</h3>
                                <ul className="support-docs-list">
                                    {SUPPORT_DOCS.map((doc) => {
                                        const IconComp = doc.icon;
                                        return (
                                            <li key={doc.label}>
                                                <Link
                                                    to={doc.link}
                                                    className="support-doc-item"
                                                >
                                                    <span className="doc-icon-circle">
                                                        <IconComp />
                                                    </span>
                                                    <span className="doc-label">
                                                        {doc.label}
                                                    </span>
                                                </Link>
                                            </li>
                                        );
                                    })}
                                </ul>
                            </div>

                            {/* Khung 3 — Banner Công cụ AI */}
                            <div className="sidebar-tools-banners">
                                <Link
                                    to={ROUTES.TOOLS.SKILL_ASSESSMENT}
                                    className="tool-promo-banner banner-skill"
                                >
                                    <div className="banner-content">
                                        <span className="banner-tag">CÔNG CỤ AI</span>
                                        <h4>Công cụ đánh giá Năng lực chuyên môn AI</h4>
                                        <span className="banner-cta">
                                            Khám phá ngay <FiChevronRight />
                                        </span>
                                    </div>
                                    <div className="banner-illustration">
                                        <FiBarChart2 />
                                    </div>
                                </Link>

                                <Link
                                    to={ROUTES.TOOLS.CAREER_ORIENTATION}
                                    className="tool-promo-banner banner-orientation"
                                >
                                    <div className="banner-content">
                                        <span className="banner-tag">ĐỊNH HƯỚNG 1-1</span>
                                        <h4>Công cụ định hướng Nghề nghiệp AI</h4>
                                        <span className="banner-cta">
                                            Trải nghiệm ngay <FiChevronRight />
                                        </span>
                                    </div>
                                    <div className="banner-illustration">
                                        <FiCompass />
                                    </div>
                                </Link>
                            </div>
                        </div>
                    </aside>
                </div>
            </div>
        </div>
    );
};

export default CareerArticleDetailPage;
