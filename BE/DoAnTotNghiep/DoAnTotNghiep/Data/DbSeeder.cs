using DoAnTotNghiep.Common;
using DoAnTotNghiep.Models;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;

namespace DoAnTotNghiep.Data
{
    public static class DbSeeder
    {
        public static async Task SeedAdminUserAsync(
            IServiceProvider serviceProvider)
        {
            var userManager =
                serviceProvider.GetRequiredService<UserManager<ApplicationUser>>();

            var roleManager =
                serviceProvider.GetRequiredService<RoleManager<IdentityRole>>();

            var dbContext =
                serviceProvider.GetRequiredService<AppDbContext>();

            await dbContext.Database.MigrateAsync();
            await EnsureExtendedSchemaAsync(dbContext);

            var configuration =
                serviceProvider.GetRequiredService<IConfiguration>();

            var adminEmail =
                configuration["AdminAccount:Email"]
                ?? throw new InvalidOperationException(
                    "Chưa cấu hình AdminAccount:Email.");

            var adminPassword =
                configuration["AdminAccount:Password"]
                ?? throw new InvalidOperationException(
                    "Chưa cấu hình AdminAccount:Password.");

            await using var transaction =
                await dbContext.Database.BeginTransactionAsync();

            try
            {
                var roleNames = new[]
                {
                    "Admin",
                    "Support",
                    "Employer",
                    "JobSeeker"
                };

                foreach (var roleName in roleNames)
                {
                    if (await roleManager.RoleExistsAsync(roleName))
                    {
                        continue;
                    }

                    var createRoleResult =
                        await roleManager.CreateAsync(
                            new IdentityRole
                            {
                                Name = roleName
                            });

                    EnsureIdentitySucceeded(
                        createRoleResult,
                        $"Không thể tạo role {roleName}");
                }

                await SeedRoleAccountAsync(
                    userManager,
                    dbContext,
                    adminEmail,
                    adminPassword,
                    "Võ Trung Nguyên",
                    "Admin");

                var supportEmail = configuration["SupportAccount:Email"] ?? "support@topjob.vn";
                var supportPassword = configuration["SupportAccount:Password"] ?? "Support@123";
                await SeedRoleAccountAsync(
                    userManager,
                    dbContext,
                    supportEmail,
                    supportPassword,
                    "Chuyên viên Hỗ trợ TopJob",
                    "Support");

                await ServicePackageDefaults.EnsureStandardPackagesAsync(dbContext);
                await SeedHandbookArticlesAsync(dbContext);
                await dbContext.SaveChangesAsync();
                await transaction.CommitAsync();
            }
            catch
            {
                await transaction.RollbackAsync();
                throw;
            }
        }

        private static async Task SeedRoleAccountAsync(
            UserManager<ApplicationUser> userManager,
            AppDbContext dbContext,
            string email,
            string password,
            string fullName,
            string roleName)
        {
            var appUser = await userManager.FindByEmailAsync(email);

            if (appUser == null)
            {
                appUser = new ApplicationUser
                {
                    UserName = email,
                    Email = email,
                    EmailConfirmed = true
                };

                var createUserResult = await userManager.CreateAsync(appUser, password);
                EnsureIdentitySucceeded(createUserResult, $"Không thể tạo tài khoản {roleName} ({email})");
            }
            else if (!await userManager.CheckPasswordAsync(appUser, password))
            {
                var resetPasswordResult = await userManager.ResetPasswordAsync(
                    appUser,
                    await userManager.GeneratePasswordResetTokenAsync(appUser),
                    password);

                EnsureIdentitySucceeded(resetPasswordResult, $"Không thể đồng bộ mật khẩu {roleName}");
            }

            if (!await userManager.IsInRoleAsync(appUser, roleName))
            {
                var addRoleResult = await userManager.AddToRoleAsync(appUser, roleName);
                EnsureIdentitySucceeded(addRoleResult, $"Không thể gán role {roleName}");
            }

            var customUser = await dbContext.DomainUsers
                .FirstOrDefaultAsync(user => user.IdentityUserId == appUser.Id);

            var now = DateTime.UtcNow;

            if (customUser == null)
            {
                customUser = new User
                {
                    IdentityUserId = appUser.Id,
                    FullName = fullName,
                    Status = 1,
                    IsVerified = 1,
                    CreatedAt = now,
                    UpdatedAt = now
                };

                dbContext.DomainUsers.Add(customUser);
                await dbContext.SaveChangesAsync();
            }
            else
            {
                customUser.Status = 1;
                if (string.IsNullOrWhiteSpace(customUser.FullName))
                {
                    customUser.FullName = fullName;
                }
                customUser.UpdatedAt = now;
            }

            var userProfile = await dbContext.UserProfiles
                .FirstOrDefaultAsync(profile => profile.UserId == customUser.UserId);

            if (userProfile == null)
            {
                userProfile = new UserProfile
                {
                    UserId = customUser.UserId,
                    FullName = customUser.FullName,
                    CreatedAt = now,
                    UpdatedAt = now
                };

                dbContext.UserProfiles.Add(userProfile);
            }
            else
            {
                userProfile.FullName = customUser.FullName;
                userProfile.UpdatedAt = now;
            }
        }

