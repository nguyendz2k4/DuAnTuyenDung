from pathlib import Path
from copy import deepcopy
import json
from docx import Document
from docx.shared import Pt, Cm, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_TABLE_ALIGNMENT, WD_CELL_VERTICAL_ALIGNMENT
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent
SOURCE = Path(r'C:\Users\vtrun\OneDrive\Tài liệu\đồ án tốt nghiệp 2026.docx')
OUTPUT = ROOT / 'Đồ án tốt nghiệp 2026 - đã chỉnh sửa.docx'
doc = Document(SOURCE)
original = list(doc.paragraphs)

def font_run(run, size=14, bold=False):
    run.font.name = 'Times New Roman'
    run.font.size = Pt(size)
    run.font.bold = bold
    run.font.italic = False
    run.font.color.rgb = RGBColor(0, 0, 0)
    run._element.get_or_add_rPr().get_or_add_rFonts().set(qn('w:eastAsia'), 'Times New Roman')

def format_body(p, size=14, indent=True):
    p.style = doc.styles['Normal']
    pf = p.paragraph_format
    pf.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
    pf.first_line_indent = Cm(1) if indent else Cm(0)
    pf.left_indent = pf.right_indent = Cm(0)
    pf.space_before = Pt(0)
    pf.space_after = Pt(6)
    pf.line_spacing = 1.5
    pf.keep_with_next = False
    pf.keep_together = False
    pf.widow_control = True
    pf.page_break_before = False
    for r in p.runs:
        font_run(r, size)

def replace(p, text, heading=None):
    # Preserve paragraph-level bookmarks used by existing cross-references.
    for el in list(p._p):
        if el.tag not in {qn('w:pPr'), qn('w:bookmarkStart'), qn('w:bookmarkEnd')}:
            p._p.remove(el)
    p.add_run(text)
    if heading:
        p.style = doc.styles[f'Heading {heading}']
        pf = p.paragraph_format
        pf.alignment = WD_ALIGN_PARAGRAPH.LEFT
        pf.first_line_indent = Cm(0)
        pf.space_before = Pt(6)
        pf.space_after = Pt(6)
        pf.keep_with_next = True
        pf.keep_together = True
        pf.page_break_before = False
        pf.line_spacing = 1.5
        for r in p.runs:
            font_run(r, 14, True)
    else:
        format_body(p)
    return p

def before(anchor, text, heading=None):
    return replace(anchor.insert_paragraph_before(), text, heading)

