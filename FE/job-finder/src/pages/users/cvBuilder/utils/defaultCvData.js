/**
 * Default CV Data Model & LocalStorage Persistence Utilities
 * Làm giàu dữ liệu mẫu chuẩn hóa 100% theo các mẫu thực tế từ TopCV và Canva.
 */

export const TEMPLATE_DEFAULT_PRESET = {
    standard: "business_development",
    "entry-level": "audit_intern",
    elegant: "restaurant_manager",
    "creative-designer": "graphic_designer",
    "minimal-expert": "software_expert",
    "friendly-modern": "friendly_sales",
    modern: "digital_marketing",
    harvard: "software_engineer",
    ats: "software_engineer",
};

export const DEFAULT_SECTION_TITLES = {
    personal: "THÔNG TIN CÁ NHÂN",
    summary: "MỤC TIÊU NGHỀ NGHIỆP",
    education: "HỌC VẤN",
    experience: "KINH NGHIỆM LÀM VIỆC",
    activities: "HOẠT ĐỘNG",
    certifications: "CHỨNG CHỈ",
    awards: "DANH HIỆU VÀ GIẢI THƯỞNG",
    skills: "KỸ NĂNG",
    projects: "DỰ ÁN TIÊU BIỂU",
    interests: "SỞ THÍCH CÁ NHÂN",
    references: "NGƯỜI THAM CHIẾU",
    expertise: "LĨNH VỰC CHUYÊN MÔN",
};

