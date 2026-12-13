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
| `PORT` | `5000` | Cổng Flask, cần khớp AI_SERVICE_URL của ASP.NET |
| `GEMINI_MODEL` | `gemini-3.1-flash-lite` | Có thể đổi theo model tài khoản được phép dùng |
| `GEMINI_TIMEOUT_MS` | `75000` | Tổng thời gian chờ Gemini (ms). Thử lại một lần khi Google trả 503 và còn thời gian |
| `CV_ALLOWED_ORIGINS` | localhost/127.0.0.1 cổng 3000 và 5173 | Các origin được CORS cho phép, phân cách bằng dấu phẩy |

## Kết nối Gemini cho trắc nghiệm và sàng lọc CV

Trình duyệt gọi ASP.NET bằng phiên đăng nhập hiện tại. ASP.NET dùng
`AI_SERVICE_URL` (mặc định `http://127.0.0.1:5000`) để chuyển tiếp sang Flask.
Đặt cùng một giá trị `AI_INTERNAL_TOKEN` trong `python_service/.env` và ASP.NET
User Secrets ở môi trường Development, hoặc trong biến môi trường của hai dịch vụ.

| Chức năng | API của ứng dụng | Biến model |
| --- | --- | --- |
| Sinh đề, chấm trắc nghiệm, chat hướng nghiệp | `POST /api/career-ai/{generate-skill-quiz,evaluate-skill-quiz,career-chat}` | `GEMINI_MODEL` |
| Phân tích, viết lại, tạo nháp CV Studio | `POST /api/cv/{analyze,rewrite,draft}` | `GEMINI_CV_MODEL` |
| Sàng lọc tối đa 50 CV của một tin | `POST /api/admin/jobs/{jobId}/screening/runs` | `GEMINI_REVIEW_MODEL` cho từng CV đủ điều kiện |

