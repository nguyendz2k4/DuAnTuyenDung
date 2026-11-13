# KẾ HOẠCH TRIỂN KHAI BỘ CÔNG CỤ ĐÁNH GIÁ NĂNG LỰC & ĐỊNH HƯỚNG NGHỀ NGHIỆP AI

> **Dự án**: TopJob Platform  
> **Tài liệu**: Bản kế hoạch kiến trúc & thiết kế tính năng  
> **Tiêu chuẩn thiết kế áp dụng**: `ui-ux-pro-max` (Design System, Accessibility, Responsive, Micro-interactions)  
> **Phiên bản**: 1.0  

---

## I. MỤC TIÊU VÀ TỔNG QUAN HỆ THỐNG

Xây dựng và tích hợp 2 công cụ thông minh mới vào thanh điều hướng Header (thuộc menu xổ xuống của **"Công cụ"**):

1. **Trang 1: Đánh giá năng lực chuyên môn theo ngành nghề (`/tools/skill-assessment`)**
   - Người dùng lựa chọn ngành nghề (Công nghệ thông tin, Marketing, Thiết kế, Kế toán, Bán hàng...) và chuyên môn cụ thể (Frontend, Backend, UI/UX, SEO, Phân tích tài chính...).
   - Thực hiện bài thi trắc nghiệm chuyên môn (kết hợp câu hỏi lý thuyết cốt lõi & tình huống nghiệp vụ thực tế).
   - Nộp bài -> Google Gemini AI trực tiếp chấm điểm, phân tích chi tiết điểm mạnh, điểm yếu, xếp loại cấp bậc năng lực (Intern, Fresher, Junior, Middle, Senior), gợi ý lộ trình nâng cao chuyên môn.
   - **AI Job Matching**: Gemini AI đọc và hiểu sâu dữ liệu các **tin tuyển dụng có thật đang mở trong hệ thống** (được chuẩn hóa từ form tạo tin tuyển dụng chi tiết) để so khớp và gợi ý ngay các vị trí ứng tuyển chính xác cho ứng viên.
   - Cơ chế Hybrid: Tích hợp sẵn ngân hàng câu hỏi chuẩn + hỗ trợ Gemini AI sinh đề mới theo yêu cầu + Offline Fallback Engine tự động khi mạng yếu hoặc hết quota API.

2. **Trang 2: Trắc nghiệm định hướng nghề nghiệp qua AI Chat (`/tools/career-orientation`)**
   - Trải nghiệm tương tác dạng Chatbot thời gian thực với AI Career Coach (Gemini AI).
   - **Bộ câu hỏi toàn diện (10 - 12 câu hỏi tương tác)**: Đánh giá sâu sắc qua nhiều khía cạnh:
     + *Sở trường & Kỹ năng nổi trội*
     + *Tâm lý & Tính cách nghề nghiệp* (mô hình Holland/RIASEC)
     + *Sở thích & Đam mê cá nhân*
     + *Các tình huống giả định thực tế tại nơi làm việc* (Workplace Scenarios: cách giải quyết xung đột, xử lý deadline, phong cách làm việc độc lập/nhóm).
   - Người dùng có thể trả lời nhanh bằng các nút gợi ý (Quick Chips) hoặc gõ tin nhắn tự do để AI thấu hiểu chi tiết hơn.
   - **Báo cáo định hướng & AI Job Matching chuẩn xác**: Sau khi hoàn thành 10-12 câu, Gemini AI phân tích hồ sơ năng lực và quét qua danh sách tin tuyển dụng thực tế trên website để đề xuất Top 3-5 việc làm đang tuyển dụng phù hợp nhất kèm % match và phân tích lý do tương thích.

