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
from PIL import Image, ImageDraw, ImageFont


ROOT = Path(__file__).resolve().parent
SOURCE = ROOT / 'Đồ án tốt nghiệp 2026 - bảng chức năng theo tác nhân.docx'
OUTPUT = ROOT / 'Đồ án tốt nghiệp 2026 - phân tích yêu cầu và Use Case.docx'
RENDER = ROOT / 'chapter2_render'
RENDER.mkdir(exist_ok=True)
DIAGRAM = RENDER / 'diagram.png'


def draw_diagram(path):
    width, height = 2400, 2280
    picture = Image.new('RGB', (width, height), 'white')
    draw = ImageDraw.Draw(picture)
    regular = ImageFont.truetype(r'C:\Windows\Fonts\times.ttf', 51)
    bold = ImageFont.truetype(r'C:\Windows\Fonts\timesbd.ttf', 52)
    title = ImageFont.truetype(r'C:\Windows\Fonts\timesbd.ttf', 57)

    def centered(x, y, label, font=regular):
        l, t, r, b = draw.multiline_textbbox((0, 0), label, font=font, align='center', spacing=6)
        draw.multiline_text((x - (r + l) / 2, y - (t + b) / 2), label,
                            fill='black', font=font, align='center', spacing=6)

    def line(start, stop):
        draw.line((start, stop), fill='black', width=5)

    def actor(x, y, label):
        draw.ellipse((x-37, y-112, x+37, y-38), outline='black', width=6)
        line((x, y-38), (x, y+62))
        line((x-75, y), (x+75, y))
        line((x, y+62), (x-61, y+142))
        line((x, y+62), (x+61, y+142))
        centered(x, y+210, label, bold)

    left_top, right_top = (233, 593), (2167, 593)
    left_bottom, right_bottom = (233, 1580), (2167, 1580)
    draw.rectangle((316, 45, 2084, 2240), outline='black', width=6)
    centered(1200, 124, 'Website tuyển dụng và tìm kiếm việc làm', title)

    left_cases = [('Tìm kiếm và lưu\nviệc làm', 292), ('Tạo CV', 497),
                  ('Nộp và theo dõi\nhồ sơ ứng tuyển', 702), ('Đánh giá kỹ năng\nvà định hướng', 907)]
    right_cases = [('Quản lý hồ sơ\ncông ty', 292), ('Đăng và theo dõi\ntin tuyển dụng', 497),
                   ('Xem CV và xử lý\nhồ sơ ứng tuyển', 702), ('Lọc CV bằng AI\n(Dự kiến)', 907)]
    shared_ops = [('Hỗ trợ người dùng\nvà quản lý cẩm nang', 1320),
                  ('Xét duyệt nhà tuyển dụng\nvà kiểm duyệt tin', 1520),
                  ('Tra cứu tài khoản\nvà xem thống kê', 1720)]
    admin_cases = [('Quản trị tài khoản', 1920), ('Quản lý gói dịch vụ\nvà xác nhận giao dịch', 2110)]

    for label, y in left_cases:
        line(left_top, (455, y))
    for label, y in right_cases:
        line(right_top, (1945, y))
    draw.line([left_top, (272, 593), (272, 1090), (865, 1090)], fill='black', width=5)
    draw.line([right_top, (2128, 593), (2128, 1090), (1535, 1090)], fill='black', width=5)
    for label, y in shared_ops:
        line(left_bottom, (835, y))
        line(right_bottom, (1565, y))
    for label, y in admin_cases:
        line(right_bottom, (1850, y))

    def use_case(x, y, radius, label):
        draw.ellipse((x-radius, y-80, x+radius, y+80), fill='white', outline='black', width=6)
        centered(x, y, label)

    for label, y in left_cases:
        use_case(760, y, 305, label)
    for label, y in right_cases:
        use_case(1640, y, 305, label)
    use_case(1200, 1090, 335, 'Nhắn tin về hồ sơ\nứng tuyển')
    for label, y in shared_ops:
        use_case(1200, y, 365, label)
    for label, y in admin_cases:
        use_case(1500, y, 350, label)
    actor(158, 593, 'Ứng viên')
    actor(2242, 593, 'Nhà\ntuyển dụng')
    actor(158, 1580, 'Nhân viên\nhỗ trợ')
    actor(2242, 1580, 'Quản trị\nviên')
    picture.save(path, dpi=(300, 300), optimize=True)