sections = [
(None, 'Chương 1 trình bày bài toán xây dựng website đăng tin tuyển dụng và tìm kiếm việc làm, xác định phạm vi phục vụ và các nghiệp vụ cần quản lý. Nội dung tập trung vào mối liên hệ giữa thông tin tuyển dụng, hồ sơ ứng viên, quá trình ứng tuyển và hoạt động vận hành website. Trên cơ sở đó, chương đưa ra các yêu cầu đối với hệ thống và giới thiệu một số ứng dụng liên quan.'),
(2, '1.1. Mô tả tổng quan bài toán'),
(None, 'Bài toán của đề tài là xây dựng một website kết nối nhà tuyển dụng có nhu cầu nhân sự với ứng viên có nhu cầu tìm việc. Nhà tuyển dụng cần công bố thông tin về vị trí tuyển dụng, tiếp nhận hồ sơ và phản hồi kết quả; ứng viên cần tìm kiếm công việc phù hợp, chuẩn bị CV, nộp hồ sơ và theo dõi quá trình ứng tuyển. Các hoạt động này cần được liên kết để thông tin giữa hai bên được cập nhật nhất quán.'),
(None, 'Khi tin tuyển dụng, CV và kết quả xử lý được quản lý riêng lẻ qua email, tài liệu hoặc bảng tính, người phụ trách phải tổng hợp và đối chiếu dữ liệu giữa nhiều nguồn. Cách tổ chức này có thể gây trùng lặp hồ sơ, bỏ sót phản hồi và khó tra cứu tiến trình của từng lần ứng tuyển. Vì vậy, vấn đề đặt ra là tập trung thông tin và xác định rõ trách nhiệm xử lý ở từng bước. Việc lựa chọn ứng viên và ra quyết định tuyển dụng vẫn thuộc trách nhiệm của nhà tuyển dụng.'),
(None, 'Website trong phạm vi đề tài phục vụ bốn tác nhân chính: Ứng viên (JobSeeker), Nhà tuyển dụng (Employer), Nhân viên hỗ trợ (Support) và Quản trị viên (Admin). Ứng viên và nhà tuyển dụng thực hiện các hoạt động tìm việc, đăng tin và ứng tuyển. Nhân viên hỗ trợ tiếp nhận yêu cầu của người dùng, kiểm duyệt nội dung và hỗ trợ vận hành theo quyền được cấp. Quản trị viên quản lý tài khoản, phân quyền và giám sát hoạt động chung của hệ thống.'),
(None, 'Hệ thống cần quản lý thống nhất danh mục ngành nghề, thông tin doanh nghiệp, tin tuyển dụng, hồ sơ ứng viên, đơn ứng tuyển và phản hồi. Mỗi đơn ứng tuyển phải gắn với một ứng viên và một tin tuyển dụng cụ thể để hai bên có thể theo dõi trạng thái xử lý. Các công cụ tạo CV, đánh giá năng lực và định hướng nghề nghiệp có ứng dụng AI được tích hợp để hỗ trợ ứng viên chuẩn bị hồ sơ và tham khảo hướng nghề nghiệp phù hợp.'),
(None, 'Phạm vi của đề tài bao gồm các nghiệp vụ trên website từ công bố nhu cầu tuyển dụng đến tiếp nhận hồ sơ, cập nhật kết quả và hỗ trợ người dùng. Các hoạt động quản lý nhân sự sau tuyển dụng như chấm công, tính lương và quản lý quá trình làm việc tại doanh nghiệp nằm ngoài phạm vi nghiên cứu. Phần tiếp theo mô tả các nghiệp vụ cần được website hỗ trợ và mối liên hệ giữa chúng.'),
(2, '1.2. Tìm hiểu bài toán quản lý tuyển dụng'),
(None, 'Các nghiệp vụ được trình bày theo từng nhóm thông tin và hoạt động xử lý trên website. Trong đó, ngành nghề, tin tuyển dụng, doanh nghiệp và hồ sơ ứng viên là các đối tượng dữ liệu; bốn tác nhân là những người sử dụng và xử lý dữ liệu theo quyền được cấp. Cách phân chia này làm rõ thông tin cần quản lý, người chịu trách nhiệm và kết quả của mỗi nghiệp vụ.'),
(3, '1.2.1. Quản lý danh mục ngành nghề'),
(None, 'Danh mục ngành nghề là dữ liệu dùng chung để phân loại tin tuyển dụng và hỗ trợ ứng viên tìm kiếm việc làm theo chuyên môn. Thông tin cơ bản gồm mã định danh, tên ngành nghề và nội dung mô tả. Tên ngành nghề cần được sử dụng thống nhất để tránh phân tán các tin có cùng lĩnh vực vào nhiều nhóm tương đương.'),
(None, 'Quản trị viên tổ chức và cập nhật danh mục phù hợp với phạm vi hoạt động của website. Nhà tuyển dụng lựa chọn ngành nghề khi tạo tin, còn ứng viên sử dụng danh mục làm tiêu chí lọc việc làm. Việc điều chỉnh danh mục cần bảo đảm các tin tuyển dụng liên quan vẫn được phân loại đúng và có thể tra cứu.'),
(3, '1.2.2. Quản lý thông tin tuyển dụng'),
(None, 'Tin tuyển dụng mô tả nhu cầu nhân sự của một doanh nghiệp. Thông tin cần quản lý gồm tiêu đề vị trí, doanh nghiệp đăng tin, ngành nghề, địa điểm, hình thức làm việc, số lượng cần tuyển, mức lương, mô tả công việc, yêu cầu ứng viên, quyền lợi và hạn nộp hồ sơ.'),
(None, 'Nhà tuyển dụng tạo và cập nhật tin thuộc phạm vi quản lý của mình. Hệ thống kiểm tra các thông tin bắt buộc và điều kiện đăng tin của tài khoản. Quản trị viên và nhân viên hỗ trợ kiểm tra nội dung, xử lý tin vi phạm hoặc khôi phục tin theo quyền được cấp. Trạng thái hiển thị và hạn nộp hồ sơ giúp xác định tin có thể tiếp tục tiếp nhận ứng tuyển hay không.'),
(None, 'Ứng viên tìm kiếm và lọc danh sách tin theo nhu cầu, xem mô tả công việc cùng thông tin doanh nghiệp trước khi quyết định ứng tuyển. Khi nhu cầu tuyển dụng thay đổi hoặc kết thúc, nhà tuyển dụng cần cập nhật tin để thông tin công bố phù hợp với tình trạng tuyển dụng.'),
(3, '1.2.3. Quản lý thông tin nhà tuyển dụng'),
(None, 'Nhà tuyển dụng là người đại diện doanh nghiệp sử dụng website để đăng tin và xử lý hồ sơ ứng tuyển. Hồ sơ nhà tuyển dụng gồm thông tin tài khoản, tên doanh nghiệp, lĩnh vực hoạt động, quy mô, địa chỉ, thông tin liên hệ, website và nội dung giới thiệu. Hồ sơ doanh nghiệp được liên kết với các tin do tài khoản đó đăng tải.'),
(None, 'Sau khi đăng ký, nhà tuyển dụng bổ sung thông tin doanh nghiệp để phục vụ việc xét duyệt tài khoản. Quản trị viên hoặc nhân viên hỗ trợ kiểm tra hồ sơ và phê duyệt hoặc từ chối theo quy trình của hệ thống. Kết quả xét duyệt quyết định khả năng sử dụng các chức năng dành cho nhà tuyển dụng.'),
(None, 'Nhà tuyển dụng chịu trách nhiệm cập nhật thông tin doanh nghiệp và quản lý hoạt động tuyển dụng của mình. Nhân viên hỗ trợ hướng dẫn bổ sung hồ sơ, tiếp nhận phản ánh và xử lý các vấn đề trong phạm vi được phân công; quản trị viên giám sát và xử lý các vấn đề về quyền truy cập, tài khoản và vận hành hệ thống.'),
(3, '1.2.4. Quản lý hồ sơ ứng viên'),
(None, 'Ứng viên là người sử dụng website để tìm kiếm việc làm và gửi hồ sơ đến nhà tuyển dụng. Hồ sơ ứng viên gồm họ tên, thông tin liên hệ, học vấn, kinh nghiệm, kỹ năng và CV. Ứng viên tạo, tải lên hoặc cập nhật hồ sơ của mình để chuẩn bị cho việc ứng tuyển.'),
(None, 'Website hỗ trợ ứng viên tìm kiếm và lưu việc làm quan tâm, lựa chọn CV khi nộp hồ sơ và theo dõi các lần ứng tuyển. Các công cụ đánh giá năng lực, định hướng nghề nghiệp cung cấp thông tin tham khảo giúp ứng viên xem xét hướng phát triển và lựa chọn công việc. Kết quả từ công cụ hỗ trợ không thay thế việc đánh giá của nhà tuyển dụng.'),
(None, 'Hồ sơ ứng viên thể hiện thông tin của người tìm việc, còn đơn ứng tuyển ghi nhận một lần người đó nộp hồ sơ vào một tin tuyển dụng cụ thể. Một ứng viên có thể ứng tuyển nhiều vị trí; mỗi lần ứng tuyển cần được theo dõi riêng để tránh nhầm lẫn về doanh nghiệp tiếp nhận và kết quả xử lý.'),
(3, '1.2.5. Quản lý thông tin ứng tuyển'),
(None, 'Đơn ứng tuyển liên kết ứng viên, tin tuyển dụng và CV được sử dụng khi nộp hồ sơ. Thông tin cần lưu gồm người ứng tuyển, vị trí ứng tuyển, thông tin liên hệ, CV hoặc hồ sơ đính kèm, thư ứng tuyển nếu có, thời điểm nộp và trạng thái xử lý. Đây là cơ sở để nhà tuyển dụng xem hồ sơ và ứng viên theo dõi kết quả.'),
(None, 'Quy trình bắt đầu khi ứng viên đăng nhập, chọn một tin còn tiếp nhận hồ sơ, kiểm tra thông tin cá nhân và gửi CV phù hợp. Hệ thống kiểm tra dữ liệu, ghi nhận đơn ứng tuyển và đưa hồ sơ vào danh sách quản lý của nhà tuyển dụng phụ trách tin đó. Trường hợp dữ liệu chưa hợp lệ, ứng viên được yêu cầu điều chỉnh trước khi hoàn tất việc gửi hồ sơ.'),
(None, 'Nhà tuyển dụng xem CV, đánh giá mức độ phù hợp và cập nhật trạng thái theo tiến độ xử lý, chẳng hạn tiếp nhận, mời phỏng vấn, chấp nhận hoặc từ chối. Mỗi trạng thái gắn với đúng đơn ứng tuyển, không áp dụng chung cho mọi vị trí mà ứng viên đã nộp. Khi kết quả thay đổi, thông tin cần được cập nhật để hai bên theo dõi thống nhất.'),
(3, '1.2.6. Quản lý phản hồi và kết quả tuyển dụng'),
(None, 'Phản hồi tuyển dụng là nội dung nhà tuyển dụng gửi cho ứng viên liên quan đến một đơn ứng tuyển, chẳng hạn yêu cầu bổ sung hồ sơ, trao đổi về vị trí, thông tin phỏng vấn hoặc kết quả xét tuyển. Nội dung phản hồi cần xác định được người gửi, người nhận, thời điểm gửi và đơn ứng tuyển liên quan.'),
(None, 'Nhà tuyển dụng căn cứ kết quả xem xét hồ sơ để phản hồi và cập nhật trạng thái tương ứng. Ứng viên tra cứu nội dung phản hồi, trả lời các yêu cầu cần thiết và tiếp tục theo dõi kết quả. Việc liên kết phản hồi với đơn ứng tuyển giúp tránh nhầm lẫn khi cùng một ứng viên trao đổi với nhiều doanh nghiệp hoặc ứng tuyển nhiều vị trí.'),
(3, '1.2.7. Hỗ trợ người dùng và vận hành website'),
(None, 'Ngoài hoạt động tuyển dụng, website cần tiếp nhận các yêu cầu hỗ trợ về tài khoản, hồ sơ, tin đăng và thao tác sử dụng. Mỗi yêu cầu cần ghi nhận người liên hệ, nội dung trao đổi, thời điểm phát sinh và tình trạng xử lý để nhân viên hỗ trợ theo dõi xuyên suốt quá trình giải quyết.'),
(None, 'Nhân viên hỗ trợ tiếp nhận hội thoại được chuyển đến, trao đổi với người dùng và cập nhật kết quả xử lý. Tác nhân này còn tham gia xét duyệt nhà tuyển dụng, kiểm duyệt tin và quản lý bài viết hướng dẫn theo quyền được cấp. Những trường hợp vượt quá quyền xử lý cần được chuyển cho quản trị viên.'),
(None, 'Quản trị viên quản lý tài khoản, phân quyền, danh mục và các chức năng quản trị chung; đồng thời có thể thực hiện các nghiệp vụ hỗ trợ, kiểm duyệt và theo dõi thống kê vận hành. Quyền quản trị tài khoản và cấu hình hệ thống cần được phân biệt với quyền hỗ trợ người dùng. Hai tác nhân này phục vụ việc vận hành website; quyết định tuyển dụng đối với từng hồ sơ thuộc về nhà tuyển dụng.'),
(3, '1.2.8. Quy trình nghiệp vụ tổng quát'),
(None, 'Các nghiệp vụ trên được liên kết thành quy trình từ chuẩn bị thông tin đến xử lý kết quả. Quy trình chính gồm các bước sau:'),
(None, 'Bước 1. Chuẩn bị tài khoản và dữ liệu: Quản trị viên tổ chức danh mục dùng chung; ứng viên hoàn thiện hồ sơ cá nhân; nhà tuyển dụng bổ sung hồ sơ doanh nghiệp và được xét duyệt theo quy định của hệ thống.'),
(None, 'Bước 2. Công bố nhu cầu tuyển dụng: Nhà tuyển dụng tạo tin với các thông tin cần thiết. Quản trị viên hoặc nhân viên hỗ trợ thực hiện kiểm duyệt, xử lý nội dung theo quyền được cấp để duy trì chất lượng thông tin công bố.'),
(None, 'Bước 3. Tìm việc và ứng tuyển: Ứng viên tìm kiếm vị trí phù hợp, xem thông tin doanh nghiệp và gửi hồ sơ. Hệ thống ghi nhận đơn ứng tuyển, liên kết hồ sơ với tin tuyển dụng và nhà tuyển dụng tiếp nhận.'),
(None, 'Bước 4. Xử lý và phản hồi: Nhà tuyển dụng xem xét hồ sơ, cập nhật trạng thái và trao đổi với ứng viên. Ứng viên theo dõi kết quả của từng lần ứng tuyển và phản hồi khi có yêu cầu.'),
(None, 'Bước 5. Hỗ trợ và theo dõi hoạt động: Nhân viên hỗ trợ giải quyết yêu cầu của người dùng trong suốt quá trình sử dụng. Quản trị viên giám sát tài khoản, dữ liệu và các vấn đề vận hành để duy trì hoạt động của website.'),
]

