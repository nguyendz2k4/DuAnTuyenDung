import DOMPurify from "dompurify";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import PageMeta from "../../components/common/PageMeta";
import articleAdminService, {
  AdminArticleItem,
  ArticleCategoryDto,
  DEFAULT_ARTICLE_CATEGORIES,
  UpsertArticlePayload,
} from "../../services/articleAdminService";

const PRESET_THUMBNAILS = [
  {
    label: "Làm việc nhóm & Công nghệ",
    url: "https://images.unsplash.com/photo-1522202176988-66273c2fd55f?auto=format&fit=crop&w=1000&q=80",
  },
  {
    label: "Remote & Work From Home",
    url: "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=1000&q=80",
  },
  {
    label: "Phỏng vấn & Tuyển dụng",
    url: "https://images.unsplash.com/photo-1531482615713-2afd69097998?auto=format&fit=crop&w=1000&q=80",
  },
  {
    label: "Phân tích & Chuyển ngành AI",
    url: "https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=1000&q=80",
  },
  {
    label: "Định hướng & Thăng tiến",
    url: "https://images.unsplash.com/photo-1552664730-d307ca884978?auto=format&fit=crop&w=1000&q=80",
  },
];

const slugifyVietnamese = (text: string): string => {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
};

interface TocItem {
  id: string;
  text: string;
  level: 2 | 3;
}

const sanitizeArticle = (html: string) => DOMPurify.sanitize(html, {
  USE_PROFILES: { html: true },
  FORBID_TAGS: ["style"],
  FORBID_ATTR: ["style"],
});

const extractTocFromHtml = (html: string): TocItem[] => {
  const regex = /<h([23])[^>]*>(.*?)<\/h\1>/gi;
  const items: TocItem[] = [];
  let match: RegExpExecArray | null;
  let idx = 1;
  while ((match = regex.exec(html)) !== null) {
    const level = Number(match[1]) as 2 | 3;
    const rawText = match[2].replace(/<[^>]+>/g, "").trim();
    if (rawText) {
      items.push({
        id: `preview-heading-${idx++}`,
        text: rawText,
        level,
      });
    }
  }
  return items;
};