def append_xml(parent, tag, **attributes):
    element = OxmlElement(f'w:{tag}')
    for name, value in attributes.items():
        element.set(qn(f'w:{name}'), str(value))
    parent.append(element)
    return element


def set_text(p, text):
    run_properties = deepcopy(p.runs[0]._element.rPr) if p.runs else None
    for child in list(p._p):
        if child.tag not in {qn('w:pPr'), qn('w:bookmarkStart'), qn('w:bookmarkEnd')}:
            p._p.remove(child)
    run = p.add_run(text)
    bookmark_end = next((node for node in p._p if node.tag == qn('w:bookmarkEnd')), None)
    if bookmark_end is not None:
        bookmark_end.addprevious(run._element)
    if run_properties is not None:
        run._element.insert(0, run_properties)


def fill_cell(cell, value, *, header=False, center=False):
    cell.vertical_alignment = WD_CELL_VERTICAL_ALIGNMENT.CENTER
    p = cell.paragraphs[0]
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER if center else WD_ALIGN_PARAGRAPH.LEFT
    fmt = p.paragraph_format
    fmt.space_before = fmt.space_after = Pt(3)
    fmt.line_spacing = 1.15
    fmt.keep_with_next = header
    for index, line in enumerate(value.split('\n')):
        if index:
            p.add_run().add_break()
        run = p.add_run(line)
        run.font.name = 'Times New Roman'
        run.font.size = Pt(12)
        run.font.bold = header or line == 'Dự kiến phát triển'
        run.font.color.rgb = RGBColor(0, 0, 0)
        run._element.get_or_add_rPr().get_or_add_rFonts().set(qn('w:eastAsia'), 'Times New Roman')
    if header:
        append_xml(cell._tc.get_or_add_tcPr(), 'shd', fill='E8E8E8')


draw_diagram(DIAGRAM)
doc = Document(SOURCE)
body = doc.element.body
paras = list(doc.paragraphs)


def locate(prefix):
    return next(i for i, p in enumerate(paras) if p.text.strip().startswith(prefix))


analysis = locate('2.1.1.')
roles = locate('2.1.2.')
use_case = locate('2.2.1.')
old_table = next(element for element in list(body)[body.index(paras[analysis]._p)+1:body.index(paras[roles]._p)]
                 if element.tag == qn('w:tbl'))

requirements = [
    ('Quản lý tài khoản và phân quyền', 'Cho phép người dùng đăng nhập và sử dụng chức năng theo vai trò. Quản trị viên tạo tài khoản nội bộ, xóa hoặc khôi phục tài khoản người dùng.'),
    ('Tìm kiếm và lưu việc làm', 'Cho phép ứng viên tìm kiếm, lọc tin theo tiêu chí, xem chi tiết và lưu các tin quan tâm.'),
    ('Nộp hồ sơ và theo dõi ứng tuyển', 'Cho phép ứng viên tạo hoặc tải lên CV, nộp hồ sơ và xem trạng thái xử lý của từng đơn đã nộp.'),
    ('Đánh giá kỹ năng và định hướng', 'Cho phép ứng viên làm bài đánh giá, sử dụng công cụ định hướng nghề nghiệp và xem lại kết quả.'),
    ('Hồ sơ doanh nghiệp và đăng tin', 'Nhân viên hỗ trợ hoặc quản trị viên xét duyệt tài khoản nhà tuyển dụng. Sau khi được duyệt, nhà tuyển dụng có thể cập nhật hồ sơ công ty, đăng tin và theo dõi tin của mình.'),
    ('Xử lý hồ sơ ứng tuyển', 'Cho phép nhà tuyển dụng xem CV gửi vào tin của mình, cập nhật kết quả chấp nhận hoặc từ chối và trao đổi với ứng viên qua tin nhắn.'),
    ('Lọc hồ sơ bằng AI\nDự kiến phát triển', 'Hỗ trợ nhà tuyển dụng đối chiếu CV với yêu cầu của vị trí và lập danh sách hồ sơ nên xem trước. Nhà tuyển dụng vẫn xem được toàn bộ hồ sơ và tự quyết định.'),
    ('Kiểm duyệt tin tuyển dụng', 'Cho phép nhân viên hỗ trợ và quản trị viên kiểm tra tin đăng, nhắc nhở nhà tuyển dụng, gỡ tin vi phạm hoặc khôi phục tin.'),
    ('Hỗ trợ và quản lý cẩm nang', 'Cho phép ứng viên và nhà tuyển dụng gửi yêu cầu hỗ trợ. Nhân viên hỗ trợ và quản trị viên phản hồi, cập nhật tình trạng xử lý và quản lý bài viết cẩm nang.'),
    ('Quản lý gói dịch vụ và giao dịch', 'Cho phép nhà tuyển dụng đăng ký và theo dõi gói đang sử dụng. Quản trị viên quản lý các gói dịch vụ và xác nhận giao dịch.'),
    ('Thống kê', 'Cung cấp số liệu về tài khoản, tin đăng và hồ sơ ứng tuyển để nhân viên hỗ trợ và quản trị viên theo dõi hoạt động của hệ thống.'),
]

