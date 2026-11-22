from copy import deepcopy
from pathlib import Path
from zipfile import ZipFile

from docx import Document
from docx.enum.table import WD_CELL_VERTICAL_ALIGNMENT, WD_TABLE_ALIGNMENT
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Cm, Pt, RGBColor
from lxml import etree


folder = Path(__file__).resolve().parent
source = folder / 'Đồ án tốt nghiệp 2026 - cập nhật mục 1.2.6 đến 1.2.8.docx'
output = folder / 'Đồ án tốt nghiệp 2026 - yêu cầu chức năng.docx'
doc = Document(source)
body = doc.element.body


def section(prefix):
    return next(p for p in doc.paragraphs if p.text.strip().startswith(prefix))


def set_text(paragraph, value):
    run_properties = deepcopy(paragraph.runs[0]._element.rPr)
    paragraph.clear()
    run = paragraph.add_run(value)
    if run_properties is not None:
        run._element.insert(0, run_properties)


def replace_section_paragraphs(prefix, texts):
    paragraphs = doc.paragraphs
    start = next(i for i, p in enumerate(paragraphs) if p.text.startswith(prefix)) + 1
    end = next(i for i in range(start, len(paragraphs)) if paragraphs[i].style.name.startswith('Heading '))
    assert end - start == len(texts)
    for paragraph, text in zip(paragraphs[start:end], texts):
        set_text(paragraph, text)


for old, new in [
    ('Nhà tuyển dụng xem CV, đánh giá mức độ phù hợp và cập nhật trạng thái theo tiến độ xử lý',
     'Khi hồ sơ mới được gửi, hệ thống đặt đơn ở trạng thái chờ xử lý. Nhà tuyển dụng xem CV và cập nhật kết quả chấp nhận hoặc từ chối trên đơn của vị trí tương ứng. Nếu cần trao đổi thêm trước khi quyết định, nhà tuyển dụng có thể nhắn tin cho ứng viên trong quá trình xem xét hồ sơ.'),
    ('Trong quá trình sàng lọc, phỏng vấn và xem xét kết quả',
     'Nhà tuyển dụng theo dõi tiến độ thông qua trạng thái hiện tại của từng đơn. Ứng viên tra cứu trạng thái trong danh sách việc làm đã ứng tuyển. Khi cần bổ sung hồ sơ hoặc trao đổi về bước tiếp theo, nhà tuyển dụng gửi tin nhắn cho ứng viên.'),
]:
    set_text(section(old), new)

replace_section_paragraphs('1.2.8.', (
    'Chi tiết phản hồi gồm nội dung tin nhắn, người gửi, người nhận và thời điểm gửi. Nhà tuyển dụng mở hội thoại khi xem hồ sơ ứng viên. Nếu hai bên trao đổi về nhiều vị trí, tin nhắn cần nêu tên vị trí hoặc thông tin đủ để xác định hồ sơ đang được trao đổi.',
    'Nội dung phản hồi tùy theo tình huống xử lý hồ sơ. Khi cần bổ sung thông tin, nhà tuyển dụng nêu loại tài liệu và thời hạn gửi. Khi trao đổi về phỏng vấn, tin nhắn có thể ghi thời gian, hình thức và cách tham gia để ứng viên xác nhận hoặc đề nghị thay đổi.',
    'Khi có kết quả xét tuyển, nhà tuyển dụng cập nhật trạng thái trên đơn ứng tuyển và có thể nhắn thêm hướng dẫn cho ứng viên. Trạng thái trên đơn cho biết kết quả xử lý. Hội thoại lưu nội dung trao đổi để hai bên có thể đọc lại khi cần.',
))