export const SAMPLE_PROFILES = {
    business_development: {
        personal: {
            fullName: "Lê Quang Dũng",
            title: "Business Development Executive",
            dob: "06/12/1998",
            gender: "Nam",
            phone: "0123456789",
            email: "emailcuaban@mail.vn",
            website: "linkedin.com/in/profile",
            linkedin: "https://linkedin.com/in/lequangdung",
            address: "Quận Hoàng Mai, Hà Nội",
            avatar: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=400&auto=format&fit=crop&q=80",
            customFields: [],
        },
        summary:
            "Với hơn 4 năm kinh nghiệm công tác ở vị trí Nhân viên phát triển kinh doanh tại các doanh nghiệp lớn trong và ngoài nước, tôi có khả năng xây dựng, phát triển chiến lược kinh doanh và mở rộng mạng lưới khách hàng tiềm năng. Trong năm 2024, tôi đã đóng góp vào việc tăng trưởng 15% doanh thu của Công ty TNHH ABC khi hoàn thành 120% KPI trong 4 tháng liên tiếp. Mục tiêu của tôi trong 2 năm tới là trở thành Trưởng nhóm Phát triển kinh doanh, dẫn dắt đội ngũ hoàn thành các mục tiêu chiến lược của Quý công ty.",
        education: [
            {
                id: "edu-1",
                school: "Trường Đại học Ngoại Thương",
                degree: "Cử nhân",
                field: "Quản trị Kinh doanh",
                startDate: "2016",
                endDate: "2020",
                grade: "Xuất sắc - GPA: 3.7/4.0",
                courses: "Quản trị bán hàng, Chiến lược kinh doanh, Đàm phán thương mại, Phân tích dữ liệu kinh doanh.",
                honors: "Đạt học bổng Xuất sắc 3 năm liên tiếp.\nGiải Nhì cuộc thi Business Case Competition 2022.",
                description: "Tốt nghiệp loại Xuất sắc với chuyên ngành Quản trị Kinh doanh quốc tế.",
            },
        ],
        experience: [
            {
                id: "exp-1",
                company: "Công ty TNHH ABC",
                role: "Business Development Executive",
                startDate: "03/2022",
                endDate: "02/2025",
                current: false,
                bullets: [
                    "Thu thập, phân tích thông tin về thị trường và phát triển chiến lược kinh doanh, đóng góp vào việc tăng trưởng 10% thị phần sau 2 năm.",
                    "Mở rộng cơ sở dữ liệu khách hàng và phát triển mạng lưới khách hàng doanh nghiệp, góp phần tăng 15% doanh thu của công ty trong năm 2024.",
                    "Duy trì và quản lý quan hệ đối tác chiến lược với 15 doanh nghiệp lớn trong lĩnh vực công nghệ.",
                    "Quản lý pipeline bán hàng, cải thiện hiệu suất làm việc nhóm bằng cách ứng dụng phần mềm CRM, giúp rút ngắn chu kỳ bán hàng từ 60 ngày xuống còn 50 ngày.",
                    "Chủ động tìm kiếm các cơ hội bán hàng thông qua các hội nghị, hội thảo, triển lãm, mạng xã hội, các kênh affiliate, v.v..",
                ],
                description:
                    "• Thu thập, phân tích thông tin về thị trường và phát triển chiến lược kinh doanh, đóng góp vào việc tăng trưởng 10% thị phần sau 2 năm.\n• Mở rộng cơ sở dữ liệu khách hàng và phát triển mạng lưới khách hàng doanh nghiệp, góp phần tăng 15% doanh thu của công ty trong năm 2024.\n• Duy trì và quản lý quan hệ đối tác chiến lược với 15 doanh nghiệp lớn trong lĩnh vực công nghệ.\n• Quản lý pipeline bán hàng, cải thiện hiệu suất làm việc nhóm bằng cách ứng dụng phần mềm CRM, giúp rút ngắn chu kỳ bán hàng từ 60 ngày xuống còn 50 ngày.\n• Chủ động tìm kiếm các cơ hội bán hàng thông qua các hội nghị, hội thảo, triển lãm, mạng xã hội, các kênh affiliate, v.v..",
                achievements: "• Top 3 Nhân viên xuất sắc của bộ phận Kinh doanh năm 2024\n• Hoàn thành 120% KPI trong 4 tháng liên tiếp",
            },
            {
                id: "exp-2",
                company: "Công ty Cổ phần XYZ",
                role: "Nhân viên kinh doanh",
                startDate: "06/2020",
                endDate: "02/2022",
                current: false,
                bullets: [
                    "Tìm kiếm, tiếp cận 80 khách hàng tiềm năng mỗi tháng thông qua việc gọi điện và gửi email giới thiệu sản phẩm.",
                    "Đề xuất, triển khai các chiến lược kinh doanh và báo cáo định kỳ về doanh số bán hàng.",
                    "Đàm phán, thương lượng và ký kết hơn 20 hợp đồng trị giá lớn trong năm 2021.",
                    "Chăm sóc khách hàng sau bán và hỗ trợ khách hàng trong quá trình sử dụng sản phẩm, giúp giữ chân 80% khách hàng sau 12 tháng hợp tác.",
                ],
                description:
                    "• Tìm kiếm, tiếp cận 80 khách hàng tiềm năng mỗi tháng thông qua việc gọi điện và gửi email giới thiệu sản phẩm.\n• Đề xuất, triển khai các chiến lược kinh doanh và báo cáo định kỳ về doanh số bán hàng.\n• Đàm phán, thương lượng và ký kết hơn 20 hợp đồng trong năm 2021.\n• Chăm sóc khách hàng sau bán và hỗ trợ khách hàng trong quá trình sử dụng sản phẩm, giúp giữ chân 80% khách hàng sau 12 tháng hợp tác.",
                achievements: "Đạt top doanh thu 80.000.000 VNĐ trong tháng 11/2021.",
            },
        ],
        skills: [
            { id: "sk-1", name: "Kỹ năng xây dựng & thực hiện chiến lược kinh doanh", level: "9/10", category: "Kỹ năng cứng" },
            { id: "sk-2", name: "Kỹ năng nghiên cứu, phân tích thị trường & đối thủ", level: "8/10", category: "Kỹ năng cứng" },
            { id: "sk-3", name: "Kỹ năng xây dựng & quản lý mối quan hệ với đối tác", level: "9/10", category: "Kỹ năng cứng" },
            { id: "sk-4", name: "Kỹ năng sử dụng phần mềm CRM (HubSpot, Salesforce)", level: "8/10", category: "Kỹ năng cứng" },
            { id: "sk-5", name: "Kỹ năng giao tiếp, đàm phán thương mại trong kinh doanh", level: "9/10", category: "Kỹ năng mềm" },
            { id: "sk-6", name: "Kỹ năng giải quyết vấn đề và xử lý tình huống linh hoạt", level: "8/10", category: "Kỹ năng mềm" },
            { id: "sk-7", name: "Tư duy phản biện và định hướng số liệu (Data-driven)", level: "8/10", category: "Kỹ năng mềm" },
            { id: "sk-8", name: "Tiếng Anh giao tiếp thương mại (TOEIC 865)", level: "8/10", category: "Ngoại ngữ" },
        ],
        certifications: [
            {
                id: "cert-1",
                name: "Chứng chỉ Sales Enablement - (HubSpot)",
                issuer: "HubSpot Academy",
                date: "2024",
                link: "",
            },
            {
                id: "cert-2",
                name: "Chứng chỉ Salesforce Essentials (Udemy)",
                issuer: "Udemy Professional",
                date: "2023",
                link: "",
            },
        ],
        awards: [
            {
                id: "award-1",
                title: "Top 3 Nhân viên xuất sắc của bộ phận Kinh doanh",
                issuer: "Công ty TNHH ABC",
                date: "2024",
                description: "Vượt 120% chỉ tiêu KPI doanh số cá nhân trong 4 tháng liên tiếp.",
            },
            {
                id: "award-2",
                title: "Top doanh thu bán hàng xuất sắc tháng 11/2021",
                issuer: "Công ty CP XYZ",
                date: "2021",
                description: "Đạt doanh số kỷ lục 80.000.000 VNĐ.",
            },
        ],
        activities: [
            {
                id: "act-1",
                organization: "CLB Nhà Doanh nghiệp Tương lai - ĐH Ngoại Thương",
                role: "Thành viên Ban Đối ngoại",
                startDate: "08/2016",
                endDate: "08/2018",
                description:
                    "• Lập kế hoạch hợp tác và duy trì mối quan hệ với 100+ doanh nghiệp tiềm năng nhằm quảng bá, nâng cao hình ảnh của CLB.\n• Đàm phán, xây dựng quan hệ hợp tác chiến lược với 80+ doanh nghiệp để củng cố chuyên môn và tạo nguồn tài trợ 80 triệu VNĐ.",
            },
        ],
        projects: [
            {
                id: "proj-1",
                name: "Chiến dịch Mở rộng Mạng lưới Phân phối B2B Toàn quốc",
                role: "Chủ trì mảng đối tác doanh nghiệp",
                link: "",
                startDate: "04/2023",
                endDate: "12/2023",
                description: "Phát triển mạng lưới 40 nhà bán lẻ công nghệ tại miền Bắc và miền Trung, đóng góp 2.4 tỷ VNĐ doanh thu năm 2023.",
                technologies: "HubSpot CRM, Power BI, Excel Advanced",
            },
        ],
        interests: [
            { id: "int-1", name: "Đọc sách quản trị & chiến lược" },
            { id: "int-2", name: "Chạy bộ Half-Marathon" },
            { id: "int-3", name: "Cầu lông & Bơi lội" },
        ],
        references: [
            {
                id: "ref-1",
                name: "Nguyễn Văn Hùng",
                company: "Công ty TNHH ABC",
                role: "Giám đốc Kinh doanh",
                email: "hung.nguyen@abc.vn",
                phone: "0912 345 678",
            },
        ],
        customSections: [],
    },

    // Khớp 100% Ảnh 2 giữa: Nguyễn Minh Trang - Audit Intern
    audit_intern: {
        personal: {
            fullName: "Nguyễn Minh Trang",
            title: "Audit Intern",
            dob: "06/12/2003",
            gender: "Nữ",
            phone: "(024) 6680 5588",
            email: "hotro@topcv.vn",
            website: "linkedin.com/MinhTrang612",
            linkedin: "https://linkedin.com/in/MinhTrang612",
            address: "Thanh Xuân, Hà Nội",
            avatar: "https://images.unsplash.com/photo-1517841905240-472988babdf9?w=400&auto=format&fit=crop&q=80",
            customFields: [],
        },
        summary:
            "Là một sinh viên năm cuối trường Đại học Ngoại thương, tự tin với khả năng nghiên cứu, phân tích và tổng hợp thông tin; khả năng giao tiếp và truyền cảm hứng, luôn đề cao kỷ luật và trách nhiệm trong công việc.\nMục tiêu dài hạn:\n• Xây dựng sự nghiệp trong lĩnh vực Kiểm toán và Tài chính, trong môi trường làm việc chuyên nghiệp.\nMục tiêu ngắn hạn:\n• Đạt 8.0 IELTS; Tốt nghiệp Đại học Ngoại thương bằng Xuất sắc.\n• Thành công gia nhập một công ty có môi trường làm việc chuyên nghiệp trong lĩnh vực Kiểm toán.",
        education: [
            {
                id: "edu-1",
                school: "Đại học Ngoại thương Hà Nội",
                degree: "Cử nhân",
                field: "Ngân hàng và Tài chính quốc tế",
                startDate: "2021",
                endDate: "2025",
                grade: "Xuất sắc (GPA 3.6 trên các môn đã hoàn thành)",
                courses: "Lý thuyết Kiểm toán 8.6; Nguyên lý Kế toán 8.8; Kế toán quản trị 8.9.",
                honors: "Thành tích: Top 5 sinh viên xuất sắc nhất khoa năm 2022.",
                description: "",
            },
        ],
        activities: [
            {
                id: "act-1",
                organization: "CLB Nguồn nhân lực - Đại học Ngoại thương",
                role: "Thành viên Ban Sự kiện",
                startDate: "2022",
                endDate: "2025",
                description:
                    "• Tham gia tổ chức chuỗi sự kiện Career Path và Meet-up nằm trong chuỗi sự kiện thuộc \"Business & Economic Career Festival\" lần thứ 10.\n• Leader tổ chức các sự kiện Seminar với đối tác P&G và PepsiCo.",
            },
            {
                id: "act-2",
                organization: "CLB Mùa hè xanh",
                role: "Tình nguyện viên",
                startDate: "2024",
                endDate: "2024",
                description: "• Tổ chức sự kiện hiến máu thu hút sự tham gia của 5.000 người.",
            },
        ],
        experience: [
            {
                id: "exp-1",
                company: "Phố trà cà phê",
                role: "Nhân viên Bán hàng part-time",
                startDate: "2024",
                endDate: "Nay",
                current: true,
                description: "• Thu ngân và hướng dẫn khách hàng.",
                achievements: "",
            },
        ],
        skills: [
            { id: "sk-1", name: "Xây dựng kế hoạch và dự trù tài trợ cho sự kiện", level: "8/10", category: "Kỹ năng cứng" },
            { id: "sk-2", name: "Cắt ghép, chỉnh sửa video cơ bản", level: "8/10", category: "Kỹ năng cứng" },
            { id: "sk-3", name: "Thành thạo kỹ năng xử lý tình huống", level: "9/10", category: "Kỹ năng mềm" },
            { id: "sk-4", name: "Thành thạo kỹ năng làm việc nhóm", level: "9/10", category: "Kỹ năng mềm" },
        ],
        certifications: [
            { id: "cert-1", name: "Chứng chỉ Kế toán - Kiểm toán quốc tế ICAEW CFAB", issuer: "ICAEW", date: "2024", link: "" },
        ],
        awards: [
            { id: "award-1", title: "Top 5 sinh viên xuất sắc nhất Khoa Tài chính - Ngân hàng", issuer: "ĐH Ngoại thương", date: "2023", description: "" },
        ],
        projects: [],
        interests: [{ id: "int-1", name: "Hoạt động thiện nguyện & đọc sách kinh tế" }],
        references: [],
        customSections: [],
    },

    // Khớp 100% Ảnh 2 phải: Nguyễn Quỳnh Như - Quản lý nhà hàng (Mẫu Thanh lịch)
    restaurant_manager: {
        personal: {
            fullName: "Nguyễn Quỳnh Như",
            title: "Quản lý nhà hàng",
            dob: "15/05/1995",
            gender: "Nữ",
            phone: "(024) 6680 5588",
            email: "hotro@topcv.vn",
            website: "linkedin.com/in/quynhnhu",
            linkedin: "",
            address: "Cầu Giấy, Hà Nội",
            avatar: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=400&auto=format&fit=crop&q=80",
            customFields: [],
        },
        summary:
            "Quản lý cửa hàng với hơn 05 năm kinh nghiệm trong lĩnh vực Nhà hàng - Khách sạn. Có kinh nghiệm quản lý đội nhóm gồm 20 nhân viên cấp dưới. Tính tổ chức và kỷ luật cao, không ngừng đổi mới để cải thiện sản phẩm và dịch vụ đi kèm. Luôn đặt trải nghiệm của khách hàng lên trên cùng và nỗ lực đưa tên tuổi thương hiệu tiếp cận được tệp người dùng rộng hơn.",
        education: [
            {
                id: "edu-1",
                school: "Đại học TopCV",
                degree: "Cử nhân",
                field: "Ngành Quản trị Nhà hàng Khách sạn",
                startDate: "2013",
                endDate: "2017",
                grade: "Giỏi",
                courses: "",
                honors: "Top 05 sinh viên xuất sắc năm 2017",
                description: "",
            },
        ],
        certifications: [
            { id: "cert-1", name: "Chứng chỉ Nghiệp vụ quản lý Nhà hàng", issuer: "Hiệp hội Nhà hàng VN", date: "2022", link: "" },
            { id: "cert-2", name: "IELTS 6.0", issuer: "British Council", date: "2021", link: "" },
        ],
        experience: [
            {
                id: "exp-1",
                company: "MW Hotel & Residence TopCV",
                role: "Quản lý nhà hàng",
                startDate: "01/2022",
                endDate: "Hiện tại",
                current: true,
                description:
                    "• Theo dõi và kiểm soát số lượng, chất lượng đồ dùng, công cụ, nguyên vật liệu nấu ăn tại nhà hàng của khách sạn.\n• Làm việc trực tiếp với bếp ăn để xử lý các vấn đề liên quan tới số lượng và chất lượng bữa ăn hàng ngày của khách hàng.\n• Chịu trách nhiệm về vấn đề vệ sinh an toàn thực phẩm tại nhà hàng.\n• Giải quyết các khiếu nại của khách hàng về chất lượng đồ ăn, điều kiện nhà hàng và thái độ phục vụ.\n• Quản lý đội ngũ nhân viên, bao gồm điều phối công việc và điều chỉnh lịch làm việc phù hợp với tình hình thực tế.\n• Tham gia tuyển dụng, tiếp nhận và đào tạo nhân viên mới.\n• Quản lý ngân sách, chi phí và doanh thu hàng tháng.\n• Phối hợp với team Marketing thực hiện các chiến dịch ưu đãi định kỳ.",
                achievements: "",
            },
            {
                id: "exp-2",
                company: "SVT Coffee & Tea TopCV",
                role: "Quản lý cửa hàng",
                startDate: "02/2020",
                endDate: "12/2021",
                current: false,
                description:
                    "• Chịu trách nhiệm về tình hình doanh thu của cửa hàng và báo cáo kết quả kinh doanh cho Giám sát khu vực.\n• Lên kế hoạch làm việc hàng tuần cho toàn bộ nhân viên của cửa hàng.\n• Quản lý số lượng và chất lượng nguyên liệu đầu vào.\n• Quản lý số lượng và chất lượng của máy móc, dụng cụ của cửa hàng.\n• Tuyển dụng và đào tạo nhân viên mới.\n• Đề xuất và triển khai các hoạt động khuyến mãi, chương trình ưu đãi nhằm thu hút khách hàng và tăng doanh thu tại cửa hàng.",
                achievements: "",
            },
        ],
        skills: [
            { id: "sk-1", name: "Quản lý vận hành Nhà hàng - Khách sạn", level: "9/10", category: "Kỹ năng cứng" },
            { id: "sk-2", name: "Kiểm soát chi phí & vệ sinh an toàn thực phẩm", level: "9/10", category: "Kỹ năng cứng" },
            { id: "sk-3", name: "Đào tạo & điều phối đội ngũ 20+ nhân sự", level: "9/10", category: "Kỹ năng mềm" },
            { id: "sk-4", name: "Xử lý khiếu nại & Chăm sóc trải nghiệm khách hàng", level: "9/10", category: "Kỹ năng mềm" },
        ],
        activities: [],
        awards: [],
        projects: [],
        interests: [],
        references: [],
        customSections: [],
    },

    // Khớp 100% Ảnh 3: HOÀNG Quỳnh - Chuyên viên Thiết kế Đồ hoạ (Mẫu Sáng tạo Nghệ thuật)
    graphic_designer: {
        personal: {
            fullName: "Hoàng Quỳnh",
            firstName: "Quỳnh",
            lastName: "HOÀNG",
            title: "CHUYÊN VIÊN THIẾT KẾ ĐỒ HOẠ",
            dob: "18/08/2002",
            gender: "Nữ",
            phone: "0903414848",
            email: "hello@reallygreatsite.com",
            website: "www.reallygreatsite.com",
            linkedin: "behance.net/hoangquynh",
            address: "14 ngõ 23 đường Hồng Bàng, quận 3, thành phố Hồ Chí Minh",
            avatar: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=500&auto=format&fit=crop&q=80",
            customFields: [],
        },
        summary:
            "Tôi là nhà Thiết kế Đồ họa chuyên nghiệp trong ngành, có khả năng kết hợp hình ảnh, chữ in nghệ thuật và ảnh động trong cùng một thiết kế.",
        education: [
            {
                id: "edu-1",
                school: "ĐH Mỹ thuật Công nghiệp",
                degree: "Cử nhân",
                field: "Nghệ thuật đa phương tiện",
                startDate: "2024",
                endDate: "2028",
                grade: "",
                courses: "",
                honors: "",
                description: "",
            },
            {
                id: "edu-2",
                school: "ĐH Mỹ thuật Công nghiệp",
                degree: "Chứng nhận",
                field: "Khóa học Vẽ minh họa",
                startDate: "2028",
                endDate: "2029",
                grade: "",
                courses: "",
                honors: "",
                description: "",
            },
        ],
        experience: [
            {
                id: "exp-1",
                company: "Công ty Thiết kế ABC",
                role: "Thực tập Thiết kế đồ họa",
                startDate: "2028",
                endDate: "2028",
                current: false,
                description:
                    "• Được giao nhiệm vụ thiết kế đồ họa cho các ấn phẩm ngoại tuyến.\n• Chỉnh sửa ảnh cho khách hàng, tạp chí và các bài đăng mạng xã hội\n• Sắp xếp các tập tin",
                achievements: "",
            },
            {
                id: "exp-2",
                company: "Công ty Thiết kế ABC",
                role: "Nhân viên Thiết kế đồ họa",
                startDate: "2029",
                endDate: "Nay",
                current: true,
                description:
                    "• Hợp tác sát sao với nhóm tiếp thị để tạo ra ý tưởng chủ đề cho khách hàng.\n• Tạo ý tưởng chủ đề cho nhiều công ty khác.",
                achievements: "",
            },
        ],
        skills: [
            { id: "sk-1", name: "Thiết kế đồ họa", level: "9/10", category: "Kỹ năng cứng" },
            { id: "sk-2", name: "Vẽ minh họa", level: "9/10", category: "Kỹ năng cứng" },
            { id: "sk-3", name: "Chụp ảnh", level: "8/10", category: "Kỹ năng cứng" },
            { id: "sk-4", name: "Đồ họa chuyển động", level: "8/10", category: "Kỹ năng cứng" },
            { id: "sk-5", name: "Quay phim", level: "8/10", category: "Kỹ năng cứng" },
            { id: "sk-6", name: "Tạo bố cục", level: "9/10", category: "Kỹ năng cứng" },
        ],
        certifications: [],
        awards: [],
        activities: [],
        projects: [],
        interests: [],
        references: [],
        customSections: [],
    },

    // Khớp 100% Ảnh 4: PHẠM MỸ LINH - Chuyên gia Phần mềm (Mẫu Chuyên gia Tối giản)
    software_expert: {
        personal: {
            fullName: "PHẠM MỸ LINH",
            title: "Chuyên gia Phần mềm",
            dob: "12/10/1998",
            gender: "Nữ",
            phone: "+84 123 456 789",
            email: "xinchao@trangwebhay.vn",
            website: "www.trangwebhay.vn",
            linkedin: "www.trangwebhay.vn",
            address: "123 Đường ABC, Thành phố DEF",
            avatar: "https://images.unsplash.com/photo-1580489944761-15a19d654956?w=400&auto=format&fit=crop&q=80",
            customFields: [],
        },
        summary:
            "Tôi là kỹ sư phần mềm với hơn 5 năm kinh nghiệm làm việc trong ngành công nghệ, cung cấp chuyên môn có giá trị cho các công ty khởi nghiệp.",
        expertise:
            "Tôi đã làm việc với nhiều loại dự án khác nhau và thành thạo nhiều ngôn ngữ lập trình cũng như viết mã, cùng với kiểm thử và gỡ lỗi phần mềm.",
        education: [
            {
                id: "edu-1",
                school: "Đại học Trí Đức",
                degree: "Thạc sĩ Kỹ sư phần mềm",
                field: "Khóa 2030",
                startDate: "2028",
                endDate: "2030",
                grade: "Tốt nghiệp loại xuất sắc",
                courses: "Trợ giảng Sau đại học về Lập trình Nâng cao",
                honors: "Đã làm Giám sát sinh viên chính tại Văn phòng Hỗ trợ Kỹ thuật của Đại học Trí Đức",
                description:
                    "• Tốt nghiệp loại xuất sắc\n• Trợ giảng Sau đại học về Lập trình Nâng cao\n• Đã làm Giám sát sinh viên chính tại Văn phòng Hỗ trợ Kỹ thuật của Đại học Trí Đức",
            },
        ],
        experience: [
            {
                id: "exp-1",
                company: "Công ty VietMind",
                role: "Kỹ sư phần mềm cao cấp",
                startDate: "Tháng 5 năm 2033",
                endDate: "Hiện tại",
                current: true,
                description:
                    "• Quản lý một nhóm gồm 20 kỹ sư, đảm bảo việc cung cấp dự án thành công\n• Giám sát tài liệu kỹ thuật và các giải pháp có khả năng mở rộng hệ thống",
                achievements: "",
            },
            {
                id: "exp-2",
                company: "Tập đoàn V-Bits",
                role: "Kỹ sư Phần mềm",
                startDate: "Tháng 5 năm 2030",
                endDate: "Tháng 3 năm 2033",
                current: false,
                description:
                    "• Thiết kế và triển khai các tính năng mới dựa trên phản hồi của người dùng, tăng mức độ tương tác của người dùng lên 20%\n• Triển khai kiểm thử tự động, giảm thời gian ngừng hoạt động của hệ thống xuống 30%",
                achievements: "",
            },
        ],
        skills: [
            { id: "sk-1", name: "Kiến trúc Phần mềm & Hệ thống phân tán", level: "9/10", category: "Kỹ năng cứng" },
            { id: "sk-2", name: "Fullstack Development (React, Node.js, Python)", level: "9/10", category: "Kỹ năng cứng" },
            { id: "sk-3", name: "Kiểm thử tự động & Tối ưu CI/CD", level: "8/10", category: "Kỹ năng cứng" },
            { id: "sk-4", name: "Quản lý đội ngũ kỹ thuật Agile/Scrum", level: "9/10", category: "Kỹ năng mềm" },
        ],
        certifications: [],
        awards: [],
        activities: [],
        projects: [],
        interests: [],
        references: [],
        customSections: [],
    },

    // Khớp 100% Ảnh 5: Xin chào! Nguyễn Hoàng Quỳnh (Mẫu Hiện đại Thân thiện)
    friendly_sales: {
        personal: {
            fullName: "Nguyễn Hoàng Quỳnh",
            greeting: "Xin chào!",
            title: "Chuyên viên kinh doanh",
            dob: "22/06/1999",
            gender: "Nữ",
            phone: "0903414848",
            email: "hello@reallygreatsite.com",
            website: "www.reallygreatsite.com",
            linkedin: "",
            address: "14 ngõ 23 đường Hồng Bàng, quận 3, thành phố Hồ Chí Minh",
            avatar: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=500&auto=format&fit=crop&q=80",
            customFields: [],
        },
        summary:
            "Tôi là Nguyễn Hoàng Quỳnh, một Chuyên viên kinh doanh với tư duy chiến lược và kỹ năng đàm phán xuất sắc. Có kinh nghiệm dày dặn trong việc mở rộng thị trường và quản lý danh mục khách hàng trọng điểm.",
        experience: [
            {
                id: "exp-1",
                company: "CÔNG TY NAM VIỆT",
                role: "CHUYÊN VIÊN KINH DOANH",
                startDate: "2028",
                endDate: "2031",
                current: false,
                description:
                    "• Trực tiếp quản lý và chăm sóc danh mục 20 khách hàng VIP, đảm bảo tỷ lệ tái ký hợp đồng đạt mức 95%.\n• Nghiên cứu thị trường và đề xuất các gói sản phẩm phù hợp, giúp tăng tỷ lệ chốt đơn hàng thêm 20%.\n• Giải quyết các khiếu nại và thắc mắc, duy trì chỉ số hài lòng khách hàng trên 90%.",
                achievements: "",
            },
            {
                id: "exp-2",
                company: "CÔNG TY KHANG AN",
                role: "TRƯỞNG NHÓM KINH DOANH",
                startDate: "2031",
                endDate: "Hiện tại",
                current: true,
                description:
                    "• Phát triển và mở rộng mạng lưới phân phối với hơn 50 đại lý tại khu vực MIỀN NAM.\n• Thúc đẩy tăng trưởng doanh thu vùng lên mức 150% so với cùng kỳ năm trước thông qua các chiến lược tiếp cận khách hàng mới.\n• Đào tạo và dẫn dắt đội ngũ 10 nhân viên kinh doanh hoàn thành 110% chỉ tiêu năm.",
                achievements: "",
            },
        ],
        education: [
            {
                id: "edu-1",
                school: "ĐẠI HỌC TRÍ ĐỨC",
                degree: "Cử nhân",
                field: "Chuyên ngành Quản trị Kinh doanh",
                startDate: "2026",
                endDate: "2028",
                grade: "",
                courses: "",
                honors: "",
                description: "",
            },
            {
                id: "edu-2",
                school: "ĐẠI HỌC TRÍ ĐỨC",
                degree: "Thạc sĩ",
                field: "Thạc sĩ Quản trị Kinh doanh",
                startDate: "2028",
                endDate: "2029",
                grade: "",
                courses: "",
                honors: "",
                description: "",
            },
        ],
        skills: [
            { id: "sk-1", name: "Thương lượng và đàm phán", level: "8/10", category: "Kỹ năng cứng" },
            { id: "sk-2", name: "Phân tích dữ liệu kinh doanh", level: "9/10", category: "Kỹ năng cứng" },
            { id: "sk-3", name: "Tìm hiểu thị trường", level: "7/10", category: "Kỹ năng cứng" },
            { id: "sk-4", name: "Quan hệ khách hàng", level: "8/10", category: "Kỹ năng mềm" },
        ],
        certifications: [],
        awards: [],
        activities: [],
        projects: [],
        interests: [],
        references: [],
        customSections: [],
    },

    software_engineer: {
        personal: {
            fullName: "Nguyễn Thành Nam",
            title: "Senior Fullstack Developer",
            dob: "15/09/1997",
            gender: "Nam",
            phone: "0988 123 456",
            email: "nam.nguyen.dev@gmail.com",
            website: "namnguyen.dev",
            linkedin: "https://linkedin.com/in/namnguyendev",
            github: "https://github.com/namnguyen",
            address: "Quận Cầu Giấy, Hà Nội",
            avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&auto=format&fit=crop&q=80",
            customFields: [],
        },
        summary:
            "Kỹ sư phần mềm Fullstack với hơn 4 năm kinh nghiệm thiết kế và phát triển hệ thống web quy mô lớn phục vụ hơn 500.000 người dùng hoạt động hàng tháng. Thành thạo hệ sinh thái React, TypeScript, Node.js, Next.js và kiến trúc Microservices / Cloud AWS. Có tư duy tối ưu hiệu năng vượt trội, chuẩn hóa mã nguồn sạch (Clean Code) và áp dụng CI/CD tự động.",
        education: [
            {
                id: "edu-1",
                school: "Đại học Bách Khoa Hà Nội",
                degree: "Kỹ sư",
                field: "Khoa học Máy tính",
                startDate: "2015",
                endDate: "2020",
                grade: "Giỏi - GPA: 3.6/4.0",
                courses: "Cấu trúc dữ liệu & Giải thuật, Hệ thống phân tán, Cơ sở dữ liệu nâng cao, An toàn thông tin.",
                honors: "Giải Nhì Cuộc thi Lập trình Olympic Tin học Sinh viên BK 2018.",
                description: "Tốt nghiệp loại Giỏi chuyên ngành Khoa học Máy tính.",
            },
        ],
        experience: [
            {
                id: "exp-1",
                company: "Tập đoàn Công nghệ FPT",
                role: "Senior Software Engineer",
                startDate: "01/2022",
                endDate: "Nay",
                current: true,
                bullets: [
                    "Chủ trì kiến trúc phân hệ Frontend và Backend cho nền tảng E-commerce đa quốc gia, giảm 40% thời gian phản hồi API (từ 250ms xuống 150ms).",
                    "Thiết kế pipeline CI/CD với Docker và Kubernetes trên AWS ECS, tự động hóa quy trình deploy và giảm 80% downtime khi cập nhật phiên bản.",
                    "Dẫn dắt và cố vấn kỹ thuật (mentor) cho đội ngũ 6 kỹ sư phần mềm trẻ, thực hiện code review nghiêm ngặt theo chuẩn Clean Architecture.",
                ],
                description:
                    "• Chủ trì kiến trúc phân hệ Frontend và Backend cho nền tảng E-commerce đa quốc gia, giảm 40% thời gian phản hồi API.\n• Thiết kế pipeline CI/CD với Docker và Kubernetes trên AWS ECS, tự động hóa quy trình deploy và giảm 80% downtime.\n• Dẫn dắt và cố vấn kỹ thuật cho đội ngũ 6 kỹ sư phần mềm trẻ.",
                achievements: "Nhân viên xuất sắc Khối Công nghệ năm 2023; Tối ưu hóa chi phí hạ tầng AWS giảm 25% ngân sách hàng tháng.",
            },
            {
                id: "exp-2",
                company: "Công ty Cổ phần VNG",
                role: "Frontend Developer",
                startDate: "08/2020",
                endDate: "12/2021",
                current: false,
                bullets: [
                    "Phát triển giao diện ứng dụng quản lý cộng đồng bằng React, TypeScript và Redux Toolkit với hơn 100.000 người dùng hoạt động mỗi ngày.",
                    "Cải thiện điểm Google Lighthouse Performance từ 62 lên 94 bằng kỹ thuật lazy-loading, code splitting và CDN caching.",
                ],
                description:
                    "• Phát triển giao diện ứng dụng quản lý cộng đồng bằng React, TypeScript và Redux Toolkit.\n• Cải thiện điểm Google Lighthouse Performance từ 62 lên 94 bằng kỹ thuật lazy-loading và CDN caching.",
                achievements: "Hoàn thành dự án sớm 3 tuần so với kế hoạch ban đầu.",
            },
        ],
        skills: [
            { id: "sk-1", name: "JavaScript / TypeScript", level: "9/10", category: "Kỹ năng cứng" },
            { id: "sk-2", name: "React.js / Next.js / Redux Toolkit", level: "9/10", category: "Kỹ năng cứng" },
            { id: "sk-3", name: "Node.js / Express / NestJS", level: "8/10", category: "Kỹ năng cứng" },
            { id: "sk-4", name: "PostgreSQL, MySQL, Redis, MongoDB", level: "8/10", category: "Kỹ năng cứng" },
            { id: "sk-5", name: "Docker, Kubernetes, AWS (S3, EC2, ECS)", level: "8/10", category: "Kỹ năng cứng" },
            { id: "sk-6", name: "Thiết kế kiến trúc hệ thống & Microservices", level: "8/10", category: "Kỹ năng cứng" },
            { id: "sk-7", name: "Kỹ năng làm việc nhóm & Agile / Scrum", level: "9/10", category: "Kỹ năng mềm" },
            { id: "sk-8", name: "Tiếng Anh chuyên ngành CNTT (IELTS 7.0)", level: "8/10", category: "Ngoại ngữ" },
        ],
        certifications: [
            {
                id: "cert-1",
                name: "AWS Certified Solutions Architect – Associate (SAA-C03)",
                issuer: "Amazon Web Services",
                date: "2023",
                link: "",
            },
            {
                id: "cert-2",
                name: "Meta Certified Front-End Developer Specialization",
                issuer: "Coursera / Meta",
                date: "2022",
                link: "",
            },
        ],
        awards: [
            {
                id: "award-1",
                title: "Top Kỹ Sư Cống Hiến Công Nghệ Của Năm 2023",
                issuer: "FPT Software",
                date: "2023",
                description: "Giải thưởng vinh danh giải pháp tối ưu hệ thống có tác động lớn nhất.",
            },
        ],
        activities: [
            {
                id: "act-1",
                organization: "Cộng đồng JavaScript Việt Nam (JS Vietnam)",
                role: "Diễn giả kỹ thuật (Technical Speaker)",
                startDate: "2022",
                endDate: "Nay",
                description: "• Chia sẻ kinh nghiệm lập trình React & tối ưu hiệu năng tại các sự kiện cộng đồng công nghệ.",
            },
        ],
        projects: [
            {
                id: "proj-1",
                name: "Hệ Thống Sàn Thương Mại Điện Tử Đa Quốc Gia",
                role: "Tech Lead & Kỹ sư chính",
                link: "https://github.com/namnguyen/ecommerce-platform",
                startDate: "02/2023",
                endDate: "11/2023",
                description: "Nền tảng thanh toán và đặt hàng xử lý hơn 10.000 giao dịch/ngày, tích hợp thanh toán VNPay, Stripe và thông báo thời gian thực.",
                technologies: "Next.js 14, NestJS, PostgreSQL, Redis, RabbitMQ, Docker",
            },
        ],
        interests: [
            { id: "int-1", name: "Nghiên cứu AI & Công nghệ mới" },
            { id: "int-2", name: "Chơi cờ vua" },
            { id: "int-3", name: "Chụp ảnh phong cảnh" },
        ],
        references: [
            {
                id: "ref-1",
                name: "Trần Đức Minh",
                company: "FPT Software",
                role: "Giám đốc Kỹ thuật (CTO)",
                email: "minh.tran@fpt.com",
                phone: "0909 888 777",
            },
        ],
        customSections: [],
    },

    digital_marketing: {
        personal: {
            fullName: "Trần Mai Phương",
            title: "Senior Digital Marketing Specialist",
            dob: "20/04/1999",
            gender: "Nữ",
            phone: "0934 567 890",
            email: "maiphuong.marketing@gmail.com",
            website: "linkedin.com/in/maiphuongmarketing",
            linkedin: "https://linkedin.com/in/maiphuongmarketing",
            address: "Quận 1, TP. Hồ Chí Minh",
            avatar: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=400&auto=format&fit=crop&q=80",
            customFields: [],
        },
        summary:
            "Chuyên viên Digital Marketing với hơn 4 năm kinh nghiệm thực chiến trong lĩnh vực Performance Marketing, Content Strategy và Tối ưu hóa chuyển đổi (CRO). Đã trực tiếp quản lý ngân sách quảng cáo hơn 5 tỷ VNĐ trên các kênh Meta Ads, Google Ads, TikTok Ads với chỉ số ROAS trung bình duy trì ở mức 4.5x. Đam mê xây dựng thương hiệu dựa trên phân tích dữ liệu hành vi người tiêu dùng sâu sắc.",
        education: [
            {
                id: "edu-1",
                school: "Đại học Kinh tế TP. Hồ Chí Minh (UEH)",
                degree: "Cử nhân",
                field: "Marketing & Truyền thông số",
                startDate: "2017",
                endDate: "2021",
                grade: "Xuất sắc - GPA: 3.75/4.0",
                courses: "Hành vi người tiêu dùng, Chiến lược truyền thông số, Phân tích dữ liệu Marketing, Quản trị thương hiệu.",
                honors: "Thủ khoa đầu ra Khoa Marketing niên khóa 2017 - 2021.",
                description: "Tốt nghiệp Thủ khoa chuyên ngành Truyền thông số.",
            },
        ],
        experience: [
            {
                id: "exp-1",
                company: "Công ty Cổ phần Thương mại V-Retail",
                role: "Senior Performance Marketing Specialist",
                startDate: "05/2022",
                endDate: "Nay",
                current: true,
                description:
                    "• Lập kế hoạch và tối ưu hóa các chiến dịch quảng cáo đa kênh (Meta, Google Search/Shopping, TikTok Ads) với ngân sách 600 triệu VNĐ/tháng, đạt ROAS 4.8x.\n• Phát triển chiến lược SEO toàn diện giúp tăng 180% lượt truy cập tự nhiên (Organic Traffic) vào website thương mại điện tử sau 9 tháng.\n• Thiết lập hệ thống tracking chuyển đổi chuyên sâu với Google Analytics 4 (GA4), GTM và Conversion API (CAPI).",
                achievements: "Nhân viên xuất sắc của năm 2023; Giải thưởng Chiến dịch Viral ấn tượng nhất mùa Black Friday 2023.",
            },
        ],
        skills: [
            { id: "sk-1", name: "Performance Ads (Facebook, Google, TikTok Ads)", level: "9/10", category: "Kỹ năng cứng" },
            { id: "sk-2", name: "Tối ưu hóa công cụ tìm kiếm (SEO) & Content Marketing", level: "9/10", category: "Kỹ năng cứng" },
            { id: "sk-3", name: "Google Analytics 4 (GA4), Looker Studio, GTM", level: "8/10", category: "Kỹ năng cứng" },
            { id: "sk-4", name: "Thiết kế đồ họa cơ bản & Video Ads (Canva, CapCut, Photoshop)", level: "8/10", category: "Kỹ năng cứng" },
            { id: "sk-5", name: "Tư duy sáng tạo nội dung & Storytelling", level: "9/10", category: "Kỹ năng mềm" },
            { id: "sk-6", name: "Phân tích số liệu và tối ưu tỷ lệ chuyển đổi (CRO)", level: "8/10", category: "Kỹ năng cứng" },
            { id: "sk-7", name: "Tiếng Anh giao tiếp & viết Copywriting (IELTS 7.5)", level: "8/10", category: "Ngoại ngữ" },
        ],
        certifications: [
            {
                id: "cert-1",
                name: "Google Ads Search & Measurement Certification",
                issuer: "Google Skillshop",
                date: "2024",
                link: "",
            },
            {
                id: "cert-2",
                name: "Meta Certified Media Buying Professional",
                issuer: "Meta Blueprint",
                date: "2023",
                link: "",
            },
        ],
        awards: [
            {
                id: "award-1",
                title: "Chiến Dịch Marketing Xuất Sắc Nhất Năm 2023",
                issuer: "V-Retail Group",
                date: "2023",
                description: "Chiến dịch đem lại hơn 15.000 đơn hàng mới trong tuần lễ mua sắm.",
            },
        ],
        activities: [
            {
                id: "act-1",
                organization: "Hiệp hội Thương mại Điện tử Việt Nam (VECOM)",
                role: "Cộng tác viên nội dung số",
                startDate: "2021",
                endDate: "2023",
                description: "• Hỗ trợ tổ chức Diễn đàn Tiếp thị trực tuyến (VOMF) kết nối hơn 1.000 doanh nghiệp vừa và nhỏ.",
            },
        ],
        projects: [
            {
                id: "proj-1",
                name: "Tái Định Vị Thương Hiệu & Ra Mắt Dòng Sản Phẩm Mới",
                role: "Trưởng nhóm truyền thông số",
                link: "",
                startDate: "08/2023",
                endDate: "12/2023",
                description: "Chiến dịch Viral Đa Kênh đạt 2.5 triệu lượt tiếp cận trên TikTok và Facebook, giúp sản phẩm cháy hàng trong 48 giờ ra mắt.",
                technologies: "Meta Ads, TikTok Ads, Influencer Marketing (KOLs/KOCs), Canva Pro",
            },
        ],
        interests: [
            { id: "int-1", name: "Sáng tạo nội dung TikTok / Vlog" },
            { id: "int-2", name: "Yoga & Thiền định" },
            { id: "int-3", name: "Du lịch trải nghiệm văn hóa" },
        ],
        references: [
            {
                id: "ref-1",
                name: "Hoàng Tuấn Khang",
                company: "V-Retail Group",
                role: "Chief Marketing Officer (CMO)",
                email: "khang.hoang@vretail.vn",
                phone: "0918 222 333",
            },
        ],
        customSections: [],
    },
};