3. **Giai đoạn Tiên Quyết (Prerequisite): Nâng cấp Trang Tạo Tin Tuyển Dụng (`EmployerPostJobPage`)**
   - Để AI hiểu rõ và matching chính xác, tính năng tạo tin tuyển dụng của Nhà tuyển dụng cần được nâng cấp chuẩn hóa dữ liệu:
     + Phân tách rõ ràng: Tiêu đề chuẩn, Ngành nghề/Chuyên môn, Cấp bậc (Intern, Fresher, Junior, Mid, Senior, Lead), Hình thức làm việc, Mức lương.
     + Danh sách Thẻ Kỹ năng (Skill Tags / Tech Stack) bắt buộc và ưu tiên.
     + Phân tách trường: Trách nhiệm công việc (Responsibilities), Yêu cầu chuyên môn (Requirements), Quyền lợi đãi ngộ (Benefits).
     + Giao diện hiện đại theo chuẩn `ui-ux-pro-max`, validation chặt chẽ và trải nghiệm đăng tuyển mượt mà.

4. **Phân quyền & Lưu trữ**:
   - Cả 2 trang công cụ yêu cầu đăng nhập tài khoản Ứng viên (`jobseeker` / `candidate`) qua `ProtectedRoute` để kết quả được lưu trữ an toàn vào hồ sơ người dùng.

---

## II. SƠ ĐỒ LUỒNG HOẠT ĐỘNG (WORKFLOW DIAGRAM)

```mermaid
flowchart TD
    subgraph HeaderNav ["Header Navigation Bar"]
        MenuTools["Menu 'Công cụ'"]
        SubMenu1["1. Đánh giá năng lực chuyên môn"]
        SubMenu2["2. Trắc nghiệm định hướng nghề nghiệp (AI Chat)"]
        MenuTools --> SubMenu1
        MenuTools --> SubMenu2
    end

    subgraph Trang1 ["Trang 1: /tools/skill-assessment"]
        Step1_1["Bước 1: Chọn Ngành nghề & Chuyên môn"] --> Step1_2["Bước 2: Cấu hình bài thi (10/15 câu, Bấm Bắt đầu)"]
        Step1_2 --> Step1_3["Bước 3: Làm bài thi trắc nghiệm (Timer đếm ngược, Bảng câu hỏi, Cờ xem lại)"]
        Step1_3 --> Step1_4["Bước 4: Nộp bài thi"]
        Step1_4 --> Step1_5["Gemini AI Chấm điểm, Phân tích điểm mạnh/yếu, Xếp hạng cấp độ"]
        Step1_5 --> Step1_6["Màn hình Báo cáo kết quả, Lộ trình học & Gợi ý việc làm phù hợp"]
    end

    subgraph Trang2 ["Trang 2: /tools/career-orientation"]
        Step2_1["Khởi động AI Career Coach"] --> Step2_2["Gemini AI gửi câu hỏi tương tác định hướng"]
        Step2_2 --> Step2_3["Người dùng chọn Quick Chips hoặc gõ phản hồi tự do"]
        Step2_3 --> Step2_4{"Đã hoàn thành các bước?"}
        Step2_4 -- Chưa --> Step2_2
        Step2_4 -- Hoàn thành --> Step2_5["Gemini AI Phân tích RIASEC & Tổng hợp hồ sơ định hướng"]
        Step2_5 --> Step2_6["Thẻ kết quả: Top 3-5 nghề phù hợp nhất, Tỷ lệ Match, Lời khuyên & Việc làm gợi ý"]
    end

    subgraph Backend_AI ["Tầng Xử Lý & Dịch Vụ AI"]
        ClientService["FE Service: careerAiService.js\n(kèm Offline Fallback thông minh)"]
        PyBackend["Python Microservice (Port 5000)\napp_cv.py & ai_service.py"]
        GeminiAPI["Google Gemini 1.5 / 2.0 / 3.x Flash API"]
        
        Step1_5 --> ClientService
        Step2_5 --> ClientService
        ClientService --> PyBackend
        PyBackend --> GeminiAPI
    end
```

---

## III. THIẾT KẾ GIAO DIỆN & TRẢI NGHIỆM NGƯỜI DÙNG (UI/UX PRO MAX)

