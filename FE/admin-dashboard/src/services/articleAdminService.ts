import api from "./apiConfig";

export interface ArticleCategoryDto {
  categoryId: number;
  name: string;
  slug: string;
  description?: string | null;
  articleCount?: number;
}

export interface AdminArticleItem {
  articleId: number;
  title: string;
  slug: string;
  summary: string;
  content: string;
  thumbnailUrl?: string | null;
  categoryId?: number | null;
  categoryName?: string | null;
  categorySlug?: string | null;
  authorName?: string | null;
  isFeatured: boolean;
  status: string; // "published" | "draft"
  viewCount: number;
  createdAt?: string | null;
  updatedAt?: string | null;
}

export interface UpsertArticlePayload {
  title: string;
  slug?: string;
  summary?: string;
  content: string;
  thumbnailUrl?: string;
  categoryId?: number | null;
  authorName?: string;
  isFeatured?: boolean;
  status?: string;
}

export const DEFAULT_ARTICLE_CATEGORIES: ArticleCategoryDto[] = [
  {
    categoryId: 1,
    name: "Thị trường và xu hướng tuyển dụng",
    slug: "thi-truong-va-xu-huong-tuyen-dung",
    description: "thi-truong-va-xu-huong-tuyen-dung",
  },
  {
    categoryId: 2,
    name: "Bí kíp tìm việc",
    slug: "bi-kip-tim-viec",
    description: "bi-kip-tim-viec",
  },
  {
    categoryId: 3,
    name: "Định hướng nghề nghiệp",
    slug: "dinh-huong-nghe-nghiep",
    description: "dinh-huong-nghe-nghiep",
  },
  {
    categoryId: 4,
    name: "Chế độ lương thưởng",
    slug: "che-do-luong-thuong",
    description: "che-do-luong-thuong",
  },
  {
    categoryId: 5,
    name: "Kiến thức chuyên ngành",
    slug: "kien-thuc-chuyen-nganh",
    description: "kien-thuc-chuyen-nganh",
  },
  {
    categoryId: 6,
    name: "Hành trang nghề nghiệp",
    slug: "hanh-trang-nghe-nghiep",
    description: "hanh-trang-nghe-nghiep",
  },
];

