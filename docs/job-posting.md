# Đăng tin và chi tiết tuyển dụng

Mã đã hợp nhất trực tiếp vào checkout chính trên nhánh `main`. Form nhà tuyển dụng và admin dùng cùng API; trang chi tiết hiển thị dữ liệu thật, không tạo quyền lợi hoặc hạn ứng tuyển mẫu.

## Database

Chỉ dùng migration hiện có `20261011072453_AddJobPostStructuredFields`. Không thêm migration `AddStructuredJobPostContent` từ worktree vì các cột trùng nhau.

```powershell
dotnet ef database update --project BE/DoAnTotNghiep/DoAnTotNghiep/DoAnTotNghiep.csproj
```

Migration đã chuẩn bị trong mã; lần hợp nhất này không cập nhật database thật.

## Hợp đồng dữ liệu

- `province` là khu vực; `location` là danh sách địa điểm, mỗi ý một dòng. Giữ các trường `experience`, `extraBenefits` hiện có.
- `workForm` là thời lượng/hợp đồng (toàn thời gian, bán thời gian, thực tập...); `jobType` là cách làm (văn phòng, online, hybrid).
- `tags` là chuỗi, phân cách bằng dấu phẩy/chấm phẩy/xuống dòng; tối đa 10 tag, mỗi tag 50 ký tự. Các danh sách tối đa 30 ý, mỗi ý 500 ký tự.
- `relatedCategoryIds` là các trường multipart lặp lại, tối đa 10. API kiểm tra danh mục và lưu vào bảng `job_post_categories` trong cùng transaction với tin.
- `deadline` gửi ngày `YYYY-MM-DD`, còn hiệu lực đến hết ngày theo giờ Việt Nam.
- `POST /api/employer/jobs` và alias `/admin/JobPosts/jobpost` lấy doanh nghiệp từ JWT của Employer. Admin chọn mã hồ sơ doanh nghiệp từ `GET /admin/JobPosts/employers`.
- API danh mục giữ `{ success, data: [{ category_id, name, description }] }` để tương thích các màn hình hiện có.
- Chi tiết trả thêm `relatedCategories`; danh sách việc làm trả `tags` và `deadline`. Bộ lọc ngành nghề xét cả nghề chính và nghề liên quan.
- Chức năng lưu tin dùng FavoriteContext/API hiện có. Các API quản lý/duyệt tin và điều kiện ẩn tin chờ duyệt được giữ nguyên.

## Kiểm tra

```powershell
dotnet test BE/DoAnTotNghiep/DoAnTotNghiep.Tests/DoAnTotNghiep.Tests.csproj
Set-Location FE/job-finder
yarn test --watchAll=false --runInBand --testPathPattern='jobPostOptions.test|EmployerPostJobPage.test|detailJob.test'
yarn build
Set-Location ../admin-dashboard
yarn build
```

Các test tập trung vào nội dung danh sách, dấu chấm trong công nghệ/số thập phân, hạn ứng tuyển giờ Việt Nam, quyền sở hữu doanh nghiệp, nghề nghiệp liên quan và lưu tin. EF InMemory và API giả lập không thay thế kiểm thử SQL Server thật.

## Kết quả đối soát

Backend: 4 test đạt. Frontend người dùng: 9 test tuyển dụng đạt và build thành công. Admin: `tsc -b` và Vite build đều thành công trên checkout chính. Đã kiểm tra gửi tin trên trình duyệt với API giả lập, bố cục desktop và điện thoại 375px. Chỉ dùng một bộ form/list/tag editor và một migration schema tuyển dụng trong mã chính. Các file kiểm tra tạm nằm ngoài mã nguồn chính.
