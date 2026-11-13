# Công cụ đánh giá năng lực & hướng nghiệp TopJob

Hai trang dành riêng cho ứng viên: `/tools/skill-assessment` và `/tools/career-orientation`. Mở qua menu **Công cụ** trên máy tính hoặc menu điều hướng trên điện thoại.

## Chức năng đã triển khai

- 90 câu hỏi cho Frontend, Backend, SEO/Digital Marketing, UI/UX, Kế toán/Tài chính và Sales; đề 10 hoặc 15 câu lấy mẫu đủ ba nhóm năng lực.
- Sinh đề Gemini hoặc ngân hàng có sẵn; timer theo thời điểm kết thúc thực tế, chọn/chuyển câu, đánh dấu, xác nhận nộp và tự nộp khi hết giờ.
- Điểm số theo đáp án, cấp bậc tham khảo, ba biểu đồ năng lực, giải thích từng câu, nhận xét Gemini khi khả dụng và lộ trình học.
- Chat 12 câu RIASEC với quick chips và nhập tự do; báo cáo sở thích, mã Holland và 3–5 hướng nghề nghiệp.
- Ghép tối đa 5 tin từ tối đa 200 tin mới nhất đã duyệt, trạng thái `active`, chưa hết hạn. AI không được tạo mã việc làm mới. Tin gợi ý có nút mở chi tiết và ứng tuyển bằng form hiện có.
- Tự lưu báo cáo vào SQL Server theo identity của ứng viên, retry khi lưu lỗi và xem lại 20 kết quả gần nhất theo từng công cụ. PUT theo UUID chống lưu trùng; đây là báo cáo tham khảo của người dùng, không phải chứng chỉ thi đã xác minh.
- Form đăng tuyển yêu cầu ít nhất một kỹ năng bắt buộc, tách kỹ năng ưu tiên và bổ sung cấp bậc Intern/Fresher/Junior/Middle/Senior/Lead.

## Chạy cục bộ

Backend .NET, từ `BE/DoAnTotNghiep/DoAnTotNghiep`:

```powershell
dotnet ef database update
dotnet run --launch-profile http
```

Migration `AddCareerResults` tạo bảng `tuyendung.career_results`. Không cần chạy lại nếu đã áp dụng. Backend HTTP ở `http://localhost:5042`.

Dịch vụ AI, từ `python_service`:

```powershell
.\venv\Scripts\python.exe app_cv.py
```

Thiết lập `GEMINI_API_KEY`, `GEMINI_MODEL` trong `python_service/.env` theo `.env.example`; key chỉ ở backend. `/health` cho biết `gemini_key_set`. Thiếu key, quota, timeout hoặc phản hồi sai cấu trúc sẽ chuyển sang phân tích dự phòng. Dự phòng hoạt động khi AI mất kết nối nhưng vẫn cần API .NET để lấy tin và lưu tài khoản; không giả lập việc làm hoặc thông báo đã lưu khi backend lỗi.

Frontend, từ `FE/job-finder` (cổng 3001 khi 3000 không khả dụng):

```powershell
$env:PORT='3001'
$env:HOST='127.0.0.1'
$env:REACT_APP_API_BASE_URL='http://localhost:5042/api'
$env:REACT_APP_API_HOST='http://localhost:5042'
$env:REACT_APP_AI_SERVICE_URL='http://127.0.0.1:5000'
$env:BROWSER='none'
npm start
```

Mở `http://127.0.0.1:3001/tools/skill-assessment`, đăng nhập ứng viên. CORS hỗ trợ localhost/127.0.0.1 ở 3000 và 3001. Nếu cấu hình `CV_ALLOWED_ORIGINS` riêng, thêm đúng origin của frontend.

## API mới

| API | Mục đích |
| --- | --- |
| `POST :5000/api/ai/generate-skill-quiz` | Sinh đề có cấu trúc, đúng số câu và ba nhóm năng lực |
| `POST :5000/api/ai/evaluate-skill-quiz` | Phân tích đáp án và gợi ý tin được cung cấp |
| `POST :5000/api/ai/career-chat` | Câu tiếp theo hoặc báo cáo sau đủ 12 câu |
| `GET :5042/api/jobs/matching` | Tin mở với trách nhiệm, yêu cầu, kỹ năng và cấp bậc |
| `GET :5042/api/career-results?kind=skill` | Báo cáo của ứng viên đang đăng nhập (`orientation` cho chat) |
| `PUT :5042/api/career-results/{uuid}` | Lưu báo cáo theo claims; không nhận userId từ client |

## Kiểm chứng

Các bộ kiểm thử liên quan:

```powershell
# FE/job-finder
$env:CI='true'
npm test -- --watchAll=false --runInBand --runTestsByPath src/services/careerAiService.test.js src/pages/users/careerTools/CareerTools.test.jsx src/pages/employer/EmployerPostJobPage.test.jsx src/utils/jobPostOptions.test.js
npm run build

# python_service
.\venv\Scripts\python.exe -m unittest discover -s tests -q

# BE/DoAnTotNghiep/DoAnTotNghiep.Tests
dotnet test
```

Đã kiểm tra trên Browser: đăng nhập ứng viên, sinh đề AI chuyển dự phòng, timer, cờ xem lại, chuyển câu, nộp 15 câu, lưu/xem lại sau reload, chat có nhập tự do và chips, menu mobile, responsive 375/768/1024/1440px.

Bản cuối vượt qua 23 kiểm thử frontend, 33 kiểm thử Python và 7 kiểm thử .NET; production build thành công. Đã xác nhận API lưu báo cáo trên SQL Server thật và truy cập lịch sử chưa đăng nhập trả về HTTP 401. Có một tài khoản `career_qa_20261011` cùng ba báo cáo kiểm thử trong cơ sở dữ liệu Development để kiểm chứng luồng lưu/xem lại; thông tin đăng nhập không nằm trong mã nguồn.

Ảnh kiểm chứng: [giao diện desktop](artifacts/career-tools/skill-assessment-desktop.jpg), [mobile](artifacts/career-tools/skill-assessment-mobile.jpg), [báo cáo hướng nghiệp](artifacts/career-tools/career-report-desktop.jpg).

Ở lần kiểm tra ngày 11/10/2026, môi trường cục bộ chưa cấu hình Gemini key và không có tin được duyệt còn mở. Các luồng Gemini được kiểm tra bằng provider giả lập; gọi Gemini thật và gợi ý tin thật cần key hợp lệ và dữ liệu tin mở. Giao diện ghi rõ dự phòng và danh sách trống. Không có việc làm mẫu được đưa vào dữ liệu sản phẩm.

Kết quả bài ngắn và % tương đồng là gợi ý học tập/khám phá, cần đối chiếu kinh nghiệm và yêu cầu tuyển dụng thực tế; RIASEC ở đây chưa phải thang đo tâm lý được chuẩn hóa.