### 1. Bảng màu & Design Tokens (Thống nhất với `_theme.scss`)
- **Primary Color**: `#6366f1` (Indigo - công nghệ, tin cậy)
- **Primary Hover**: `#4f46e5`
- **Secondary Color**: `#7c3aed` (Violet - AI & sáng tạo)
- **Accent / Highlight**: `#f97316` (Amber Coral - điểm nhấn, huy hiệu xuất sắc)
- **Success Color**: `#10b981` (Emerald - câu trả lời đúng, cấp độ đạt)
- **Danger / Destructive**: `#ef4444` (Báo lỗi, câu trả lời chưa tối ưu)
- **Nền & Bề mặt**: `#f8fafc` (Slate 50), Card `#ffffff`, Dark section `#0f172a`
- **Typography**: Font Outfit / Work Sans, tương phản chữ đạt tối thiểu 4.5:1 (WCAG AA).
- **Border radius**: `$radius-md: 12px`, `$radius-lg: 16px`, `$radius-full: 9999px`.
- **Motion & Transitions**: Mượt mà 150ms – 250ms với `cubic-bezier(0.4, 0, 0.2, 1)`.

### 2. Chi tiết Giao diện Trang 1: Đánh giá năng lực chuyên môn
- **Hero Banner**: Tiêu đề truyền cảm hứng, giới thiệu giá trị của bài test chứng nhận năng lực TopJob.
- **Bộ lọc chọn chuyên môn**: Thẻ chuyên môn dạng card tương tác, gắn icon trực quan (Phosphor/React-icons, không dùng emoji làm icon điều hướng).
- **Trình làm bài thi (Exam Interface)**:
  - Header bài thi: Tên chuyên môn, đồng hồ đếm ngược (đổi màu vàng khi dưới 5 phút, đỏ khi dưới 1 phút), nút "Nộp bài".
  - Thanh tiến trình: Hiển thị phần trăm câu hỏi đã hoàn thành.
  - Ma trận câu hỏi (Question Grid): Cho phép ứng viên nhảy nhanh tới câu bất kỳ, đổi màu câu đã làm / câu gắn cờ (flagged).
  - Khung nội dung câu hỏi: Font chữ rõ ràng, phân cách đáp án A, B, C, D to bản, dễ bấm trên mobile (touch target >= 48px).
- **Báo cáo kết quả (Result Dashboard)**:
  - Vòng tròn điểm số (Score Gauge 0-100) & Huy hiệu năng lực (Fresher / Junior / Mid / Senior).
  - Biểu đồ thanh ngang phân tích 3 khía cạnh: Lý thuyết cốt lõi, Kỹ năng thực chiến, Xử lý tình huống.
  - Bảng tổng kết từng câu kèm lời nhận xét, giải thích logic từ Gemini AI.
  - Danh sách công việc đề xuất ngay bên dưới với nút "Ứng tuyển ngay".

### 3. Chi tiết Giao diện Trang 2: Hướng nghiệp dạng Chat AI
- **Khung chat tương tác cao cấp (AI Advisor Window)**:
  - Cột bên trái: Giới thiệu bài test, tiến trình (% hoàn thành), mục tiêu đánh giá.
  - Cột chính (Chat Flow):
    - Khung tin nhắn dạng bong bóng hiện đại: Tin nhắn AI bên trái, tin nhắn người dùng bên phải.
    - Hiệu ứng AI gõ tin nhắn (Typing Indicator) tạo cảm giác trò chuyện tự nhiên.
    - Hàng nút chọn nhanh (Quick Action Chips) ngay dưới tin nhắn AI để người dùng bấm 1 chạm.
    - Ô chat dưới chân: Hỗ trợ cả nhập văn bản tùy biến và phím gửi tiện lợi.
- **Thẻ kết quả hướng nghiệp (Career Fit Card)**:
  - Hiển thị trực tiếp vào luồng chat khi kết thúc hoặc mở popup/màn hình chúc mừng.
  - Phân tích mã Holland (RIASEC) nổi bật của ứng viên.
  - Top 3-5 công việc phù hợp nhất với thanh tỷ lệ tương thích (ví dụ: 95% Match).
  - Phân tích lý do vì sao công việc này phù hợp với tính cách và kỹ năng của bạn.
  - Nút lưu kết quả vào tài khoản và xem việc làm tương ứng trên website.

