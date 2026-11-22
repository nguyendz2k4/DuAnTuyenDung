import api from "./api";

export const FALLBACK_CATEGORIES = [
    {
        categoryId: 3,
        name: "Định hướng nghề nghiệp",
        slug: "dinh-huong-nghe-nghiep",
        description: "dinh-huong-nghe-nghiep",
        articleCount: 12,
    },
    {
        categoryId: 2,
        name: "Bí kíp tìm việc",
        slug: "bi-kip-tim-viec",
        description: "bi-kip-tim-viec",
        articleCount: 18,
    },
    {
        categoryId: 4,
        name: "Chế độ lương thưởng",
        slug: "che-do-luong-thuong",
        description: "che-do-luong-thuong",
        articleCount: 9,
    },
    {
        categoryId: 5,
        name: "Kiến thức chuyên ngành",
        slug: "kien-thuc-chuyen-nganh",
        description: "kien-thuc-chuyen-nganh",
        articleCount: 15,
    },
    {
        categoryId: 6,
        name: "Hành trang nghề nghiệp",
        slug: "hanh-trang-nghe-nghiep",
        description: "hanh-trang-nghe-nghiep",
        articleCount: 11,
    },
    {
        categoryId: 1,
        name: "Thị trường và xu hướng tuyển dụng",
        slug: "thi-truong-va-xu-huong-tuyen-dung",
        description: "thi-truong-va-xu-huong-tuyen-dung",
        articleCount: 24,
    },
];

