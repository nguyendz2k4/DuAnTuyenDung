/**
 * Danh mục chuẩn cho tin tuyển dụng — dùng chung cho form đăng tin và trang chi tiết.
 * PROVINCES phải đồng bộ với JobPostRules.Provinces ở backend.
 */

// 34 tỉnh/thành sau sắp xếp đơn vị hành chính 2025 (thành phố lớn xếp trước).
export const PROVINCES = [
  "Hà Nội", "Hồ Chí Minh", "Đà Nẵng", "Hải Phòng", "Cần Thơ", "Huế",
  "An Giang", "Bắc Ninh", "Cà Mau", "Cao Bằng", "Đắk Lắk", "Điện Biên",
  "Đồng Nai", "Đồng Tháp", "Gia Lai", "Hà Tĩnh", "Hưng Yên", "Khánh Hòa",
  "Lai Châu", "Lâm Đồng", "Lạng Sơn", "Lào Cai", "Nghệ An", "Ninh Bình",
  "Phú Thọ", "Quảng Ngãi", "Quảng Ninh", "Quảng Trị", "Sơn La", "Tây Ninh",
  "Thái Nguyên", "Thanh Hóa", "Tuyên Quang", "Vĩnh Long",
];

export const LEVEL_OPTIONS = [
  "Intern", "Fresher", "Junior", "Middle", "Senior", "Lead",
  "Thực tập sinh",
  "Nhân viên",
  "Trưởng nhóm",
  "Trưởng/Phó phòng",
  "Quản lý / Giám sát",
  "Giám đốc",
];

// Giá trị phải khớp bộ lọc kinh nghiệm ở JobsController.
export const EXPERIENCE_OPTIONS = [
  "Không yêu cầu kinh nghiệm",
  "Dưới 1 năm",
  "1 năm",
  "2 năm",
  "3 năm",
  "4 năm",
  "5 năm",
  "Trên 5 năm",
];

export const EDUCATION_OPTIONS = [
  "Không yêu cầu",
  "Trung học phổ thông",
  "Trung cấp",
  "Cao đẳng",
  "Đại học",
  "Sau đại học",
];

/** Hình thức làm việc: thời lượng / tính chất hợp đồng. */
export const WORK_FORM_OPTIONS = [
  "Toàn thời gian",
  "Bán thời gian",
  "Thực tập",
  "Thời vụ",
  "Freelance / Theo dự án",
];

/** Loại hình làm việc: nơi làm việc. */
export const JOB_TYPE_OPTIONS = [
  "Tại văn phòng",
  "Làm từ xa (Online)",
  "Kết hợp (Hybrid)",
];

// Gợi ý tag nhóm việc / nghề nghiệp liên quan; nhà tuyển dụng vẫn có thể tự nhập.
export const TAG_SUGGESTIONS = [
  "Công nghệ thông tin", "Lập trình Frontend", "Lập trình Backend", "Fullstack", "Mobile App",
  "Kiểm thử phần mềm (QA/QC)", "DevOps", "Phân tích dữ liệu", "AI / Machine Learning", "An ninh mạng",
  "Thiết kế UI/UX", "Thiết kế đồ hoạ", "Marketing", "Digital Marketing", "Content / SEO",
  "Kinh doanh / Bán hàng", "Chăm sóc khách hàng", "Kế toán", "Kiểm toán", "Tài chính / Ngân hàng",
  "Nhân sự", "Hành chính / Văn phòng", "Luật / Pháp lý", "Logistics / Chuỗi cung ứng", "Xuất nhập khẩu",
  "Sản xuất / Vận hành", "Cơ khí", "Điện / Điện tử", "Xây dựng", "Kiến trúc",
  "Giáo dục / Đào tạo", "Y tế / Dược", "Nhà hàng / Khách sạn", "Du lịch", "Truyền thông / Báo chí",
  "Biên phiên dịch", "Bất động sản", "Bảo hiểm", "Quản lý dự án", "Thực tập sinh",
];

export const LIST_LIMITS = { maxItems: 30, maxItemLength: 500, maxTags: 10, maxTagLength: 50 };

// Split only at explicit line breaks: .NET, Node.js, decimals and URLs stay intact.
export const jobList = (value) =>
  (Array.isArray(value) ? value : String(value || "").split(/\r?\n|\r/))
    .map((item) =>
      String(item)
        .trim()
        .replace(/^(?:[-*•+–·]\s*|\d+[.)]\s+)/, "")
        .trim(),
    )
    .filter(Boolean);
export const jobTags = (value) => [
  ...new Map(
    (Array.isArray(value) ? value : String(value || "").split(/[,;\n]/))
      .map((tag) => tag.trim())
      .filter(Boolean)
      .map((tag) => [tag.toLocaleLowerCase("vi"), tag]),
  ).values(),
];
export const todayInVietnam = () =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Ho_Chi_Minh",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
export const isJobExpired = (deadline) =>
  Boolean(
    deadline &&
      /^\d{4}-\d{2}-\d{2}/.test(deadline) &&
      deadline.slice(0, 10) < todayInVietnam(),
  );
export const jobDate = (value) => {
  if (!value || Number.isNaN(new Date(value).getTime())) return "Chưa cập nhật";
  const day = String(value).slice(0, 10);
  return /^\d{4}-\d{2}-\d{2}$/.test(day)
    ? day.split("-").reverse().join("/")
    : "Chưa cập nhật";
};
export const apiErrorMessage = (error) => {
  const data = error?.response?.data;
  if (typeof data === "string") return data;
  return (
    data?.message ||
    data?.Message ||
    (data?.errors && Object.values(data.errors).flat().join(" ")) ||
    "Không thể tạo tin tuyển dụng. Vui lòng thử lại."
  );
};

export const splitLines = jobList;
