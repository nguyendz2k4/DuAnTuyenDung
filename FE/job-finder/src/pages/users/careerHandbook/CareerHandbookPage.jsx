import React, { useState, useEffect, useMemo } from "react";
import { Link, useParams, useNavigate } from "react-router-dom";
import {
    FiSearch,
    FiChevronRight,
    FiClock,
    FiEye,
    FiBookOpen,
    FiArrowRight,
    FiTrendingUp,
} from "react-icons/fi";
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

const formatDateVN = (dateStr) => {
    if (!dateStr) return "14/08/2026";
    try {
        const d = new Date(dateStr);
        if (Number.isNaN(d.getTime())) return "14/08/2026";
        const day = String(d.getDate()).padStart(2, "0");
        const month = String(d.getMonth() + 1).padStart(2, "0");
        const year = d.getFullYear();
        return `${day}/${month}/${year}`;
    } catch {
        return "14/08/2026";
    }
};

const CareerHandbookPage = () => {
    const { categorySlug } = useParams();
    const navigate = useNavigate();

    // Mặc định khi vào /cam-nang sẽ hiển thị nổi bật chuyên mục "Thị trường và xu hướng tuyển dụng"
    const activeSlug = categorySlug || "thi-truong-va-xu-huong-tuyen-dung";

    const [categories, setCategories] = useState(FALLBACK_CATEGORIES);
    const [articles, setArticles] = useState(FALLBACK_ARTICLES);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState("");
    const [showAllCategoriesInList, setShowAllCategoriesInList] = useState(false);

    useEffect(() => {
        let mounted = true;
        const loadData = async () => {
            setLoading(true);
            try {
                const [catRes, artRes] = await Promise.all([
                    articleService.getCategories(),
                    articleService.getArticles({ pageSize: 50 }),
                ]);
                if (!mounted) return;
                if (Array.isArray(catRes?.data) && catRes.data.length > 0) {
                    setCategories(catRes.data);
                }
                if (Array.isArray(artRes?.data) && artRes.data.length > 0) {
                    setArticles(artRes.data);
                } else {
                    setArticles(FALLBACK_ARTICLES);
                }
            } catch {
                if (mounted) {
                    setArticles(FALLBACK_ARTICLES);
                }
            } finally {
                if (mounted) setLoading(false);
            }
        };
        loadData();
        return () => {
            mounted = false;
        };
    }, []);

    // Sắp xếp thanh Category Pills đúng thứ tự chuẩn Ảnh mẫu 1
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

    const currentCategory = useMemo(() => {
        return (
            pillCategories.find((c) => c.slug === activeSlug) || {
                name: "Thị trường và xu hướng tuyển dụng",
                slug: "thi-truong-va-xu-huong-tuyen-dung",
            }
        );
    }, [pillCategories, activeSlug]);

    // Danh sách bài viết thuộc chuyên mục đang chọn
    const categoryArticles = useMemo(() => {
        const matched = articles.filter(
            (a) =>
                a.categorySlug === activeSlug ||
                a.categoryName?.toLowerCase() === currentCategory.name.toLowerCase()
        );
        if (matched.length >= 3) return matched;

        // Bổ sung bài viết mẫu để khung "Bài viết nổi bật" luôn đủ 3 thẻ chuẩn TopCV
        const fallbackForCat = FALLBACK_ARTICLES.filter(
            (a) =>
                a.categorySlug === activeSlug &&
                !matched.some((m) => m.slug === a.slug)
        );
        const combined = [...matched, ...fallbackForCat];
        if (combined.length >= 3) return combined;

        const remaining = articles.filter(
            (a) => !combined.some((m) => m.slug === a.slug)
        );
        return [...combined, ...remaining];
    }, [articles, activeSlug, currentCategory.name]);

    const featuredMain = categoryArticles[0] || FALLBACK_ARTICLES[0];
    const featuredSide = useMemo(() => {
        const side = categoryArticles.slice(1, 3);
        if (side.length === 2) return side;
        return FALLBACK_ARTICLES.slice(1, 3);
    }, [categoryArticles]);

    // Danh sách bài viết bên dưới (lọc theo từ khóa + chuyên mục hoặc tất cả)
    const filteredListArticles = useMemo(() => {
        const baseList = showAllCategoriesInList ? articles : categoryArticles;
        const pool =
            baseList.length > 0
                ? baseList
                : articles.length > 0
                ? articles
                : FALLBACK_ARTICLES;

        if (!searchTerm.trim()) {
            // Đảm bảo bài viết mẫu "Các hướng chuyển ngành của Content Marketing trong thời đại AI" luôn dễ thấy để người dùng bấm xem
            const contentAiArticle =
                articles.find(
                    (a) =>
                        a.slug ===
                        "cac-huong-chuyen-nganh-cua-content-marketing-trong-thoi-dai-ai"
                ) || FALLBACK_ARTICLES[3];
            if (
                contentAiArticle &&
                !pool.some((a) => a.slug === contentAiArticle.slug)
            ) {
                return [contentAiArticle, ...pool];
            }
            return pool;
        }

        const q = searchTerm.trim().toLowerCase();
        return articles.filter(
            (a) =>
                a.title?.toLowerCase().includes(q) ||
                a.summary?.toLowerCase().includes(q) ||
                a.categoryName?.toLowerCase().includes(q)
        );
    }, [articles, categoryArticles, searchTerm, showAllCategoriesInList]);

    const handleSelectCategory = (slug) => {
        setShowAllCategoriesInList(false);
        navigate(`/cam-nang/${slug}`);
    };

    return (
        <div className="career-handbook-page">
            {/* 1. Thanh Category Pills ngang trên cùng (Chuẩn Ảnh mẫu 1) */}
            <div className="handbook-category-bar">
                <div className="handbook-container">
                    <div
                        className="category-pills-scroll"
                        role="tablist"
                        aria-label="Danh mục Cẩm nang nghề nghiệp"
                    >
                        {pillCategories.map((cat) => {
                            const isActive = cat.slug === activeSlug;
                            return (
                                <button
                                    key={cat.slug}
                                    type="button"
                                    role="tab"
                                    aria-selected={isActive}
                                    className={`category-pill ${isActive ? "is-active" : ""}`}
                                    onClick={() => handleSelectCategory(cat.slug)}
                                >
                                    {cat.name}
                                </button>
                            );
                        })}
                    </div>
                </div>
            </div>

            <div className="handbook-container handbook-main-content">
                {/* 2. Breadcrumb chuẩn TopCV */}
                <nav className="handbook-breadcrumb" aria-label="Breadcrumb">
                    <Link to={ROUTES.USER.HOME} className="breadcrumb-link">
                        Trang chủ
                    </Link>
                    <FiChevronRight className="breadcrumb-sep" />
                    <Link to={ROUTES.HANDBOOK.HOME} className="breadcrumb-link">
                        Cẩm nang nghề nghiệp
                    </Link>
                    <FiChevronRight className="breadcrumb-sep" />
                    <span className="breadcrumb-current">{currentCategory.name}</span>
                </nav>

                {/* 3. Khu vực "Bài viết nổi bật" — Grid 2 cột chuẩn Ảnh mẫu 1 */}
                <section className="featured-articles-section">
                    <h1 className="section-heading">Bài viết nổi bật</h1>

                    <div className="featured-grid">
                        {/* Cột trái: 1 thẻ bài viết lớn */}
                        {featuredMain && (
                            <article className="featured-main-card">
                                <Link
                                    to={`/cam-nang/bai-viet/${featuredMain.slug}`}
                                    className="featured-main-thumb"
                                >
                                    <img
                                        src={featuredMain.thumbnailUrl}
                                        alt={featuredMain.title}
                                        loading="lazy"
                                    />
                                </Link>
                                <div className="featured-main-body">
                                    <Link
                                        to={`/cam-nang/${featuredMain.categorySlug}`}
                                        className="article-category-tag"
                                    >
                                        {(
                                            featuredMain.categoryName ||
                                            currentCategory.name
                                        ).toUpperCase()}
                                    </Link>
                                    <h2 className="featured-main-title">
                                        <Link to={`/cam-nang/bai-viet/${featuredMain.slug}`}>
                                            {featuredMain.title}
                                        </Link>
                                    </h2>
                                    <p className="featured-main-summary">
                                        {featuredMain.summary}
                                    </p>
                                </div>
                            </article>
                        )}

                        {/* Cột phải: 2 thẻ ngang xếp chồng trên nền xám nhạt #f8f9fa bo góc */}
                        <div className="featured-side-stack">
                            {featuredSide.map((item) => (
                                <article
                                    key={item.articleId || item.slug}
                                    className="featured-side-card"
                                >
                                    <div className="side-card-content">
                                        <Link
                                            to={`/cam-nang/${item.categorySlug}`}
                                            className="article-category-tag"
                                        >
                                            {(
                                                item.categoryName || currentCategory.name
                                            ).toUpperCase()}
                                        </Link>
                                        <h3 className="side-card-title">
                                            <Link to={`/cam-nang/bai-viet/${item.slug}`}>
                                                {item.title}
                                            </Link>
                                        </h3>
                                        <div className="side-card-meta">
                                            <span className="meta-author">
                                                {item.authorName || "TopCV"}
                                            </span>
                                            <span className="meta-dot">•</span>
                                            <span className="meta-date">
                                                {formatDateVN(item.createdAt)}
                                            </span>
                                        </div>
                                        <p className="side-card-summary">{item.summary}</p>
                                    </div>
                                    <Link
                                        to={`/cam-nang/bai-viet/${item.slug}`}
                                        className="side-card-thumb"
                                    >
                                        <img
                                            src={item.thumbnailUrl}
                                            alt={item.title}
                                            loading="lazy"
                                        />
                                    </Link>
                                </article>
                            ))}
                        </div>
                    </div>
                </section>

                {/* 4. Khu vực "Tất cả bài viết / Bài viết mới nhất" */}
                <section className="latest-articles-section">
                    <div className="latest-header-bar">
                        <div className="latest-title-group">
                            <h2 className="section-heading">
                                {showAllCategoriesInList
                                    ? "Tất cả bài viết Cẩm nang nghề nghiệp"
                                    : `Bài viết mới nhất: ${currentCategory.name}`}
                            </h2>
                            <div className="view-mode-tabs">
                                <button
                                    type="button"
                                    className={`mode-tab ${!showAllCategoriesInList ? "active" : ""}`}
                                    onClick={() => setShowAllCategoriesInList(false)}
                                >
                                    Theo chuyên mục ({categoryArticles.length})
                                </button>
                                <button
                                    type="button"
                                    className={`mode-tab ${showAllCategoriesInList ? "active" : ""}`}
                                    onClick={() => setShowAllCategoriesInList(true)}
                                >
                                    Tất cả bài viết ({articles.length})
                                </button>
                            </div>
                        </div>

                        <div className="handbook-search-box">
                            <FiSearch className="search-icon" />
                            <input
                                type="text"
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                placeholder="Tìm kiếm bài viết, xu hướng nghề nghiệp..."
                                aria-label="Tìm kiếm bài viết cẩm nang"
                            />
                            {searchTerm && (
                                <button
                                    type="button"
                                    className="clear-search-btn"
                                    onClick={() => setSearchTerm("")}
                                >
                                    Xóa
                                </button>
                            )}
                        </div>
                    </div>

                    {loading ? (
                        <div className="handbook-loading">
                            Đang tải các bài viết thị trường &amp; cẩm nang nghề nghiệp...
                        </div>
                    ) : filteredListArticles.length === 0 ? (
                        <div className="handbook-empty">
                            <FiBookOpen size={40} />
                            <p>
                                Không tìm thấy bài viết phù hợp với từ khóa{" "}
                                <strong>&ldquo;{searchTerm}&rdquo;</strong>.
                            </p>
                            <button
                                type="button"
                                className="reset-btn"
                                onClick={() => {
                                    setSearchTerm("");
                                    setShowAllCategoriesInList(true);
                                }}
                            >
                                Xem tất cả bài viết
                            </button>
                        </div>
                    ) : (
                        <div className="articles-grid-list">
                            {filteredListArticles.map((article) => (
                                <article
                                    key={article.articleId || article.slug}
                                    className="handbook-article-card"
                                >
                                    <Link
                                        to={`/cam-nang/bai-viet/${article.slug}`}
                                        className="card-thumb"
                                    >
                                        <img
                                            src={article.thumbnailUrl}
                                            alt={article.title}
                                            loading="lazy"
                                        />
                                        {article.isFeatured && (
                                            <span className="featured-badge">
                                                <FiTrendingUp /> Nổi bật
                                            </span>
                                        )}
                                    </Link>
                                    <div className="card-body">
                                        <Link
                                            to={`/cam-nang/${article.categorySlug}`}
                                            className="article-category-tag"
                                        >
                                            {(
                                                article.categoryName ||
                                                currentCategory.name
                                            ).toUpperCase()}
                                        </Link>
                                        <h3 className="card-title">
                                            <Link to={`/cam-nang/bai-viet/${article.slug}`}>
                                                {article.title}
                                            </Link>
                                        </h3>
                                        <p className="card-summary">{article.summary}</p>
                                        <div className="card-footer">
                                            <div className="card-meta">
                                                <span>{article.authorName || "TopCV"}</span>
                                                <span>•</span>
                                                <span>
                                                    <FiClock /> {formatDateVN(article.createdAt)}
                                                </span>
                                                <span>•</span>
                                                <span>
                                                    <FiEye /> {article.viewCount || 1250}
                                                </span>
                                            </div>
                                            <Link
                                                to={`/cam-nang/bai-viet/${article.slug}`}
                                                className="read-more-link"
                                            >
                                                Đọc tiếp <FiArrowRight />
                                            </Link>
                                        </div>
                                    </div>
                                </article>
                            ))}
                        </div>
                    )}
                </section>
            </div>
        </div>
    );
};

export default CareerHandbookPage;