for level, text in sections:
    before(original[84], text, level)
for p in original[35:84]:
    p._p.getparent().remove(p._p)

# Synchronize the actor definitions where they are explicitly discussed later.
replace(original[103], 'Chương 2 trình bày việc phân tích yêu cầu, xác định bốn tác nhân và mô hình hóa các nghiệp vụ của website đăng tin tuyển dụng và tìm kiếm việc làm. Nội dung làm rõ chức năng, quyền truy cập và quan hệ giữa các thành phần dữ liệu, từ đó làm cơ sở cho việc thiết kế và triển khai hệ thống.')
replace(original[112], 'Hệ thống bao gồm bốn tác nhân chính: Ứng viên (JobSeeker), Nhà tuyển dụng (Employer), Nhân viên hỗ trợ (Support) và Quản trị viên (Admin). Chức năng và trách nhiệm của từng tác nhân được xác định như sau:')
replace(original[113], 'Ứng viên: Đăng ký, đăng nhập và quản lý hồ sơ cá nhân; tạo hoặc tải lên CV; tìm kiếm, lưu việc làm và nộp hồ sơ; theo dõi trạng thái ứng tuyển và phản hồi của nhà tuyển dụng; sử dụng công cụ đánh giá năng lực, định hướng nghề nghiệp và gửi yêu cầu hỗ trợ khi cần.')
replace(original[114], 'Nhà tuyển dụng: Đăng ký và hoàn thiện hồ sơ doanh nghiệp để được xét duyệt; quản lý thông tin công ty và các tin tuyển dụng của mình; tiếp nhận, xem xét hồ sơ ứng tuyển, cập nhật trạng thái, trao đổi và phản hồi kết quả cho ứng viên; liên hệ bộ phận hỗ trợ khi phát sinh vấn đề.')
before(original[115], 'Nhân viên hỗ trợ: Tiếp nhận và phản hồi yêu cầu của người dùng; theo dõi hội thoại, cập nhật tình trạng xử lý; tham gia xét duyệt nhà tuyển dụng, kiểm duyệt tin tuyển dụng, quản lý bài viết hướng dẫn và tra cứu thông tin cần thiết theo quyền được cấp. Các thao tác quản trị tài khoản dành riêng cho quản trị viên không thuộc quyền của nhân viên hỗ trợ.')
replace(original[115], 'Quản trị viên: Quản lý tài khoản và quyền truy cập, tổ chức danh mục dùng chung, quản lý gói dịch vụ và theo dõi thống kê hoạt động. Quản trị viên có thể thực hiện các nghiệp vụ hỗ trợ, xét duyệt nhà tuyển dụng, kiểm duyệt tin và quản lý nội dung; đồng thời chịu trách nhiệm xử lý các vấn đề vượt quá quyền của nhân viên hỗ trợ.')
replace(original[117], '2.2.1. Biểu đồ Use Case tổng quát', 3)
replace(original[119], 'Biểu đồ gồm bốn tác nhân tương ứng với bốn vai trò của hệ thống. Ứng viên thực hiện các chức năng tìm việc và ứng tuyển; nhà tuyển dụng quản lý tin và xử lý hồ sơ; nhân viên hỗ trợ thực hiện nghiệp vụ hỗ trợ, kiểm duyệt và quản lý nội dung; quản trị viên quản lý các chức năng quản trị chung và có các quyền nghiệp vụ của nhân viên hỗ trợ.')
replace(original[123], '2.2.2. Đặc tả Use Case chính', 3)
replace(original[118], 'Biểu đồ mô tả các nhóm chức năng của bốn tác nhân: ứng viên, nhà tuyển dụng, nhân viên hỗ trợ và quản trị viên. Quan hệ kế thừa thể hiện quản trị viên có các quyền nghiệp vụ của nhân viên hỗ trợ, bên cạnh các chức năng quản trị riêng.')
for p in [original[119], original[120]]:
    p._p.getparent().remove(p._p)