export const FALLBACK_ADMIN_ARTICLES: AdminArticleItem[] = [
  {
    articleId: 1,
    title: "Việc làm remote là gì? TOP việc làm remote phổ biến",
    slug: "viec-lam-remote-la-gi-top-viec-lam-remote-pho-bien",
    summary:
      "Thay vì đến văn phòng và làm việc cố định tối thiểu 8 tiếng/ngày thì ngày nay bạn có thể lựa chọn các công việc làm việc từ xa (Remote) linh hoạt với thu nhập hấp dẫn.",
    content: `<h2>1. Việc làm remote là gì?</h2>
<p><strong>Việc làm remote</strong> (hay làm việc từ xa) là hình thức làm việc mà nhân sự không cần phải có mặt trực tiếp tại văn phòng công ty mỗi ngày. Chỉ cần máy tính kết nối Internet và các công cụ quản lý công việc trực tuyến, bạn có thể hoàn thành nhiệm vụ ở bất kỳ đâu.</p>
<h2>2. TOP các việc làm remote phổ biến thu nhập tốt</h2>
<h3>2.1. Lập trình viên & Phát triển phần mềm (IT / Software Developer)</h3>
<p>Ngành Công nghệ thông tin dẫn đầu xu hướng làm việc từ xa toàn cầu với hệ thống quản lý mã nguồn Git, Jira và quy trình Agile/Scrum hiện đại.</p>
<h3>2.2. Content Marketing, Copywriter & SEO</h3>
<p>Các vị trí sáng tạo nội dung số có thể đo lường hiệu quả trực tiếp qua KPI lưu lượng truy cập và tỷ lệ chuyển đổi mà không phụ thuộc vào không gian làm việc cố định.</p>`,
    thumbnailUrl:
      "https://images.unsplash.com/photo-1522202176988-66273c2fd55f?auto=format&fit=crop&w=1000&q=80",
    categoryId: 1,
    categoryName: "Thị trường và xu hướng tuyển dụng",
    categorySlug: "thi-truong-va-xu-huong-tuyen-dung",
    authorName: "TopCV",
    isFeatured: true,
    status: "published",
    viewCount: 1580,
    createdAt: "2026-08-22T09:00:00Z",
  },
  {
    articleId: 2,
    title: "Một số việc làm tại nhà không cần kinh nghiệm",
    slug: "mot-so-viec-lam-tai-nha-khong-can-kinh-nghiem",
    summary:
      "Bạn đang tìm việc làm tại nhà không cần kinh nghiệm mà chưa biết nên chọn công việc nào uy tín, tránh bẫy lừa đảo? Bài viết dưới đây sẽ tổng hợp danh sách việc làm an toàn.",
    content: `<h2>1. Tiêu chí nhận diện việc làm tại nhà uy tín</h2>
<p>Một công việc tại nhà hợp pháp và uy tín luôn có mô tả công việc rõ ràng, thông tin doanh nghiệp minh bạch và <strong>tuyệt đối không yêu cầu ứng viên đóng phí đặt cọc</strong> trước khi nhận việc.</p>
<h2>2. Gợi ý các công việc tại nhà không cần kinh nghiệm</h2>
<h3>2.1. Cộng tác viên nhập liệu & chuẩn hóa dữ liệu</h3>
<p>Phù hợp với sinh viên hoặc người mới bắt đầu có kỹ năng Tin học văn phòng cẩn thận, tỉ mỉ.</p>
<h3>2.2. Trực fanpage & Chăm sóc khách hàng trực tuyến</h3>
<p>Tư vấn sản phẩm, giải đáp thắc mắc của khách hàng theo kịch bản có sẵn của doanh nghiệp.</p>`,
    thumbnailUrl:
      "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=1000&q=80",
    categoryId: 1,
    categoryName: "Thị trường và xu hướng tuyển dụng",
    categorySlug: "thi-truong-va-xu-huong-tuyen-dung",
    authorName: "TopCV",
    isFeatured: true,
    status: "published",
    viewCount: 1245,
    createdAt: "2026-08-14T10:30:00Z",
  },
  {
    articleId: 3,
    title: "Top 10 việc làm online hứa hẹn 'bùng nổ' trong năm tới",
    slug: "top-10-viec-lam-online-hua-hen-bung-no-trong-nam-toi",
    summary:
      "Sự phát triển của công nghệ AI và thương mại điện tử xuyên biên giới đã mở ra hàng loạt cơ hội việc làm online với mức đãi ngộ cạnh tranh.",
    content: `<h2>1. Xu hướng dịch chuyển sang lực lượng lao động số</h2>
<p>Doanh nghiệp hiện đại ưu tiên tuyển dụng nhân sự có khả năng sử dụng thành thạo các công cụ AI, phân tích dữ liệu và làm việc đa nền tảng.</p>
<h2>2. Danh sách 10 công việc online tăng trưởng mạnh nhất</h2>
<h3>2.1. Chuyên viên tối ưu hóa AI Prompt & Tự động hóa quy trình</h3>
<p>Giúp doanh nghiệp tiết kiệm 40-60% thời gian vận hành nội dung và chăm sóc khách hàng.</p>`,
    thumbnailUrl:
      "https://images.unsplash.com/photo-1531482615713-2afd69097998?auto=format&fit=crop&w=1000&q=80",
    categoryId: 1,
    categoryName: "Thị trường và xu hướng tuyển dụng",
    categorySlug: "thi-truong-va-xu-huong-tuyen-dung",
    authorName: "TopCV",
    isFeatured: true,
    status: "published",
    viewCount: 980,
    createdAt: "2026-07-07T08:15:00Z",
  },
  {
    articleId: 4,
    title: "Các hướng chuyển ngành của Content Marketing trong thời đại AI",
    slug: "cac-huong-chuyen-nganh-cua-content-marketing-trong-thoi-dai-ai",
    summary:
      "Khi AI ngày càng tham gia sâu vào việc sản xuất nội dung, người làm Content Marketing có thể rẽ hướng sang những vị trí chiến lược nào để bứt phá thu nhập?",
    content: `<h2>1. Toàn cảnh nghề Content Marketing trong kỷ nguyên AI</h2>
<p>Trí tuệ nhân tạo tạo sinh (Generative AI) đã thay đổi hoàn toàn cách thức vận hành của phòng Marketing. Thay vì chỉ viết bài thuần túy, nhân sự Content hiện nay cần làm chủ tư duy chiến lược, dữ liệu người dùng và điều phối đa kênh.</p>
<figure>
  <img src="https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=1000&q=80" alt="So sánh chuyển nghề giữ ngành và chuyển nghề chuyển ngành" />
  <figcaption>So sánh chuyển nghề giữ ngành và chuyển nghề chuyển ngành</figcaption>
</figure>
<h2>2. So sánh hai lộ trình: Chuyển nghề giữ ngành và Chuyển nghề chuyển ngành</h2>
<table class="comparison-table">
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
</table>
<h2>3. Các hướng phát triển tiềm năng cho Content Marketer</h2>
<h3>3.1. Product Marketing Specialist</h3>
<p>Kết hợp khả năng kể chuyện sản phẩm với nghiên cứu thị trường để đưa sản phẩm mới tiếp cận đúng tệp khách hàng.</p>
<h3>3.2. AI Content Strategist & Growth Hacker</h3>
<p>Thiết kế hệ thống sản xuất nội dung tự động hóa kết hợp phân tích chuyển đổi (CRO) cho doanh nghiệp.</p>`,
    thumbnailUrl:
      "https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=1000&q=80",
    categoryId: 2,
    categoryName: "Bí kíp tìm việc",
    categorySlug: "bi-kip-tim-viec",
    authorName: "Chuyên viên Hỗ trợ",
    isFeatured: true,
    status: "published",
    viewCount: 2340,
    createdAt: "2026-11-10T15:19:00Z",
  },
];

const articleAdminService = {
  getCategories: async (): Promise<ArticleCategoryDto[]> => {
    try {
      const response = await api.get("/api/articles/categories");
      const list = response.data?.data || response.data;
      if (Array.isArray(list) && list.length > 0) {
        return list;
      }
      return DEFAULT_ARTICLE_CATEGORIES;
    } catch {
      return DEFAULT_ARTICLE_CATEGORIES;
    }
  },

  getAdminArticles: async (params?: {
    category?: string;
    status?: string;
    search?: string;
  }): Promise<AdminArticleItem[]> => {
    try {
      const response = await api.get("/api/admin/articles", { params });
      const list = response.data?.data || response.data;
      if (Array.isArray(list)) {
        return list;
      }
      return FALLBACK_ADMIN_ARTICLES;
    } catch {
      return FALLBACK_ADMIN_ARTICLES;
    }
  },

  createArticle: async (payload: UpsertArticlePayload) => {
    return api.post("/api/admin/articles", payload);
  },

  updateArticle: async (articleId: number, payload: UpsertArticlePayload) => {
    return api.put(`/api/admin/articles/${articleId}`, payload);
  },

  toggleFeatured: async (articleId: number) => {
    return api.put(`/api/admin/articles/${articleId}/toggle-featured`);
  },

  deleteArticle: async (articleId: number) => {
    return api.delete(`/api/admin/articles/${articleId}`);
  },
};

export default articleAdminService;
