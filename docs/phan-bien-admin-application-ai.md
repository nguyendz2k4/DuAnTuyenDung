# Ôn phản biện – Quản lý ứng viên và sàng lọc CV bằng AI

Trang **Quản lý ứng viên** mở tại `/application` trong `FE/admin-dashboard`. React chỉ mở trang cho `Employer`. Tiền tố `/api/admin/` thuộc đường dẫn API của dashboard. Mỗi API còn có chính sách vai trò và kiểm tra phạm vi dữ liệu riêng. [Route `/application`, dòng 57](../FE/admin-dashboard/src/App.tsx#L57) · [API hồ sơ, dòng 12](../BE/DoAnTotNghiep/DoAnTotNghiep/Features/admin/Applications/ApplicationsController.cs#L12) · [API lượt sàng lọc, dòng 13](../BE/DoAnTotNghiep/DoAnTotNghiep/Features/admin/Applications/ScreeningController.cs#L13)

## Phần trình bày khoảng một phút

> Nhà tuyển dụng chọn một tin rồi bấm Sàng lọc CV. ASP.NET Core lưu lượt cùng bản chụp tiêu chí vào SQL Server, lấy tối đa 50 đơn nộp sớm nhất chưa vào lượt của phiên bản đó. Worker kiểm tra điều kiện bắt buộc như câu hỏi Có/Không, lương, kinh nghiệm, địa điểm và biểu thức Boolean. Hồ sơ thiếu dữ liệu đi vào hàng chờ HR xác minh. Với hồ sơ đủ điều kiện, Flask đọc CV, che thông tin nhận dạng theo quy tắc và gửi văn bản cùng tiêu chí cho Gemini. Gemini trả về mức khớp và đoạn trích cho từng tiêu chí. Python kiểm tra đoạn trích trong văn bản CV rồi C# tính điểm theo trọng số và lưu kết quả. React định kỳ đọc tiến độ để hiển thị. HR xem CV gốc và tự bấm Chấp nhận hoặc Từ chối.

```mermaid
flowchart LR
    U[React: Chọn tin và bấm sàng lọc] --> C[ASP.NET: Tạo lượt]
    C --> D[(SQL Server: Run và Item)]
    D --> W[Background worker]
    W --> H{Điều kiện bắt buộc}
    H -->|Có điều kiện không đạt| F[failed]
    H -->|Thiếu dữ liệu| V[HR xác minh]
    V -->|Xác nhận đạt| P[Flask: Đọc và che dữ liệu]
    V -->|Xác nhận không đạt| F
    H -->|Đạt| P
    P -->|Văn bản và tiêu chí| G[Gemini: Đối chiếu bằng chứng]
    G --> E[Python: Kiểm tra trích dẫn]
    E --> S[C#: Tính điểm và lưu kết quả]
    S --> D
    U -. GET tiến độ .-> C
```

## 1. Đọc giao diện từ điểm vào

| Mở code | Cần giải thích được |
| --- | --- |
| [App.tsx, dòng 57](../FE/admin-dashboard/src/App.tsx#L57) và [PrivateRoute.tsx](../FE/admin-dashboard/src/PrivateRoute.tsx) | Route con `application` render `Apply`, tên import của `EmployerApplicationsManager`. `PrivateRoute` kiểm tra phiên và vai trò. |
| [application.tsx, dòng 23](../FE/admin-dashboard/src/pages/Forms/application.tsx#L23) | Đọc `userId` từ `useAuth()`. `key={userId}` khiến React dựng lại workspace khi đổi người dùng. Hai `useEffect` tải danh sách hồ sơ và tin tuyển dụng. Chúng hủy request bằng `AbortController` khi kết thúc vòng đời effect. `loadAttempt` cho phép tải lại. |
| [application.tsx, dòng 78](../FE/admin-dashboard/src/pages/Forms/application.tsx#L78) | Tạo `Map` tin từ API và bổ sung tin có trong danh sách đơn. Đọc `job` từ query string. `normalizeApplicationSearch()` hạ chữ, bỏ dấu và đổi `đ` thành `d`. Sau đó lọc theo tin, trạng thái, tên, email, điện thoại, tiêu đề hoặc địa điểm. |
| [application.tsx, dòng 205](../FE/admin-dashboard/src/pages/Forms/application.tsx#L205) và [EmployerApplicationCard.tsx, dòng 24](../FE/admin-dashboard/src/pages/Forms/EmployerApplicationCard.tsx#L24) | Khi chưa chọn tin, trang render danh sách thẻ. Khi có `jobId`, trang render `ApplicationReviewPanel` và truyền hàm `card()`. Thẻ hiển thị dữ liệu hồ sơ và nhận `ScreeningResult` qua `children`. Các nút quyết định trên thẻ hiện khi đơn còn `pending`. |
| [applicationService.ts, dòng 15](../FE/admin-dashboard/src/services/applicationService.ts#L15) và [apiConfig.ts, dòng 22](../FE/admin-dashboard/src/services/apiConfig.ts#L22) | TypeScript mô tả dữ liệu đơn và API. Axios gắn JWT của tab dưới dạng Bearer token. API danh sách đã giới hạn phạm vi doanh nghiệp trước khi React áp dụng bộ lọc trên màn hình. |
| [ApplicationReviewPanel.tsx, dòng 28](../FE/admin-dashboard/src/pages/Forms/ApplicationReviewPanel.tsx#L28) | Quản lý dữ liệu lượt, lỗi, trạng thái thao tác, bộ lọc kết quả, sắp xếp và query `run`. `key={jobId}` dựng bảng mới khi đổi tin. |
| [ScreeningRulesForm.tsx, dòng 7](../FE/admin-dashboard/src/pages/Forms/ScreeningRulesForm.tsx#L7) và [screeningService.ts, dòng 37](../FE/admin-dashboard/src/services/screeningService.ts#L37) | Form giữ `saved` và `draft`, tải và lưu điều kiện. `onDirty` giúp khóa nút chạy khi còn chỉnh sửa chưa lưu hoặc đang lưu. `screeningService` chứa HTTP client và kiểu dữ liệu cho overview, start, verify, resume, retry và cấu hình. |
| [ScreeningResult.tsx, dòng 18](../FE/admin-dashboard/src/pages/Forms/ScreeningResult.tsx#L18) và [applicationReview.ts, dòng 11](../FE/admin-dashboard/src/pages/Forms/applicationReview.ts#L11) | Render điểm, trạng thái, lý do từng điều kiện, đoạn trích, xác minh và nút thử lại. Các hàm thuần chọn phiên bản, sắp xếp và xác định nhóm điểm cao. |

**Ba chức năng quản lý hồ sơ cũng nên nắm**

- **Danh sách và quyết định.** `GetApplications()` join `Application → JobPost → Employer` và `JobSeeker`. Admin đọc được toàn bộ, Employer đọc đơn của mình. API `PUT /api/admin/applications/{id}/status` kiểm tra quyền, xác thực giá trị `pending`, `approved`, `rejected`, `responded`, cập nhật đơn và thêm thông báo `application_status` cho ứng viên khi trạng thái đổi. UI cập nhật bản ghi theo `application_id` sau khi backend báo thành công. [GET danh sách, dòng 19](../BE/DoAnTotNghiep/DoAnTotNghiep/Features/admin/Applications/ApplicationsController.cs#L19) · [PUT trạng thái, dòng 97](../BE/DoAnTotNghiep/DoAnTotNghiep/Features/admin/Applications/ApplicationsController.cs#L97) · [DTO, dòng 6](../BE/DoAnTotNghiep/DoAnTotNghiep/Features/admin/Applications/ApplicationStatusDTO.cs#L6) · [Cập nhật React, dòng 89](../FE/admin-dashboard/src/pages/Forms/application.tsx#L89)
- **Xem và tải CV.** `downloadCv()` gọi `/api/applications/{id}/cv` với JWT, nhận `Blob`, tạo `Object URL` và giải phóng URL khi dùng xong. PDF xem trong `iframe`, Word tải để mở bằng ứng dụng đọc tài liệu. Server kiểm tra người gọi là ứng viên sở hữu đơn, employer của tin hoặc admin rồi mới đọc tệp từ `App_Data/cvs`. [React, dòng 105](../FE/admin-dashboard/src/pages/Forms/application.tsx#L105) · [API tải, dòng 52](../BE/DoAnTotNghiep/DoAnTotNghiep/Features/users/Applications/ApplicationsController.cs#L52) · [Kiểm tra quyền và tệp, dòng 143](../BE/DoAnTotNghiep/DoAnTotNghiep/Features/users/Applications/ApplicationService.cs#L143)
- **Nhắn tin.** `ApplicationChatDialog` lấy `seeker_user_id`, gọi `GET /api/messages` cho cặp người dùng và `POST /api/messages` kèm `application_id` để gửi. Backend xác thực người gửi và quan hệ tuyển dụng được phép, rồi lưu tin nhắn và tạo thông báo `new_message`. [Hộp thoại, dòng 13](../FE/admin-dashboard/src/pages/Forms/ApplicationChatDialog.tsx#L13) · [API tin nhắn, dòng 15](../BE/DoAnTotNghiep/DoAnTotNghiep/Features/admin/Messages/MessagesController.cs#L15)

## 2. CV và tiêu chí đến từ đâu?

1. **HR lưu điều kiện theo tin.** `GET/PUT /api/admin/jobs/{jobId}/screening-rules` đọc/ghi `JobPost.ScreeningRulesJson`. `ScreeningRules.Validate()` kiểm tra tối đa 20 câu hỏi, mã duy nhất, quy tắc độ dài, khoảng lương/năm kinh nghiệm và cú pháp Boolean. Form cấp mã mới khi sửa nội dung một câu hỏi đang có. [Controller, dòng 21](../BE/DoAnTotNghiep/DoAnTotNghiep/Features/admin/Applications/ScreeningRulesController.cs#L21) · [Validation, dòng 21](../BE/DoAnTotNghiep/DoAnTotNghiep/Features/admin/Applications/ScreeningRules.cs#L21) · [Form lưu, dòng 29](../FE/admin-dashboard/src/pages/Forms/ScreeningRulesForm.tsx#L29)
2. **Ứng viên nộp hồ sơ.** `ApplyModal` tải `GET /api/jobs/{jobId}/screening-questions` cho tin đang nhận đơn. API công khai chỉ trả mã, nhãn, `askSalary` và `askExperience`. Modal gửi CV và `screening_answers` dưới dạng multipart. `ApplyAsync()` kiểm tra tin, tệp, dữ liệu câu trả lời và đơn trùng trong transaction `Serializable`. Nó lưu tệp tên GUID, tạo `CvUpload`, tạo `Application` ở `pending`, lưu nhãn câu hỏi cùng câu trả lời, rồi ghi thông báo cho nhà tuyển dụng trước khi commit. Nếu phần ghi phát sinh lỗi, nhánh `catch` dọn tệp đã tạo. [API công khai, dòng 39](../BE/DoAnTotNghiep/DoAnTotNghiep/Features/admin/Applications/ScreeningRulesController.cs#L39) · [ApplyModal, dòng 33](../FE/job-finder/src/components/common/ApplyModal.jsx#L33) · [Chuẩn bị câu trả lời, dòng 49](../BE/DoAnTotNghiep/DoAnTotNghiep/Features/admin/Applications/ScreeningRules.cs#L49) · [ApplyAsync, dòng 19](../BE/DoAnTotNghiep/DoAnTotNghiep/Features/users/Applications/ApplicationService.cs#L19)
3. **Backend lấy tiêu chí chuyên môn từ JD.** `ReviewCriterion.ForJob()` gom kỹ năng và kiến thức bắt buộc, yêu cầu chung, kinh nghiệm, học vấn, cấp bậc và kỹ năng ưu tiên. Nó chuẩn hóa danh sách, bỏ dòng bị trùng theo chữ hoa/thường, bỏ giá trị qualification kiểu “Không yêu cầu” rồi tạo ID `j1`, `j2`… `ScreeningSnapshot.ForJob()` phân nhóm, thêm tiêu chí `domain` từ chức danh và ngành nếu có, rồi chụp cả mô tả tin, quy tắc cứng và `ScoringVersion`. Kinh nghiệm trong JD là tiêu chí bằng chứng theo công việc. `MinYears` là quy tắc về số năm ở bước lọc. [ReviewCriterion.ForJob, dòng 12](../BE/DoAnTotNghiep/DoAnTotNghiep/Features/admin/Applications/ReviewCriterion.cs#L12) · [ScreeningSnapshot.ForJob, dòng 15](../BE/DoAnTotNghiep/DoAnTotNghiep/Features/admin/Applications/ScreeningRubric.cs#L15)

## 3. Bấm Sàng lọc thì code đi qua đâu?

### React gửi yêu cầu và đọc lại tiến độ

`ApplicationReviewPanel.start()` sinh UUID hoặc đọc lại `requestId` dự phòng từ `sessionStorage` theo người dùng và tin. Nó gọi `screeningService.start()` với `{ requestId }`. Khi nhận ID lượt, panel xóa mã đã dùng, chọn `?run=<id>` và gọi `refresh()`. Mã cũng bị xóa khi nhận lỗi HTTP 4xx. Nếu mất phản hồi hoặc gặp lỗi máy chủ, mã còn trong tab để gửi lại. `mutate()` dùng `useRef` làm khóa thao tác. Khi có item `filtering`, `ready` hoặc `scoring`, panel hẹn GET tiếp sau 2.200 ms nếu đang rảnh và lần GET trước thành công. Đây là polling HTTP. [Bắt đầu, dòng 88](../FE/admin-dashboard/src/pages/Forms/ApplicationReviewPanel.tsx#L88) · [Polling, dòng 43](../FE/admin-dashboard/src/pages/Forms/ApplicationReviewPanel.tsx#L43)

### Controller ghi lượt rồi trả ID

`ScreeningController.Start()` tại `POST /api/admin/jobs/{jobId}/screening/runs` kiểm tra `requestId`, lấy tin thuộc Employer hiện tại. Trên SQL Server, transaction giữ khóa `UPDLOCK,HOLDLOCK` trên dòng tin khi nhận lượt. Nếu cặp `(JobId, RequestId)` đã tồn tại, controller trả lại ID cũ. Nếu là lượt mới, nó tạo snapshot và `Version` bằng SHA-256 của JSON, lấy tối đa 50 đơn chưa có item cùng version theo `AppliedAt` tăng dần, rồi `ApplicationId` tăng dần để phá hòa. `Available()` chỉ xét tin và sự tồn tại của item cùng version. Bộ lọc tìm kiếm và trạng thái của màn hình chỉ ảnh hưởng các thẻ hiển thị. Controller lưu lượt và các item `filtering`, commit và trả `200 { id }`. [Start, dòng 50](../BE/DoAnTotNghiep/DoAnTotNghiep/Features/admin/Applications/ScreeningController.cs#L50) · [Available, dòng 22](../BE/DoAnTotNghiep/DoAnTotNghiep/Features/admin/Applications/ScreeningController.cs#L22) · [Fingerprint, dòng 27](../BE/DoAnTotNghiep/DoAnTotNghiep/Features/admin/Applications/ScreeningRubric.cs#L27)

| Trường | Ý nghĩa |
| --- | --- |
| `Application.Status` | Trạng thái nghiệp vụ của đơn. `pending`, `approved`, `rejected` và `responded` là các giá trị DTO chấp nhận. |
| `ScreeningRun` | Một lượt của một tin với `RequestId`, `Version`, `SnapshotJson`, `Paused` và lease cho worker. Unique index `(JobId, RequestId)` giúp yêu cầu gửi lại nhận cùng lượt. |
| `ScreeningItem` | Một hồ sơ trong một phiên bản tiêu chí. Lưu `State`, kết quả điều kiện, thông tin người xác minh, điểm, bằng chứng, tóm tắt, số lần thử và thời điểm thử lại. Unique index `(ApplicationId, Version)` ngăn cùng hồ sơ vào hai lượt của cùng bộ tiêu chí. |

Khi sửa tiêu chí làm fingerprint đổi, các đơn đủ điều kiện có thể được đưa vào lượt của phiên bản mới. Lượt cũ tiếp tục tham chiếu bản chụp cũ và có thể xem trong danh sách lượt. Snapshot đóng băng tiêu chí và cấu hình của tin. Worker vẫn đọc CV và dữ liệu đơn từ nơi lưu khi xử lý. [Model và indexes, dòng 7](../BE/DoAnTotNghiep/DoAnTotNghiep/Models/ScreeningRun.cs#L7) · [Migration](../BE/DoAnTotNghiep/DoAnTotNghiep/Migrations/20261202133248_AddCvScreening.cs) · [Chọn lượt hiện tại/cũ, dòng 15](../FE/admin-dashboard/src/pages/Forms/applicationReview.ts#L15)

### Worker nhận một hạng mục mỗi lần

`Program.cs` đăng ký `ScreeningProcessor` dạng scoped và `ScreeningWorker` dạng `BackgroundService`. Mỗi vòng, worker tạo scope rồi gọi `ProcessNext()`. Nó đợi 3 giây khi không tìm thấy việc. `ProcessNext()` chọn item đủ thời điểm retry, ưu tiên `filtering`, cấp lease 4 phút cho **lượt**, chuyển item `ready` sang `scoring` trước khi gọi dịch vụ. `LeaseId` và `State` có concurrency check trong EF Core. Khi gặp `DbUpdateConcurrencyException`, worker bỏ lần ghi của mình và đọc lại ở vòng sau. Nếu item còn `scoring` sau khi lease hết hạn, worker chuyển sang `error` để HR thử lại, vì kết quả lần gọi trước có thể chưa được ghi. [Đăng ký, dòng 121](../BE/DoAnTotNghiep/DoAnTotNghiep/Program.cs#L121) · [ProcessNext, dòng 14](../BE/DoAnTotNghiep/DoAnTotNghiep/Features/admin/Applications/ScreeningProcessor.cs#L14) · [Worker, dòng 190](../BE/DoAnTotNghiep/DoAnTotNghiep/Features/admin/Applications/ScreeningProcessor.cs#L190)

## 4. Điều kiện bắt buộc chạy trước Gemini

`ProcessItem()` gọi `HardFilterEvaluator.Evaluate()` lần đầu với câu trả lời và địa điểm của ứng viên. Nếu chưa có `fail`, có `unknown` và tin cấu hình Boolean hoặc số năm, nó thử đọc CV qua `/internal/applications/extract`. Nếu Flask trích được văn bản, worker dùng text để chạy Boolean và chỉ nhận số tháng nếu Flask báo mốc kinh nghiệm đủ rõ. Sau đó đánh giá lại các điều kiện. Endpoint `extract` đọc tài liệu và chạy quy tắc bằng code. [ProcessItem, dòng 60](../BE/DoAnTotNghiep/DoAnTotNghiep/Features/admin/Applications/ScreeningProcessor.cs#L60) · [Flask extract, dòng 205](../python_service/app_cv.py#L205)

| Điều kiện | `pass`, `fail`, `unknown` được xác định thế nào? |
| --- | --- |
| Câu hỏi Có/Không | Mã và nhãn đã lưu phải khớp câu hỏi hiện tại. So câu trả lời với `Expected`. Thiếu câu trả lời hoặc lệch nhãn đưa về `unknown`. |
| Lương tối đa | So `Salary <= MaxSalary` theo VND/tháng. Thiếu mức lương đưa về `unknown`. |
| Kinh nghiệm tối thiểu | Ưu tiên `Years * 12` do ứng viên khai. Nếu thiếu, dùng số tháng đã trích khi đủ rõ. Tự khai dưới ngưỡng là `fail`. Mốc trong CV dưới ngưỡng hoặc chưa rõ đưa về `unknown` để HR hỏi thêm. |
| Địa điểm | Sau khi chuẩn hóa chữ và dấu, khớp cụm địa điểm cho kết quả `pass`. Nếu nhận diện được hai tỉnh khác nhau thì `fail`. Dữ liệu chưa rõ là `unknown`. |
| Boolean CV | Parser xử lý `NOT` trước `AND` rồi `OR`, có ngoặc và cụm từ trong dấu nháy kép. Ví dụ `(C# OR Java) AND "SQL Server"`. Regex kiểm tra biên từ, giữ dấu của `C#`, `C++`, `.NET`. Có văn bản thì biểu thức quyết định `pass`/`fail`. Thiếu text để đánh giá là `unknown`. |

Nguồn cần mở khi trình bày bảng. [HardFilterEvaluator.Evaluate, dòng 10](../BE/DoAnTotNghiep/DoAnTotNghiep/Features/admin/Applications/HardFilterEvaluator.cs#L10) · [BooleanCvQuery, dòng 16](../BE/DoAnTotNghiep/DoAnTotNghiep/Features/admin/Applications/BooleanCvQuery.cs#L16)

`summarize_experience()` chỉ lấy các dòng thuộc mục kinh nghiệm nhận diện được. Hàm chuyển mốc tháng thành số, lấy tháng hiện tại theo múi giờ Việt Nam cho “đến nay”, rồi hợp nhất các khoảng để tránh tính trùng. Ví dụ `01/2023–06/2023` và `04/2023–09/2023` cho 9 tháng, tính cả tháng bắt đầu và kết thúc. Mốc chỉ có năm, mốc sai hoặc lẻ khiến hàm yêu cầu xác minh. Tổng này là thời gian từ các khoảng trong mục kinh nghiệm. Khi đối chiếu JD, Gemini còn phải xét công việc thực tế có liên quan tiêu chí cụ thể hay không. [summarize_experience, dòng 62](../python_service/experience_dates.py#L62)

**Kết quả của bước lọc** dựa trên trạng thái từng điều kiện. Có `fail` thì item thành `failed`. Nếu còn `unknown`, item thành `verify`. Nếu mọi điều kiện được xác nhận đạt, item thành `ready`. Chưa cấu hình điều kiện nào thì danh sách kiểm tra rỗng và hồ sơ chuyển `ready`. `failed` là kết quả lọc của một lượt, còn từ chối đơn là thao tác riêng của HR. [Ghi kết quả lọc, dòng 82](../BE/DoAnTotNghiep/DoAnTotNghiep/Features/admin/Applications/ScreeningProcessor.cs#L82)

**HR xác minh** gọi `POST .../runs/{runId}/items/{applicationId}/verify` cho item đang `verify`. Request phải có một quyết định cho đúng từng key `unknown`. Backend cập nhật `pass`/`fail`, lưu `VerifiedBy`, `VerifiedAt` và ghi chú. Chỉ cần một quyết định `fail` thì item thành `failed`. Nếu tất cả đạt, worker sẽ nhận item `ready` ở vòng sau. [Verify, dòng 123](../BE/DoAnTotNghiep/DoAnTotNghiep/Features/admin/Applications/ScreeningController.cs#L123) · [Form xác minh, dòng 54](../FE/admin-dashboard/src/pages/Forms/ScreeningResult.tsx#L54)

## 5. Gemini nhận gì, trả gì và được kiểm tra thế nào?

### Từ C# đến Flask

`CallDocument()` mở lại CV qua `IApplicationService`, chỉ chuyển PDF/DOCX khác rỗng và tối đa 5 MiB. Multipart có `file` và `redactions`, gồm tên, email, điện thoại, địa điểm đã khai. Khi chấm, body có thêm `criteria` từ snapshot và `job_context` với chức danh, ngành, mô tả tối đa 6.000 ký tự. `InternalAiClient` gọi `/internal/applications/review`, gắn `X-AI-Internal-Token` và chuyển lỗi kết nối hoặc timeout thành mã có cấu trúc. Flask so khớp token rồi kiểm tra multipart, JSON và schema Pydantic. [CallDocument, dòng 111](../BE/DoAnTotNghiep/DoAnTotNghiep/Features/admin/Applications/ScreeningProcessor.cs#L111) · [InternalAiClient, dòng 11](../BE/DoAnTotNghiep/DoAnTotNghiep/Common/InternalAiClient.cs#L11) · [Bảo vệ route Flask, dòng 116](../python_service/app_cv.py#L116) · [Nhận multipart, dòng 192](../python_service/app_cv.py#L192)

### Flask đọc và lọc dữ liệu

- `read_review_text()` kiểm tra đuôi, giới hạn tệp và chữ ký tệp. PDF dùng `pypdf`, tối đa 12 trang, cần có text ở mọi trang. DOCX đọc `word/document.xml` trong ZIP, bỏ đoạn văn bản ẩn và giới hạn XML giải nén. Với PDF scan, tệp hỏng, tệp rỗng hoặc nội dung không trích được, kết quả đi về xử lý thủ công. `.doc` có thể được nộp và tải về ở bước quản lý hồ sơ. Luồng AI chỉ đọc `.pdf` và `.docx`. [Đọc tệp, dòng 180](../python_service/cv_review.py#L180) · [Định dạng khi nộp, dòng 29](../BE/DoAnTotNghiep/DoAnTotNghiep/Features/users/Applications/ApplicationService.cs#L29)
- `redact_review_text()` làm sạch Unicode, bỏ dòng thông tin cá nhân theo mẫu, che dữ liệu nhận từ C# và các mẫu email, URL, số điện thoại. Hàm giữ mốc tháng dạng khoảng khi chúng trùng mẫu nhận diện số điện thoại. `extract_document()` chuyển về thủ công nếu text hơn 24.000 ký tự hoặc thiếu chữ có thể dùng. Flask loại tiêu chí nhạy cảm hoặc chứa dữ liệu đã che khỏi phần gửi Gemini. Nó cũng lọc dữ liệu cá nhân và nhạy cảm trong ngữ cảnh JD bằng các mẫu của repo. Tệp gốc đi tới dịch vụ nội bộ. Request gửi Gemini chứa text đã qua các quy tắc này. [Redaction và extract, dòng 68](../python_service/cv_review.py#L68) · [Lọc ngữ cảnh và tiêu chí, dòng 90](../python_service/cv_review.py#L90)

### Gemini đánh giá ngữ nghĩa theo từng tiêu chí

`GeminiService.review_application()` gọi SDK `google.genai` với JSON gồm `cv`, `criteria` và `job_context`. `GEMINI_REVIEW_MODEL` quyết định mô hình theo cấu hình Flask. Prompt hướng dẫn dùng CV và JD như dữ liệu, chỉ lấy bằng chứng liên quan công việc, mỗi tiêu chí trả đúng một `index`, kèm `status`, `strength`, `quote` và `rationale`. Đoạn trích tối đa 200 ký tự. Gemini được yêu cầu chỉ đối chiếu bằng chứng. Hệ thống tắt automatic function calling, yêu cầu JSON theo schema và parse lại nội dung thực trả về bằng Pydantic sau khi kiểm tra Gemini kết thúc đầy đủ. [Gọi review, dòng 236](../python_service/ai_service.py#L236) · [Prompt, dòng 335](../python_service/ai_service.py#L335) · [Gọi SDK và xác thực JSON, dòng 103](../python_service/ai_service.py#L103) · [EvidenceResult, dòng 255](../python_service/schemas.py#L255)

| Kết quả | Ý nghĩa khi trình bày |
| --- | --- |
| `evidence` + `exact` | Có trích dẫn trực tiếp cho năng lực hoặc công việc được yêu cầu. |
| `evidence` + `equivalent` | Có bằng chứng cho cùng năng lực, được diễn đạt bằng thuật ngữ hoặc nhiệm vụ tương đương. |
| `evidence` + `related` | Công việc đã làm có liên quan, nhưng phạm vi bằng chứng mới chứng minh được một phần yêu cầu. |
| `not_found` | Chưa tìm thấy bằng chứng trong CV cho tiêu chí. |
| `verify` | Nội dung mơ hồ, phủ định, đang học, trích dẫn không kiểm được hoặc tiêu chí cần HR xem. |

Ví dụ minh họa cho một hàng Gemini trả về khi tiêu chí được gửi ở `index` 1 là `SQL Server` và CV có câu trích bên dưới.

```json
{
  "criteria": [
    {
      "index": 1,
      "status": "evidence",
      "strength": "exact",
      "quote": "Tối ưu truy vấn báo cáo bằng SQL Server.",
      "rationale": "CV nêu trực tiếp việc dùng SQL Server để tối ưu truy vấn báo cáo."
    }
  ]
}
```

Python ghép `index` 1 với tiêu chí gốc, ví dụ `id: j1`. Kết quả mà C# nhận có ID, nhãn và mức ưu tiên gốc. Khi lưu `ScreeningEvidence`, C# chuyển `strength` thành `relation` và dùng `rationale` làm `note` cho UI. Nếu trước đó Python bỏ qua một tiêu chí nhạy cảm, index 1 vẫn trỏ đến mục thứ nhất trong **danh sách thực sự gửi Gemini**. [Tạo index cho prompt, dòng 367](../python_service/ai_service.py#L367) · [Ghép index, dòng 143](../python_service/cv_review.py#L143) · [Tạo ScreeningEvidence, dòng 62](../BE/DoAnTotNghiep/DoAnTotNghiep/Features/admin/Applications/ScreeningRubric.cs#L62)

### Python kiểm lại nguồn trích dẫn

`validate_review_evidence()` khởi tạo mọi tiêu chí thành `verify`. Nó kiểm tra danh sách `index` chính xác từ `1` đến số tiêu chí đã gửi, rồi dùng index để ghép về ID, nhãn và ưu tiên gốc. Với trích dẫn, nó chuẩn hóa text và dùng `find_quote()` tìm đoạn có thật, kiểm tra dấu hiệu phủ định hoặc đang học xung quanh. Trích dẫn bịa giữ `verify`. Trích dẫn hợp lệ nhưng có phủ định cũng giữ `verify`. Với `exact` và nhãn là một tên kỹ năng đơn, đoạn trích phải có chính tên kỹ năng đó. Thiếu hoặc trùng `index` trả lỗi `ai_invalid_response`. Kiểm tra được nguồn đoạn trích vẫn để lại khả năng Gemini diễn giải sai quan hệ chuyên môn, nhất là `equivalent` và `related`. [Ghép và kiểm chứng, dòng 129](../python_service/cv_review.py#L129)

## 6. C# tính điểm thế nào?

`ScreeningScoring.Evaluate()` yêu cầu đủ hàng theo snapshot, đúng ID, trạng thái hợp lệ và `evidence` phải có đoạn trích cùng loại quan hệ hợp lệ. C# quy đổi `exact`/`equivalent` thành **1**, `related` thành **0,5**, các hàng thiếu bằng chứng thành **0**. Mỗi nhóm lấy trung bình các tiêu chí trong nhóm. Điểm cuối là trung bình có trọng số của **những nhóm thực sự có tiêu chí**. Hệ thống nhân 100 rồi làm tròn đến số nguyên, `MidpointRounding.AwayFromZero`. [ScreeningScoring, dòng 32](../BE/DoAnTotNghiep/DoAnTotNghiep/Features/admin/Applications/ScreeningRubric.cs#L32)

| Nhóm trong code | Trọng số | Ví dụ bằng chứng | Trung bình nhóm |
| --- | ---: | --- | ---: |
| `required_skill` | 35 | Một tiêu chí `exact`, một `related` | 0,75 |
| `experience` | 25 | Một `equivalent` | 1 |
| `preferred_skill` | 25 | Một `not_found` | 0 |
| `industry` | 15 | Một `related` | 0,5 |

Với bảng trên, `100 × (35 × 0,75 + 25 × 1 + 25 × 0 + 15 × 0,5) / (35 + 25 + 25 + 15) = 58,75`, làm tròn **59/100**. Nếu bỏ hẳn nhóm ưu tiên khỏi tin, mẫu số còn `75`, cùng bằng chứng các nhóm còn lại cho **78/100**. Nếu một tiêu chí `required` có trạng thái `verify`, score là `null` và item chuyển `manual`. Một tiêu chí `required` có `not_found` vẫn góp 0 và hồ sơ vẫn có thể nhận điểm. `manual` ở đây là kết quả cần mở CV và xem bằng chứng. Form “xác minh điều kiện” chỉ có ở trạng thái `verify` của bước lọc cứng. [Công thức và điều kiện score, dòng 50](../BE/DoAnTotNghiep/DoAnTotNghiep/Features/admin/Applications/ScreeningRubric.cs#L50) · [Lưu kết quả, dòng 95](../BE/DoAnTotNghiep/DoAnTotNghiep/Features/admin/Applications/ScreeningProcessor.cs#L95)

`GET /api/admin/jobs/{jobId}/screening` trả `version`, `remaining`, `runs`, `items`. `waiting` là trạng thái **hiển thị** từ `GET` khi run tạm dừng và item trong DB còn `filtering` hoặc `ready`. React ghép `item.applicationId` với `application.application_id`. Mặc định xem các lượt thuộc version hiện tại. Sắp xếp điểm dùng điểm giảm dần, ngày nộp rồi ID để phá hòa. `failed` nằm cuối cả khi sắp theo ngày. Nhãn **Nhóm 20% điểm cao nhất** lấy `ceil(số CV đã chấm / 5)` trên cùng version. Đây là nhãn xếp hạng tương đối, ví dụ có một CV đã chấm thì CV đó nằm trong nhóm. [GET overview, dòng 25](../BE/DoAnTotNghiep/DoAnTotNghiep/Features/admin/Applications/ScreeningController.cs#L25) · [Ghép dữ liệu, dòng 103](../FE/admin-dashboard/src/pages/Forms/ApplicationReviewPanel.tsx#L103) · [Sắp xếp và nhóm điểm, dòng 19](../FE/admin-dashboard/src/pages/Forms/applicationReview.ts#L19)

## 7. Theo dõi trạng thái và lỗi

| `ScreeningItem.State` | Diễn biến |
| --- | --- |
| `filtering` → `ready` → `scoring` → `scored` | Luồng chấm xong. `scored` có thể mang điểm 0. |
| `filtering` → `failed` | Ít nhất một điều kiện bị đánh giá không đạt. |
| `filtering` → `verify` → `ready` hoặc `failed` | HR xác minh tất cả điều kiện chưa rõ. |
| `scoring` → `manual` | CV không dùng được cho AI hoặc còn tiêu chí bắt buộc cần xem bằng chứng. HR có thể mở CV gốc hoặc dùng thử lại. Lỗi đọc tệp dạng `IOException` cũng có thể đưa item sang `manual`. |
| `scoring` → `ready` và `Run.Paused = true` | Hết hạn mức tháng, rate limit hoặc lỗi cấu hình AI ở bước chấm. GET hiển thị item `ready`/`filtering` của lượt đó thành `waiting`. |
| `error` | Dữ liệu trả về sai, lần gọi gián đoạn hoặc đã hết số lần tự thử, tùy nguyên nhân. Một số lỗi cũng làm tạm dừng cả lượt. |

`HandleFailure()` xử lý `ai_unavailable` bằng một lần tự thử sau 3 giây. Nếu lại thất bại, item thành `error` và run tạm dừng. `ai_timeout` được thử lại tối đa hai lần, sau 5 và 10 giây theo `Attempts`, sau đó item thành `error`. Ở lớp SDK, HTTP 503 từ Gemini còn có thể được gọi lại một lần trong ngân sách thời gian của chính request đó. Vì vậy số lần gửi thực tế tới Google có thể lớn hơn số lần worker xử lý item. [Nhánh xử lý lỗi worker, dòng 143](../BE/DoAnTotNghiep/DoAnTotNghiep/Features/admin/Applications/ScreeningProcessor.cs#L143) · [Retry SDK, dòng 132](../python_service/ai_service.py#L132)

`POST .../resume` và `POST .../retry-failed` cùng gọi `ResetRunForRetry()` để mở lại lượt, đặt lại hàng `error` về `ready` hoặc `filtering` tùy `FiltersCompleted`, xóa bộ đếm và lịch retry của các hàng có thể chạy lại. `POST .../items/{applicationId}/retry` dành cho một item đang `error` hoặc `manual`. Vì lượt và kết quả ghi vào SQL Server, đóng tab chỉ ngừng polling của React. Worker chạy cùng tiến trình ASP.NET Core. [Resume, retry, dòng 84](../BE/DoAnTotNghiep/DoAnTotNghiep/Features/admin/Applications/ScreeningController.cs#L84) · [Retry một item, dòng 147](../BE/DoAnTotNghiep/DoAnTotNghiep/Features/admin/Applications/ScreeningController.cs#L147)

Hạn mức Gemini của app dùng SQLite, theo tháng tại Việt Nam. Mỗi lần gọi SDK có bước đặt chỗ quota trước khi gửi, kể cả khi lớp Python gọi lại SDK theo chính sách trên. Mặc định là 50 lượt gọi mỗi tháng, có thể đổi bằng `GEMINI_MONTHLY_REQUEST_LIMIT`. Giới hạn số CV chọn trong một lượt thuộc `ScreeningController.Start()`. Nếu lượt lấy 50 đơn và có 12 đơn qua lọc, chỉ 12 đơn đó được đưa ngay sang bước chấm. Các đơn `verify` cần HR xác nhận trước. Số request Google thực tế còn tùy tệp đọc được, tiêu chí được gửi, quota và số lần thử lại. [Chọn service và quota, dòng 78](../python_service/app_cv.py#L78) · [Bộ đếm quota, dòng 15](../python_service/paid_usage.py#L15)

## 8. API đối chiếu một CV còn nằm ở đâu?

`POST /api/admin/applications/{id}/ai-review` vẫn tồn tại trong `ApplicationsController.Review()` và `applicationService.review()`. Dashboard hiện tại mở bảng sàng lọc theo tin và gọi `screeningService.start()`. Trong mã dashboard, `applicationService.review()` còn được định nghĩa nhưng chưa có component gọi. [Định nghĩa client, dòng 52](../FE/admin-dashboard/src/services/applicationService.ts#L52) · [Nút sàng lọc hiện tại, dòng 88](../FE/admin-dashboard/src/pages/Forms/ApplicationReviewPanel.tsx#L88)

Action `Review()` yêu cầu Employer sở hữu đơn. Body `{ "source": "job" }` lấy tiêu chí từ tin. Body `{ "source": "custom", "criteria": [...] }` nhận 1–20 tiêu chí riêng, mỗi nhãn tối đa 500 ký tự, ưu tiên `required` hoặc `preferred`, loại trường hợp nhãn trùng. Action mở PDF/DOCX, gửi `file`, `criteria` và `redactions` tới chính `/internal/applications/review`, rồi trả phản hồi đối chiếu ngay trong request. API này trả các hàng bằng chứng hoặc trạng thái `manual`. Lượt theo tin bổ sung snapshot, `job_context`, điều kiện cứng, worker, rubric C# và kết quả lưu trong SQL Server. [Action Review, dòng 38](../BE/DoAnTotNghiep/DoAnTotNghiep/Features/admin/Applications/ApplicationsController.cs#L38) · [ValidCustom, dòng 45](../BE/DoAnTotNghiep/DoAnTotNghiep/Features/admin/Applications/ReviewCriterion.cs#L45)

## 9. Tự demo và lần theo code trong IDE

1. Mở dashboard bằng tài khoản Employer, vào `/application` và chọn tin có CV mô phỏng. Mở Network, xem **GET** danh sách đơn, tin, cấu hình và overview. Đặt breakpoint đầu tiên ở `ApplicationReviewPanel.start()` và `ScreeningController.Start()`.
2. Chuẩn bị một đơn có lương tự khai thấp hơn mức tối đa, một đơn có lương cao hơn, và một đơn cũ thiếu trường lương. Đặt cấu hình lương cho tin sau khi có đơn cũ. Trước khi chạy, tự đoán đơn nào sẽ đi `ready`, `failed`, `verify`. Một đơn mới nộp khi cấu hình yêu cầu lương phải nhập lương hợp lệ.
3. Bấm sàng lọc, nhìn response `{ id }`, URL có `job` và `run`, rồi xem các GET tiếp theo. Đặt breakpoint ở `ProcessNext()` và `HardFilterEvaluator.Evaluate()` để quan sát bước lọc. Với đơn `verify`, thao tác xác minh thử và quan sát lần gọi endpoint `verify`.
4. Ở một CV đã chấm, mở **Bằng chứng và đối chiếu chuyên môn**, đối chiếu một đoạn trích với CV gốc, kiểu quan hệ và tính lại điểm. Mở theo thứ tự `CallDocument()` → `internal_application_review()` → `review_document()` → `GeminiService.review_application()` → `validate_review_evidence()` → `ScreeningScoring.Evaluate()`.
5. Dùng một PDF scan để thấy trường hợp cần xem thủ công. Chỉ thử Chấp nhận/Từ chối với đơn demo vì thao tác sẽ đổi trạng thái và ghi thông báo. Môi trường cần backend, SQL Server đã có migration sàng lọc và Flask được cấu hình. ASP.NET có hosted service khởi động Python ở môi trường Development khi cấu hình phù hợp. Đọc README Python để biết các biến cấu hình. [PythonAiHostedService, dòng 16](../BE/DoAnTotNghiep/DoAnTotNghiep/Common/PythonAiHostedService.cs#L16) · [README Python](../python_service/README.md)

### Câu hỏi phản biện và câu trả lời ngắn

1. **Hãy chỉ ngay dòng code chạy khi bấm Sàng lọc.** `ApplicationReviewPanel.start()` dòng 88 → `screeningService.start()` dòng 40 → `ScreeningController.Start()` dòng 51. Sau khi DB lưu lượt, `ScreeningWorker` gọi `ProcessNext()` để xử lý.
2. **Tại sao trả ID trước?** Một lượt có thể xử lý tới 50 hồ sơ và mỗi lượt gọi Gemini mất thời gian. Request tạo lượt chỉ lưu công việc. Worker xử lý nền, còn UI GET tiến độ.
3. **Hai lần click hoặc mất mạng có tạo trùng không?** UI giữ UUID dự phòng. Gửi cùng mã cho cùng tin thì API trả ID lượt đã có. Khi hai mã khác nhau đến cùng lúc, khóa dòng tin trên SQL Server và unique index theo hồ sơ/version bảo vệ bước cấp hồ sơ.
4. **Em dùng từ khóa, AI hay huấn luyện mô hình?** Boolean dùng parser và đối sánh chữ bằng C#. Đối chiếu ngữ nghĩa dùng Gemini qua SDK với prompt và schema. Rubric C# xác định cách đổi bằng chứng thành điểm. Luồng này tích hợp một mô hình được cấu hình sẵn.
5. **Hồ sơ bị `failed` có bị từ chối tự động không?** `failed` nằm ở `ScreeningItem.State`. HR bấm Từ chối để `PUT .../status` đổi `Application.Status` thành `rejected`. API đổi trạng thái mới thêm thông báo cập nhật hồ sơ.
6. **AI trích một câu CV không có thì sao?** Python giữ tiêu chí ở `verify` vì đoạn trích không tìm thấy. Nếu đó là tiêu chí `required`, C# giữ score `null` và màn hình yêu cầu xem thủ công.
7. **Nếu ứng viên ghi “Chưa dùng Kafka” thì sao?** Bước kiểm tra quanh đoạn trích tìm dấu hiệu phủ định và chuyển bằng chứng cần xem lại. HR vẫn cần đọc CV khi câu viết phức tạp vượt khả năng của quy tắc.
8. **Một hồ sơ được 78 nghĩa là gì?** Đó là điểm bằng chứng theo rubric của phiên bản tiêu chí đang xem. Thang đo gắn với JD và các nhóm tiêu chí hiện diện, nên dùng cùng phiên bản khi so sánh CV.
9. **Đổi mô tả tin hoặc sửa quy tắc thì điểm cũ có đổi không?** Nội dung snapshot mới sinh fingerprint mới nếu JSON thay đổi. Lượt cũ vẫn lưu snapshot và kết quả cũ. Hồ sơ có thể được chấm trong phiên bản mới.
10. **Tệp scan và DOC xử lý sao?** Tệp scan thiếu text và DOC đi vào xem thủ công ở bước AI. Người tuyển dụng vẫn có thể mở/tải tệp gốc qua API hồ sơ nếu có quyền.
11. **Hết quota giữa lượt thì dữ liệu ở đâu?** Item đã chấm nằm trong SQL Server. Worker lưu run tạm dừng, item sẵn sàng hiển thị chờ, và HR có thể tiếp tục khi dịch vụ phục hồi.
12. **Có gửi CV gốc lên Gemini không?** ASP.NET gửi file cho Flask nội bộ. Flask đọc file và gửi text đã che theo quy tắc, tiêu chí chuyên môn và ngữ cảnh đã lọc lên Gemini. Che theo mẫu vẫn có thể bỏ sót cách viết khác. Các đoạn trích trong kết quả cần HR kiểm tra trước khi ra quyết định.
13. **Có chọn đúng 20% ứng viên hay đặt ngưỡng 80 điểm không?** UI đánh dấu `ceil(n/5)` trong các CV đã chấm cùng phiên bản. Nhãn dựa trên thứ hạng, còn quyết định tuyển dụng do HR thao tác trên hồ sơ.
14. **Batch 50 có nghĩa gửi 50 CV vào một prompt không?** `Start()` tạo một lượt tối đa 50 item. `ProcessItem()` làm việc với một `ApplicationId` tại một thời điểm. Chế độ gộp trong `review_application_group()` dùng trong benchmark mô phỏng. [Hàm benchmark theo nhóm, dòng 244](../python_service/ai_service.py#L244) · [Kết quả phép thử mô phỏng](../python_service/README.md#đo-đối-chiếu-chuyên-ngành-trên-cv-mô-phỏng)

### Tự kiểm tra khi gấp tài liệu lại

- Vẽ từ nút Sàng lọc đến bảng SQL, worker, Flask, Gemini rồi quay về màn hình. Đánh dấu nơi lưu DB, nơi gửi text ra mô hình và nơi tính điểm.
- Giải thích được sự khác nhau giữa `requestId`, `runId`, `applicationId` và `version`. Sau đó mô tả điều xảy ra nếu bấm lần nữa cùng mã, hoặc nếu chỉnh JD rồi bấm lần nữa bằng mã mới.
- Tính bằng tay một hồ sơ chỉ có nhóm `required_skill` với ba kết quả `exact`, `related`, `not_found`. Đáp án là 50/100 từ `(1 + 0,5 + 0) / 3`. Nếu đổi hàng `not_found` thành `verify` và tiêu chí đó là `required`, đáp án thành `null`, item chuyển `manual`.
- Cho ba hồ sơ có cùng số năm tối thiểu 2. Hồ sơ A tự khai 1 năm, hồ sơ B thiếu tự khai nhưng CV xác định được 18 tháng, hồ sơ C thiếu tự khai nhưng CV xác định được 30 tháng. Nếu các điều kiện khác đều đạt, đáp án tương ứng là `failed`, `verify`, `ready`.

## Kiểm tra đã chạy khi soạn tài liệu

- **Frontend, 3 test đạt.** Kiểm tra phiên bản, thứ tự hiển thị, điểm 0 và nhãn 20%. [screening.test.mjs](../FE/admin-dashboard/tests/screening.test.mjs)
- **.NET, 26 test đạt** trong `ScreeningRunTests` và `HardFilterTests`. Bao gồm chọn hồ sơ và chống lặp request, đổi version, hard filter, tính điểm, xử lý quota, retry và lease. Các test luồng lượt dùng EF InMemory và HTTP giả lập. [ScreeningRunTests.cs](../BE/DoAnTotNghiep/DoAnTotNghiep.Tests/ScreeningRunTests.cs) · [HardFilterTests.cs](../BE/DoAnTotNghiep/DoAnTotNghiep.Tests/HardFilterTests.cs)
- **Python, 55 test đạt** trong bộ test dịch vụ. Có test trích xuất, gộp mốc kinh nghiệm, che thông tin, kiểm tra bằng chứng, quota và hợp đồng SDK. Lần kiểm tra này chưa chạy demo qua trình duyệt, SQL Server và Gemini thật. [test_premium_ai.py](../python_service/tests/test_premium_ai.py) · [test_experience_dates.py](../python_service/tests/test_experience_dates.py)