table = doc.add_table(rows=len(requirements)+1, cols=3)
table.style = 'Table Grid'
table.alignment = WD_TABLE_ALIGNMENT.CENTER
table.autofit = False
widths = (1.15, 4.65, 10.10)
for col, width in zip(table.columns, widths):
    col.width = Cm(width)
table_width = table._tbl.tblPr.find(qn('w:tblW'))
table_width.set(qn('w:w'), str(Cm(sum(widths)).twips))
table_width.set(qn('w:type'), 'dxa')
borders = append_xml(table._tbl.tblPr, 'tblBorders')
for edge in ('top', 'left', 'bottom', 'right', 'insideH', 'insideV'):
    append_xml(borders, edge, val='single', sz=4, color='A6A6A6')
padding = append_xml(table._tbl.tblPr, 'tblCellMar')
for edge, value in [('top', 48), ('left', 95), ('bottom', 48), ('right', 95)]:
    append_xml(padding, edge, w=value, type='dxa')
rows = [('STT', 'Nội dung', 'Mục đích')]
rows.extend((str(i), title, text) for i, (title, text) in enumerate(requirements, 1))
for i, (row, values) in enumerate(zip(table.rows, rows)):
    flags = row._tr.get_or_add_trPr()
    append_xml(flags, 'cantSplit')
    if i == 0:
        append_xml(flags, 'tblHeader')
    for j, (cell, width, value) in enumerate(zip(row.cells, widths, values)):
        cell.width = Cm(width)
        fill_cell(cell, value, header=i == 0, center=j == 0 or i == 0)
old_table.addprevious(table._tbl)
body.remove(old_table)

set_text(paras[roles+1],
         'Hệ thống website hỗ trợ tìm kiếm việc làm có bốn tác nhân chính gồm Ứng viên (JobSeeker), Nhà tuyển dụng (Employer), Nhân viên hỗ trợ (Support) và Quản trị viên (Admin). Mỗi tác nhân thực hiện chức năng và nhiệm vụ tương ứng với vai trò của mình.')
set_text(paras[roles+2],
         '- Ứng viên tự đăng ký tài khoản để đăng nhập vào hệ thống. Sau khi đăng nhập, ứng viên có thể tạo CV, tìm kiếm và lưu việc làm, nộp hồ sơ vào các tin đăng, theo dõi trạng thái ứng tuyển và trao đổi với nhà tuyển dụng. Ứng viên cũng có thể sử dụng công cụ đánh giá kỹ năng, định hướng nghề nghiệp và liên hệ hỗ trợ khi cần.')
set_text(paras[roles+3],
         '- Nhà tuyển dụng đăng ký và bổ sung thông tin công ty để được xét duyệt tài khoản. Sau khi được duyệt, nhà tuyển dụng có thể cập nhật hồ sơ công ty, tạo và theo dõi tin tuyển dụng, xem CV đã nộp, cập nhật kết quả xử lý hồ sơ và nhắn tin với ứng viên. Nhà tuyển dụng có thể đăng ký gói dịch vụ và theo dõi gói đang sử dụng. Chức năng lọc CV bằng AI được dự kiến để gợi ý những hồ sơ phù hợp với yêu cầu của từng vị trí.')
support = paras[roles+4].insert_paragraph_before()
support._p.insert(0, deepcopy(paras[roles+4]._p.pPr))
support.add_run(paras[roles+4].runs[0].text)
if paras[roles+4].runs[0]._element.rPr is not None:
    support.runs[0]._element.insert(0, deepcopy(paras[roles+4].runs[0]._element.rPr))