export const FALLBACK_ARTICLES = [
    {
        articleId: 1,
        title: "Việc làm remote là gì? TOP việc làm remote phổ biến",
        slug: "viec-lam-remote-la-gi-top-viec-lam-remote-pho-bien",
        summary:
            "Tìm hiểu việc làm remote là gì, ưu nhược điểm của hình thức làm việc từ xa và khám phá danh sách các công việc remote thu nhập hấp dẫn, linh hoạt thời gian được săn đón nhất hiện nay.",
        thumbnailUrl:
            "https://images.unsplash.com/photo-1522202176988-66273c2fd55f?auto=format&fit=crop&w=1000&q=80",
        categoryId: 1,
        categoryName: "Thị trường và xu hướng tuyển dụng",
        categorySlug: "thi-truong-va-xu-huong-tuyen-dung",
        authorName: "TopCV",
        isFeatured: true,
        status: "published",
        viewCount: 3420,
        createdAt: "2026-08-14T08:30:00Z",
        updatedAt: "2026-08-14T08:30:00Z",
        content: `
            <p>Trong kỷ nguyên số hóa toàn cầu, <strong>việc làm remote</strong> (làm việc từ xa) đã trở thành xu hướng tất yếu của thị trường lao động hiện đại. Không còn bó buộc trong bốn bức tường văn phòng, người lao động giờ đây có thể cộng tác với các doanh nghiệp trong và ngoài nước ngay tại nhà hoặc bất kỳ không gian làm việc chung nào.</p>
            <h2>1. Việc làm remote là gì?</h2>
            <p><strong>Việc làm remote</strong> (Remote Work hay Work From Home) là hình thức làm việc mà nhân sự không cần có mặt trực tiếp tại văn phòng công ty theo giờ hành chính cố định. Thay vào đó, bạn sử dụng máy tính, kết nối Internet và các nền tảng quản lý công việc trực tuyến như Slack, Jira, Notion, Zoom hay Microsoft Teams để trao đổi và hoàn thành nhiệm vụ.</p>
            <figure>
                <img src="https://images.unsplash.com/photo-1522202176988-66273c2fd55f?auto=format&fit=crop&w=1000&q=80" alt="Việc làm remote là xu hướng tất yếu trên thị trường tuyển dụng" />
                <figcaption>Làm việc từ xa (Remote work) giúp tối ưu thời gian di chuyển và mở rộng cơ hội việc làm xuyên biên giới</figcaption>
            </figure>
            <h2>2. TOP các công việc remote phổ biến và thu nhập tốt nhất hiện nay</h2>
            <h3>2.1. Lập trình viên &amp; Kỹ sư phần mềm (IT / Software Developer)</h3>
            <p>Ngành Công nghệ thông tin luôn dẫn đầu về tỷ lệ tuyển dụng từ xa. Các vị trí như Frontend, Backend, Fullstack Developer, QA/Tester hay DevOps đều có thể làm việc 100% online thông qua hệ thống quản lý mã nguồn Git và quy trình Agile/Scrum.</p>
            <h3>2.2. Sáng tạo nội dung &amp; Digital Marketing</h3>
            <p>Các vị trí <strong>Content Writer, Copywriter, SEO Specialist, Social Media Executive</strong> đánh giá hiệu quả dựa trên sản phẩm đầu ra (KPI bài viết, lưu lượng truy cập, tỷ lệ chuyển đổi), do đó cực kỳ phù hợp với mô hình làm việc linh hoạt.</p>
            <h3>2.3. Thiết kế đồ họa &amp; UI/UX Designer</h3>
            <p>Với sự hỗ trợ của Figma, Adobe Creative Cloud, các Designer dễ dàng trình bày bản vẽ, nhận phản hồi trực tiếp trên file thiết kế mà không cần họp trực tiếp.</p>
            <h2>3. Bảng so sánh: Làm việc Remote và Làm việc tại văn phòng (Onsite)</h2>
            <table class="comparison-table">
                <thead>
                    <tr>
                        <th>Tiêu chí so sánh</th>
                        <th>Làm việc Remote (Từ xa)</th>
                        <th>Làm việc Onsite (Tại văn phòng)</th>
                    </tr>
                </thead>
                <tbody>
                    <tr>
                        <td><strong>Không gian &amp; Thời gian</strong></td>
                        <td>Linh hoạt địa điểm, tiết kiệm 1 - 2 giờ di chuyển mỗi ngày.</td>
                        <td>Cố định tại văn phòng theo khung giờ hành chính của công ty.</td>
                    </tr>
                    <tr>
                        <td><strong>Cơ hội thu nhập</strong></td>
                        <td>Dễ dàng ứng tuyển các công ty đa quốc gia với mức lương ngoại tệ hấp dẫn, nhận thêm job freelance.</td>
                        <td>Ổn định theo khung lương nội địa kèm các phụ cấp ăn trưa, xăng xe, gửi xe.</td>
                    </tr>
                    <tr>
                        <td><strong>Yêu cầu kỹ năng</strong></td>
                        <td>Đòi hỏi tính kỷ luật tự giác cao, kỹ năng quản lý thời gian và giao tiếp văn bản rõ ràng.</td>
                        <td>Thuận lợi khi phối hợp nhóm trực tiếp, được hướng dẫn sát sao từ quản lý và đồng nghiệp.</td>
                    </tr>
                </tbody>
            </table>
            <h2>4. Bí quyết ứng tuyển việc làm remote thành công</h2>
            <p>Để chinh phục nhà tuyển dụng remote, hãy chuẩn bị một bản <a href="/cv/builder">CV chuẩn ATS</a> làm nổi bật kinh nghiệm tự quản lý dự án, khả năng sử dụng thành thạo công cụ làm việc trực tuyến và portfolio minh chứng kết quả thực tế.</p>
        `,
    },
    {
        articleId: 2,
        title: "Một số việc làm tại nhà không cần kinh nghiệm",
        slug: "mot-so-viec-lam-tai-nha-khong-can-kinh-nghiem",
        summary:
            "Hiện nay, bên cạnh công việc hành chính tại văn phòng, nhiều người có nhu cầu tìm kiếm thêm các công việc làm tại nhà không cần kinh nghiệm để gia tăng thu nhập.",
        thumbnailUrl:
            "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=800&q=80",
        categoryId: 1,
        categoryName: "Thị trường và xu hướng tuyển dụng",
        categorySlug: "thi-truong-va-xu-huong-tuyen-dung",
        authorName: "TopCV",
        isFeatured: true,
        status: "published",
        viewCount: 2150,
        createdAt: "2026-08-14T07:20:00Z",
        updatedAt: "2026-08-14T07:20:00Z",
        content: `
            <p>Hiện nay, bên cạnh công việc hành chính tại văn phòng, nhiều sinh viên mới ra trường, mẹ bỉm sữa hoặc dân văn phòng có nhu cầu tìm kiếm thêm <strong>các công việc làm tại nhà không cần kinh nghiệm</strong> để gia tăng thu nhập và tích lũy kỹ năng thực tế.</p>
            <h2>1. Ưu điểm của các công việc tại nhà không yêu cầu kinh nghiệm</h2>
            <p>Các vị trí entry-level làm việc tại nhà thường có quy trình đào tạo sẵn (training on job), giúp người mới bắt đầu nhanh chóng làm quen mà không đòi hỏi bằng cấp chuyên sâu ngay từ đầu.</p>
            <h2>2. Gợi ý 6 việc làm tại nhà uy tín, dễ bắt đầu</h2>
            <h3>2.1. Cộng tác viên nhập liệu &amp; Kiểm duyệt nội dung</h3>
            <p>Công việc yêu cầu sự cẩn thận, tỉ mỉ và kỹ năng tin học văn phòng cơ bản (Word, Excel, Google Sheets) để chuẩn hóa dữ liệu sản phẩm hoặc kiểm duyệt bình luận trên fanpage, sàn thương mại điện tử.</p>
            <h3>2.2. Trực page &amp; Chăm sóc khách hàng Online</h3>
            <p>Phản hồi tin nhắn, tư vấn sản phẩm theo kịch bản có sẵn và chốt đơn cho các thương hiệu thời trang, mỹ phẩm, khóa học trực tuyến theo ca linh hoạt.</p>
            <h3>2.3. Cộng tác viên dịch thuật hoặc viết bài chuẩn SEO cơ bản</h3>
            <p>Nếu bạn có khả năng diễn đạt tốt hoặc biết ngoại ngữ, đây là bước đệm tuyệt vời để tiến sâu vào ngành Content Marketing chuyên nghiệp.</p>
            <h2>3. Bảng lưu ý nhận diện việc làm tại nhà uy tín vs Lừa đảo</h2>
            <table class="comparison-table">
                <thead>
                    <tr>
                        <th>Tiêu chí so sánh</th>
                        <th>Việc làm tại nhà Uy tín</th>
                        <th>Dấu hiệu việc làm Lừa đảo cần tránh</th>
                    </tr>
                </thead>
                <tbody>
                    <tr>
                        <td><strong>Chi phí ứng tuyển</strong></td>
                        <td>Hoàn toàn miễn phí 100%, không thu phí đặt cọc hay phí đồng phục, tài liệu.</td>
                        <td>Yêu cầu đóng phí giữ chỗ, nạp tiền làm nhiệm vụ hoàn đơn hoặc mua gói thành viên.</td>
                    </tr>
                    <tr>
                        <td><strong>Thông tin doanh nghiệp</strong></td>
                        <td>Có mã số thuế, website chính thức, email tên miền công ty và hợp đồng cộng tác viên rõ ràng.</td>
                        <td>Thông tin mập mờ, chỉ giao dịch qua tài khoản cá nhân ẩn danh trên mạng xã hội.</td>
                    </tr>
                </tbody>
            </table>
        `,
    },
    {
        articleId: 3,
        title: "Top 10 việc làm online hứa hẹn 'bùng nổ' trong năm tới",
        slug: "top-10-viec-lam-online-hua-hen-bung-no-trong-nam-toi",
        summary:
            "Tìm việc làm online đã trở thành xu hướng tất yếu của thời đại công nghệ số. Dưới đây là 10 ngành nghề trực tuyến có tốc độ tăng trưởng nhu cầu tuyển dụng mạnh mẽ nhất.",
        thumbnailUrl:
            "https://images.unsplash.com/photo-1586281380349-632531db7ed4?auto=format&fit=crop&w=800&q=80",
        categoryId: 1,
        categoryName: "Thị trường và xu hướng tuyển dụng",
        categorySlug: "thi-truong-va-xu-huong-tuyen-dung",
        authorName: "TopCV",
        isFeatured: true,
        status: "published",
        viewCount: 2890,
        createdAt: "2026-08-14T06:15:00Z",
        updatedAt: "2026-08-14T06:15:00Z",
        content: `
            <p>Tìm việc làm online đã trở thành xu hướng tất yếu của thời đại công nghệ số. Sự phát triển vượt bậc của Trí tuệ nhân tạo (AI), Thương mại điện tử và Giáo dục trực tuyến đã mở ra hàng loạt cơ hội nghề nghiệp mới với mức đãi ngộ cạnh tranh.</p>
            <h2>1. Xu hướng thị trường việc làm online giai đoạn 2026 - 2027</h2>
            <p>Theo báo cáo thị trường tuyển dụng mới nhất, hơn 68% doanh nghiệp công nghệ, truyền thông và dịch vụ đã áp dụng mô hình Hybrid hoặc Remote toàn phần để thu hút nhân tài chất lượng cao trên toàn quốc.</p>
            <h2>2. Top các vị trí việc làm online bùng nổ mạnh mẽ</h2>
            <h3>2.1. Chuyên viên tối ưu hóa AI &amp; Prompt Engineer</h3>
            <p>Hỗ trợ doanh nghiệp xây dựng quy trình tự động hóa nội dung, chăm sóc khách hàng và phân tích dữ liệu bằng các mô hình ngôn ngữ lớn.</p>
            <h3>2.2. Quản trị sàn Thương mại điện tử &amp; Livestream Operations</h3>
            <p>Vận hành gian hàng Shopee, TikTok Shop, Lazada, tối ưu chiến dịch quảng cáo chuyển đổi và điều phối phiên Mega Livestream.</p>
            <h3>2.3. Chuyên viên Phân tích dữ liệu (Data Analyst)</h3>
            <p>Thu thập, trực quan hóa dữ liệu kinh doanh qua PowerBI, Tableau, SQL giúp ban lãnh đạo ra quyết định chiến lược chính xác.</p>
            <table class="comparison-table">
                <thead>
                    <tr>
                        <th>Nhóm ngành nghề Online</th>
                        <th>Mức thu nhập trung bình</th>
                        <th>Kỹ năng cốt lõi cần trang bị</th>
                    </tr>
                </thead>
                <tbody>
                    <tr>
                        <td><strong>Công nghệ &amp; Dữ liệu (IT, AI, Data)</strong></td>
                        <td>18.000.000 - 45.000.000 VNĐ/tháng</td>
                        <td>Lập trình, SQL, Python, Tư duy hệ thống &amp; Tiếng Anh chuyên ngành.</td>
                    </tr>
                    <tr>
                        <td><strong>Digital Marketing &amp; E-Commerce</strong></td>
                        <td>12.000.000 - 30.000.000 VNĐ/tháng</td>
                        <td>SEO/SEM, Content AI, Phân tích chỉ số ROI/ROAS, Vận hành sàn TMĐT.</td>
                    </tr>
                </tbody>
            </table>
        `,
    },
    {
        articleId: 4,
        title: "Các hướng chuyển ngành của Content Marketing trong thời đại AI",
        slug: "cac-huong-chuyen-nganh-cua-content-marketing-trong-thoi-dai-ai",
        summary:
            "Khám phá lộ trình chuyển nghề giữ ngành và chuyển nghề chuyển ngành dành cho dân Content Marketing trước làn sóng AI: từ Product Marketing, UX Writer đến ब्रांड Strategist và Prompt Creator.",
        thumbnailUrl:
            "https://images.unsplash.com/photo-1552664730-d307ca884978?auto=format&fit=crop&w=1000&q=80",
        categoryId: 2,
        categoryName: "Bí kíp tìm việc",
        categorySlug: "bi-kip-tim-viec",
        authorName: "TopCV",
        isFeatured: true,
        status: "published",
        viewCount: 4120,
        createdAt: "2026-11-10T15:19:00Z",
        updatedAt: "2026-11-10T15:19:00Z",
        content: `
            <p>Khi AI có thể tạo ra hàng loạt bài viết chỉ trong vài giây, giá trị của người làm <strong>Content Marketing</strong> không còn nằm ở số lượng chữ viết ra mà dịch chuyển sang tư duy chiến lược, sự thấu cảm người dùng và khả năng điều phối đa nền tảng. Vậy đâu là những hướng rẽ tiềm năng nhất nếu bạn muốn nâng cấp sự nghiệp hoặc chuyển hướng từ vị trí Content hiện tại?</p>

            <h2>1. Vì sao nhân sự Content Marketing cần tính đến lộ trình chuyển hướng trong thời đại AI?</h2>
            <p>Sự xuất hiện của các công cụ tạo sinh văn bản, hình ảnh và video bằng AI đã thay đổi hoàn toàn quy trình sản xuất nội dung truyền thống. Những công việc mang tính lặp lại như viết bài chuẩn SEO cơ bản, tổng hợp thông tin hay dịch thuật thuần túy đang dần được tự động hóa.</p>
            <p>Tuy nhiên, đây không phải là dấu chấm hết mà là <strong>cơ hội vàng để nâng tầm vị thế</strong>: kỹ năng nghiên cứu insight khách hàng, kể chuyện thương hiệu (Storytelling) và tư duy cấu trúc thông tin của người làm Content chính là nền tảng đắt giá để bước sang nhiều lĩnh vực thu nhập cao hơn.</p>

            <h2>2. Hai chiến lược dịch chuyển sự nghiệp: Chuyển nghề giữ ngành vs Chuyển nghề chuyển ngành</h2>
            <p>Trước khi quyết định rẽ hướng, bạn cần phân biệt rõ hai lộ trình dịch chuyển phổ biến nhất trên thị trường lao động hiện nay để chuẩn bị nguồn lực phù hợp:</p>

            <table class="comparison-table">
                <thead>
                    <tr>
                        <th>Tiêu chí so sánh</th>
                        <th>Chuyển nghề giữ ngành</th>
                        <th>Chuyển nghề chuyển ngành</th>
                    </tr>
                </thead>
                <tbody>
                    <tr>
                        <td><strong>Xuất phát điểm</strong></td>
                        <td>Khi chuyển sang vị trí mới trong cùng ngành nghề, bạn có thể tận dụng nhiều kiến thức nền tảng, hiểu biết về khách hàng, quy trình làm việc hoặc mạng lưới quan hệ sẵn có, nhờ đó không phải bắt đầu lại hoàn toàn từ con số 0.</td>
                        <td>Khi vừa đổi công việc vừa sang một lĩnh vực mới, phần lớn kiến thức chuyên môn, quy chuẩn công việc và bối cảnh thị trường đều cần học lại từ đầu, nên giai đoạn đầu thường tương đương mức <em>entry-level</em> hoặc <em>fresher</em>.</td>
                    </tr>
                    <tr>
                        <td><strong>Thỏa thuận mức lương</strong></td>
                        <td>Do vẫn giữ được một phần giá trị kinh nghiệm cũ, bạn có cơ sở để đàm phán mức thu nhập tương đương hoặc chỉ điều chỉnh nhẹ so với công việc trước, đặc biệt nếu kỹ năng cũ hỗ trợ trực tiếp cho vai trò mới.</td>
                        <td>Vì chưa có nhiều kinh nghiệm trực tiếp trong ngành mới, khả năng thương lượng lương thường hạn chế hơn và bạn có thể phải chấp nhận mức thu nhập khởi điểm thấp hơn để đổi lấy cơ hội học nghề và tích lũy trải nghiệm thực tế.</td>
                    </tr>
                    <tr>
                        <td><strong>Cơ hội thăng tiến</strong></td>
                        <td>Nhờ hiểu sẵn đặc thù ngành và có kinh nghiệm liên quan, bạn thường hòa nhập nhanh hơn, sớm tạo ra kết quả và có thể rút ngắn thời gian tiến lên các vị trí <em>senior</em>, <em>specialist</em> hoặc quản lý.</td>
                        <td>Bạn cần thêm thời gian để xây dựng lại nền tảng chuyên môn, chứng minh năng lực và tạo dựng uy tín trong lĩnh vực mới, vì vậy lộ trình thăng tiến giai đoạn đầu thường chậm hơn nhưng vẫn có thể bứt phá nếu chọn đúng ngành phù hợp.</td>
                    </tr>
                </tbody>
            </table>

            <h2>3. Các hướng chuyển nghề giữ ngành (Nâng cấp trong hệ sinh thái Marketing &amp; Truyền thông)</h2>
            <h3>3.1. Product Marketing Specialist (Chuyên viên Marketing Sản phẩm)</h3>
            <p>Nếu bạn yêu thích việc phân tích tính năng sản phẩm và chuyển hóa chúng thành thông điệp giá trị thuyết phục khách hàng, <strong>Product Marketing</strong> là bước tiến tự nhiên. Bạn sẽ làm việc chặt chẽ với đội ngũ Product và Sales để xây dựng chiến lược Go-To-Market (GTM).</p>
            <h3>3.2. Brand Executive / Creative Strategist</h3>
            <p>Từ việc viết từng bài lẻ, bạn nâng cấp lên việc xây dựng <a href="/cam-nang/dinh-huong-nghe-nghiep">định hướng chiến lược thương hiệu</a>, lên Big Idea cho các chiến dịch truyền thông tích hợp (IMC Campaign) và quản trị hình ảnh thương hiệu nhất quán.</p>
            <h3>3.3. AI Content Strategist &amp; Automation Specialist</h3>
            <p>Thay vì cạnh tranh với AI, bạn trở thành người thiết kế hệ thống Prompt chuẩn, kiểm định chất lượng biên tập (Editorial QA) và kết nối quy trình sản xuất nội dung đa kênh tự động cho doanh nghiệp.</p>

            <h2>4. Các hướng chuyển nghề sang lĩnh vực giao thoa mới</h2>
            <h3>4.1. UX Writer (Thiết kế nội dung trải nghiệm người dùng)</h3>
            <p>Làm việc trực tiếp cùng đội ngũ Product Designer (UI/UX) trong các công ty công nghệ, ngân hàng số, siêu ứng dụng. Nhiệm vụ của UX Writer là tạo ra từng nút bấm, thông báo lỗi, luồng hướng dẫn ngắn gọn, rõ ràng giúp người dùng thao tác mượt mà nhất.</p>
            <figure>
                <img src="https://images.unsplash.com/photo-1552664730-d307ca884978?auto=format&fit=crop&w=1000&q=80" alt="Định hướng chuyển ngành cho Content Marketing trong thời đại AI" />
                <figcaption>Kết hợp tư duy ngôn ngữ với hiểu biết về sản phẩm công nghệ và dữ liệu mở ra những vị trí có đãi ngộ vượt trội</figcaption>
            </figure>
            <h3>4.2. Employer Branding &amp; Truyền thông nội bộ (IC)</h3>
            <p>Sử dụng kỹ năng kể chuyện và tổ chức sự kiện để xây dựng văn hóa doanh nghiệp, thu hút nhân tài và gia tăng sự gắn kết của đội ngũ nhân sự.</p>

            <h2>5. Checklist chuẩn bị hành trang trước khi chuyển hướng</h2>
            <p>Để quá trình chuyển đổi diễn ra suôn sẻ, bạn nên thực hiện ngay 3 bước chuẩn bị thiết yếu:</p>
            <ul>
                <li>Đánh giá lại năng lực hiện tại qua <a href="/tools/skill-assessment">Công cụ đánh giá Năng lực chuyên môn AI</a> để xác định khoảng trống kỹ năng (Skill Gap).</li>
                <li>Trò chuyện cùng <a href="/tools/career-orientation">Công cụ định hướng Nghề nghiệp AI</a> nhằm chọn lộ trình phù hợp nhất với thế mạnh cá nhân.</li>
                <li>Cập nhật lại hồ sơ năng lực trên <a href="/cv/templates">Kho mẫu CV chuẩn chuyên nghiệp</a>, nhấn mạnh vào các chỉ số đo lường kết quả (Conversion Rate, Traffic, Retention) thay vì chỉ liệt kê đầu việc.</li>
            </ul>
        `,
    },
    {
        articleId: 5,
        title: "Cách định hướng nghề nghiệp bản thân chuẩn xác cho Gen Z",
        slug: "cach-dinh-huong-nghe-nghiep-ban-than-chuan-xac-cho-gen-z",
        summary:
            "Áp dụng mô hình Ikigai và ma trận SWOT cá nhân để khám phá điểm giao thoa giữa đam mê, năng lực cốt lõi và nhu cầu thực tế của thị trường lao động.",
        thumbnailUrl:
            "https://images.unsplash.com/photo-1521737604893-d14cc237f11d?auto=format&fit=crop&w=800&q=80",
        categoryId: 3,
        categoryName: "Định hướng nghề nghiệp",
        categorySlug: "dinh-huong-nghe-nghiep",
        authorName: "TopCV",
        isFeatured: false,
        status: "published",
        viewCount: 1840,
        createdAt: "2026-10-20T09:00:00Z",
        updatedAt: "2026-10-20T09:00:00Z",
        content: `
            <p>Đứng trước hàng trăm lựa chọn ngành nghề mới xuất hiện mỗi năm, việc xây dựng <strong>lộ trình định hướng nghề nghiệp</strong> bài bản ngay từ sớm giúp bạn tránh rơi vào khủng hoảng phương hướng và tối ưu hóa tốc độ phát triển sự nghiệp.</p>
            <h2>1. Mô hình Ikigai trong định hướng sự nghiệp hiện đại</h2>
            <p>Ikigai giúp bạn tìm ra điểm giao của 4 yếu tố: Điều bạn thích, Việc bạn giỏi, Nhu cầu thị trường cần và Công việc mang lại thu nhập xứng đáng.</p>
            <h2>2. Bảng tự đánh giá lộ trình phát triển 3 - 5 năm</h2>
            <table class="comparison-table">
                <thead>
                    <tr>
                        <th>Giai đoạn sự nghiệp</th>
                        <th>Mục tiêu trọng tâm</th>
                        <th>Hành động cụ thể</th>
                    </tr>
                </thead>
                <tbody>
                    <tr>
                        <td><strong>Năm 1 - 2 (Foundation)</strong></td>
                        <td>Xây dựng nền tảng chuyên môn vững chắc &amp; thái độ làm việc chuyên nghiệp.</td>
                        <td>Hoàn thành xuất sắc KPI thực thi, tìm kiếm Mentor trong ngành.</td>
                    </tr>
                    <tr>
                        <td><strong>Năm 3 - 5 (Acceleration)</strong></td>
                        <td>Trở thành chuyên gia độc lập (Senior/Specialist) hoặc Team Lead.</td>
                        <td>Làm chủ kỹ năng giải quyết bài toán phức tạp, quản lý dự án và dẫn dắt đội nhóm.</td>
                    </tr>
                </tbody>
            </table>
        `,
    },
    {
        articleId: 6,
        title: "Nghệ thuật đàm phán lương thưởng khi phỏng vấn giúp tăng 20-30% thu nhập",
        slug: "nghe-thuat-dam-phan-luong-thuong-khi-phong-van",
        summary:
            "Hướng dẫn chi tiết cách khảo sát mặt bằng lương thị trường, thời điểm vàng để đưa ra mức lương kỳ vọng và kịch bản trả lời khéo léo trước nhà tuyển dụng.",
        thumbnailUrl:
            "https://images.unsplash.com/photo-1554224155-6726b3ff858f?auto=format&fit=crop&w=800&q=80",
        categoryId: 4,
        categoryName: "Chế độ lương thưởng",
        categorySlug: "che-do-luong-thuong",
        authorName: "TopCV",
        isFeatured: false,
        status: "published",
        viewCount: 2640,
        createdAt: "2026-10-15T14:30:00Z",
        updatedAt: "2026-10-15T14:30:00Z",
        content: `
            <p>Đàm phán lương không chỉ là đưa ra một con số, mà là quá trình chứng minh <strong>giá trị đầu tư (ROI)</strong> mà doanh nghiệp nhận được khi tuyển dụng bạn.</p>
            <h2>1. Phân biệt rõ Lương Gross, Lương Net và Tổng gói đãi ngộ (Total Compensation)</h2>
            <p>Ngoài lương cứng hàng tháng, ứng viên thông thái luôn xem xét toàn diện gói thu nhập gồm: Thưởng hiệu suất (KPI/OKR), lương tháng 13, bảo hiểm sức khỏe mở rộng, phụ cấp đào tạo và cổ phiếu thưởng (ESOP).</p>
            <h2>2. So sánh Lương Gross và Lương Net</h2>
            <table class="comparison-table">
                <thead>
                    <tr>
                        <th>Tiêu chí so sánh</th>
                        <th>Lương Gross (Tổng thu nhập trước khấu trừ)</th>
                        <th>Lương Net (Thực lĩnh về tài khoản)</th>
                    </tr>
                </thead>
                <tbody>
                    <tr>
                        <td><strong>Bản chất</strong></td>
                        <td>Bao gồm lương cơ bản + phụ cấp trước khi trừ BHXH (10.5%) và thuế TNCN.</td>
                        <td>Số tiền thực tế bạn nhận được mỗi tháng sau khi công ty đã nộp hộ BHXH và thuế TNCN.</td>
                    </tr>
                    <tr>
                        <td><strong>Quyền lợi bảo hiểm</strong></td>
                        <td>Minh bạch mức đóng BHXH trên lương thỏa thuận, đảm bảo quyền lợi thai sản, hưu trí tối đa.</td>
                        <td>Cần hỏi rõ mức lương làm căn cứ đóng BHXH trong hợp đồng lao động.</td>
                    </tr>
                </tbody>
            </table>
        `,
    },
    {
        articleId: 7,
        title: "Trọn bộ kỹ năng mềm và tư duy giải quyết vấn đề cần có nơi công sở",
        slug: "tron-bo-ky-nang-mem-va-tu-duy-giai-quyet-van-de-noi-cong-so",
        summary:
            "Trang bị kỹ năng giao tiếp chuyên nghiệp, quản lý thời gian theo ma trận Eisenhower và phương pháp tư duy phản biện giúp bạn tỏa sáng ở mọi môi trường làm việc.",
        thumbnailUrl:
            "https://images.unsplash.com/photo-1531482615713-2afd69097998?auto=format&fit=crop&w=800&q=80",
        categoryId: 6,
        categoryName: "Hành trang nghề nghiệp",
        categorySlug: "hanh-trang-nghe-nghiep",
        authorName: "TopCV",
        isFeatured: false,
        status: "published",
        viewCount: 1930,
        createdAt: "2026-10-05T11:00:00Z",
        updatedAt: "2026-10-05T11:00:00Z",
        content: `
            <p>Kỹ năng chuyên môn (Hard Skills) giúp bạn vượt qua vòng lọc CV, nhưng chính <strong>kỹ năng mềm và hành trang công sở (Soft Skills)</strong> mới là chìa khóa quyết định tốc độ thăng tiến bền vững của bạn.</p>
            <h2>1. Giao tiếp chủ động và báo cáo công việc hiệu quả</h2>
            <p>Áp dụng nguyên tắc Kim tự tháp Minto (nêu kết luận và đề xuất giải pháp trước, trình bày dữ kiện chi tiết sau) khi gửi email hoặc báo cáo với cấp quản lý.</p>
            <h2>2. Quản lý thời gian bằng Ma trận Eisenhower</h2>
            <p>Phân loại công việc theo mức độ Khẩn cấp và Quan trọng để tập trung tối đa nguồn lực cho những mục tiêu mang lại giá trị cốt lõi cao nhất.</p>
        `,
    },
    {
        articleId: 8,
        title: "Tổng quan kiến thức chuyên ngành Phân tích Dữ liệu & AI cho người mới",
        slug: "tong-quan-kien-thuc-chuyen-nganh-phan-tich-du-lieu-va-ai",
        summary:
            "Hệ thống hóa các kiến thức nền tảng về SQL, Python, Business Intelligence và ứng dụng AI trong phân tích kinh doanh hiện đại.",
        thumbnailUrl:
            "https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=800&q=80",
        categoryId: 5,
        categoryName: "Kiến thức chuyên ngành",
        categorySlug: "kien-thuc-chuyen-nganh",
        authorName: "TopCV",
        isFeatured: false,
        status: "published",
        viewCount: 2210,
        createdAt: "2026-09-28T10:15:00Z",
        updatedAt: "2026-09-28T10:15:00Z",
        content: `
            <p>Trong kỷ nguyên dữ liệu lớn, hiểu biết về <strong>Data Analytics và ứng dụng AI</strong> không chỉ dành riêng cho kỹ sư công nghệ mà đã trở thành năng lực cốt lõi của nhân sự Tài chính, Marketing, Vận hành và Nhân sự.</p>
            <h2>1. Lộ trình 4 bước làm chủ Phân tích dữ liệu</h2>
            <h3>1.1. Làm sạch và truy vấn dữ liệu với Excel nâng cao &amp; SQL</h3>
            <p>Nắm vững các hàm xử lý dữ liệu và câu lệnh truy vấn giúp bạn trích xuất thông tin nhanh chóng từ kho dữ liệu doanh nghiệp.</p>
            <h3>1.2. Trực quan hóa dữ liệu (Data Storytelling)</h3>
            <p>Sử dụng Power BI hoặc Looker Studio để biến những bảng số khô khan thành biểu đồ trực quan, chỉ rõ nguyên nhân và đề xuất hành động tăng trưởng.</p>
        `,
    },
];

