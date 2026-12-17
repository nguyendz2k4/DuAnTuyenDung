# Backend tuyển dụng

Xem [cách kết nối VietinBank và bật thanh toán VietQR trên localhost](THANH_TOAN_SEPAY.md).


Code tiếp tục dùng cấu trúc cũ: `Controllers/users`, `Controllers/admin`, `DTO`, `Models`, `Mappings` và `AppDbContext`. Controller nhận DTO, kiểm tra dữ liệu/quyền, truy vấn Entity Framework rồi trả JSON. Không thêm Repository, Service layer hay thư viện nghiệp vụ mới.

## Chạy dự án

Từ thư mục gốc của dự án:

```powershell
dotnet ef database update --project BE/DoAnTotNghiep/DoAnTotNghiep
dotnet run --project BE/DoAnTotNghiep/DoAnTotNghiep --launch-profile https
```

Hai migration mới là `AddSavedJobs` và `AddCalendarEvents`. Migration đầu thêm bảng việc làm đã lưu và đồng bộ khóa ngoại `transactions.package_id` với model hiện có; migration sau thêm bảng lịch. Chưa chạy migration lên database đang dùng của bạn. Nếu database có giao dịch trỏ đến package không tồn tại, cần sửa dữ liệu đó trước khi thêm khóa ngoại.

Frontend chạy như cũ bằng `npm start` trong `FE/job-finder` và `npm run dev` trong `FE/admin-dashboard`.

## Các luồng đã nối

| Chức năng | Controller | API chính |
|---|---|---|
| Nộp CV, xem việc đã ứng tuyển, tải CV | users/ApplicationsController | `/api/applications`, `/api/applications/apply`, `/api/applications/{id}/cv` |
| Danh sách ứng viên, chấp nhận/từ chối | admin/ApplicationsController | `/api/admin/applications`, `/api/admin/applications/status` |
| Nhắn tin giữa ứng viên và nhà tuyển dụng | admin/MessagesController | `/api/admin/messages` |
| Thông báo và đánh dấu đã đọc | admin/NotificationsController | `/api/admin/notifications` |
| Ngành nghề | users/CategoriesController | `/api/categories`, `/api/jobs/categories` |
| Lưu/bỏ lưu việc làm | users/FavoritesController | `/api/favorites` |
| Góp ý | users/FeedbackController | `/api/feedback` |
| Hồ sơ cá nhân | admin/ProfileUser | `/admin/ProfileUser` |
| Hồ sơ doanh nghiệp | users/EmployerController | `/api/employer/profile` |
| Danh sách, chi tiết, xóa mềm tài khoản | admin/UsersController | `/api/admin/users` |
| Đăng tin và duyệt tin | admin/JobPostsController | `/admin/JobPosts/jobpost`, `/admin/JobPosts/{id}/approve` |
| Danh sách và đăng ký gói | users/PackagesController | `/api/packages`, `/api/packages/register` |
| Xác nhận khoản thanh toán | admin/TransactionsController | `/api/admin/transactions/{id}/confirm` |
| Thống kê và doanh thu | admin/DashboardController | `/api/admin/dashboard/*`, `/api/chart/revenue` |
| Lịch quản trị | admin/CalendarController | `/api/admin/calendar` |
| Facebook OAuth | users/AuthController | `/api/auth/facebook-login`, `/api/auth/facebook-response` |

## Cách hiểu những phần quan trọng

- `UserId` trong JWT là ID ở bảng `users`. `EmployerId` và `SeekerId` thuộc hai bảng khác. Backend lấy tài khoản từ token rồi tra hồ sơ; không tin ID người dùng gửi lên để quyết định quyền.
- Nộp đơn: kiểm tra tin đang mở, được duyệt, chưa hết hạn → tìm/tạo hồ sơ ứng viên → kiểm tra đơn trùng → lưu CV và đơn → tạo thông báo. Các bước ghi database nằm trong một transaction.
- CV chỉ nhận PDF/DOC/DOCX tối đa 5 MB, lưu ở `App_Data/cvs`, không đưa vào `wwwroot`. Endpoint tải kiểm tra chủ hồ sơ, nhà tuyển dụng liên quan hoặc admin. Ảnh công khai vẫn ở `wwwroot/uploads`.
- Tin nhà tuyển dụng đăng chờ admin duyệt. Admin duyệt tại trang tổng quan. Form đăng tin đã bổ sung những trường bắt buộc còn thiếu.
- Việc làm yêu thích được lưu theo tài khoản trong database; danh sách localStorage cũ không tự gán sang tài khoản.
- Xóa tài khoản là xóa mềm (`Status = -1`) để giữ lịch sử. Tài khoản bị xóa không đăng nhập được, token cũ cũng bị từ chối. Không cho xóa chính mình hoặc tài khoản admin tại API này.
- Lịch lưu theo tài khoản admin. Ngày kết thúc theo quy ước FullCalendar là ngày **không nằm trong sự kiện**; sự kiện một ngày có thể để trống ngày kết thúc.

## Gói dịch vụ và Facebook

Đăng ký gói chỉ tạo giao dịch `pending`, giá lấy từ database. Chưa có cổng thu tiền MoMo/VNPay. Admin phải đối soát khoản tiền thực nhận rồi xác nhận ở trang tổng quan; khi đó giao dịch mới thành `completed`, gói mới có hiệu lực. API xác nhận gọi lại không tạo thêm gói. Không coi số tiền hoặc trạng thái từ frontend là bằng chứng thanh toán.

Facebook dùng OAuth có sẵn của ASP.NET Core. Cấu hình qua biến môi trường hoặc user-secrets:

```text
Authentication:Facebook:AppId
Authentication:Facebook:AppSecret
```

Đăng ký redirect URI `https://localhost:7099/signin-facebook` trong ứng dụng Facebook. Khi chưa có cấu hình, API trả 503 kèm lý do. Chưa kiểm tra đăng nhập Facebook thật vì chưa có thông tin ứng dụng. Không tự liên kết Facebook vào một tài khoản đã có chỉ dựa trên email. Sau đăng nhập, dùng trang callback sẵn có của frontend.

## Kiểm tra

```powershell
dotnet build BE/DoAnTotNghiep/DoAnTotNghiep
dotnet run --project BE/BackendSmoke
```

`BackendSmoke` là chương trình kiểm thử tách riêng, không nằm trong luồng chạy ứng dụng. Nó đọc cấu hình kết nối, tạo database SQL Server tên `TuyenDung_BackendSmoke_<mã ngẫu nhiên>`, chạy toàn bộ migration, mở API ở cổng 5189 và gọi HTTP thật. Sau đó nó xóa đúng database kiểm thử vừa tạo và file CV mẫu; không ghi vào database chính. Tài khoản SQL cần quyền tạo/xóa database kiểm thử.

Kiểm tra gồm dữ liệu multipart, phân quyền giữa tài khoản, nộp trùng, tải CV, tin nhắn, thông báo, lưu việc làm, giá gói bị sửa trên frontend, xác nhận giao dịch lặp, đăng/duyệt tin, lịch và đăng nhập/xóa tài khoản. Hai frontend được kiểm tra bằng `npm run build`. Các trang mẫu không nằm trong router hiện tại không được chuyển thành tính năng nghiệp vụ mới.