requirements = [
    ('Ứng viên', 'Đăng ký và đăng nhập', 'Tạo tài khoản ứng viên và đăng nhập để sử dụng các chức năng cá nhân.'),
    ('Ứng viên', 'Tìm kiếm và lưu việc làm', 'Tìm kiếm, lọc tin theo tiêu chí, xem chi tiết vị trí và lưu hoặc bỏ lưu tin quan tâm.'),
    ('Ứng viên', 'Tạo CV và nộp hồ sơ', 'Tạo CV bằng công cụ của website hoặc tải tệp CV khi nộp đơn vào tin còn nhận hồ sơ.'),
    ('Ứng viên', 'Theo dõi ứng tuyển', 'Xem danh sách đơn đã nộp và trạng thái từng đơn. Nhận thông báo và trao đổi với nhà tuyển dụng qua tin nhắn.'),
    ('Ứng viên', 'Công cụ nghề nghiệp và hỗ trợ', 'Làm bài đánh giá kỹ năng, sử dụng công cụ định hướng nghề nghiệp, xem lại kết quả và liên hệ hỗ trợ khi cần.'),
    ('Nhà tuyển dụng', 'Tài khoản và hồ sơ công ty', 'Đăng ký tài khoản, theo dõi kết quả xét duyệt. Sau khi được duyệt, đăng nhập và cập nhật thông tin, hình ảnh doanh nghiệp.'),
    ('Nhà tuyển dụng', 'Đăng và theo dõi tin tuyển dụng', 'Tạo tin theo yêu cầu của vị trí và xem tình trạng hiển thị của các tin thuộc doanh nghiệp.'),
    ('Nhà tuyển dụng', 'Xử lý hồ sơ ứng tuyển', 'Xem hồ sơ và CV đã gửi vào tin của mình. Cập nhật kết quả chấp nhận hoặc từ chối và nhắn tin với ứng viên.'),
    ('Nhà tuyển dụng', 'Lọc hồ sơ bằng AI', 'Cho phép nhà tuyển dụng chạy lọc CV đã nộp vào một tin theo tiêu chí chuyên môn như kỹ năng và kinh nghiệm. Hiển thị danh sách ưu tiên, căn cứ đề xuất và đánh dấu hồ sơ thiếu dữ liệu để xem lại. Nhà tuyển dụng xem được toàn bộ hồ sơ và tự quyết định kết quả.'),
    ('Nhà tuyển dụng', 'Lịch, gói dịch vụ và hỗ trợ', 'Quản lý lịch cá nhân, xem và đăng ký gói dịch vụ, theo dõi tình trạng sử dụng gói và liên hệ bộ phận hỗ trợ.'),
    ('Nhân viên hỗ trợ', 'Hỗ trợ và phản hồi góp ý', 'Tiếp nhận hội thoại, trả lời người dùng, cập nhật yêu cầu đã giải quyết và phản hồi góp ý.'),
    ('Nhân viên hỗ trợ', 'Quản lý bài viết cẩm nang', 'Tạo, sửa, xóa và đánh dấu bài viết nổi bật trong cẩm nang nghề nghiệp.'),
    ('Nhân viên hỗ trợ', 'Tra cứu và xét duyệt nhà tuyển dụng', 'Xem danh sách và chi tiết tài khoản. Kiểm tra thông tin đăng ký và phê duyệt hoặc từ chối nhà tuyển dụng.'),
    ('Nhân viên hỗ trợ', 'Kiểm duyệt tin và xem thống kê', 'Xem thống kê vận hành. Kiểm tra tin, gửi nhắc nhở, gỡ tin vi phạm hoặc khôi phục tin theo quyền được cấp.'),
    ('Quản trị viên', 'Giám sát và vận hành', 'Xem thống kê hệ thống, tra cứu tài khoản, xét duyệt nhà tuyển dụng, kiểm duyệt tin, quản lý cẩm nang và xử lý yêu cầu hỗ trợ.'),
    ('Quản trị viên', 'Quản trị tài khoản', 'Tạo tài khoản quản trị viên hoặc nhân viên hỗ trợ. Xóa và khôi phục tài khoản người dùng theo quy định của hệ thống.'),
    ('Quản trị viên', 'Gói dịch vụ và giao dịch', 'Thêm, cập nhật và xóa gói dịch vụ. Xem giao dịch chờ xử lý và xác nhận giao dịch qua chức năng quản trị ở backend.'),
]