        public static async Task EnsureExtendedSchemaAsync(AppDbContext dbContext)
        {
            if (!dbContext.Database.IsRelational())
            {
                return;
            }

            const string sql = @"
IF COL_LENGTH('tuyendung.career_articles', 'summary') IS NULL
    ALTER TABLE tuyendung.career_articles ADD summary NVARCHAR(1000) NULL;

IF COL_LENGTH('tuyendung.career_articles', 'thumbnail_url') IS NULL
    ALTER TABLE tuyendung.career_articles ADD thumbnail_url NVARCHAR(500) NULL;

IF COL_LENGTH('tuyendung.career_articles', 'category_id') IS NULL
    ALTER TABLE tuyendung.career_articles ADD category_id INT NULL;

IF COL_LENGTH('tuyendung.career_articles', 'author_name') IS NULL
    ALTER TABLE tuyendung.career_articles ADD author_name NVARCHAR(150) NULL;

IF COL_LENGTH('tuyendung.career_articles', 'is_featured') IS NULL
    ALTER TABLE tuyendung.career_articles ADD is_featured BIT NOT NULL CONSTRAINT DF_career_articles_is_featured DEFAULT(0);

IF COL_LENGTH('tuyendung.career_articles', 'status') IS NULL
    ALTER TABLE tuyendung.career_articles ADD status NVARCHAR(30) NULL CONSTRAINT DF_career_articles_status DEFAULT('published');

IF COL_LENGTH('tuyendung.career_articles', 'view_count') IS NULL
    ALTER TABLE tuyendung.career_articles ADD view_count INT NOT NULL CONSTRAINT DF_career_articles_view_count DEFAULT(0);

IF OBJECT_ID('tuyendung.support_sessions', 'U') IS NULL
BEGIN
    CREATE TABLE tuyendung.support_sessions (
        session_id INT IDENTITY(1,1) NOT NULL CONSTRAINT PK_support_sessions_session_id PRIMARY KEY,
        session_key NVARCHAR(100) NOT NULL,
        user_id INT NULL,
        user_name NVARCHAR(150) NULL,
        user_email NVARCHAR(150) NULL,
        user_role NVARCHAR(30) NULL CONSTRAINT DF_support_sessions_user_role DEFAULT('Guest'),
        status NVARCHAR(30) NOT NULL CONSTRAINT DF_support_sessions_status DEFAULT('ai_handling'),
        created_at DATETIME2(0) NULL CONSTRAINT DF_support_sessions_created_at DEFAULT(GETDATE()),
        updated_at DATETIME2(0) NULL CONSTRAINT DF_support_sessions_updated_at DEFAULT(GETDATE())
    );
    CREATE UNIQUE INDEX [support_sessions$session_key] ON tuyendung.support_sessions(session_key);
END;

IF OBJECT_ID('tuyendung.support_messages', 'U') IS NULL
BEGIN
    CREATE TABLE tuyendung.support_messages (
        message_id INT IDENTITY(1,1) NOT NULL CONSTRAINT PK_support_messages_message_id PRIMARY KEY,
        session_id INT NOT NULL,
        sender_role NVARCHAR(30) NOT NULL CONSTRAINT DF_support_messages_sender_role DEFAULT('user'),
        sender_name NVARCHAR(150) NULL,
        content NVARCHAR(MAX) NOT NULL,
        created_at DATETIME2(0) NULL CONSTRAINT DF_support_messages_created_at DEFAULT(GETDATE())
    );
    CREATE INDEX [support_messages$session_id] ON tuyendung.support_messages(session_id);
END;
";
            try
            {
                await dbContext.Database.ExecuteSqlRawAsync(sql);
            }
            catch
            {
                // Ignore if running on non-SQL Server provider in unit tests
            }
        }