original[116].paragraph_format.page_break_before = True

def set_cell(cell, text, header=False, center=False):
    cell.text = text
    cell.vertical_alignment = WD_CELL_VERTICAL_ALIGNMENT.CENTER
    for p in cell.paragraphs:
        format_body(p, 12, False)
        p.paragraph_format.line_spacing = 1.15
        p.paragraph_format.space_after = Pt(4)
        p.paragraph_format.space_before = Pt(4)
        p.paragraph_format.alignment = WD_ALIGN_PARAGRAPH.CENTER if center else WD_ALIGN_PARAGRAPH.LEFT
        for r in p.runs:
            font_run(r, 12, header)

def format_table(table, widths):
    table.alignment = WD_TABLE_ALIGNMENT.CENTER
    table.autofit = False
    for c, w in zip(table.columns, widths):
        c.width = Cm(w)
    for ri, row in enumerate(table.rows):
        trPr = row._tr.get_or_add_trPr()
        cant = OxmlElement('w:cantSplit')
        trPr.append(cant)
        for j, cell in enumerate(row.cells):
            cell.width = Cm(widths[j])
            tcPr = cell._tc.get_or_add_tcPr()
            borders = OxmlElement('w:tcBorders')
            for edge in ['top', 'left', 'bottom', 'right']:
                e = OxmlElement('w:' + edge)
                e.set(qn('w:val'), 'single'); e.set(qn('w:sz'), '4'); e.set(qn('w:color'), 'D9D9D9')
                borders.append(e)
            tcPr.append(borders)
            mar = OxmlElement('w:tcMar')
            for edge in ['top', 'left', 'bottom', 'right']:
                e = OxmlElement('w:' + edge); e.set(qn('w:w'), '90'); e.set(qn('w:type'), 'dxa'); mar.append(e)
            tcPr.append(mar)
            if ri == 0:
                shd = OxmlElement('w:shd'); shd.set(qn('w:fill'), 'E7E6E6'); tcPr.append(shd)
    repeat = OxmlElement('w:tblHeader')
    table.rows[0]._tr.get_or_add_trPr().append(repeat)

