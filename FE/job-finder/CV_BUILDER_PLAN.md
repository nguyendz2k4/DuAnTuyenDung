# Kế Hoạch Triển Khai: Hệ Thống Tạo CV & Kho Mẫu CV Chuyên Nghiệp (Tích Hợp AI Co-pilot)

Bản kế hoạch này đã được thống nhất chi tiết qua quá trình phỏng vấn thiết kế (/grill-me), bám sát 100% hai giao diện thực tế bạn đã cung cấp và tuân thủ các nguyên tắc thiết kế UI/UX hiện đại từ bộ kỹ năng `ui-ux-pro-max`.

---

## 1. Mục tiêu & Các quyết định thiết kế đã chốt

### A. Luồng người dùng & Thanh điều hướng (Navbar Dropdown)
1. **Thanh Navbar "Hồ sơ & CV"**:
   - Khi **di chuột (hover)** vào mục **"Hồ sơ & CV"**, menu con lập tức xổ xuống mượt mà (Dropdown menu).
   - Trang **"Tạo CV"** là một trong các mục con trong danh sách xổ xuống:
     - 🌟 **Tạo CV & Kho mẫu** (`/cv/templates` - Trang chọn mẫu đa dạng, có sẵn nhiều thể loại, chuyển sang chỉnh sửa)
     - ✏️ **Trình tạo CV trực tiếp** (`/cv/builder` - Vào thẳng studio biên tập với mẫu sẵn)
     - 📂 **Quản lý CV đã lưu** (`/cv/builder?tab=library` - Danh sách CV của ứng viên)
   - Người dùng click vào mục con **"Tạo CV"** sẽ được điều hướng vào trang.

### B. Ngôn ngữ thiết kế giao diện (Visual Styling - Theo yêu cầu)
- **Tông màu chủ đạo**: Màu **Trắng tinh tế (`#ffffff` / `#fafbfc`)**, sáng sủa, hiện đại, tối giản theo chuẩn phong cách Clean SaaS / Swiss Minimalism.
- **Phân tách các thanh công cụ & thành phần**:
  - Tách biệt rõ ràng các khu vực (Navbar, Topbar, Thanh công cụ bên trái, Canvas giấy A4, Floating Toolbar, Panels) bằng **đổ bóng đa tầng mềm mại (Soft subtle elevation box-shadow)** kết hợp **hiệu ứng làm mờ hậu cảnh (Backdrop Blur / Frosted Glass effect)** `backdrop-filter: blur(12px - 16px)`.
  - Đường viền phân cách siêu mảnh và thanh lịch (`border: 1px solid rgba(226, 232, 240, 0.8)`), tránh dùng các khối màu tối nặng nề.
  - Tờ giấy CV A4 màu trắng nổi bật trên nền xám siêu nhạt (`#f1f5f9`), có đổ bóng chiều sâu mô phỏng trang giấy thật in ấn.
   - Trang xem mẫu (`/cv/templates`): Công khai (khách vãng lai cũng có thể xem và thử đổi màu mẫu).
   - Khi bấm **"Dùng mẫu này"** hoặc vào trực tiếp `/cv/builder`: Yêu cầu đăng nhập tài khoản ứng viên (`ProtectedRoute` với role `jobseeker`/`candidate`). Nếu chưa đăng nhập, tự động chuyển sang trang `/login` kèm đường dẫn chuyển tiếp (return URL) để đăng nhập xong vào làm việc ngay.
3. **Trải nghiệm dữ liệu ban đầu**:
   - Tự động nạp sẵn dữ liệu mẫu thực tế, chuyên nghiệp (như ảnh demo của bạn) để người dùng có thể nhấp chuột vào sửa ngay lập tức, không bị bỡ ngỡ với trang giấy trắng.
4. **Trải nghiệm AI Co-pilot (`python_service`)**:
   - Kết hợp 2 tầng: Tab **"Gợi ý viết CV"** ở thanh công cụ bên trái để chấm điểm tổng thể CV (0 - 100), gợi ý tóm tắt bản thân, đề xuất kỹ năng còn thiếu; đồng thời có nút icon **"AI Viết lại"** trên thanh công cụ nổi (floating toolbar) để nâng cấp câu chữ cho từng đoạn văn bản cụ thể.
5. **Xuất file PDF**:
   - Xuất PDF chuẩn 1:1 theo đúng giao diện người dùng thấy trên màn hình (A4 vector sắc nét, đúng font chữ Lexend/Roboto, đúng màu chủ đề và bố cục cột).

---