Ba biến mặc định là `gemini-3.1-flash-lite`. Để thử với CV giả lập, đặt
`GEMINI_API_KEY` và `GEMINI_DEMO_ENABLED=true`. Cấu hình cũ dùng
`GEMINI_HYDROGEN_ENABLED=true` với `gemini-4-hydrogen` vẫn được hỗ trợ.
[Điều khoản sử dụng dữ liệu của Google](https://aistudio.google.com/docs/terms#data-use-unpaid)

### Bật dự án trả phí

1. Chọn dự án trong Google AI Studio, bấm **Set up billing** và hoàn tất bước
   thanh toán mà Google hiển thị. Có thể nâng cấp chính dự án đang cấp khóa.
   [Quản lý dự án](https://aistudio.google.com/projects) · [Hướng dẫn thanh toán](https://aistudio.google.com/docs/billing)
2. Trong `python_service/.env`, đặt khóa của dự án đó vào `GEMINI_PAID_API_KEY`,
   đặt `GEMINI_PAID_ENABLED=true` và để trống `GEMINI_API_KEY` khi chỉ dùng dự án
   trả phí. Nếu nâng cấp dự án hiện tại, chuyển khóa hiện có sang biến trả phí.
   [Quản lý API key](https://aistudio.google.com/api-keys)
3. Khởi động lại Flask. `GET /health` hiển thị các model, `paid_enabled` và
   `paid_key_set`. Các cờ này cho biết cấu hình cục bộ. Để xác minh bằng một
   yêu cầu thật, chạy lệnh bên dưới hoặc chọn **Đề mới từ Gemini AI** khi làm bài.

TopJob có thể dùng `GEMINI_MODEL=gemini-3.6-flash` cho trắc nghiệm và hướng nghiệp,
`GEMINI_CV_MODEL=gemini-3.5-flash-lite` cho CV Studio và
`GEMINI_REVIEW_MODEL=gemini-4-hydrogen` cho đối chiếu hồ sơ. Chế độ trả phí cũng
hỗ trợ `gemini-3.1-flash-lite`, `gemini-3.8-flash`, `gemini-4-argon` và
`gemini-4-neon`. Các API nội bộ dùng khóa trả phí và chung
bộ đếm `GEMINI_MONTHLY_REQUEST_LIMIT` (mặc định 50 lượt/tháng theo giờ Việt Nam).
Ở chế độ demo, bộ đếm này áp dụng cho CV Studio và đối chiếu hồ sơ. Mỗi lần
gửi yêu cầu tới Google chiếm một lượt, kể cả lần thử lại sau lỗi 503. Dùng
`GEMINI_PAID_QUOTA_DB` trên ổ bền vững chung cho các worker. Google tính phí
theo token đầu vào và đầu ra. [Bảng giá Gemini API](https://aistudio.google.com/docs/pricing)

### Kiểm tra CV giả lập với model đã cấu hình

Từ thư mục gốc, chạy trong PowerShell

```powershell
.\python_service\venv\Scripts\python.exe -X utf8 .\python_service\check_hydrogen.py
```

Lệnh thử tạo bản nháp từ ghi chú và đối chiếu một DOCX với tiêu chí SQL bằng
Gemini thật. Thêm `--only review` để chỉ thử sàng lọc CV. Kết quả
đạt khi trích dẫn SQL xuất hiện nguyên văn trong tài liệu. Trên website, nhà
tuyển dụng mở `/application`, chọn tin rồi bấm **Đối chiếu** trên hồ sơ đã nộp.

Phân tích hồ sơ trích văn bản PDF/DOCX tại Flask, ẩn thông tin nhận dạng thường
gặp trước khi gửi văn bản và xác minh trích dẫn trong kết quả. Mỗi lần xử lý tối
đa một CV đã nộp 5 MB. Flask nhận đến 128 tiêu chí để đối chiếu toàn bộ tin
tuyển dụng. Giao diện giới hạn 20 tiêu chí tự nhập. CV scan, `.doc`,
CV lỗi và hồ sơ không trích được văn bản cần xử lý thủ công. Kết quả phục vụ người
duyệt hồ sơ và không cập nhật trạng thái ứng tuyển.

Quy trình phân tích yêu cầu, viết dựa trên dữ kiện và tìm kỹ năng cần củng cố
tham khảo [ai-job-search](https://github.com/ai-job-search-dev/ai-job-search#how-apply-works).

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
`/api/cv/draft` của ASP.NET, với timeout 95 giây.

Trong **Quản lý ứng viên**, nhà tuyển dụng chọn một tin để cấu hình câu hỏi, lương, kinh nghiệm, địa điểm và biểu thức Boolean. Khi bắt đầu một lượt, backend lưu tối đa 50 hồ sơ nộp sớm nhất cùng phiên bản tiêu chí vào SQL Server. Câu trả lời chưa rõ được chuyển cho HR xác minh. CV đã xác nhận không đạt nằm cuối danh sách.

Đối với mỗi CV đủ điều kiện, dịch vụ đối chiếu nội dung đã ẩn thông tin liên hệ với JD. Mỗi tiêu chí có mức quan hệ kỹ năng và đoạn trích làm căn cứ. Backend tính điểm từ các kết quả này. Khi hết hạn mức, HR có thể quay lại đúng tin và bấm **Tiếp tục chấm điểm** sau khi hạn mức phục hồi. API đối chiếu từng hồ sơ tại `POST /api/admin/applications/{id}/ai-review` vẫn phục vụ các tích hợp hiện có.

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

### Đo đối chiếu chuyên ngành trên CV mô phỏng

Ngày 03/12/2026, phép thử với mô hình Gemini của luồng sàng lọc dùng 10 đoạn CV mô phỏng tiếng Việt và tiếng Anh, gồm 5 CV lập trình backend và 5 CV kế toán công nợ. Mỗi CV có 2 tiêu chí đã gán đáp án trước. Mỗi kết quả được so theo 4 mức gồm trực tiếp, tương đương, liên quan và thiếu bằng chứng.

| Cách gọi | Số yêu cầu | Mức khớp đúng | Khớp phát hiện đúng trên 13 khớp kỳ vọng | Thời gian |
|---|---:|---:|---:|---:|
| Từng CV | 10 | 17/20 | 11/13 | 54,84 giây |
| Hai nhóm, mỗi nhóm 5 CV | 2 | 18/20 | 12/13 | 19,95 giây |
| Hai nhóm, đảo thứ tự CV | 2 | 19/20 | 12/13 | 17,53 giây |

Ba mức khớp thay đổi khi đảo thứ tự trong nhóm. Bộ kiểm tra ghi nhận 0 trích dẫn sai nguồn ở cả ba lượt đo. Vì vậy luồng HR chấm độc lập từng CV đủ điều kiện. Phép thử dùng 14 yêu cầu, 13.836 token đầu vào, 4.125 token kết quả và 6.761 token suy luận. Thời gian trên đo các đoạn CV mô phỏng; thời gian cho 50 tệp thực phụ thuộc độ dài CV, JD và tốc độ dịch vụ.

`benchmark_screening.py` mặc định chỉ in quy mô phép thử. Tùy chọn `--live --max-requests 14` dùng hạn mức Gemini đã cấu hình, gồm cả lần thử lại.