# Replace the incomplete three-role requirements matrix with a four-role matrix.
requirements = [
('Ứng viên', 'Tài khoản và CV', 'Đăng ký, đăng nhập; quản lý hồ sơ cá nhân; tạo, tải lên và cập nhật CV.'),
('Ứng viên', 'Tìm việc và ứng tuyển', 'Tìm kiếm, lọc và lưu việc làm; nộp hồ sơ; theo dõi trạng thái và phản hồi theo từng lần ứng tuyển.'),
('Ứng viên', 'Công cụ nghề nghiệp', 'Thực hiện đánh giá năng lực, định hướng nghề nghiệp và tham khảo gợi ý hỗ trợ lựa chọn công việc.'),
('Nhà tuyển dụng', 'Hồ sơ doanh nghiệp', 'Đăng ký, bổ sung thông tin công ty; theo dõi kết quả xét duyệt tài khoản và cập nhật hồ sơ doanh nghiệp.'),
('Nhà tuyển dụng', 'Tin tuyển dụng', 'Tạo, sửa và quản lý tin thuộc doanh nghiệp; cập nhật yêu cầu công việc và tình trạng tuyển dụng.'),
('Nhà tuyển dụng', 'Hồ sơ ứng tuyển', 'Xem CV gửi đến tin của mình; đánh giá, cập nhật trạng thái và phản hồi cho ứng viên.'),
('Ứng viên và nhà tuyển dụng', 'Liên hệ hỗ trợ', 'Gửi yêu cầu hoặc phản ánh, trao đổi với bộ phận hỗ trợ và theo dõi kết quả xử lý.'),
('Nhân viên hỗ trợ', 'Tiếp nhận yêu cầu', 'Tiếp nhận hội thoại, trả lời người dùng và cập nhật tình trạng xử lý yêu cầu hỗ trợ.'),
('Nhân viên hỗ trợ', 'Kiểm duyệt', 'Xét duyệt hồ sơ nhà tuyển dụng; kiểm tra, cảnh báo và xử lý tin tuyển dụng theo quyền được cấp.'),
('Nhân viên hỗ trợ', 'Nội dung và tra cứu', 'Quản lý bài viết hướng dẫn; tra cứu thông tin tài khoản và thống kê phục vụ công việc hỗ trợ.'),
('Quản trị viên', 'Tài khoản và phân quyền', 'Quản lý tài khoản, vai trò và quyền truy cập; thực hiện các thao tác quản trị dành riêng cho Admin.'),
('Quản trị viên', 'Quản trị và giám sát', 'Quản lý danh mục, gói dịch vụ; theo dõi thống kê; thực hiện nghiệp vụ hỗ trợ, kiểm duyệt và xử lý vấn đề vận hành.'),
]
old_table = doc.tables[1]
table = doc.add_table(rows=1, cols=3)
for j, v in enumerate(['Tác nhân', 'Nhóm chức năng', 'Yêu cầu']):
    set_cell(table.rows[0].cells[j], v, True, True)
