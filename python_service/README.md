# CV AI Service

Flask cung cấp phân tích, viết lại và tạo bản nháp cho CV Studio, đối chiếu CV
đã nộp với tiêu chí của nhà tuyển dụng và các công cụ hướng nghiệp. Ứng viên
xem trước gợi ý và bấm **Áp dụng** để cập nhật CV.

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

## Gemini 4 cho CV Studio và quản lý ứng viên

.NET chuyển các thao tác đã xác thực sang bốn API nội bộ của Flask. Điền
`AI_INTERNAL_TOKEN` giống nhau ở hai service và giữ giá trị này phía máy chủ.
CV Studio và quản lý ứng viên dùng `gemini-4-hydrogen` theo mặc định. Để bật
trên máy phát triển, đặt `GEMINI_HYDROGEN_ENABLED=true` trong `python_service/.env`.
Hydrogen dùng `GEMINI_API_KEY` hiện có. Với dự án Free tier, hãy dùng hồ sơ
giả lập. Google yêu cầu tránh gửi thông tin cá nhân, nhạy cảm hoặc bảo mật qua
dịch vụ miễn phí. [Điều khoản Gemini API](https://aistudio.google.com/docs/terms#data-use-unpaid)

Lưu `AI_INTERNAL_TOKEN` trong `python_service/.env` và User Secrets của dự án
ASP.NET ở môi trường Development, hoặc trong biến môi trường của tiến trình
ASP.NET. ASP.NET dùng `AI_SERVICE_URL` để kết nối Flask, mặc định là
`http://127.0.0.1:5000`. Khởi động lại hai tiến trình sau khi sửa cấu hình.

Để kiểm tra tích hợp, dùng một CV tổng hợp để gọi
**Phân tích CV** tại `/cv/builder`. Nộp một PDF tổng hợp vào tin thử nghiệm, rồi
chọn tin và bấm **Đối chiếu** cho hồ sơ đó ở `/application`. Hai thao tác thành
công tương ứng hai lượt trong bộ đếm dùng chung. Google AI Studio hiển thị
mức sử dụng Hydrogen của cả dự án.

### Kiểm tra Hydrogen trước buổi báo cáo

Từ thư mục gốc `TuyenDung`, chạy trong PowerShell:

```powershell
.\python_service\venv\Scripts\python.exe -X utf8 .\python_service\check_hydrogen.py
```

Lệnh chạy các route Flask trong cùng tiến trình và gọi Gemini thật bằng cấu
hình hiện tại. Bạn có thể chạy khi chưa mở website. Lệnh gửi một bản ghi chú
dự án và một DOCX giả lập, tối đa hai lượt trong hạn mức tháng. Thêm
`--only draft` hoặc `--only review` để chỉ kiểm tra một chức năng.

Kết quả `2/2 chức năng đạt` nghĩa là Hydrogen đã tạo được một gạch đầu dòng
chứa SQL và trích đúng bằng chứng SQL trong DOCX ở thời điểm ghi trên màn hình.
Nếu thấy `ai_monthly_limit`, ứng dụng đã hết 50 lượt trong tháng.
`ai_rate_limited` là giới hạn phía Google. `ai_timeout` là đã hết thời gian
chờ phản hồi. Khi kiểm tra giao diện trình chiếu, mở `/cv/builder`, nhập
“Tạo ba báo cáo bằng SQL để tổng hợp số lượng đơn hàng” vào ghi chú dự án
và chọn tạo bản nháp trong **Trợ lý AI**.

| API nội bộ | Model mặc định | Dữ liệu và kết quả |
| --- | --- | --- |
| `POST /internal/cv/analyze` | `GEMINI_CV_MODEL=gemini-4-hydrogen` | Dữ liệu CV Studio hoặc phẳng, có thể thêm `jobDescription`. Trả `analysis` và thêm `job_fit` khi có mô tả việc làm. |
| `POST /internal/cv/rewrite` | `GEMINI_CV_MODEL` | Hợp đồng viết lại bên dưới. |
| `POST /internal/cv/draft` | `GEMINI_CV_MODEL` | `targetRole`, `language`, và ít nhất một trong `summaryNotes`, `experienceNotes`, `projectNotes`, `educationNotes`. Có thể thêm `jobDescription` làm ngữ cảnh. Trả tóm tắt và các gạch đầu dòng để người dùng duyệt. |
| `POST /internal/applications/review` | `GEMINI_REVIEW_MODEL=gemini-4-hydrogen` | Multipart `file` và hai trường JSON `criteria`, `redactions`. Trả trạng thái và trích dẫn theo tiêu chí để nhà tuyển dụng kiểm tra. |

Để chọn `gemini-4-neon` hoặc `gemini-4-argon` cho một chức năng, đặt biến model
tương ứng, bật `GEMINI_PAID_ENABLED=true` và cấu hình `GEMINI_PAID_API_KEY`
riêng sau khi xác minh thanh toán. Hai chức năng dùng chung giới hạn 50 lượt
gọi/tháng theo giờ Việt Nam với mọi model. Mỗi lượt được ghi vào
SQLite trước khi gửi, kể cả lượt gặp lỗi từ Gemini. Dùng cùng một đường dẫn
`GEMINI_PAID_QUOTA_DB` trên ổ lưu trữ bền vững nếu chạy nhiều worker. Hạn mức này
đếm yêu cầu, còn Gemini tính phí theo token. Khi thiếu cấu hình hoặc chạm giới
hạn, trình sửa CV thủ công và quản lý hồ sơ vẫn dùng được.

Phân tích hồ sơ trích văn bản PDF/DOCX tại Flask, ẩn thông tin nhận dạng thường
gặp trước khi gửi văn bản và xác minh trích dẫn trong kết quả. Mỗi lần xử lý tối
đa một CV đã nộp 5 MB. Flask nhận đến 128 tiêu chí để đối chiếu toàn bộ tin
tuyển dụng. Giao diện giới hạn 20 tiêu chí tự nhập. CV scan, `.doc`,
CV lỗi và hồ sơ không trích được văn bản cần xử lý thủ công. Kết quả phục vụ người
duyệt hồ sơ và không cập nhật trạng thái ứng tuyển.

Quy trình phân tích yêu cầu, viết dựa trên dữ kiện và tìm kỹ năng cần củng cố
tham khảo [ai-job-search](https://github.com/ai-job-search-dev/ai-job-search#how-apply-works).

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

CV Studio gửi JWT tới `POST /api/cv/analyze`, `/api/cv/rewrite` và
`/api/cv/draft` của ASP.NET, với timeout 60 giây. Trang quản lý ứng viên gọi
`POST /api/admin/applications/{id}/ai-review`. Backend kiểm tra quyền với tin
tuyển dụng trước khi mở tệp. Khi AI gặp lỗi, giao diện hiển thị thông báo cùng
các công cụ chỉnh sửa hoặc xem hồ sơ thủ công. Phản hồi dùng `Cache-Control: no-store`.

`POST /api/Cv/generate` là API tương thích với trình phân tích cũ tại
`/api/process-cv`. Để xuất PDF, chọn **Tải PDF** trong CV Studio. Trình duyệt
in trực tiếp canvas A4 theo nội dung đã duyệt. Endpoint cũ `/api/generate-pdf`
trả `410 pdf_export_moved`.

## Kiểm thử

```powershell
.\venv\Scripts\python.exe -m unittest discover -s tests -v
```

Tests dùng Flask test client và giả lập kết nối Gemini, không gửi dữ liệu thật
ra Google và không cần API key. Bao phủ contract, lỗi input/output, timeout,
quota, CORS và việc không tự sửa/lưu CV. Muốn đánh giá chất lượng gợi ý thực tế
cần key hợp lệ và thử CV Việt/Anh/Nhật/Trung từ giao diện sau khi nối API.