set_text(support,
         '- Nhân viên hỗ trợ tiếp nhận và phản hồi yêu cầu của ứng viên, nhà tuyển dụng, sau đó cập nhật tình trạng xử lý. Nhân viên hỗ trợ còn có thể quản lý bài viết cẩm nang, tra cứu thông tin tài khoản, xét duyệt nhà tuyển dụng, kiểm duyệt tin đăng và xem thống kê hệ thống.')
set_text(paras[roles+4],
         '- Quản trị viên quản lý tài khoản và giám sát hoạt động của hệ thống. Quản trị viên có thể tạo tài khoản nội bộ, xóa hoặc khôi phục tài khoản người dùng, quản lý gói dịch vụ và xác nhận giao dịch. Quản trị viên cũng được thực hiện các nghiệp vụ hỗ trợ, quản lý cẩm nang, xét duyệt nhà tuyển dụng và kiểm duyệt tin đăng.')

heading_text = '2.2.1. Biểu đồ Use Case tổng quát'
set_text(paras[use_case], heading_text)
paras[use_case].paragraph_format.keep_with_next = True
intro_texts = [
    'Biểu đồ Use Case tổng quát mô tả các chức năng chính của hệ thống tuyển dụng trực tuyến và mối quan hệ giữa hệ thống với bốn tác nhân.',
    'Ứng viên tìm việc và nộp hồ sơ. Nhà tuyển dụng đăng tin và xử lý hồ sơ. Nhân viên hỗ trợ và quản trị viên cùng thực hiện nghiệp vụ hỗ trợ và kiểm duyệt. Quản trị viên có thêm quyền quản lý tài khoản, gói dịch vụ và giao dịch. Chức năng lọc CV bằng AI được đánh dấu là dự kiến phát triển.',
]
for i, value in enumerate(intro_texts, 1):
    paragraph = paras[use_case+i]
    set_text(paragraph, value)
    paragraph.paragraph_format.keep_with_next = True
    paragraph.paragraph_format.keep_together = True
body.remove(paras[use_case+3]._p)

picture = paras[use_case+4]
picture.clear()
picture.alignment = WD_ALIGN_PARAGRAPH.CENTER
picture.paragraph_format.first_line_indent = Cm(0)
picture.paragraph_format.line_spacing = 1.0
picture.paragraph_format.space_before = Pt(2)
picture.paragraph_format.space_after = Pt(3)
picture.paragraph_format.keep_with_next = True
picture.paragraph_format.keep_together = True
shape = picture.add_run().add_picture(str(DIAGRAM), width=Cm(15.5))
shape._inline.docPr.set('descr', 'Biểu đồ Use Case của ứng viên, nhà tuyển dụng, nhân viên hỗ trợ và quản trị viên. Lọc CV bằng AI là chức năng dự kiến.')

caption = paras[use_case+5]
set_text(caption, 'Hình 2.1. Biểu đồ Use Case tổng quát')
caption.alignment = WD_ALIGN_PARAGRAPH.CENTER
caption.paragraph_format.first_line_indent = Cm(0)
caption.paragraph_format.space_before = Pt(3)
caption.paragraph_format.space_after = Pt(6)
caption.paragraph_format.line_spacing = 1.0
caption.paragraph_format.keep_with_next = False
caption.paragraph_format.keep_together = True

toc = next(body.iter(qn('w:sdt')))
for element in toc.iter(qn('w:t')):
    if element.text and element.text.startswith('2.2.1. Biều đồ'):
        element.text = heading_text
        break
else:
    raise AssertionError('Original table of contents heading not found')

work = RENDER / 'package.docx'
doc.save(work)
with ZipFile(SOURCE) as original, ZipFile(work) as edited, ZipFile(OUTPUT, 'w') as output:
    replace = {'word/document.xml', 'word/_rels/document.xml.rels', '[Content_Types].xml'}
    source_names = set(original.namelist())
    for info in original.infolist():
        contents = edited.read(info.filename) if info.filename in replace else original.read(info)
        output.writestr(info, contents)
    for name in edited.namelist():
        if name not in source_names:
            assert name.startswith('word/media/')
            output.writestr(edited.getinfo(name), edited.read(name))
print(OUTPUT)