for row in requirements:
    cells = table.add_row().cells
    for j, value in enumerate(row):
        set_cell(cells[j], value)
format_table(table, [3.0, 3.5, 9.4])
old_table._tbl.addprevious(table._tbl)
old_table._tbl.getparent().remove(old_table._tbl)

# Keep the later analysis matrix consistent without rewriting unrelated design chapters.
analysis_table = doc.tables[2]
updates = {
1: 'Quản lý thông tin tài khoản của bốn vai trò: Ứng viên, Nhà tuyển dụng, Nhân viên hỗ trợ và Quản trị viên. Quyền tra cứu phục vụ hỗ trợ được phân biệt với quyền quản trị tài khoản.',
3: 'Nhà tuyển dụng tạo và cập nhật tin của mình. Quản trị viên và nhân viên hỗ trợ kiểm duyệt, cảnh báo và xử lý tin theo quyền được cấp.',
5: 'Quản trị viên quản lý gói dịch vụ; nhà tuyển dụng sử dụng các dịch vụ phù hợp với nhu cầu và quyền của tài khoản.',
6: 'Ứng viên và nhà tuyển dụng gửi yêu cầu. Nhân viên hỗ trợ tiếp nhận, trao đổi và cập nhật kết quả; quản trị viên giám sát, xử lý các trường hợp vượt quyền hỗ trợ.',
8: 'Phân quyền theo bốn vai trò Admin, Support, Employer và JobSeeker; giới hạn chức năng và dữ liệu theo trách nhiệm của từng tác nhân.',
}
for index, value in updates.items():
    set_cell(analysis_table.rows[index].cells[2], value)
