using DoAnTotNghiep.Models;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace DoAnTotNghiep.Features.users.Jobs;

[ApiController]
[Route("api/jobs/categories")]
public class CategoriesController : ControllerBase
{
    private static readonly (string Name, string Description)[] DefaultCategories = new[]
    {
        ("Công nghệ thông tin / Phần mềm", "Phát triển phần mềm, Web, Mobile, AI, Data, DevOps, QA/QC"),
        ("Marketing / Truyền thông / Quảng cáo", "Digital Marketing, Content, SEO, PR, Trade Marketing"),
        ("Kinh doanh / Bán hàng", "Sales B2B, Sales B2C, Phát triển thị trường, Tư vấn bán hàng"),
        ("Kế toán / Kiểm toán", "Kế toán tổng hợp, Kế toán thuế, Kiểm toán nội bộ"),
        ("Tài chính / Ngân hàng / Đầu tư", "Phân tích tài chính, Tín dụng, Ngân hàng, Chứng khoán"),
        ("Nhân sự / Hành chính / Pháp chế", "Tuyển dụng (HR), C&B, Đào tạo, Hành chính văn phòng, Luật"),
        ("Thiết kế / Đồ họa / UI-UX", "Graphic Design, UI/UX, Thiết kế sản phẩm, Dựng phim"),
        ("Chăm sóc khách hàng (CSKH)", "Tư vấn, Hỗ trợ khách hàng, Call Center, Quản lý dịch vụ"),
        ("Logistics / Xuất nhập khẩu / Chuỗi cung ứng", "Mua hàng, Kho vận, Xuất nhập khẩu, Vận tải"),
        ("Kỹ thuật / Cơ khí / Điện - Điện tử", "Cơ khí chế tạo, Tự động hóa, Điện công nghiệp, Bảo trì"),
        ("Xây dựng / Kiến trúc / Nội thất", "Kỹ sư xây dựng, Kiến trúc sư, Thiết kế nội thất, Giám sát"),
        ("Sản xuất / Vận hành / Quản lý chất lượng", "Quản lý sản xuất, QA/QC nhà máy, An toàn lao động"),
        ("Giáo dục / Đào tạo / Ngoại ngữ", "Giáo viên, Giảng viên, Tư vấn tuyển sinh, Biên phiên dịch"),
        ("Y tế / Dược phẩm / Chăm sóc sức khỏe", "Bác sĩ, Dược sĩ, Điều dưỡng, Trình dược viên"),
        ("Nhà hàng / Khách sạn / Du lịch", "Quản lý khách sạn, Điều hành tour, Lễ tân, F&B"),
        ("Bất động sản", "Môi giới, Tư vấn, Quản lý dự án bất động sản")
    };

    private readonly AppDbContext _context;
    public CategoriesController(AppDbContext context) { _context = context; }

    [HttpGet]
    public async Task<IActionResult> GetCategories()
    {
        if (!await _context.JobCategories.AnyAsync())
        {
            foreach (var (name, description) in DefaultCategories)
            {
                _context.JobCategories.Add(new JobCategory
                {
                    Name = name,
                    Description = description
                });
            }
            await _context.SaveChangesAsync();
        }

        var data = await _context.JobCategories.AsNoTracking()
            .OrderBy(c => c.Name)
            .Select(c => new { category_id = c.CategoryId, name = c.Name, description = c.Description })
            .ToListAsync();

        return Ok(new { success = true, data });
    }
}