export const getPresetForTemplate = (templateId) => {
    return TEMPLATE_DEFAULT_PRESET[templateId] || "business_development";
};

/**
 * Lấy dữ liệu mẫu mặc định cho riêng 1 mục (Phục vụ nút "Reset tuỳ đoạn")
 */
export const getDefaultSectionData = (sectionKey, presetKey = "business_development") => {
    const profile = SAMPLE_PROFILES[presetKey] || SAMPLE_PROFILES.business_development;
    const val = profile[sectionKey];
    if (val === undefined) {
        if (sectionKey === "expertise") {
            return SAMPLE_PROFILES.software_expert.expertise;
        }
        return [];
    }
    return JSON.parse(JSON.stringify(val));
};

/**
 * Lấy dữ liệu trống khởi tạo cho riêng 1 mục (Phục vụ nút "Xoá trắng đoạn")
 */
export const getBlankSectionData = (sectionKey) => {
    const blank = createBlankCvData();
    if (sectionKey === "expertise") {
        return "Nhập mô tả lĩnh vực chuyên môn cốt lõi của bạn...";
    }
    const val = blank.data[sectionKey];
    if (val !== undefined) {
        return JSON.parse(JSON.stringify(val));
    }
    return [];
};

/**
 * Tạo dữ liệu CV khởi tạo
 * Tự động chọn preset phù hợp với templateId nếu không truyền presetKey
 */