set_cell(analysis_table.rows[5].cells[1], 'Quản lý gói dịch vụ')
for ri, row in enumerate(analysis_table.rows):
    for ci, cell in enumerate(row.cells):
        set_cell(cell, cell.text, ri == 0, ri == 0 or ci == 0)
format_table(analysis_table, [1.3, 3.8, 10.8])

# Correct the explicit three-role enum in the existing conceptual data table.
# This is a conceptual description; the project implements roles with Identity tables.
users_table = doc.tables[6]
for row in users_table.rows:
    if row.cells[0].text.strip() == 'role':
        set_cell(row.cells[1], 'Tham chiếu vai trò')
        set_cell(row.cells[2], 'Bốn vai trò: Admin, Support, Employer, JobSeeker. Phân quyền được triển khai qua các bảng vai trò của ASP.NET Identity.')

# Draw a new vector-style overview diagram for the four actors.
W, H = 2400, 2500
im = Image.new('RGB', (W, H), 'white')
draw = ImageDraw.Draw(im)
font_path = r'C:\Windows\Fonts\times.ttf'
bold_path = r'C:\Windows\Fonts\timesbd.ttf'
f = ImageFont.truetype(font_path, 46)
fb = ImageFont.truetype(bold_path, 48)
small = ImageFont.truetype(font_path, 36)

def center(x, y, txt, font=f):
    box = draw.multiline_textbbox((0, 0), txt, font=font, spacing=9, align='center')
    draw.multiline_text((x-(box[2]-box[0])/2, y-(box[3]-box[1])/2-box[1]), txt, font=font, fill='black', spacing=9, align='center')

def actor(x, y, label):
    draw.ellipse((x-42, y-145, x+42, y-61), outline='black', width=5)
    draw.line([(x,y-61),(x,y+65)],fill='black',width=5)
    draw.line([(x-80,y-15),(x+80,y-15)],fill='black',width=5)
    draw.line([(x,y+65),(x-65,y+155)],fill='black',width=5)
    draw.line([(x,y+65),(x+65,y+155)],fill='black',width=5)
    center(x,y+225,label,fb)

