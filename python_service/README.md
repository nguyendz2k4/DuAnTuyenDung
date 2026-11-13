# CV AI Service

Service dành cho hai tính năng trong `FE/job-finder/CV_BUILDER_PLAN.md`, tương thích
contract Studio trong `.agents/teamwork/PROJECT.md`:
phân tích CV tổng thể và viết lại đoạn được chọn. Không lưu CV, không tự áp dụng
gợi ý; frontend chỉ cập nhật canvas khi người dùng bấm **Áp dụng**.

## Chạy trên Windows (Python 3.10+)

Từ thư mục `python_service` của project gốc:

```powershell
# Chỉ tạo venv nếu chưa có:
python -m venv venv
.\venv\Scripts\python.exe -m pip install -r requirements.txt
# Chỉ sao chép nếu chưa có .env, tránh ghi đè API key:
if (!(Test-Path .env)) { Copy-Item .env.example .env }
# Điền GEMINI_API_KEY trong .env, sau đó:
.\venv\Scripts\python.exe app_cv.py
```

Địa chỉ mặc định: `http://127.0.0.1:5000`. Biến môi trường hệ thống được ưu tiên
hơn `.env`. Không đưa API key vào React hoặc commit `.env`.

| Cấu hình | Mặc định | Ý nghĩa |
| --- | --- | --- |
| `GEMINI_API_KEY` | Rỗng | Key Gemini API phía server |
| `PORT` | `5000` | Cổng Flask, cần khớp URL frontend/proxy khi thay đổi |
| `GEMINI_MODEL` | `gemini-3.5-flash-lite` | Có thể đổi theo model tài khoản được phép dùng |
| `GEMINI_TIMEOUT_MS` | `45000` | Timeout request Gemini, đơn vị mili giây, không tự retry |
| `CV_ALLOWED_ORIGINS` | localhost/127.0.0.1 cổng 3000 và 5173 | Các origin được CORS cho phép, phân cách bằng dấu phẩy |

`GET /health` trả `status: "healthy"`, `service: "cv-ai-service"`, model và
`gemini_key_set`. Health không
gọi Gemini; có key không đồng nghĩa key/model đã được Google xác thực. Service
vẫn khởi động khi thiếu key; hai API AI trả `503 ai_not_configured`.