export const createDefaultCvData = (overrides = {}) => {
    const templateId = overrides.settings?.templateId || "standard";
    const presetKey = overrides.presetKey || getPresetForTemplate(templateId);
    const profile = SAMPLE_PROFILES[presetKey] || SAMPLE_PROFILES.business_development;

    return {
        title: overrides.title !== undefined ? overrides.title : "CV " + profile.personal.fullName + " - " + profile.personal.title,
        presetKey,
        updatedAt: overrides.updatedAt || new Date().toISOString(),
        data: {
            personal: {
                customFields: [],
                ...JSON.parse(JSON.stringify(profile.personal)),
                ...overrides.personal,
            },
            summary: overrides.summary !== undefined ? overrides.summary : profile.summary,
            expertise: overrides.expertise !== undefined ? overrides.expertise : (profile.expertise || SAMPLE_PROFILES.software_expert.expertise),
            experience: overrides.experience || JSON.parse(JSON.stringify(profile.experience || [])),
            education: overrides.education || JSON.parse(JSON.stringify(profile.education || [])),
            skills: overrides.skills || JSON.parse(JSON.stringify(profile.skills || [])),
            projects: overrides.projects || JSON.parse(JSON.stringify(profile.projects || [])),
            certifications: overrides.certifications || JSON.parse(JSON.stringify(profile.certifications || [])),
            activities: overrides.activities || JSON.parse(JSON.stringify(profile.activities || [])),
            awards: overrides.awards || JSON.parse(JSON.stringify(profile.awards || [])),
            interests: overrides.interests || JSON.parse(JSON.stringify(profile.interests || [])),
            references: overrides.references || JSON.parse(JSON.stringify(profile.references || [])),
            customSections: overrides.customSections || JSON.parse(JSON.stringify(profile.customSections || [])),
            ...overrides.data,
        },
        settings: {
            templateId,
            themeColor: overrides.settings?.themeColor || "#00b14f",
            fontFamily: overrides.settings?.fontFamily || "Lexend",
            fontSize: overrides.settings?.fontSize || 14,
            lineHeight: overrides.settings?.lineHeight || 1.5,
            cvLanguage: overrides.settings?.cvLanguage || "vi",
            layout: overrides.settings?.layout || "2-column-left",
            sectionTitles: {
                ...DEFAULT_SECTION_TITLES,
                ...(overrides.settings?.sectionTitles || {}),
            },
            visibleSections: {
                summary: true,
                experience: true,
                education: true,
                skills: true,
                projects: (profile.projects && profile.projects.length > 0) || false,
                certifications: (profile.certifications && profile.certifications.length > 0) || false,
                activities: (profile.activities && profile.activities.length > 0) || false,
                awards: (profile.awards && profile.awards.length > 0) || false,
                interests: false,
                references: false,
                ...overrides.settings?.visibleSections,
            },
            sectionOrder: overrides.settings?.sectionOrder || [
                "summary",
                "education",
                "experience",
                "activities",
                "certifications",
                "awards",
                "skills",
                "projects",
                "interests",
                "references",
            ],
            ...overrides.settings,
        },
    };
};