draw.rectangle((390,100,2010,2260),outline='black',width=5)
center(1200,175,'WEBSITE TUYỂN DỤNG VÀ TÌM VIỆC',fb)
actor(170,690,'Ứng viên')
actor(2230,690,'Nhà\ntuyển dụng')
actor(170,1700,'Nhân viên\nhỗ trợ')
actor(2230,1700,'Quản trị\nviên')
groups = [
(760, 170, 690, ['Quản lý hồ sơ\nvà CV', 'Tìm kiếm và lưu\nviệc làm', 'Ứng tuyển và\ntheo dõi kết quả', 'Đánh giá năng lực\nvà định hướng'], [390,620,850,1080]),
(1640, 2230, 690, ['Quản lý hồ sơ\ndoanh nghiệp', 'Quản lý tin\ntuyển dụng', 'Xử lý hồ sơ\nvà phản hồi', 'Liên hệ\nhỗ trợ'], [390,620,850,1080]),
(760, 170, 1700, ['Tiếp nhận và xử lý\nyêu cầu hỗ trợ', 'Xét duyệt\nnhà tuyển dụng', 'Kiểm duyệt\ntin tuyển dụng', 'Quản lý bài viết\nvà tra cứu'], [1410,1640,1870,2100]),
(1640, 2230, 1700, ['Quản lý tài khoản\nvà phân quyền', 'Quản lý danh mục\ndùng chung', 'Quản lý\ngói dịch vụ', 'Theo dõi thống kê\nvà giám sát'], [1410,1640,1870,2100]),
]
for cx, ax, ay, labels, ys in groups:
    for label, cy in zip(labels, ys):
        edge = cx-300 if ax < cx else cx+300
        draw.line([(ax+(80 if ax<cx else -80),ay-15),(edge,cy)],fill='black',width=3)
        draw.ellipse((cx-300,cy-88,cx+300,cy+88),fill='white',outline='black',width=4)
        center(cx,cy,label)
# Candidate can also request support (shared use case at the boundary between rows).
draw.line([(250,675),(335,675),(335,1240),(1640,1240),(1640,1168)],fill='black',width=3)
# Generalization: Admin inherits the Support role's operational use cases.
draw.line([(2230,1960),(2230,2370),(170,2370),(170,2040)],fill='black',width=4)
draw.polygon([(170,2008),(150,2050),(190,2050)],fill='white',outline='black',width=4)
center(1200,2425,'Quản trị viên kế thừa các quyền nghiệp vụ của nhân viên hỗ trợ',small)
diagram = ROOT/'use_case_4_tac_nhan.png'
im.save(diagram, dpi=(300,300))
p = original[121]
p.clear()
p.paragraph_format.page_break_before = False
p.paragraph_format.keep_with_next = True
p.paragraph_format.line_spacing = 1.0
p.paragraph_format.space_before = Pt(0)
p.paragraph_format.space_after = Pt(6)
p.alignment = WD_ALIGN_PARAGRAPH.CENTER
p.add_run().add_picture(str(diagram), width=Cm(15.3))
replace(original[122], 'Hình 2.1. Biểu đồ Use Case tổng quát với bốn tác nhân')
original[122].alignment = WD_ALIGN_PARAGRAPH.CENTER
original[122].paragraph_format.first_line_indent = Cm(0)
original[122].paragraph_format.keep_with_next = False

# Keep chapters separate from the table of contents and the preceding chapter.
for p in doc.paragraphs:
    if p.text.strip().startswith('CHƯƠNG ') or p.text.strip() == 'TÀI LIỆU THAM KHẢO':
        p.paragraph_format.page_break_before = True
        prev = p._p.getprevious()
        while prev is not None and prev.tag == qn('w:p'):
            if prev.xpath('.//w:t | .//w:drawing | .//w:pict | .//w:sectPr'):
                break
            older = prev.getprevious()
            prev.getparent().remove(prev)
            prev = older

# Prevent figure captions from being stranded on the next page after reflow.
paras = list(doc.paragraphs)
for index, p in enumerate(paras):
    if p._p.xpath('.//w:drawing') and index + 1 < len(paras):
        if paras[index + 1].text.strip().startswith('Hình '):
            p.paragraph_format.keep_with_next = True

settings = doc.settings.element
update = settings.find(qn('w:updateFields'))
if update is None:
    update = OxmlElement('w:updateFields'); settings.append(update)
update.set(qn('w:val'),'true')
doc.save(OUTPUT)

# Record the exact scope for QA; this is an internal artifact, not part of the report.
(ROOT/'revision_notes.json').write_text(json.dumps({
    'source': str(SOURCE), 'output': str(OUTPUT),
    'modified': ['Chapter 1 introduction', '1.1', '1.2.1–1.2.8', '1.4.1 requirements matrix', 'Chapter 2 introduction', '2.1.1 actor references', '2.1.2', '2.2.1 and Figure 2.1', '2.2.2 numbering', 'conceptual role field'],
    'roles': ['JobSeeker','Employer','Support','Admin'],
    'source_preserved': True,
    'outside_scope': 'Database specification and implementation technology sections contain other inconsistencies and were not comprehensively rewritten.'
},ensure_ascii=False,indent=2),encoding='utf-8')
print(OUTPUT)