## 2. Kiến trúc hệ thống & Luồng dữ liệu

```mermaid
flowchart TD
    subgraph Frontend ["Frontend (FE/job-finder)"]
        Nav["Navbar: Hồ sơ & CV"] -->|"Click"| PageGallery["Trang Kho Mẫu CV (/cv/templates)"]
        Nav -->|"Menu con 'Tạo CV'"| PageEditor["Trang Soạn Thảo CV (/cv/builder)"]
        PageGallery -->|"Chọn 'Dùng mẫu này'"| PageEditor

        subgraph Studio ["CV Builder Studio Workspace"]
            TopBar["Top Bar: Đổi tên, Undo/Redo, Xem trước, Zoom, Lưu, Tải PDF"]
            Sidebar["Left Sidebar: Thiết kế & Font | Thêm mục | Bố cục | Đổi mẫu | AI Copilot | Thư viện"]
            Canvas["A4 Canvas (Inline ContentEditable WYSIWYG)"]
            FloatingToolbar["Floating Text Formatting Toolbar"]
            
            Canvas <--> FloatingToolbar
            Sidebar -->|"Cập nhật state"| Canvas
        end

        LocalStorage[("LocalStorage: cv_draft_data (Auto-save)")]
        Canvas <--> LocalStorage
    end

    subgraph AIService ["Microservice AI (python_service)"]
        PyFlask["Flask App (port 5000)"]
        Gemini["Google Gemini 2.0 Flash"]
        PyFlask <--> Gemini
    end

    Sidebar -->|"POST /api/process-cv"| PyFlask
    FloatingToolbar -->|"POST /api/ai/improve-text"| PyFlask
```

---

## 3. Chi tiết thiết kế từng màn hình & Thành phần (UI/UX Specification)

### Module 1: Thanh Header & Navigation
- **File**: `FE/job-finder/src/pages/users/theme/header/index.js` và `style.scss`
- **Giao diện**:
  - Chuyển `Hồ sơ & CV` thành mục có icon mũi tên `BsChevronDown`/`BsChevronUp`.
  - Dropdown menu thanh thoát, bo góc `12px`, bóng đổ mờ `0 12px 30px -4px rgba(15, 23, 42, 0.12)`.
  - Khi hover/click hiển thị các liên kết:
    - `Mẫu CV xin việc` (kèm badge "Hot" / "Mới" màu cam nổi bật).
    - `Tạo CV online`.

---

### Module 2: Trang Thư viện Mẫu CV (`/cv/templates` - Bám sát Ảnh 1)
- **File mới**:
  - `FE/job-finder/src/pages/users/cvTemplates/index.jsx`
  - `FE/job-finder/src/pages/users/cvTemplates/style.scss`
  - `FE/job-finder/src/pages/users/cvTemplates/templateData.js` (Bộ sưu tập các mẫu CV)
- **Chi tiết giao diện**:
  1. **Thanh phân loại (Category Pills)**:
     - Các tab: `Tất cả`, `Đơn giản` (màu xanh thương hiệu chủ đạo `#00b14f`), `Chuyên nghiệp`, `Hiện đại`, `Ấn tượng`, `Harvard`, `ATS`.
     - Hiệu ứng chuyển động mượt, có active state rõ ràng.
  2. **Bộ chọn ngôn ngữ**:
     - Dropdown chọn `Tiếng Việt`, `Tiếng Anh`, `Tiếng Nhật`... với cờ quốc gia mini.
  3. **Lưới thẻ mẫu CV (Template Cards Grid)**:
     - Thumbnail hiển thị bản render thu nhỏ chân thực của từng mẫu CV.
     - Bộ chấm màu sắc (Color Dots): Cho phép người dùng bấm vào từng chấm màu (Xanh dương, Đỏ bordeaux, Cam, Xanh lá, Đen than,...) để xem trước màu CV thay đổi ngay trên card.
     - Tên mẫu: *Tiêu chuẩn*, *Tiêu chuẩn (ít kinh nghiệm)*, *Thanh lịch*, *Chuyên nghiệp hiện đại*, *Harvard Tối giản*, *ATS Standard*.
     - Hover overlay: Nút **"Dùng mẫu này"** (chuyển sang `/cv/builder?template=...`) và nút **"Xem trước"** (mở modal phóng to chi tiết).

---