const ArticleManagement: React.FC = () => {
  const [categories, setCategories] = useState<ArticleCategoryDto[]>(
    DEFAULT_ARTICLE_CATEGORIES
  );
  const [articles, setArticles] = useState<AdminArticleItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  // Filters
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [selectedStatus, setSelectedStatus] = useState<string>("all");
  const [searchKeyword, setSearchKeyword] = useState<string>("");

  // Editor Modal State
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [editingArticle, setEditingArticle] = useState<AdminArticleItem | null>(
    null
  );
  const [editorMode, setEditorMode] = useState<"edit" | "preview">("edit");
  const [saving, setSaving] = useState<boolean>(false);
  const [feedbackBanner, setFeedbackBanner] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  // Form Fields
  const [formData, setFormData] = useState<UpsertArticlePayload>({
    title: "",
    slug: "",
    summary: "",
    content: "",
    thumbnailUrl: PRESET_THUMBNAILS[0].url,
    categoryId: 1,
    authorName: "TopCV",
    isFeatured: true,
    status: "published",
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [catList, artList] = await Promise.all([
        articleAdminService.getCategories(),
        articleAdminService.getAdminArticles(),
      ]);
      setCategories(catList);
      setArticles(artList);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Filtered Articles
  const filteredArticles = useMemo(() => {
    return articles.filter((item) => {
      const matchCat =
        selectedCategory === "all" ||
        String(item.categoryId) === selectedCategory ||
        item.categorySlug === selectedCategory;
      const matchStatus =
        selectedStatus === "all" ||
        (item.status || "published").toLowerCase() === selectedStatus;
      const kw = searchKeyword.trim().toLowerCase();
      const matchSearch =
        !kw ||
        item.title.toLowerCase().includes(kw) ||
        (item.summary || "").toLowerCase().includes(kw) ||
        (item.categoryName || "").toLowerCase().includes(kw);
      return matchCat && matchStatus && matchSearch;
    });
  }, [articles, selectedCategory, selectedStatus, searchKeyword]);

  // Quick Stats
  const stats = useMemo(() => {
    const total = articles.length;
    const featured = articles.filter((a) => a.isFeatured).length;
    const published = articles.filter(
      (a) => (a.status || "published").toLowerCase() === "published"
    ).length;
    const draft = total - published;
    return { total, featured, published, draft };
  }, [articles]);

  // Open Create Modal
  const handleOpenCreate = () => {
    setEditingArticle(null);
    setEditorMode("edit");
    setFormData({
      title: "",
      slug: "",
      summary: "",
      content: `<h2>1. Tổng quan xu hướng</h2>\n<p>Nhập nội dung mở đầu phân tích xu hướng nghề nghiệp và tuyển dụng tại đây...</p>\n\n<h2>2. Chi tiết hướng dẫn dành cho ứng viên</h2>\n<h3>2.1. Kỹ năng chuyên môn cần chuẩn bị</h3>\n<p>Liệt kê các kỹ năng quan trọng giúp ứng viên nổi bật trong mắt Nhà tuyển dụng.</p>`,
      thumbnailUrl: PRESET_THUMBNAILS[0].url,
      categoryId: categories[0]?.categoryId || 1,
      authorName: "TopCV",
      isFeatured: true,
      status: "published",
    });
    setIsModalOpen(true);
  };

  // Open Edit Modal
  const handleOpenEdit = (article: AdminArticleItem) => {
    setEditingArticle(article);
    setEditorMode("edit");
    setFormData({
      title: article.title,
      slug: article.slug,
      summary: article.summary || "",
      content: article.content || "",
      thumbnailUrl: article.thumbnailUrl || PRESET_THUMBNAILS[0].url,
      categoryId: article.categoryId || categories[0]?.categoryId || 1,
      authorName: article.authorName || "TopCV",
      isFeatured: Boolean(article.isFeatured),
      status: article.status || "published",
    });
    setIsModalOpen(true);
  };

  // Insert snippets into content
  const insertContentSnippet = (snippetType: "h2" | "h3" | "figure" | "table") => {
    let snippet = "";
    if (snippetType === "h2") {
      snippet = `\n<h2>Tiêu đề mục lớn mới (Tự động vào Mục lục)</h2>\n<p>Nội dung phân tích chi tiết cho mục lớn này...</p>\n`;
    } else if (snippetType === "h3") {
      snippet = `\n<h3>Tiêu đề mục nhỏ (Mục con trong Mục lục)</h3>\n<p>Nội dung chi tiết cho mục nhỏ...</p>\n`;
    } else if (snippetType === "figure") {
      snippet = `\n<figure>\n  <img src="https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=1000&q=80" alt="Hình minh họa bài viết" />\n  <figcaption>Chú thích hình ảnh: Minh họa xu hướng nghề nghiệp & tuyển dụng</figcaption>\n</figure>\n`;
    } else if (snippetType === "table") {
      snippet = `\n<table class="comparison-table">
  <thead>
    <tr>
      <th>Tiêu chí so sánh</th>
      <th>Chuyển nghề giữ ngành</th>
      <th>Chuyển nghề chuyển ngành</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td><strong>Xuất phát điểm</strong></td>
      <td>Có lợi thế vì bạn đã hiểu về sản phẩm, dịch vụ cũng như đối tượng khách hàng mục tiêu của ngành cũ. Bạn chỉ cần học thêm kỹ năng chuyên môn của vị trí mới.</td>
      <td>Thử thách lớn hơn do bạn phải làm quen với cả kiến thức chuyên môn mới lẫn đặc thù của một lĩnh vực hoàn toàn xa lạ.</td>
    </tr>
    <tr>
      <td><strong>Thỏa thuận mức lương</strong></td>
      <td>Dễ dàng giữ được mức lương tương đương hoặc cao hơn vị trí cũ nhờ tận dụng được kinh nghiệm và sự am hiểu sẵn có về ngành.</td>
      <td>Thường phải chấp nhận mức lương khởi điểm tương đương vị trí thực tập sinh hoặc nhân viên mới (Fresher/Junior) do thiếu hụt cả kiến thức ngành lẫn kỹ năng nghề.</td>
    </tr>
    <tr>
      <td><strong>Cơ hội thăng tiến</strong></td>
      <td>Quá trình hòa nhập diễn ra nhanh chóng, giúp bạn sớm chứng minh được năng lực và rút ngắn thời gian tiến lên các vị trí quản lý.</td>
      <td>Cần nhiều thời gian hơn để tích lũy lại từ đầu, đòi hỏi sự kiên trì cao độ trước khi đạt được những bước tiến rõ rệt trên nấc thang sự nghiệp.</td>
    </tr>
  </tbody>
</table>\n`;
    }

    setFormData((prev) => ({
      ...prev,
      content: `${prev.content}${snippet}`,
    }));
  };

  // Save Article (Create or Update)
  const handleSaveArticle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title.trim()) {
      alert("Vui lòng nhập tiêu đề bài viết!");
      return;
    }

    setSaving(true);
    const finalSlug =
      formData.slug?.trim() || slugifyVietnamese(formData.title);
    const selectedCatObj = categories.find(
      (c) => Number(c.categoryId) === Number(formData.categoryId)
    );

    const payload: UpsertArticlePayload = {
      ...formData,
      slug: finalSlug,
      content: sanitizeArticle(formData.content),
    };

    try {
      if (editingArticle) {
        await articleAdminService.updateArticle(
          editingArticle.articleId,
          payload
        );
        setFeedbackBanner({
          type: "success",
          text: `Đã cập nhật bài viết "${formData.title}" thành công!`,
        });
      } else {
        await articleAdminService.createArticle(payload);
        setFeedbackBanner({
          type: "success",
          text: `Đã đăng bài viết mới "${formData.title}" thành công!`,
        });
      }
      setIsModalOpen(false);
      await loadData();
    } catch {
      // Fallback local update when backend is offline
      if (editingArticle) {
        setArticles((prev) =>
          prev.map((item) =>
            item.articleId === editingArticle.articleId
              ? {
                  ...item,
                  ...payload,
                  slug: finalSlug,
                  categoryName: selectedCatObj?.name || item.categoryName,
                  categorySlug: selectedCatObj?.slug || item.categorySlug,
                  isFeatured: Boolean(payload.isFeatured),
                  status: payload.status || "published",
                }
              : item
          )
        );
      } else {
        const newItem: AdminArticleItem = {
          articleId: Date.now(),
          title: payload.title,
          slug: finalSlug,
          summary: payload.summary || "",
          content: payload.content,
          thumbnailUrl: payload.thumbnailUrl,
          categoryId: payload.categoryId,
          categoryName:
            selectedCatObj?.name || "Thị trường và xu hướng tuyển dụng",
          categorySlug:
            selectedCatObj?.slug || "thi-truong-va-xu-huong-tuyen-dung",
          authorName: payload.authorName || "TopCV",
          isFeatured: Boolean(payload.isFeatured),
          status: payload.status || "published",
          viewCount: 1,
          createdAt: new Date().toISOString(),
        };
        setArticles((prev) => [newItem, ...prev]);
      }
      setFeedbackBanner({
        type: "success",
        text: `Đã lưu bài viết "${formData.title}"!`,
      });
      setIsModalOpen(false);
    } finally {
      setSaving(false);
    }
  };

  // Toggle Featured
  const handleToggleFeatured = async (article: AdminArticleItem) => {
    try {
      await articleAdminService.toggleFeatured(article.articleId);
      setArticles((prev) =>
        prev.map((a) =>
          a.articleId === article.articleId
            ? { ...a, isFeatured: !a.isFeatured }
            : a
        )
      );
    } catch {
      setArticles((prev) =>
        prev.map((a) =>
          a.articleId === article.articleId
            ? { ...a, isFeatured: !a.isFeatured }
            : a
        )
      );
    }
  };

  // Delete Article
  const handleDeleteArticle = async (article: AdminArticleItem) => {
    if (
      !window.confirm(
        `Bạn có chắc chắn muốn xóa bài viết "${article.title}" không?`
      )
    ) {
      return;
    }
    try {
      await articleAdminService.deleteArticle(article.articleId);
      setArticles((prev) =>
        prev.filter((a) => a.articleId !== article.articleId)
      );
      setFeedbackBanner({
        type: "success",
        text: `Đã xóa bài viết "${article.title}".`,
      });
    } catch {
      setArticles((prev) =>
        prev.filter((a) => a.articleId !== article.articleId)
      );
    }
  };

  const previewToc = useMemo(
    () => extractTocFromHtml(formData.content || ""),
    [formData.content]
  );

  return (
    <>
      <PageMeta
        title="Quản lý Cẩm nang & Thị trường Tuyển dụng"
        description="Hệ thống quản trị bài viết Cẩm nang nghề nghiệp, Bí kíp tìm việc và Thị trường xu hướng tuyển dụng"
      />

      <div className="space-y-6">
        {/* Header */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-semibold mb-2">
              <span>📚 CẨM NANG NGHỀ NGHIỆP & THỊ TRƯỜNG TUYỂN DỤNG</span>
            </div>
            <h1 className="text-2xl font-bold text-gray-900">
              Quản lý Bài viết & Tin tức Thị trường
            </h1>
            <p className="text-sm text-gray-500 mt-1">
              Soạn thảo bài viết chuẩn SEO kèm Mục lục tự động (H2/H3) và Bảng
              so sánh trực quan hiển thị trên trang Ứng viên.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handleOpenCreate}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm shadow-sm transition cursor-pointer"
            >
              <span>＋ Viết bài Cẩm nang mới</span>
            </button>
          </div>
        </div>

        {/* Feedback Banner */}
        {feedbackBanner && (
          <div
            className={`p-4 rounded-xl border flex items-center justify-between ${
              feedbackBanner.type === "success"
                ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                : "bg-red-50 border-red-200 text-red-800"
            }`}
          >
            <span className="text-sm font-medium">{feedbackBanner.text}</span>
            <button
              onClick={() => setFeedbackBanner(null)}
              className="text-xs font-semibold underline ml-4"
            >
              Đóng
            </button>
          </div>
        )}

        {/* Quick Stats Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-xs">
            <p className="text-xs font-semibold uppercase tracking-wider text-gray-400">
              Tổng số bài viết
            </p>
            <p className="text-3xl font-bold text-gray-900 mt-2">
              {stats.total}
            </p>
            <p className="text-xs text-gray-500 mt-1">
              Trên 6 chuyên mục Cẩm nang
            </p>
          </div>
          <div className="bg-white p-5 rounded-2xl border border-emerald-200 shadow-xs">
            <p className="text-xs font-semibold uppercase tracking-wider text-emerald-600">
              Bài viết nổi bật (Featured)
            </p>
            <p className="text-3xl font-bold text-emerald-700 mt-2">
              {stats.featured}
            </p>
            <p className="text-xs text-gray-500 mt-1">
              Hiển thị tại cụm Hero đầu trang
            </p>
          </div>
          <div className="bg-white p-5 rounded-2xl border border-blue-200 shadow-xs">
            <p className="text-xs font-semibold uppercase tracking-wider text-blue-600">
              Đang xuất bản
            </p>
            <p className="text-3xl font-bold text-blue-700 mt-2">
              {stats.published}
            </p>
            <p className="text-xs text-gray-500 mt-1">
              Công khai cho ứng viên đọc
            </p>
          </div>
          <div className="bg-white p-5 rounded-2xl border border-amber-200 shadow-xs">
            <p className="text-xs font-semibold uppercase tracking-wider text-amber-600">
              Bản nháp / Đang ẩn
            </p>
            <p className="text-3xl font-bold text-amber-700 mt-2">
              {stats.draft}
            </p>
            <p className="text-xs text-gray-500 mt-1">
              Đang biên tập nội dung
            </p>
          </div>
        </div>

        {/* Filter Bar */}
        <div className="bg-white rounded-2xl border border-gray-200 p-5 space-y-4">
          {/* Category Pills */}
          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => setSelectedCategory("all")}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition cursor-pointer ${
                selectedCategory === "all"
                  ? "bg-emerald-600 text-white border-emerald-600"
                  : "bg-gray-50 text-gray-700 border-gray-200 hover:border-emerald-500"
              }`}
            >
              Tất cả chuyên mục ({articles.length})
            </button>
            {categories.map((cat) => (
              <button
                key={cat.categoryId}
                type="button"
                onClick={() => setSelectedCategory(String(cat.categoryId))}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition cursor-pointer ${
                  selectedCategory === String(cat.categoryId)
                    ? "bg-emerald-50 text-emerald-700 border-emerald-600"
                    : "bg-white text-gray-600 border-gray-200 hover:border-emerald-400"
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>

          {/* Search & Status Select */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-2 border-t border-gray-100">
            <div className="relative flex-1 max-w-md">
              <input
                type="text"
                value={searchKeyword}
                onChange={(e) => setSearchKeyword(e.target.value)}
                placeholder="🔍 Tìm theo tiêu đề, tóm tắt hoặc chuyên mục..."
                className="w-full px-4 py-2 text-sm border border-gray-300 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:outline-none"
              />
            </div>
            <div className="flex items-center gap-3">
              <select
                value={selectedStatus}
                onChange={(e) => setSelectedStatus(e.target.value)}
                className="px-3.5 py-2 text-sm border border-gray-300 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:outline-none bg-white"
              >
                <option value="all">Tất cả trạng thái</option>
                <option value="published">Đang xuất bản (Published)</option>
                <option value="draft">Bản nháp / Ẩn (Draft)</option>
              </select>
            </div>
          </div>
        </div>

        {/* Articles Table */}
        <div className="bg-white rounded-2xl border border-gray-200 shadow-xs overflow-hidden">
          {loading ? (
            <div className="p-12 text-center text-gray-500">
              Đang tải danh sách bài viết Cẩm nang...
            </div>
          ) : filteredArticles.length === 0 ? (
            <div className="p-12 text-center text-gray-500">
              Không tìm thấy bài viết nào phù hợp với bộ lọc hiện tại.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-gray-50 border-b border-gray-200 text-xs font-semibold text-gray-600 uppercase">
                    <th className="p-4">Bài viết</th>
                    <th className="p-4">Chuyên mục</th>
                    <th className="p-4">Tác giả & Lượt xem</th>
                    <th className="p-4 text-center">Nổi bật (Featured)</th>
                    <th className="p-4 text-center">Trạng thái</th>
                    <th className="p-4 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 text-sm">
                  {filteredArticles.map((article) => (
                    <tr
                      key={article.articleId}
                      className="hover:bg-gray-50/80 transition"
                    >
                      <td className="p-4 max-w-md">
                        <div className="flex items-start gap-3.5">
                          <img
                            src={
                              article.thumbnailUrl || PRESET_THUMBNAILS[0].url
                            }
                            alt={article.title}
                            className="w-20 h-14 rounded-lg object-cover shrink-0 border border-gray-200"
                          />
                          <div>
                            <h3 className="font-semibold text-gray-900 line-clamp-2 leading-snug">
                              {article.title}
                            </h3>
                            <p className="text-xs text-gray-500 line-clamp-1 mt-1">
                              {article.summary}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="p-4">
                        <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                          {article.categoryName ||
                            "Thị trường và xu hướng tuyển dụng"}
                        </span>
                      </td>
                      <td className="p-4 text-gray-600">
                        <div className="font-medium text-gray-800">
                          {article.authorName || "TopCV"}
                        </div>
                        <div className="text-xs text-gray-400 mt-0.5">
                          👁️ {(article.viewCount || 0).toLocaleString("vi-VN")}{" "}
                          lượt đọc
                        </div>
                      </td>
                      <td className="p-4 text-center">
                        <button
                          type="button"
                          onClick={() => handleToggleFeatured(article)}
                          className={`px-3 py-1 rounded-full text-xs font-semibold transition cursor-pointer ${
                            article.isFeatured
                              ? "bg-amber-100 text-amber-800 border border-amber-300"
                              : "bg-gray-100 text-gray-500 hover:bg-gray-200"
                          }`}
                          title="Bật/tắt hiển thị ở khung Bài viết nổi bật"
                        >
                          {article.isFeatured ? "⭐ Nổi bật" : "☆ Thường"}
                        </button>
                      </td>
                      <td className="p-4 text-center">
                        <span
                          className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                            (article.status || "published").toLowerCase() ===
                            "published"
                              ? "bg-green-100 text-green-800"
                              : "bg-gray-100 text-gray-600"
                          }`}
                        >
                          {(article.status || "published").toLowerCase() ===
                          "published"
                            ? "Đang xuất bản"
                            : "Bản nháp"}
                        </span>
                      </td>
                      <td className="p-4 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleOpenEdit(article)}
                            className="px-3 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-semibold transition cursor-pointer"
                          >
                            ✏️ Sửa bài
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteArticle(article)}
                            className="px-3 py-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-600 text-xs font-semibold transition cursor-pointer"
                          >
                            🗑️ Xóa
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Rich Content Editor & Live Preview Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-99999 flex items-center justify-center bg-black/60 p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-5xl max-h-[92vh] flex flex-col overflow-hidden">
            {/* Modal Header */}
            <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between bg-gray-50">
              <div>
                <h2 className="text-lg font-bold text-gray-900">
                  {editingArticle
                    ? `Chỉnh sửa bài viết #${editingArticle.articleId}`
                    : "Soạn thảo Bài viết Cẩm nang & Thị trường mới"}
                </h2>
                <p className="text-xs text-gray-500">
                  Hỗ trợ tự động trích xuất Mục lục từ thẻ H2/H3 và Bảng so sánh
                  xanh lá chuẩn TopCV
                </p>
              </div>
              <div className="flex items-center gap-2">
                <div className="inline-flex rounded-xl bg-gray-200 p-1">
                  <button
                    type="button"
                    onClick={() => setEditorMode("edit")}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                      editorMode === "edit"
                        ? "bg-white text-gray-900 shadow-xs"
                        : "text-gray-600 hover:text-gray-900"
                    }`}
                  >
                    📝 Soạn thảo
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditorMode("preview")}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                      editorMode === "preview"
                        ? "bg-emerald-600 text-white shadow-xs"
                        : "text-gray-600 hover:text-gray-900"
                    }`}
                  >
                    👁️ Xem trước trực tiếp (Live Preview)
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="ml-2 p-2 rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-200"
                >
                  ✕
                </button>
              </div>
            </div>

            {/* Modal Body */}
            <form
              onSubmit={handleSaveArticle}
              className="flex-1 overflow-y-auto p-6 space-y-5"
            >
              {editorMode === "edit" ? (
                <>
                  {/* Basic Metadata */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="md:col-span-2">
                      <label className="block text-xs font-semibold text-gray-700 uppercase mb-1.5">
                        Tiêu đề bài viết *
                      </label>
                      <input
                        type="text"
                        required
                        value={formData.title}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            title: e.target.value,
                            slug: slugifyVietnamese(e.target.value),
                          })
                        }
                        placeholder="Ví dụ: Các hướng chuyển ngành của Content Marketing trong thời đại AI"
                        className="w-full px-4 py-2.5 border border-gray-300 rounded-xl text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-gray-700 uppercase mb-1.5">
                        Chuyên mục Cẩm nang *
                      </label>
                      <select
                        value={formData.categoryId || 1}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            categoryId: Number(e.target.value),
                          })
                        }
                        className="w-full px-3.5 py-2.5 border border-gray-300 rounded-xl text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-none bg-white font-medium"
                      >
                        {categories.map((cat) => (
                          <option key={cat.categoryId} value={cat.categoryId}>
                            {cat.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Author, Status, Featured & Thumbnail */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-gray-700 uppercase mb-1.5">
                        Bút danh / Tác giả
                      </label>
                      <input
                        type="text"
                        value={formData.authorName || ""}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            authorName: e.target.value,
                          })
                        }
                        placeholder="TopCV / Chuyên viên Hỗ trợ"
                        className="w-full px-3.5 py-2 border border-gray-300 rounded-xl text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-gray-700 uppercase mb-1.5">
                        Trạng thái hiển thị
                      </label>
                      <select
                        value={formData.status || "published"}
                        onChange={(e) =>
                          setFormData({ ...formData, status: e.target.value })
                        }
                        className="w-full px-3.5 py-2 border border-gray-300 rounded-xl text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-none bg-white"
                      >
                        <option value="published">
                          Xuất bản ngay (Published)
                        </option>
                        <option value="draft">Lưu bản nháp (Draft)</option>
                      </select>
                    </div>
                    <div className="flex items-end pb-1">
                      <label className="inline-flex items-center gap-2.5 cursor-pointer select-none px-4 py-2 rounded-xl bg-amber-50 border border-amber-200 w-full">
                        <input
                          type="checkbox"
                          checked={Boolean(formData.isFeatured)}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              isFeatured: e.target.checked,
                            })
                          }
                          className="w-4 h-4 text-emerald-600 rounded"
                        />
                        <span className="text-sm font-semibold text-amber-900">
                          ⭐ Ghim làm Bài viết nổi bật
                        </span>
                      </label>
                    </div>
                  </div>

                  {/* Thumbnail URL + 1-click Presets */}
                  <div className="bg-gray-50 p-4 rounded-xl border border-gray-200 space-y-3">
                    <div className="flex flex-col md:flex-row md:items-center gap-3">
                      <div className="flex-1">
                        <label className="block text-xs font-semibold text-gray-700 uppercase mb-1">
                          Ảnh bìa bài viết (Thumbnail URL)
                        </label>
                        <input
                          type="text"
                          value={formData.thumbnailUrl || ""}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              thumbnailUrl: e.target.value,
                            })
                          }
                          placeholder="https://..."
                          className="w-full px-3.5 py-2 border border-gray-300 rounded-xl text-sm bg-white focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                        />
                      </div>
                      {formData.thumbnailUrl && (
                        <img
                          src={formData.thumbnailUrl}
                          alt="Preview"
                          className="w-28 h-16 object-cover rounded-lg border border-gray-300 shrink-0"
                        />
                      )}
                    </div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs text-gray-500 font-medium">
                        Chọn nhanh ảnh mẫu tuyển dụng:
                      </span>
                      {PRESET_THUMBNAILS.map((preset) => (
                        <button
                          key={preset.label}
                          type="button"
                          onClick={() =>
                            setFormData({
                              ...formData,
                              thumbnailUrl: preset.url,
                            })
                          }
                          className="px-2.5 py-1 text-xs rounded-lg bg-white border border-gray-200 hover:border-emerald-500 hover:text-emerald-700 transition cursor-pointer"
                        >
                          🖼️ {preset.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Short Summary */}
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 uppercase mb-1.5">
                      Tóm tắt ngắn (Sapo hiển thị ở danh sách bài viết)
                    </label>
                    <textarea
                      rows={2}
                      value={formData.summary || ""}
                      onChange={(e) =>
                        setFormData({ ...formData, summary: e.target.value })
                      }
                      placeholder="Tóm tắt 2-3 câu hấp dẫn thu hút ứng viên bấm đọc bài viết..."
                      className="w-full px-4 py-2.5 border border-gray-300 rounded-xl text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                    />
                  </div>

                  {/* Content Editor + Quick Formatting Toolbar */}
                  <div>
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2">
                      <label className="block text-xs font-semibold text-gray-700 uppercase">
                        Nội dung chi tiết bài viết (HTML chuẩn SEO & Tự động tạo
                        Mục lục)
                      </label>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <button
                          type="button"
                          onClick={() => insertContentSnippet("h2")}
                          className="px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-semibold cursor-pointer"
                        >
                          + Tiêu đề mục lớn (H2)
                        </button>
                        <button
                          type="button"
                          onClick={() => insertContentSnippet("h3")}
                          className="px-2.5 py-1 rounded-lg bg-teal-50 hover:bg-teal-100 text-teal-800 border border-teal-200 text-xs font-semibold cursor-pointer"
                        >
                          + Tiêu đề mục nhỏ (H3)
                        </button>
                        <button
                          type="button"
                          onClick={() => insertContentSnippet("figure")}
                          className="px-2.5 py-1 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-800 border border-blue-200 text-xs font-semibold cursor-pointer"
                        >
                          + Chèn Ảnh & Chú thích
                        </button>
                        <button
                          type="button"
                          onClick={() => insertContentSnippet("table")}
                          className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
                        >
                          + Chèn Bảng so sánh xanh lá (Chuẩn TopCV)
                        </button>
                      </div>
                    </div>
                    <textarea
                      rows={12}
                      required
                      value={formData.content}
                      onChange={(e) =>
                        setFormData({ ...formData, content: e.target.value })
                      }
                      className="w-full px-4 py-3 border border-gray-300 rounded-xl text-sm font-mono focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                    />
                  </div>
                </>
              ) : (
                /* Live Preview Mode */
                <div className="bg-white rounded-xl border border-gray-200 p-6 space-y-6">
                  <div className="border-b border-gray-100 pb-4">
                    <span className="inline-block text-xs font-bold uppercase tracking-wider text-emerald-600 mb-2">
                      {categories.find(
                        (c) =>
                          Number(c.categoryId) === Number(formData.categoryId)
                      )?.name || "THỊ TRƯỜNG VÀ XU HƯỚNG TUYỂN DỤNG"}
                    </span>
                    <h1 className="text-2xl md:text-3xl font-bold text-gray-900 leading-tight">
                      {formData.title || "Tiêu đề bài viết xem trước"}
                    </h1>
                    <p className="text-xs text-gray-500 mt-2">
                      Tác giả: <strong>{formData.authorName || "TopCV"}</strong>{" "}
                      • Xem trước giao diện trang đọc bài của Ứng viên
                    </p>
                  </div>

                  {/* Auto-generated Collapsible Table of Contents Preview */}
                  {previewToc.length > 0 && (
                    <div className="bg-gray-100 rounded-xl p-4 border border-gray-200">
                      <div className="flex items-center justify-between mb-2">
                        <span className="font-bold text-gray-800 text-sm flex items-center gap-2">
                          📑 Mục lục (Tự động tạo từ thẻ H2, H3)
                        </span>
                      </div>
                      <ul className="space-y-1.5 text-sm text-gray-700">
                        {previewToc.map((item) => (
                          <li
                            key={item.id}
                            className={
                              item.level === 3
                                ? "pl-5 text-gray-600"
                                : "font-medium text-gray-800"
                            }
                          >
                            • {item.text}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* Scoped CSS for comparison-table in preview */}
                  <style>{`
                    .admin-article-preview h2 {
                      font-size: 1.35rem;
                      font-weight: 700;
                      color: #1f2937;
                      margin-top: 1.25rem;
                      margin-bottom: 0.5rem;
                    }
                    .admin-article-preview h3 {
                      font-size: 1.1rem;
                      font-weight: 600;
                      color: #047857;
                      margin-top: 1rem;
                      margin-bottom: 0.4rem;
                    }
                    .admin-article-preview p {
                      margin-bottom: 0.75rem;
                      line-height: 1.7;
                      color: #374151;
                    }
                    .admin-article-preview figure {
                      margin: 1.25rem 0;
                      text-align: center;
                    }
                    .admin-article-preview figure img {
                      max-height: 320px;
                      width: auto;
                      margin: 0 auto;
                      border-radius: 0.75rem;
                    }
                    .admin-article-preview figcaption {
                      font-size: 0.85rem;
                      font-style: italic;
                      color: #6b7280;
                      margin-top: 0.5rem;
                    }
                    .admin-article-preview table.comparison-table,
                    .admin-article-preview table {
                      width: 100%;
                      border-collapse: collapse;
                      margin: 1.25rem 0;
                      border: 1.5px solid #00b14f;
                    }
                    .admin-article-preview table th {
                      background-color: #daf4e3;
                      color: #00873c;
                      font-weight: 700;
                      text-align: center;
                      padding: 12px;
                      border: 1px solid #00b14f;
                    }
                    .admin-article-preview table td {
                      padding: 12px;
                      border: 1px solid #00b14f;
                      vertical-align: top;
                    }
                  `}</style>

                  <div
                    className="admin-article-preview"
                    dangerouslySetInnerHTML={{ __html: sanitizeArticle(formData.content) }}
                  />
                </div>
              )}

              {/* Modal Footer */}
              <div className="pt-4 border-t border-gray-200 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-5 py-2.5 rounded-xl border border-gray-300 text-gray-700 text-sm font-medium hover:bg-gray-100 cursor-pointer"
                >
                  Hủy bỏ
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold shadow-sm transition cursor-pointer disabled:opacity-60"
                >
                  {saving
                    ? "Đang lưu..."
                    : editingArticle
                    ? "💾 Lưu cập nhật bài viết"
                    : "🚀 Xuất bản bài viết"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
};

export default ArticleManagement;