def add_xml(parent, tag, attributes=None):
    node = OxmlElement(f'w:{tag}')
    for key, value in (attributes or {}).items():
        node.set(qn(f'w:{key}'), str(value))
    parent.append(node)
    return node


def style_run(run, *, bold=False, size=12):
    run.font.name = 'Times New Roman'
    run.font.size = Pt(size)
    run.font.bold = bold
    run.font.color.rgb = RGBColor(0, 0, 0)
    run._element.get_or_add_rPr().get_or_add_rFonts().set(qn('w:eastAsia'), 'Times New Roman')


def style_cell(cell, content, *, header=False, bold=False, planned=False):
    cell.vertical_alignment = WD_CELL_VERTICAL_ALIGNMENT.CENTER
    p = cell.paragraphs[0]
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER if header else WD_ALIGN_PARAGRAPH.LEFT
    p.paragraph_format.space_before = Pt(2)
    p.paragraph_format.space_after = Pt(2)
    p.paragraph_format.line_spacing = 1.15
    style_run(p.add_run(content), bold=header or bold)
    if planned:
        p.add_run().add_break()
        style_run(p.add_run('Dự kiến phát triển'), bold=True, size=11)


heading = section('1.4.1.')
next_heading = section('1.4.2.')
existing = list(body)[body.index(heading._p) + 1:body.index(next_heading._p)]
assert len(existing) == 1 and existing[0].tag == qn('w:tbl')
assert not list(existing[0].iter(qn('w:drawing')))
intro = next_heading.insert_paragraph_before()
intro._p.insert(0, deepcopy(section('Chi tiết phản hồi gồm')._p.pPr))
intro.paragraph_format.keep_with_next = True
style_run(intro.add_run('Các yêu cầu chức năng được trình bày theo bốn tác nhân của hệ thống. Riêng yêu cầu lọc hồ sơ bằng AI được đề xuất cho giai đoạn phát triển tiếp theo.'), size=14)

table = doc.add_table(rows=1, cols=3)
table.alignment = WD_TABLE_ALIGNMENT.CENTER
table.autofit = False
widths = (3.05, 3.75, 9.10)
for column, width in zip(table.columns, widths):
    column.width = Cm(width)
properties = table._tbl.tblPr
table_width = properties.find(qn('w:tblW'))
table_width.set(qn('w:type'), 'dxa')
table_width.set(qn('w:w'), str(Cm(sum(widths)).twips))
borders = add_xml(properties, 'tblBorders')
for edge in ('top', 'left', 'bottom', 'right', 'insideH', 'insideV'):
    add_xml(borders, edge, {'val': 'single', 'sz': 4, 'color': 'D9D9D9'})
margins = add_xml(properties, 'tblCellMar')
for edge, value in [('top', 53), ('left', 90), ('bottom', 53), ('right', 90)]:
    add_xml(margins, edge, {'w': value, 'type': 'dxa'})

all_rows = [('Tác nhân', 'Yêu cầu chức năng', 'Mô tả')] + requirements
for index, values in enumerate(all_rows):
    row = table.rows[0] if index == 0 else table.add_row()
    flags = row._tr.get_or_add_trPr()
    add_xml(flags, 'cantSplit')
    if index == 0:
        add_xml(flags, 'tblHeader')
    for j, (cell, width, value) in enumerate(zip(row.cells, widths, values)):
        cell.width = Cm(width)
        style_cell(cell, value, header=index == 0, bold=j == 0,
                   planned=j == 1 and values[1] == 'Lọc hồ sơ bằng AI')
        if index == 0:
            add_xml(cell._tc.get_or_add_tcPr(), 'shd', {'fill': 'E7E6E6'})
next_heading._p.addprevious(table._tbl)
body.remove(existing[0])

with ZipFile(source) as original, ZipFile(output, 'w') as updated:
    for info in original.infolist():
        contents = (etree.tostring(doc.element, encoding='UTF-8', xml_declaration=True, standalone=True)
                    if info.filename == 'word/document.xml' else original.read(info))
        updated.writestr(info, contents)
print(output)