        public static async Task SeedHandbookArticlesAsync(AppDbContext dbContext)
        {
            var defaultCategories = new (string Name, string Slug)[]
            {
                ("Thị trường và xu hướng tuyển dụng", "thi-truong-va-xu-huong-tuyen-dung"),
                ("Bí kíp tìm việc", "bi-kip-tim-viec"),
                ("Định hướng nghề nghiệp", "dinh-huong-nghe-nghiep"),
                ("Chế độ lương thưởng", "che-do-luong-thuong"),
                ("Kiến thức chuyên ngành", "kien-thuc-chuyen-nganh"),
                ("Hành trang nghề nghiệp", "hanh-trang-nghe-nghiep")
            };

            var existingCategories = await dbContext.ArticleCategories.ToListAsync();
            foreach (var (name, slug) in defaultCategories)
            {
                var found = existingCategories.FirstOrDefault(c =>
                    string.Equals(c.Name, name, StringComparison.OrdinalIgnoreCase) ||
                    string.Equals(c.Description, slug, StringComparison.OrdinalIgnoreCase));
                if (found == null)
                {
                    var cat = new ArticleCategory
                    {
                        Name = name,
                        Description = slug
                    };
                    dbContext.ArticleCategories.Add(cat);
                    existingCategories.Add(cat);
                }
                else if (string.IsNullOrWhiteSpace(found.Description))
                {
                    found.Description = slug;
                }
            }
            await dbContext.SaveChangesAsync();

            if (await dbContext.CareerArticles.AnyAsync())
            {
                return;
            }

            int GetCategoryId(string slug) =>
                existingCategories.FirstOrDefault(c => string.Equals(c.Description, slug, StringComparison.OrdinalIgnoreCase))?.CategoryId
                ?? existingCategories.First().CategoryId;

            int catMarketId = GetCategoryId("thi-truong-va-xu-huong-tuyen-dung");
            int catTipsId = GetCategoryId("bi-kip-tim-viec");
            int catOrientationId = GetCategoryId("dinh-huong-nghe-nghiep");
            int catSalaryId = GetCategoryId("che-do-luong-thuong");
            int catPreparationId = GetCategoryId("hanh-trang-nghe-nghiep");

            var articles = new List<CareerArticle>
            {
                new CareerArticle
                {
                    Title = "Việc làm remote là gì? TOP việc làm remote phổ biến",
                    Slug = "viec-lam-remote-la-gi-top-viec-lam-remote-pho-bien",
                    Summary = "Việc làm remote (làm việc từ xa) là hình thức làm việc linh hoạt không cần đến văn phòng cố định. Cùng khám phá khái niệm, ưu nhược điểm và TOP các công việc remote thu nhập hấp dẫn nhất hiện nay.",
                    ThumbnailUrl = "https://images.unsplash.com/photo-1522202176988-66273c2fd55f?auto=format&fit=crop&w=1000&q=80",
                    CategoryId = catMarketId,
                    AuthorName = "TopCV",
                    IsFeatured = true,
                    Status = "published",
                    ViewCount = 2480,
                    CreatedAt = new DateTime(2026, 8, 18, 9, 30, 0),
                    UpdatedAt = new DateTime(2026, 8, 18, 9, 30, 0),
                    Content = @"
<h2>1. Việc làm remote là gì?</h2>
<p><strong>Việc làm remote</strong> (Remote Work hay làm việc từ xa) là hình thức làm việc mà nhân sự không cần phải có mặt tại văn phòng công ty theo giờ hành chính truyền thống. Thay vào đó, bạn có thể làm việc tại nhà, quán cà phê, không gian làm việc chung (co-working space) hoặc bất kỳ đâu chỉ cần có máy tính và kết nối Internet ổn định.</p>
<figure>
    <img src=""https://images.unsplash.com/photo-1522202176988-66273c2fd55f?auto=format&fit=crop&w=1000&q=80"" alt=""Việc làm remote là gì? TOP việc làm remote phổ biến"" />
    <figcaption>Xu hướng làm việc từ xa (Remote Work) ngày càng phổ biến trên toàn cầu</figcaption>
</figure>
<h2>2. Ưu điểm và thách thức của việc làm remote</h2>
<h3>2.1. Ưu điểm nổi bật</h3>
<p>Hình thức làm việc từ xa giúp ứng viên tiết kiệm tối đa thời gian và chi phí đi lại, chủ động sắp xếp không gian làm việc cá nhân, đồng thời mở rộng cơ hội ứng tuyển vào các tập đoàn đa quốc gia mà không bị giới hạn bởi khoảng cách địa lý.</p>
<h3>2.2. Những thách thức cần vượt qua</h3>
<p>Làm việc remote đòi hỏi tính kỷ luật tự giác cao, kỹ năng quản lý thời gian (Time Management) và khả năng giao tiếp trực tuyến rõ ràng qua các công cụ như Slack, Microsoft Teams, Zoom, Jira hay Notion.</p>
<table class=""comparison-table"">
    <thead>
        <tr>
            <th>Tiêu chí so sánh</th>
            <th>Làm việc Remote (Từ xa)</th>
            <th>Làm việc Onsite (Tại văn phòng)</th>
        </tr>
    </thead>
    <tbody>
        <tr>
            <td>Không gian &amp; Thời gian</td>
            <td>Linh hoạt hoàn toàn, tiết kiệm 1 - 2 giờ di chuyển mỗi ngày.</td>
            <td>Cố định tại văn phòng theo khung giờ hành chính của doanh nghiệp.</td>
        </tr>
        <tr>
            <td>Phạm vi cơ hội việc làm</td>
            <td>Ứng tuyển công ty toàn quốc hoặc xuyên biên giới với mức lương ngoại tệ.</td>
            <td>Giới hạn trong khu vực thành phố đang sinh sống.</td>
        </tr>
        <tr>
            <td>Yêu cầu kỹ năng tự quản</td>
            <td>Đòi hỏi tính tự giác cao, chủ động báo cáo tiến độ qua công cụ số.</td>
            <td>Được quản lý và hỗ trợ trực tiếp từ đồng nghiệp, cấp trên.</td>
        </tr>
    </tbody>
</table>
<h2>3. TOP các việc làm remote phổ biến và thu nhập tốt nhất</h2>
<h3>3.1. Lập trình viên &amp; Kỹ sư phần mềm (IT / Software Developer)</h3>
<p>Ngành Công nghệ thông tin dẫn đầu về tỷ lệ tuyển dụng remote với các vị trí Frontend, Backend, Fullstack, Mobile App, DevOps, QA/Tester và Data Engineer.</p>
<h3>3.2. Sáng tạo nội dung &amp; Digital Marketing</h3>
<p>Các vị trí Content Writer, Copywriter, SEO Specialist, Social Media Executive và Performance Marketing có thể hoàn thành 100% khối lượng công việc trên nền tảng số.</p>
<h3>3.3. Thiết kế đồ họa &amp; UI/UX Designer</h3>
<p>Designer sử dụng Figma, Adobe Creative Cloud để trao đổi bản vẽ trực tuyến và bàn giao sản phẩm nhanh chóng cho khách hàng trong và ngoài nước.</p>"
                },
                new CareerArticle
                {
                    Title = "Một số việc làm tại nhà không cần kinh nghiệm",
                    Slug = "mot-so-viec-lam-tai-nha-khong-can-kinh-nghiem",
                    Summary = "Trong bối cảnh hiện đại hóa và sự phát triển của công nghệ thông tin, việc làm tại nhà đã trở thành một lựa chọn phổ biến cho sinh viên và người mới bắt đầu tìm kiếm thu nhập linh hoạt.",
                    ThumbnailUrl = "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=900&q=80",
                    CategoryId = catMarketId,
                    AuthorName = "TopCV",
                    IsFeatured = true,
                    Status = "published",
                    ViewCount = 1950,
                    CreatedAt = new DateTime(2026, 8, 14, 10, 15, 0),
                    UpdatedAt = new DateTime(2026, 8, 14, 10, 15, 0),
                    Content = @"
<h2>1. Xu hướng việc làm tại nhà cho người mới bắt đầu</h2>
<p>Trong bối cảnh hiện đại hóa và sự phát triển của công nghệ thông tin, việc làm tại nhà không cần kinh nghiệm mở ra cơ hội lớn cho sinh viên, mẹ bỉm sữa và những người muốn gia tăng thu nhập ngoài giờ hành chính.</p>
<figure>
    <img src=""https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=900&q=80"" alt=""Một số việc làm tại nhà không cần kinh nghiệm"" />
    <figcaption>Nhiều công việc trực tuyến tại nhà có quy trình đào tạo bài bản cho người mới</figcaption>
</figure>
<h2>2. Danh sách 6 việc làm tại nhà uy tín không yêu cầu kinh nghiệm</h2>
<h3>2.1. Cộng tác viên trực page &amp; Chăm sóc khách hàng online</h3>
<p>Công việc chính là phản hồi tin nhắn khách hàng theo kịch bản có sẵn trên Fanpage, Shopee, TikTok Shop hoặc Website doanh nghiệp.</p>
<h3>2.2. Cộng tác viên nhập liệu &amp; Kiểm duyệt nội dung</h3>
<p>Phù hợp với những bạn cẩn thận, tỉ mỉ, thành thạo tin học văn phòng cơ bản (Word, Excel, Google Sheets).</p>
<h3>2.3. Cộng tác viên viết bài chuẩn SEO cơ bản</h3>
<p>Bạn sẽ được cung cấp dàn ý (Outline) và từ khóa chi tiết, đồng thời được biên tập viên hướng dẫn cách triển khai bài viết mạch lạc.</p>
<h2>3. Lưu ý quan trọng để tránh bẫy lừa đảo việc làm tại nhà</h2>
<p>Tuyệt đối không đóng bất kỳ khoản phí đặt cọc, phí kích hoạt tài khoản hay làm nhiệm vụ chuyển tiền trước. Hãy luôn tìm kiếm việc làm tại các nền tảng tuyển dụng uy tín đã xác thực doanh nghiệp.</p>"
                },
                new CareerArticle
                {
                    Title = "Top 10 việc làm online hứa hẹn 'bùng nổ' trong năm tới",
                    Slug = "top-10-viec-lam-online-hua-hen-bung-no-trong-nam-toi",
                    Summary = "Nếu trước đây mọi người chỉ quen với việc đi làm trực tiếp tại văn phòng 8 tiếng/ngày thì hiện nay các công việc online gắn liền với AI, thương mại điện tử và dữ liệu đang bùng nổ mạnh mẽ.",
                    ThumbnailUrl = "https://images.unsplash.com/photo-1499750310107-5fef28a66643?auto=format&fit=crop&w=900&q=80",
                    CategoryId = catMarketId,
                    AuthorName = "TopCV",
                    IsFeatured = true,
                    Status = "published",
                    ViewCount = 3120,
                    CreatedAt = new DateTime(2026, 8, 12, 14, 20, 0),
                    UpdatedAt = new DateTime(2026, 8, 12, 14, 20, 0),
                    Content = @"
<h2>1. Toàn cảnh thị trường việc làm online trong kỷ nguyên số</h2>
<p>Nếu trước đây mọi người chỉ quen với việc đi làm trực tiếp tại văn phòng, thì hiện nay sự trỗi dậy của Trí tuệ nhân tạo (AI) và nền kinh tế số đã thúc đẩy hàng loạt nghề nghiệp trực tuyến tăng trưởng vượt bậc.</p>
<h2>2. Top 10 công việc online bùng nổ mạnh mẽ nhất</h2>
<h3>2.1. Chuyên viên tối ưu hóa AI &amp; Prompt Engineer</h3>
<p>Giúp doanh nghiệp xây dựng quy trình tự động hóa nội dung, chăm sóc khách hàng và phân tích dữ liệu bằng các mô hình ngôn ngữ lớn.</p>
<h3>2.2. Quản trị gian hàng E-commerce &amp; Affiliate Creator</h3>
<p>Vận hành gian hàng đa kênh trên Shopee, Lazada, TikTok Shop và sáng tạo video ngắn thu hút chuyển đổi đơn hàng.</p>
<h3>2.3. Phân tích dữ liệu kinh doanh (Business / Data Analyst)</h3>
<p>Trực quan hóa dữ liệu từ xa qua Power BI, Tableau, SQL để hỗ trợ ban giám đốc ra quyết định chiến lược dựa trên số liệu thực tế.</p>
<h3>2.4. Giảng viên trực tuyến &amp; EdTech Mentor</h3>
<p>Đào tạo ngoại ngữ, lập trình, kỹ năng mềm qua các nền tảng E-learning với lịch học linh hoạt.</p>"
                },
                new CareerArticle
                {
                    Title = "Các hướng chuyển ngành của Content Marketing trong thời đại AI",
                    Slug = "cac-huong-chuyen-nganh-cua-content-marketing-trong-thoi-dai-ai",
                    Summary = "Theo Báo cáo Tương lai Việc làm của Diễn đàn Kinh tế Thế giới (WEF), kỹ năng công nghệ và AI sẽ tăng trưởng mạnh mẽ. Cùng phân tích 2 lộ trình chuyển hướng nghề nghiệp cho dân Content Marketing.",
                    ThumbnailUrl = "https://images.unsplash.com/photo-1552664730-d307ca884978?auto=format&fit=crop&w=1000&q=80",
                    CategoryId = catTipsId,
                    AuthorName = "TopCV",
                    IsFeatured = true,
                    Status = "published",
                    ViewCount = 4290,
                    CreatedAt = new DateTime(2026, 11, 10, 15, 19, 0),
                    UpdatedAt = new DateTime(2026, 11, 10, 15, 19, 0),
                    Content = @"
<h2>1. Thực trạng ngành Content Marketing trước làn sóng AI</h2>
<p>Theo Báo cáo Tương lai Việc làm 2025 của Diễn đàn Kinh tế Thế giới (WEF), nhóm kỹ năng công nghệ – đặc biệt là AI và dữ liệu lớn được dự báo tăng trưởng nhanh nhất từ nay đến năm 2030. Điều này đồng nghĩa với việc các vị trí sản xuất nội dung thuần túy, lặp lại đang dần được tự động hóa, đòi hỏi người làm <strong>Content Marketing</strong> phải nâng cấp tư duy chiến lược hoặc mở rộng sang các nhánh nghề nghiệp mới.</p>
<figure>
    <img src=""https://images.unsplash.com/photo-1552664730-d307ca884978?auto=format&fit=crop&w=1000&q=80"" alt=""Các hướng chuyển ngành của Content Marketing trong thời đại AI"" />
    <figcaption>AI vừa là thách thức nhưng cũng là đòn bẩy giúp người làm Content mở rộng lộ trình sự nghiệp</figcaption>
</figure>
<h2>2. Hai lộ trình chuyển hướng phổ biến của Content Marketing</h2>
<h3>2.1. Hướng 1: Chuyển nghề giữ ngành (Nâng cấp trong hệ sinh thái Marketing)</h3>
<p>Với lộ trình này, bạn vẫn ở lại lĩnh vực Marketing &amp; Truyền thông nhưng dịch chuyển từ vị trí viết bài (Content Writer) sang các vai trò có tính chiến lược và kỹ thuật cao hơn như: <strong>Product Marketing, Brand Executive, SEO/Content Strategist, MarTech &amp; AI Automation Specialist</strong>.</p>
<h3>2.2. Hướng 2: Chuyển nghề chuyển ngành (Rẽ nhánh sang lĩnh vực mới)</h3>
<p>Nếu muốn bước ra khỏi vùng an toàn của Marketing truyền thống, nền tảng tư duy ngôn ngữ, thấu hiểu tâm lý người dùng (User Empathy) và khả năng kể chuyện bằng dữ liệu (Data Storytelling) giúp bạn chuyển sang: <strong>UX Writer, Business Analyst (BA), Quản trị sản phẩm (Product Owner), hoặc Truyền thông nội bộ (Employer Branding / IC)</strong>.</p>
<h2>3. Bảng so sánh chi tiết hai hướng chuyển ngành</h2>
<table class=""comparison-table"">
    <thead>
        <tr>
            <th>Tiêu chí so sánh</th>
            <th>Chuyển nghề giữ ngành</th>
            <th>Chuyển nghề chuyển ngành</th>
        </tr>
    </thead>
    <tbody>
        <tr>
            <td>Xuất phát điểm</td>
            <td>Kế thừa 70% kiến thức nền tảng (hành vi khách hàng, phễu nội dung, tư duy chiến dịch).</td>
            <td>Kế thừa 30–40% kỹ năng mềm và tư duy viết. Các kiến thức chuyên môn còn lại phải học mới từ đầu.</td>
        </tr>
        <tr>
            <td>Thỏa thuận mức lương</td>
            <td>Duy trì mức lương hiện tại hoặc tăng 15–30% nếu làm chủ được công cụ AI &amp; dữ liệu.</td>
            <td>Chấp nhận mức lương khởi điểm (Fresher/Junior) trong 6 tháng đầu, nhưng biên độ tăng lương rất mạnh sau 1–2 năm.</td>
        </tr>
        <tr>
            <td>Cơ hội thăng tiến</td>
            <td>Lộ trình rõ ràng lên Content Manager, Brand Manager hoặc Head of Marketing.</td>
            <td>Mở rộng sang các lĩnh vực công nghệ &amp; sản phẩm (Product/Tech) có nhu cầu nhân sự chất lượng cao.</td>
        </tr>
    </tbody>
</table>
<h2>4. Lời khuyên giúp chuyển ngành thành công</h2>
<h3>4.1. Xây dựng Portfolio gắn liền với chỉ số thực tế</h3>
<p>Thay vì chỉ liệt kê đường link bài viết, hãy trình bày rõ bài toán doanh nghiệp, cách bạn kết hợp AI để rút ngắn thời gian nghiên cứu và kết quả tăng trưởng (Traffic, Conversion Rate, Engagement).</p>
<h3>4.2. Đánh giá năng lực và định hướng lộ trình bài bản</h3>
<p>Hãy tận dụng <strong>Công cụ đánh giá Năng lực chuyên môn AI</strong> và <strong>Công cụ định hướng Nghề nghiệp AI</strong> trên hệ thống để xác định khoảng trống kỹ năng (Skill Gap) trước khi nộp hồ sơ ứng tuyển.</p>"
                },
                new CareerArticle
                {
                    Title = "Lộ trình định hướng nghề nghiệp cho sinh viên mới ra trường từ A - Z",
                    Slug = "lo-trinh-dinh-huong-nghe-nghiep-cho-sinh-vien-moi-ra-truong",
                    Summary = "Làm sao để biết mình phù hợp với công việc nào giữa hàng trăm lựa chọn? Khám phá phương pháp Ikigai kết hợp mô hình Holland giúp sinh viên định vị bản thân chính xác.",
                    ThumbnailUrl = "https://images.unsplash.com/photo-1523240795612-9a054b0db644?auto=format&fit=crop&w=900&q=80",
                    CategoryId = catOrientationId,
                    AuthorName = "TopCV",
                    IsFeatured = false,
                    Status = "published",
                    ViewCount = 1640,
                    CreatedAt = new DateTime(2026, 9, 5, 8, 45, 0),
                    UpdatedAt = new DateTime(2026, 9, 5, 8, 45, 0),
                    Content = @"
<h2>1. Vì sao sinh viên mới ra trường thường khủng hoảng định hướng?</h2>
<p>Phần lớn sinh viên khi tốt nghiệp đều đứng trước ngã rẽ: làm đúng chuyên ngành đã học hay thử sức ở những lĩnh vực mới đang khát nhân lực trên thị trường.</p>
<h2>2. Ứng dụng mô hình Ikigai và Trắc nghiệm nghề nghiệp</h2>
<h3>2.1. Xác định điểm giao thoa giữa Đam mê và Năng lực</h3>
<p>Hãy liệt kê những môn học, dự án thực tế mà bạn hoàn thành tốt nhất và cảm thấy hào hứng khi giải quyết vấn đề.</p>
<h3>2.2. Đối chiếu với nhu cầu thực tế của thị trường lao động</h3>
<p>Tham khảo báo cáo thị trường tuyển dụng để nắm bắt các vị trí có lộ trình phát triển dài hạn trong 3 - 5 năm tới.</p>"
                },
                new CareerArticle
                {
                    Title = "Cách đàm phán lương thưởng khi phỏng vấn giúp tăng 20% thu nhập",
                    Slug = "cach-dam-phan-luong-thuong-khi-phong-van-giup-tang-20-thu-nhap",
                    Summary = "Bí quyết trả lời câu hỏi 'Mức lương mong muốn của bạn là bao nhiêu?' một cách khéo léo, chuyên nghiệp và bảo vệ quyền lợi bảo hiểm, thưởng KPI của ứng viên.",
                    ThumbnailUrl = "https://images.unsplash.com/photo-1554224155-6726b3ff858f?auto=format&fit=crop&w=900&q=80",
                    CategoryId = catSalaryId,
                    AuthorName = "TopCV",
                    IsFeatured = false,
                    Status = "published",
                    ViewCount = 2110,
                    CreatedAt = new DateTime(2026, 9, 20, 11, 0, 0),
                    UpdatedAt = new DateTime(2026, 9, 20, 11, 0, 0),
                    Content = @"
<h2>1. Phân biệt rõ Lương Gross và Lương Net trước khi đàm phán</h2>
<p>Hiểu rõ cách tính bảo hiểm xã hội, bảo hiểm y tế và thuế thu nhập cá nhân giúp bạn tránh bị hụt thu nhập thực nhận hàng tháng.</p>
<h2>2. Nguyên tắc vàng khi đưa ra dải lương mong muốn</h2>
<h3>2.1. Đưa ra khoảng lương (Salary Range) thay vì một con số cố định</h3>
<p>Khoảng lương linh hoạt từ 15 - 18 triệu đồng giúp nhà tuyển dụng dễ dàng cân đối ngân sách theo cấp bậc năng lực của bạn.</p>
<h3>2.2. Đánh giá tổng gói thu nhập (Total Compensation)</h3>
<p>Đừng chỉ nhìn vào lương cứng, hãy hỏi rõ về lương tháng 13, thưởng hiệu suất KPI, phụ cấp ăn trưa, gửi xe và chế độ xét tăng lương định kỳ.</p>"
                },
                new CareerArticle
                {
                    Title = "Cách viết CV và gửi Email xin việc chuẩn chuyên nghiệp chinh phục Nhà tuyển dụng",
                    Slug = "cach-viet-cv-va-gui-email-xin-viec-chuan-chuyen-nghiep",
                    Summary = "Tổng hợp cấu trúc CV chuẩn ATS, cách trình bày kinh nghiệm làm việc theo công thức STAR và mẫu Email ứng tuyển tạo ấn tượng mạnh chỉ trong 6 giây đầu tiên.",
                    ThumbnailUrl = "https://images.unsplash.com/photo-1586281380349-632531db7ed4?auto=format&fit=crop&w=900&q=80",
                    CategoryId = catPreparationId,
                    AuthorName = "TopCV",
                    IsFeatured = false,
                    Status = "published",
                    ViewCount = 2890,
                    CreatedAt = new DateTime(2026, 10, 2, 16, 10, 0),
                    UpdatedAt = new DateTime(2026, 10, 2, 16, 10, 0),
                    Content = @"
<h2>1. Cấu trúc một bản CV chuẩn chỉnh trong mắt HR</h2>
<p>Nhà tuyển dụng trung bình chỉ dành 6 giây để lướt qua một bản CV. Do đó, bố cục cần rõ ràng, ưu tiên các từ khóa chuyên môn và số liệu thành tích cụ thể.</p>
<h2>2. Công thức STAR khi mô tả kinh nghiệm làm việc</h2>
<h3>2.1. Situation &amp; Task (Bối cảnh và Nhiệm vụ)</h3>
<p>Nêu ngắn gọn quy mô dự án hoặc mục tiêu công việc bạn đảm nhận.</p>
<h3>2.2. Action &amp; Result (Hành động và Kết quả định lượng)</h3>
<p>Nhấn mạnh kết quả bằng con số cụ thể như: Tăng 35% lượng khách hàng tiềm năng, rút ngắn 20% thời gian xử lý quy trình.</p>"
                }
            };

            dbContext.CareerArticles.AddRange(articles);
            await dbContext.SaveChangesAsync();
        }

        private static void EnsureIdentitySucceeded(
            IdentityResult result,
            string message)
        {
            if (result.Succeeded)
            {
                return;
            }

            var errors = string.Join(
                "; ",
                result.Errors.Select(error =>
                    $"{error.Code}: {error.Description}"));

            throw new InvalidOperationException(
                $"{message}. Chi tiết: {errors}");
        }
    }
}