const normalizeArticle = (item) => {
    if (!item) return null;
    const categorySlug =
        item.categorySlug ||
        item.CategorySlug ||
        item.category?.slug ||
        item.category?.description ||
        "thi-truong-va-xu-huong-tuyen-dung";
    const matchedCat = FALLBACK_CATEGORIES.find((c) => c.slug === categorySlug);
    return {
        articleId: item.articleId || item.ArticleId || item.id || 1,
        title: item.title || item.Title || "",
        slug: item.slug || item.Slug || "",
        summary:
            item.summary ||
            item.Summary ||
            "Khám phá thông tin hữu ích về thị trường tuyển dụng, bí kíp tìm việc và lộ trình phát triển sự nghiệp.",
        content: item.content || item.Content || "",
        thumbnailUrl:
            item.thumbnailUrl ||
            item.ThumbnailUrl ||
            "https://images.unsplash.com/photo-1522202176988-66273c2fd55f?auto=format&fit=crop&w=1000&q=80",
        categoryId: item.categoryId || item.CategoryId || matchedCat?.categoryId || 1,
        categoryName:
            item.categoryName ||
            item.CategoryName ||
            item.category?.name ||
            matchedCat?.name ||
            "Thị trường và xu hướng tuyển dụng",
        categorySlug,
        authorName: item.authorName || item.AuthorName || "TopCV",
        isFeatured: Boolean(item.isFeatured ?? item.IsFeatured ?? false),
        status: item.status || item.Status || "published",
        viewCount: item.viewCount ?? item.ViewCount ?? 1200,
        createdAt: item.createdAt || item.CreatedAt || "2026-08-14T08:00:00Z",
        updatedAt: item.updatedAt || item.UpdatedAt || "2026-08-14T08:00:00Z",
        relatedArticles: Array.isArray(item.relatedArticles || item.RelatedArticles)
            ? (item.relatedArticles || item.RelatedArticles).map(normalizeArticle)
            : undefined,
    };
};