Đã thay SDK cũ `google-generativeai` bằng `google-genai`. Theo tài liệu Google
kiểm tra ngày 05/10/2026, Gemini 2.0 Flash đã ngừng phục vụ; 3.5 Flash-Lite là model
ổn định, được đề xuất cho dự án mới. Tham khảo
[danh sách model](https://ai.google.dev/gemini-api/docs/models),
[lịch ngừng model](https://ai.google.dev/gemini-api/docs/deprecations),
[SDK Python](https://googleapis.github.io/python-genai/).

## 1. Phân tích CV

`POST /api/process-cv`, header `Content-Type: application/json`.
Nhận cấu trúc phẳng của service cũ hoặc toàn bộ document `{ data, settings }`
của Studio. Ví dụ cấu trúc phẳng:

```json
{
  "fullName": "Nguyễn An",
  "email": "an@example.com",
  "phone": "0900000000",
  "targetRole": "Lập trình viên backend",
  "language": "vi",
  "summary": "Sinh viên CNTT có dự án quản lý tuyển dụng bằng .NET và React.",
  "experience": [],
  "education": [{"degree": "CNTT", "school": "Đại học A", "period": "2022–2026"}],
  "skills": ["C#", "SQL", "React"],
  "certifications": [],
  "projects": [{"name": "Website tuyển dụng", "description": "Xây dựng API và giao diện quản lý hồ sơ."}],
  "activities": [],
  "awards": [],
  "hobbies": [],
  "references": [],
  "languages": ["Tiếng Anh B1"]
}
```

- `language`: `vi` (mặc định), `en`, `ja`, `zh`. Nhận xét và tóm tắt theo ngôn ngữ này.
- Các trường liên hệ, `targetRole`, `summary` là chuỗi; các mục còn lại là mảng.
  Mỗi mục trong mảng nhận chuỗi hoặc object có giá trị chuỗi, số, boolean, null
  hay mảng chuỗi. Ví dụ kinh nghiệm dùng `role`/`title`, `company`, `period`,
  `description`; các khóa nội dung trong object đều được giữ để AI đọc.
- Giới hạn 50 mục/mảng, 12.000 ký tự/chuỗi nội dung, 500 ký tự/trường liên hệ,
  tối đa 2 MB/request. Gửi nội dung dạng plain text. CV cần ít nhất một mục có nội dung.
- `hobbies` cũng nhận alias `interests` của Studio.
- Với document Studio, service đọc nội dung từ `data`, thông tin cá nhân từ
  `data.personal`, vị trí mục tiêu từ `data.personal.title`, ngôn ngữ từ
  `settings.cvLanguage`. Mục có `settings.visibleSections[mục] = false` bị bỏ
  khỏi phân tích; các mục thiếu cờ mặc định được tính. Không sửa document gốc.
- `template`, `theme`, `layout`, `avatar`, lịch sử và các trường ngoài schema được
  bỏ qua. Dữ liệu gửi ở dạng phẳng được coi là nội dung cần phân tích.
- Ảnh và dữ liệu giao diện không được gửi tới Gemini. Các trường liên hệ cấp cao
  và người tham chiếu chỉ được chuyển thành dấu hiệu có/không; phần nội dung CV
  còn lại được gửi Gemini để phân tích. Nên bỏ ảnh/base64 trước request để nhẹ hơn.

Ví dụ gửi nguyên document Studio:

```json
{
  "title": "CV của An",
  "data": {
    "personal": {"fullName": "Nguyễn An", "title": "Backend Developer"},
    "summary": "Có dự án tuyển dụng bằng .NET.",
    "skills": [{"name": "C#", "level": "Khá"}],
    "interests": [{"name": "Đọc sách"}]
  },
  "settings": {"cvLanguage": "vi", "visibleSections": {"interests": false}}
}
```

Response `200` (dữ liệu minh họa, không phải kết quả chấm thật):

```json
{
  "status": "success",
  "candidate": {"name": "Nguyễn An", "email": "an@example.com", "targetRole": "Lập trình viên backend"},
  "analysis": {
    "cv_score": 68,
    "improved_summary": "Sinh viên CNTT có kinh nghiệm xây dựng dự án tuyển dụng với .NET và React.",
    "content_suggestions": [{"section": "projects", "suggestion": "Nêu rõ phần công việc bạn trực tiếp thực hiện."}],
    "missing_skills": [{"skill": "Kiểm thử API", "importance": "Cao", "reason": "Có thể học thêm để hỗ trợ công việc backend."}],
    "strengths": ["Có dự án phù hợp vị trí mục tiêu."],
    "overall_feedback": "Nên bổ sung bằng chứng cụ thể từ dự án."
  }
}
```

`cv_score` là số nguyên 0–100, mang tính tham khảo về **nội dung**, không phải
chứng nhận ATS hoặc xác suất trúng tuyển. `improved_summary` có thể rỗng nếu dữ
liệu quá ít. `importance` luôn là `Cao`, `Trung bình`, `Thấp` ở mọi ngôn ngữ để UI
ánh xạ ổn định. Kỹ năng đề xuất không được tự thêm như kỹ năng đã có.

## 2. Viết lại đoạn được chọn

`POST /api/ai/improve-text`

```json
{
  "text": "Làm API tìm việc và sửa lỗi đăng nhập",
  "context": "kinh nghiệm",
  "tone": "professional",
  "targetRole": "Lập trình viên backend",
  "language": "vi"
}
```

`text`, `context` bắt buộc và không được rỗng. `targetRole`, `language`, `tone`
tùy chọn (`tone` mặc định `professional`).
Chỉ gửi `{ "text": "...", "context": "kinh nghiệm" }` như plan vẫn hợp lệ;
khi không truyền ngôn ngữ, AI được yêu cầu giữ ngôn ngữ đoạn gốc.

```json
{
  "status": "success",
  "data": {
    "original_text": "Làm API tìm việc và sửa lỗi đăng nhập",
    "improved_text": "Phát triển API tìm kiếm việc làm và khắc phục lỗi đăng nhập.",
    "suggestions": ["Bổ sung kết quả thực tế nếu có số liệu chứng minh."],
    "keywords_added": [],
    "explanation": "Dùng động từ rõ ràng để mô tả công việc."
  }
}
```

Frontend đọc `response.data.improved_text` từ JSON response. `original_text` được
service lấy từ request, không để AI tạo lại. Render kết quả như văn bản, không
gán trực tiếp vào `innerHTML`. Người dùng tự
kiểm tra và chọn áp dụng. Prompt yêu cầu giữ sự thật, không bịa số liệu/thành tích.

## Lỗi và tích hợp

Mọi lỗi trả `{ "status": "error", "code": "...", "message": "..." }`.

| HTTP | Tình huống |
| --- | --- |
| 400 | JSON hỏng, sai kiểu, dữ liệu rỗng hoặc ngôn ngữ không hỗ trợ |
| 413 / 415 | Request quá lớn / thiếu Content-Type JSON |
| 429 | Google giới hạn tốc độ hoặc quota |
| 502 | AI trả dữ liệu sai schema, bị chặn hoặc bị cắt dở |
| 503 | Thiếu key, key/model không dùng được, lỗi kết nối/dịch vụ |
| 504 | Gemini hoặc proxy xử lý quá thời gian |

`cvAiService.js` dùng timeout 60 giây (lớn hơn timeout Gemini mặc định), gửi các
mục CV/ngôn ngữ/cờ hiển thị và bỏ avatar khỏi request. Mức 8 giây trong contract
Studio ban đầu có thể ngắt request AI quá sớm. Chế độ demo/offline hiện có ở
frontend được giữ lại với `isOfflineFallback: true`; UI cần hiển thị rõ là dữ
liệu mẫu, không trình bày như kết quả Gemini hoặc tự áp dụng vào CV. Python không
tạo thêm fallback trùng lặp, mà trả lỗi để frontend quyết định cách hiển thị.
Service không log nội dung CV hay key và response có `Cache-Control: no-store`.

Plan gọi thẳng hai API Python. Route .NET cũ `POST /api/Cv/generate` nay chuyển
tiếp tới `/api/process-cv` và trả JSON/status của Python trực tiếp, không bọc JSON
thành chuỗi trong `data`. Route này phân tích CV, không tạo PDF. Trước khi triển
khai internet, đặt service sau backend có xác thực/quota; CORS và ProtectedRoute
React không thay thế xác thực server. Cấu hình mặc định chỉ lắng nghe loopback.

## PDF và phạm vi còn lại

Đã bỏ bộ dựng PDF ReportLab cũ: bố cục/font cố định, tự thay tóm tắt bằng AI và
chèn kỹ năng chưa có vào CV. Route cũ `/api/generate-pdf` trả `410 pdf_export_moved`
để caller không nhận nhầm tài liệu khác canvas.

**PDF 1:1 chưa được triển khai ở service này.** Khi hoàn thành UI, chức năng xuất
phải in/render chính HTML/CSS canvas A4, chờ font tải xong, giữ đúng nội dung đã
được duyệt, màu, cột và kiểm tra phân trang. Không gọi AI khi xuất PDF.
Kho mẫu, đổi layout/font, undo/redo, autosave và thư viện CV thuộc frontend hoặc
backend lưu trữ, không cần đưa vào Python AI service.

## Kiểm thử

```powershell
.\venv\Scripts\python.exe -m unittest discover -s tests -v
```

Tests dùng Flask test client và giả lập kết nối Gemini, không gửi dữ liệu thật
ra Google và không cần API key. Bao phủ contract, lỗi input/output, timeout,
quota, CORS và việc không tự sửa/lưu CV. Muốn đánh giá chất lượng gợi ý thực tế
cần key hợp lệ và thử CV Việt/Anh/Nhật/Trung từ giao diện sau khi nối API.