---

## IV. CÁC TẬP TIN & THÀNH PHẦN CẦN TRIỂN KHAI

### 1. Frontend (`FE/job-finder`)
| Tập tin | Hành động | Mục đích |
|---|---|---|
| `src/utils/router.js` | MODIFY | Thêm route `ROUTES.TOOLS.SKILL_ASSESSMENT` và `ROUTES.TOOLS.CAREER_ORIENTATION` |
| `src/pages/users/theme/header/index.js` | MODIFY | Chuyển đổi "Công cụ" thành Dropdown menu gồm 2 đường dẫn |
| `src/pages/users/theme/header/style.scss` | MODIFY | Style cho dropdown menu Công cụ |
| `src/router.js` | MODIFY | Khai báo 2 Route mới có bọc `ProtectedRoute` và `CandidateLayout` |
| `src/services/careerQuizData.js` | NEW | Ngân hàng câu hỏi trắc nghiệm các ngành (IT, MKT, Design...) và bộ câu hỏi RIASEC |
| `src/services/careerAiService.js` | NEW | Client SDK gọi API chấm điểm/hướng nghiệp kèm Offline Fallback Engine |
| `src/pages/users/skillAssessment/SkillAssessmentPage.jsx` | NEW | Giao diện trang Đánh giá năng lực chuyên môn |
| `src/pages/users/skillAssessment/SkillAssessment.scss` | NEW | Styling SCSS cho trang Đánh giá năng lực |
| `src/pages/users/careerOrientation/CareerOrientationPage.jsx` | NEW | Giao diện trang Trắc nghiệm định hướng nghề nghiệp AI Chat |
| `src/pages/users/careerOrientation/CareerOrientation.scss` | NEW | Styling SCSS cho trang Hướng nghiệp dạng Chat |

### 2. Backend AI Microservice (`python_service`)
| Tập tin | Hành động | Mục đích |
|---|---|---|
| `schemas.py` | MODIFY | Bổ sung Pydantic models: `SkillQuizEvaluationRequest`, `SkillQuizEvaluationResponse`, `CareerChatRequest`, `CareerFitResponse` |
| `ai_service.py` | MODIFY | Thêm prompt và logic cho `evaluate_skill_quiz`, `generate_skill_quiz`, `career_orientation_chat` |
| `app_cv.py` | MODIFY | Khai báo các endpoints: `/api/ai/evaluate-skill-quiz`, `/api/ai/generate-skill-quiz`, `/api/ai/career-chat` |

---

## V. KẾ HOẠCH KIỂM THỬ & ĐÁNH GIÁ (VERIFICATION)

1. **Kiểm tra Giao diện & Điều hướng**:
   - Menu "Công cụ" trên Header hiển thị dropdown đúng chuẩn, rê chuột/click hiển thị mượt mà.
   - Thử click chuyển trang trên cả máy tính và thiết bị di động.
2. **Kiểm tra Đánh giá Năng lực (Trang 1)**:
   - Thử chọn nhiều ngành nghề khác nhau (Frontend, Backend, Marketing, UI/UX...).
   - Làm bài thi trắc nghiệm -> Đếm ngược thời gian chính xác -> Nộp bài.
   - Kiểm tra kết quả chấm thi trả về từ Gemini AI (điểm số, nhận xét, phân loại trình độ, việc làm liên quan).
   - Thử ngắt mạng hoặc dừng Flask service để kiểm tra cơ chế Offline Fallback tự động.
3. **Kiểm tra Hướng nghiệp AI Chat (Trang 2)**:
   - Thử nghiệm các kịch bản tương tác (chọn Quick Chips, gõ tin nhắn tự do).
   - Kiểm tra tính mượt mà của luồng chat và kết quả chẩn đoán nghề nghiệp cuối cùng.
4. **Kiểm tra Responsive & Accessibility**:
   - Đo lường độ tương phản màu sắc (đạt WCAG AA).
   - Kiểm tra hiển thị responsive không bị vỡ layout trên 375px, 768px, 1024px và 1440px.