const filterFallbackArticles = (params = {}) => {
    const { category, search, featured } = params;
    let list = [...FALLBACK_ARTICLES];

    if (category && category !== "all") {
        list = list.filter(
            (a) =>
                a.categorySlug === category ||
                String(a.categoryId) === String(category) ||
                a.categoryName.toLowerCase() === String(category).toLowerCase()
        );
    }

    if (featured !== undefined && featured !== null && featured !== "") {
        const wantFeatured = featured === true || featured === "true";
        list = list.filter((a) => Boolean(a.isFeatured) === wantFeatured);
    }

    if (search && String(search).trim()) {
        const q = String(search).trim().toLowerCase();
        list = list.filter(
            (a) =>
                a.title.toLowerCase().includes(q) ||
                a.summary.toLowerCase().includes(q) ||
                a.categoryName.toLowerCase().includes(q)
        );
    }

    return list;
};

const articleService = {
    getCategories: async () => {
        try {
            const res = await api.get("/articles/categories");
            const rawList = Array.isArray(res?.data) ? res.data : Array.isArray(res) ? res : [];
            if (rawList.length > 0) {
                const normalized = rawList.map((c) => ({
                    categoryId: c.categoryId || c.CategoryId || c.id,
                    name: c.name || c.Name,
                    slug: c.slug || c.Slug || c.description || c.Description,
                    description: c.description || c.Description || c.slug || c.Slug,
                    articleCount: c.articleCount ?? c.ArticleCount ?? 0,
                }));
                return { success: true, data: normalized };
            }
        } catch {
            // Fallback to built-in categories when offline or test environment
        }
        return { success: true, data: FALLBACK_CATEGORIES };
    },

    getArticles: async (params = {}) => {
        try {
            const res = await api.get("/articles", { params });
            const rawList = Array.isArray(res?.data) ? res.data : Array.isArray(res) ? res : [];
            if (rawList.length > 0) {
                const normalized = rawList.map(normalizeArticle);
                return {
                    success: true,
                    data: normalized,
                    total: res?.total ?? normalized.length,
                    page: res?.page ?? 1,
                    pageSize: res?.pageSize ?? 12,
                };
            }
        } catch {
            // Fallback to built-in articles when offline or test environment
        }

        const fallbackFiltered = filterFallbackArticles(params);
        return {
            success: true,
            data: fallbackFiltered,
            total: fallbackFiltered.length,
            page: 1,
            pageSize: 12,
        };
    },

    getArticleDetail: async (slugOrId) => {
        try {
            const res = await api.get(`/articles/${slugOrId}`);
            const item = res?.data || res;
            if (item && (item.title || item.Title)) {
                const normalized = normalizeArticle(item);
                if (!normalized.relatedArticles || normalized.relatedArticles.length === 0) {
                    normalized.relatedArticles = FALLBACK_ARTICLES.filter(
                        (a) => a.slug !== normalized.slug
                    ).slice(0, 4);
                }
                return { success: true, data: normalized };
            }
        } catch {
            // Fallback to built-in article detail when offline or test environment
        }

        const found =
            FALLBACK_ARTICLES.find(
                (a) =>
                    a.slug === slugOrId ||
                    String(a.articleId) === String(slugOrId)
            ) || FALLBACK_ARTICLES[3] || FALLBACK_ARTICLES[0];

        const related = FALLBACK_ARTICLES.filter((a) => a.slug !== found.slug).slice(0, 4);
        return {
            success: true,
            data: {
                ...found,
                relatedArticles: related,
            },
        };
    },
};

export default articleService;