### Module 3: Trình Biên Tập CV Studio (`/cv/builder` - Bám sát Ảnh 2)
- **Thư mục mới**: `FE/job-finder/src/pages/users/cvBuilder/`
- **Bố cục chính**:
  1. **Top Control Bar**:
     - Bên trái: Nút quay lại + Icon tài liệu + Ô nhập tên CV ("CV chưa đặt tên") sửa trực tiếp.
     - Ở giữa/phải:
       - Nút **Undo** / **Redo** (ngăn xếp lịch sử thao tác).
       - Nút **Xem trước** (Eye icon - chuyển sang chế độ preview không viền).
       - Nút **Lưu CV** (nổi bật màu xanh lá `#00b14f` có icon đĩa mềm).
       - Nút **Tải PDF** (icon download).
       - Bộ điều khiển **Zoom**: `[-] 100% [+]` góc dưới màn hình.
  2. **Thanh công cụ bên trái (Vertical Sidebar)**:
     - 6 tab chức năng chính dạng icon + nhãn dọc:
       - 🎨 **Thiết kế & Font**:
         - Dropdown chọn ngôn ngữ CV (Tiếng Việt, Tiếng Anh, Tiếng Nhật, Tiếng Trung).
         - Chọn Font chữ có dấu hoàn hảo: `Lexend` (mặc định như ảnh demo), `Roboto`, `Inter`, `Arial`, `Montserrat`.
         - Slider Cỡ chữ: *Nhỏ* — *Trung bình* — *Siêu lớn*.
         - Slider Khoảng cách dòng (Line height): từ `1.0` đến `2.0`.
         - Palette Màu chủ đề: Các chấm màu tùy biến toàn bộ điểm nhấn của CV.
       - ➕ **Thêm mục**:
         - Cho phép bật/tắt hoặc thêm các mục: *Mục tiêu nghề nghiệp, Học vấn, Kinh nghiệm làm việc, Kỹ năng, Hoạt động, Chứng chỉ, Dự án, Giải thưởng, Sở thích, Người tham chiếu*.
       - 📐 **Bố cục**:
         - Kiểu hiển thị (1 cột dọc, 2 cột trái-phải, 2 cột bất đối xứng).
         - Sắp xếp thứ tự các khối bằng nút kéo hoặc mũi tên lên/xuống.
       - 🔄 **Đổi mẫu CV**:
         - Mở ngăn trượt danh sách các mẫu CV để đổi kiểu dáng ngay lập tức mà giữ nguyên toàn bộ dữ liệu đã nhập.
       - 🤖 **Gợi ý viết CV (AI Copilot)**:
         - Nút "Phân tích CV bằng AI" gọi backend `python_service`.
         - Hiển thị điểm số CV (CV Score 0-100%).
         - Gợi ý tóm tắt bản thân viết lại hay hơn (kèm nút "Áp dụng vào CV").
         - Chỉ ra danh sách kỹ năng còn thiếu kèm mức độ quan trọng.
         - Nhận xét và góp ý tổng quan.
       - 📚 **Thư viện CV**:
         - Danh sách các bản CV đã lưu trong tài khoản, hỗ trợ tạo bản sao (Duplicate) hoặc xóa.
  3. **Canvas Khổ Giấy A4 (A4 Paper WYSIWYG)**:
     - Kích thước chuẩn tỷ lệ A4: `794px x 1123px`.
     - Cho phép click trực tiếp vào tiêu đề, mô tả, ngày tháng để chỉnh sửa (`contentEditable` hoặc inline inputs).
     - Hỗ trợ đổi Avatar (upload ảnh cá nhân, kéo chỉnh vị trí).
     - Hiệu ứng hover: Hiện viền nét đứt màu xám nhẹ, các nút `+` để thêm dòng kinh nghiệm/học vấn, và icon thùng rác để xóa dòng.
  4. **Thanh công cụ định dạng nổi (Floating Toolbar)**:
     - Xuất hiện ngay trên con trỏ chuột khi người dùng click/bôi đen văn bản:
       - Cỡ chữ (`14.3px` v)
       - Font family (`Lexend` v)
       - Màu chữ
       - **B** (In đậm), *I* (In nghiêng), <u>U</u> (Gạch chân)
       - ✨ **AI Viết lại** (Gửi đoạn văn bản tới AI để tinh chỉnh câu chữ theo văn phong chuyên nghiệp).

---

### Module 4: Tích hợp AI Microservice (`python_service`)
- **Kết nối**:
  - `POST http://127.0.0.1:5000/api/process-cv`: Nhận toàn bộ đối tượng CV hiện tại, trả về điểm số, nhận xét và gợi ý.
  - Bổ sung helper endpoint trong `app_cv.py`:
    - `POST /api/ai/improve-text`: Nhận `{ "text": "...", "context": "kinh nghiệm" }` và trả về câu viết lại sắc sảo chuẩn ATS.