/**
 * Khởi tạo khung CV trắng (Dành cho tùy chọn 'Tạo CV từ đầu' hoặc 'Xoá trắng toàn bộ')
 */
export const createBlankCvData = (overrides = {}) => ({
    title: overrides.title || "CV mới - Chưa đặt tên",
    presetKey: overrides.presetKey || getPresetForTemplate(overrides.settings?.templateId || "standard"),
    updatedAt: new Date().toISOString(),
    data: {
        personal: {
            fullName: "Họ và tên của bạn",
            firstName: "Tên",
            lastName: "HỌ",
            greeting: "Xin chào!",
            title: "Vị trí ứng tuyển mong muốn",
            dob: "01/01/2000",
            gender: "Nam / Nữ",
            phone: "0123 456 789",
            email: "emailcuaban@example.com",
            website: "linkedin.com/in/yourname",
            linkedin: "linkedin.com/in/yourname",
            address: "Quận/Huyện, Tỉnh/Thành phố",
            avatar: "",
            customFields: [],
        },
        summary: "Nhập 3-4 câu giới thiệu ngắn gọn về kinh nghiệm, thế mạnh chuyên môn và mục tiêu nghề nghiệp của bạn...",
        expertise: "Nhập tóm tắt lĩnh vực chuyên môn, công nghệ hoặc nghiệp vụ cốt lõi mà bạn nắm vững...",
        experience: [
            {
                id: `exp-${Date.now()}`,
                company: "Tên công ty / Tổ chức",
                role: "Vị trí công việc đảm nhiệm",
                startDate: "01/2023",
                endDate: "Hiện tại",
                current: true,
                bullets: [
                    "Mô tả công việc chính và kết quả đạt được...",
                ],
                description: "• Mô tả trách nhiệm chính và kết quả định lượng đạt được...\n• Các dự án hoặc quy trình đã triển khai thành công...",
                achievements: "Thành tích nổi bật đạt được trong quá trình làm việc.",
            },
        ],
        education: [
            {
                id: `edu-${Date.now()}`,
                school: "Tên trường Đại học / Cao đẳng",
                degree: "Cử nhân",
                field: "Chuyên ngành đào tạo",
                startDate: "2019",
                endDate: "2023",
                grade: "Khá / Giỏi - GPA: 3.5/4.0",
                courses: "Các môn học chuyên ngành liên quan...",
                honors: "Học bổng hoặc giải thưởng sinh viên...",
                description: "• Tốt nghiệp chuyên ngành...",
            },
        ],
        skills: [
            { id: `sk-${Date.now()}-1`, name: "Kỹ năng chuyên môn 1", level: "9/10", category: "Kỹ năng cứng" },
            { id: `sk-${Date.now()}-2`, name: "Kỹ năng chuyên môn 2", level: "8/10", category: "Kỹ năng cứng" },
            { id: `sk-${Date.now()}-3`, name: "Kỹ năng giao tiếp & làm việc nhóm", level: "9/10", category: "Kỹ năng mềm" },
        ],
        projects: [
            {
                id: `proj-${Date.now()}`,
                name: "Tên dự án tiêu biểu",
                role: "Vai trò trong dự án",
                link: "",
                startDate: "2023",
                endDate: "2024",
                description: "Mô tả mục tiêu dự án, công việc thực hiện và kết quả đạt được...",
                technologies: "Công cụ / Công nghệ sử dụng",
            },
        ],
        certifications: [
            {
                id: `cert-${Date.now()}`,
                name: "Tên chứng chỉ chuyên môn / Ngoại ngữ",
                issuer: "Tổ chức cấp chứng chỉ",
                date: "2024",
                link: "",
            },
        ],
        activities: [
            {
                id: `act-${Date.now()}`,
                organization: "Tên Câu lạc bộ / Tổ chức xã hội",
                role: "Vai trò tham gia",
                startDate: "2021",
                endDate: "2023",
                description: "• Mô tả các sự kiện, hoạt động cộng đồng đã tham gia tổ chức...",
            },
        ],
        awards: [
            {
                id: `award-${Date.now()}`,
                title: "Tên danh hiệu / Giải thưởng",
                issuer: "Đơn vị trao tặng",
                date: "2024",
                description: "",
            },
        ],
        interests: [
            { id: `int-${Date.now()}-1`, name: "Đọc sách chuyên ngành" },
            { id: `int-${Date.now()}-2`, name: "Thể thao & Hoạt động ngoại khóa" },
        ],
        references: [
            {
                id: `ref-${Date.now()}`,
                name: "Họ và tên người tham chiếu",
                company: "Tên công ty / Tổ chức",
                role: "Chức vụ",
                email: "email@company.com",
                phone: "0912 345 678",
            },
        ],
        customSections: [],
    },
    settings: {
        templateId: overrides.settings?.templateId || "standard",
        themeColor: overrides.settings?.themeColor || "#00b14f",
        fontFamily: "Lexend",
        fontSize: 14,
        lineHeight: 1.5,
        cvLanguage: "vi",
        layout: "2-column-left",
        sectionTitles: {
            ...DEFAULT_SECTION_TITLES,
            ...(overrides.settings?.sectionTitles || {}),
        },
        visibleSections: {
            summary: true,
            experience: true,
            education: true,
            skills: true,
            projects: false,
            certifications: false,
            activities: false,
            awards: false,
            interests: false,
            references: false,
            ...overrides.settings?.visibleSections,
        },
        sectionOrder: [
            "summary",
            "education",
            "experience",
            "activities",
            "certifications",
            "awards",
            "skills",
            "projects",
            "interests",
            "references",
        ],
        ...overrides.settings,
    },
});

export const STORAGE_KEY_ACTIVE = "cv_builder_active_draft";
export const STORAGE_KEY_LIBRARY = "cv_builder_library";

export const getSavedLibrary = () => {
    try {
        const raw = localStorage.getItem(STORAGE_KEY_LIBRARY);
        return raw ? JSON.parse(raw) : [];
    } catch {
        return [];
    }
};

export const saveToLibrary = (cvData) => {
    try {
        const library = getSavedLibrary();
        const id = cvData.id || `cv_${Date.now()}`;
        const itemToSave = {
            ...cvData,
            id,
            updatedAt: new Date().toISOString(),
        };
        const existingIdx = library.findIndex((item) => item.id === id);
        if (existingIdx >= 0) {
            library[existingIdx] = itemToSave;
        } else {
            library.unshift(itemToSave);
        }
        localStorage.setItem(STORAGE_KEY_LIBRARY, JSON.stringify(library));
        localStorage.setItem(STORAGE_KEY_ACTIVE, JSON.stringify(itemToSave));
        return itemToSave;
    } catch {
        return cvData;
    }
};
