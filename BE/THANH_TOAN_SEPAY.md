# Thanh toán gói nhà tuyển dụng bằng VietQR và SePay

## Bật thanh toán trên máy cá nhân

1. Đăng nhập [SePay](https://my.sepay.vn/). Trong **Ngân hàng**, thêm **VietinBank cá nhân** và làm theo [hướng dẫn liên kết VietinBank](https://docs.sepay.vn/ket-noi-vietinbank.html). Xác nhận trực tiếp với ngân hàng. Dùng số tài khoản gốc đã liên kết và giữ cả số 0 đầu nếu có.
2. Ở chế độ **Production**, vào **API Access** và [tạo API Token](https://developer.sepay.vn/vi/sepay-api/v2/tao-api-token). Giữ token riêng trên máy. Không đưa token, OTP, mật khẩu ngân hàng vào chat, mã nguồn, file cấu hình frontend hoặc ảnh chụp màn hình.
3. Tại thư mục gốc `TuyenDung`, mở PowerShell. Chạy lệnh sau và nhập số tài khoản, sau đó dán riêng token khi được hỏi. Dòng nhập token được ẩn.

   ```powershell
   .\BE\CauHinh-SePay.ps1
   ```

   Script lưu `SePay:AccountNumber`, `SePay:ApiToken` và `SePay:Enabled` trong .NET User Secrets của backend. Đây là cấu hình cho Development trên máy cá nhân. User Secrets lưu dữ liệu ngoài repository và không mã hóa nội dung. Nếu dùng Visual Studio, cũng có thể mở **Manage User Secrets** của project `DoAnTotNghiep` rồi thêm ba khóa này vào JSON hiện có. Đặt `SePay:Enabled` thành `true`. Không thay thế các khóa khác.

4. Khởi động lại backend với profile **https** và mở giao diện nhà tuyển dụng như bình thường. Nếu chạy từ thư mục gốc, dùng các lệnh dưới đây trong từng cửa sổ riêng. Cả hai frontend gọi API trên `https://localhost:7099`.

   ```powershell
   dotnet run --project .\BE\DoAnTotNghiep\DoAnTotNghiep --launch-profile https
   ```

   ```powershell
   npm.cmd --prefix .\FE\admin-dashboard run dev
   ```

   ```powershell
   npm.cmd --prefix .\FE\job-finder start
   ```

5. Đăng nhập bằng tài khoản nhà tuyển dụng đã duyệt, đang dùng Standard. Vào **Bảng giá 4 Gói dịch vụ** tại `/topcvpro-registration` của dashboard hoặc `/topcv-pro/register` của trang tuyển dụng. Chọn **Plus** rồi **Tạo VietQR**. Nếu chưa xác minh được ngân hàng, backend sẽ từ chối tạo đơn trả phí. Standard vẫn miễn phí với giới hạn 15 tin.
6. Trước khi chuyển tiền thật, đối chiếu đúng **VietinBank, tên chủ tài khoản, số tài khoản, 10.000đ** và nội dung bắt đầu bằng **SEVQR** kèm mã đơn. Dùng ứng dụng ngân hàng của một tài khoản khác để quét. Chủ tài khoản tự xác nhận chuyển tiền đúng một lần khi thông tin khớp. Xem [quy tắc VietQR của SePay](https://developer.sepay.vn/vi/tien-ich-khac/tao-qr-code).
7. Đối chiếu một khoản tiền vào VietinBank, một giao dịch trên SePay và một lần kích hoạt Plus trong lịch sử website. Nút **Tôi đã chuyển khoản** chỉ ẩn mã và hiển thị trạng thái chờ. Nếu đã chuyển, không chuyển lại khi trình duyệt hoặc SePay phản hồi chậm.

## Các trạng thái cần biết

| Tình huống | Kết quả |
| --- | --- |
| Mở lại đơn trong 15 phút | Mã đơn, số tiền và hạn ban đầu giữ nguyên. |
| Đúng tài khoản, nội dung, đủ tiền và thời điểm ghi có trong hạn | Tự kích hoạt một lần. Tính cả giây đúng hạn. Thời hạn mặc định của ba gói trả phí là 14 ngày từ lúc kích hoạt. |
| Đếm ngược về 0 | Ẩn QR. Chờ lần đối soát thành công trước khi cho tạo đơn khác. Ảnh chụp QR cũ vẫn có thể chuyển được tiền. |
| Giao dịch đúng hạn nhưng backend đọc muộn | Tự cấp nếu đơn chưa hủy, chưa thay thế và không có xung đột quyền. |
| Tiền đến sau hạn | Chờ admin kiểm tra. Gói hiện có được giữ nguyên. |
| Sai số tiền, chuyển vào đơn hủy hoặc chuyển thêm | Admin đối chiếu khoản này. Hệ thống không tự cấp thêm quyền. |
| Sai mã, mất tiền tố SEVQR hoặc không tìm thấy giao dịch | Giữ biên lai và liên hệ admin để kiểm tra với ngân hàng. Hệ thống không xác định đơn chỉ dựa vào số tiền. |

Admin vào **Kiểm soát & Gói dịch vụ → Quản lý giao dịch → Cần kiểm tra**. Mục **Lịch sử thanh toán** cho phép tìm và lọc đơn trả phí theo trạng thái. Đối chiếu mã đơn, mã giao dịch SePay, số tiền, thời điểm ghi có và hạn. Với đơn VietQR, chỉ khoản đến muộn đủ tiền mới có thể được xác nhận thủ công. Đơn mới hơn đang chờ hoặc đã hoàn tất có thể chặn duyệt đơn cũ. **Đóng đối soát** chỉ đánh dấu đã xử lý, không tự hoàn tiền, không cấp gói.

## Vận hành và sự cố

- Giữ backend chạy, máy có Internet và đồng hồ chính xác. Backend chủ động đọc [danh sách tài khoản](https://developer.sepay.vn/vi/sepay-api/v2/tai-khoan-ngan-hang/danh-sach) và [giao dịch SePay API v2](https://developer.sepay.vn/vi/sepay-api/v2/giao-dich/danh-sach). Localhost không cần webhook công khai hay đường hầm mạng.
- Backend kiểm tra khoảng 10 giây/lần khi chờ tiền và khoảng 60 giây/lần khi rảnh. Sau khi mất kết nối, backend đọc bù từ mốc thành công trước đó, đọc chồng thêm tối đa một ngày để bắt các giao dịch cập nhật chậm. Mã giao dịch chống ghi nhận trùng. Giữ nguyên tài khoản đã liên kết khi vẫn còn đơn cần đối soát.
- Nếu không tạo được mã, kiểm tra số tài khoản gốc, trạng thái liên kết, token Production, hạn mức SePay và log backend. Khởi động lại sau khi đổi cấu hình. Không bật lại phiên bản cũ từng cho phép thanh toán giả lập.
- Để tắt cả tạo QR và đồng bộ, chạy `.\BE\CauHinh-SePay.ps1 -Disable` rồi khởi động lại backend. Ghi nhận các khoản chưa xử lý và kiểm tra bù sau khi bật lại. Nếu lộ token, thu hồi trên SePay ngay và tạo token mới.
- Trước khi nâng cấp một database khác, sao lưu và kiểm tra bản sao lưu. Backend tự chạy migration khi khởi động. `20261213142406_SePayEmployerPayments` cập nhật bốn giá một lần, tạo trường thanh toán, bảng `payment_receipts` và `payment_sync`. Không chạy lùi migration hoặc khôi phục đè bản sao cũ khi đã có giao dịch mới.
- Bảng giá ban đầu gồm Standard 0đ, Plus 10.000đ, Pro 12.000đ và Ultra 14.000đ. Admin chỉnh giá cho đơn mới trong quản lý gói. Đơn cũ giữ số tiền lúc tạo. Nút chuẩn hóa bảng giá khôi phục giá và quyền lợi mặc định.

## Kiểm thử trên dữ liệu riêng

Từ thư mục gốc, dùng PowerShell. Bài kiểm tra SQL tạo database LocalDB với tên ngẫu nhiên, tắt SePay cho tiến trình thử và chỉ dọn database thử đó.

```powershell
dotnet test .\BE\DoAnTotNghiep\DoAnTotNghiep.Tests
$env:TUYENDUNG_SMOKE_LOCALDB = '1'
dotnet run --project .\BE\BackendSmoke
npm.cmd --prefix .\FE\job-finder test -- --watchAll=false --runInBand
npm.cmd --prefix .\FE\job-finder run build
npm.cmd --prefix .\FE\admin-dashboard run build
```