- **Frontend Service**:
  - Tạo `FE/job-finder/src/services/cvAiService.js` để đóng gói các lời gọi API với timeout và cơ chế fallback mượt mà nếu Python service tạm thời chưa chạy.

---

## 4. Các bước triển khai chi tiết (Phased Execution Plan)

### Bước 1: Routing & Navbar
- Cập nhật `FE/job-finder/src/utils/router.js` thêm các hằng số route mới.
- Cập nhật `FE/job-finder/src/router.js` đăng ký `cvTemplates` (public) và `cvBuilder` (protected).
- Cập nhật Header component và SASS style để tạo dropdown "Hồ sơ & CV".

### Bước 2: Trang Thư viện Mẫu CV (`/cv/templates`)
- Thiết kế giao diện kho mẫu theo đúng Ảnh 1: Category pills, language filter, template grid cards với color swatches, modal xem trước.
- Định nghĩa danh sách các mẫu khởi đầu phong phú:
  1. *Tiêu chuẩn (Standard)*
  2. *Tiêu chuẩn - Ít kinh nghiệm (Entry Level)*
  3. *Thanh lịch (Elegant)*
  4. *Hiện đại (Modern Two-Column)*
  5. *Harvard (Classic Academic/Executive)*
  6. *ATS Chuyên nghiệp (Clean Single-Column)*

### Bước 3: Core Canvas & Engine cho Trình Soạn Thảo (`/cv/builder`)
- Xây dựng Layout Studio: Topbar điều khiển (Undo/Redo, Zoom, Save, Export PDF), Canvas A4 với tỷ lệ chuẩn.
- Triển khai cơ chế Inline Editing và Floating Formatting Toolbar (Font, Size, Color, Bold, Italic, AI).
- Tích hợp hệ thống quản lý State (Redo/Undo stack, Auto-save vào LocalStorage).

### Bước 4: Hoàn thiện các Panel bên trái & Bộ mẫu thực tế
- Xây dựng 6 tab drawer bên trái: Thiết kế & Font (Lexend, khoảng cách dòng, màu chủ đề), Thêm mục, Bố cục, Đổi mẫu CV, Gợi ý viết CV, Thư viện CV.
- Render động mẫu CV đã chọn trên Canvas theo đúng các tham số (Font, Cỡ chữ, Màu sắc, Bố cục).

### Bước 5: Kết nối AI Copilot với `python_service`
- Cập nhật `python_service/app_cv.py` (hỗ trợ CORS và helper endpoint viết lại câu chữ).
- Tích hợp tab "Gợi ý viết CV" hiển thị điểm số CV trực quan, gợi ý tóm tắt và kỹ năng thiếu.
- Kết nối nút "AI Viết lại" trên Floating Toolbar để tối ưu đoạn văn bản được chọn.

### Bước 6: Xuất file PDF & Hoàn thiện kiểm thử
- Tích hợp tính năng xuất PDF A4 sắc nét 1:1 (giữ nguyên font và màu sắc).
- Kiểm tra tính tương thích trên các trình duyệt và màn hình khác nhau.

---

## 5. Kế hoạch kiểm thử & Đánh giá (Verification)
1. **Kiểm tra Navbar**: Di chuột vào "Hồ sơ & CV" thấy dropdown mượt mà; click vào chuyển đúng đến `/cv/templates`.
2. **Kiểm tra Thư viện mẫu**: Chuyển đổi các danh mục (Đơn giản, Hiện đại, ATS,...); bấm các chấm màu thấy thumbnail đổi màu tương ứng; bấm "Dùng mẫu này" chuyển vào Studio.
3. **Kiểm tra Editor Studio**:
   - Sửa text trực tiếp trên canvas mượt mà.
   - Đổi font sang Lexend, Roboto... đổi cỡ chữ, đổi màu chủ đề thấy toàn bộ CV cập nhật tức thời.
   - Thêm/xóa hàng kinh nghiệm và học vấn chính xác.
   - Đổi sang mẫu CV khác nội dung vẫn giữ nguyên 100%.
   - Bấm Undo/Redo hoạt động chuẩn xác.
4. **Kiểm tra AI Co-pilot**: Bấm "Phân tích CV" nhận kết quả chấm điểm từ `python_service`; bôi đen text bấm "AI Viết lại" sinh ra câu văn chuẩn hóa.
5. **Kiểm tra Xuất PDF**: File PDF tải về đúng kích thước A4, không lỗi font tiếng Việt, không bị lệch lề.
