from pathlib import Path
from zipfile import ZipFile

from docx import Document
from docx.oxml.ns import qn
from lxml import etree
from pypdf import PdfReader


root = Path(__file__).resolve().parent
source = root / 'Đồ án tốt nghiệp 2026 - cập nhật mục 1.2.6 đến 1.2.8.docx'
final = root / 'Đồ án tốt nghiệp 2026 - yêu cầu chức năng.docx'
preview = root / 'functional_render'
repacked = preview / 'verified.docx'


def text_nodes(element):
    return [node for node in element.iter(qn('w:t')) if node.text]


def content(element):
    return ''.join(node.text for node in text_nodes(element))


def toc_rows(document):
    toc = next(document.element.body.iter(qn('w:sdt')))
    return list(toc.iter(qn('w:p')))


edited = Document(final)
rendered = Document(preview / 'word-review.docx')
assert len(toc_rows(edited)) == len(toc_rows(rendered))
for previous, refreshed in zip(toc_rows(edited), toc_rows(rendered)):
    old_nodes, new_nodes = text_nodes(previous), text_nodes(refreshed)
    assert [n.text for n in old_nodes[:-1]] == [n.text for n in new_nodes[:-1]]
    if old_nodes and old_nodes[-1].text != new_nodes[-1].text:
        assert old_nodes[-1].text.isdecimal() and new_nodes[-1].text.isdecimal()
        old_nodes[-1].text = new_nodes[-1].text

with ZipFile(final) as draft, ZipFile(repacked, 'w') as updated:
    for info in draft.infolist():
        data = (etree.tostring(edited.element, encoding='UTF-8', xml_declaration=True, standalone=True)
                if info.filename == 'word/document.xml' else draft.read(info))
        updated.writestr(info, data)

with ZipFile(source) as original, ZipFile(repacked) as checked:
    assert checked.testzip() is None and set(original.namelist()) == set(checked.namelist())
    assert all(original.read(name) == checked.read(name)
               for name in original.namelist() if name != 'word/document.xml')


def unaffected(document, is_source):
    body = list(document.element.body)
    pos = lambda prefix: next(i for i, e in enumerate(body) if content(e).startswith(prefix) and e.tag == qn('w:p'))
    chapter_142 = pos('1.4.2.')
    edited_148 = list(range(pos('1.2.8.') + 1, pos('1.3.')))
    edited_141 = list(range(pos('1.4.1.') + 1, chapter_142))
    edited_125 = [pos('Nhà tuyển dụng xem CV, đánh giá mức độ') if is_source else pos('Khi hồ sơ mới được gửi')]
    edited_126 = [pos('Trong quá trình sàng lọc, phỏng vấn') if is_source else pos('Nhà tuyển dụng theo dõi tiến độ')]
    edited_indices = set(edited_148 + edited_141 + edited_125 + edited_126)
    return [etree.tostring(e, method='c14n') for i, e in enumerate(body)
            if i not in edited_indices and e.tag != qn('w:sdt')]


check = Document(repacked)
assert unaffected(Document(source), True) == unaffected(check, False)
table = check.tables[1]
actors = {row.cells[0].text for row in table.rows[1:]}
assert actors == {'Ứng viên', 'Nhà tuyển dụng', 'Nhân viên hỗ trợ', 'Quản trị viên'}
ai = [row.cells for row in table.rows if 'Lọc hồ sơ bằng AI' in row.cells[1].text]
assert len(ai) == 1 and ai[0][0].text == 'Nhà tuyển dụng' and 'Dự kiến phát triển' in ai[0][1].text
assert 'xem được toàn bộ hồ sơ' in ai[0][2].text and 'tự quyết định' in ai[0][2].text

pdf = PdfReader(preview / 'updated.pdf')
pages = [' '.join(page.extract_text().split()) for page in pdf.pages]
for section in ['1.2.8.', '1.4.1.', '1.4.2.']:
    entry = next(row for row in toc_rows(check) if content(row).startswith(section))
    index = int(text_nodes(entry)[-1].text)
    assert section in pages[index - 1]
    print(f'{section} page {index}')
assert any('Lọc hồ sơ bằng AI' in page and 'Dự kiến phát triển' in page for page in pages)
repacked.replace(final)
print(f'Verified {len(table.rows)-1} requirements for four roles, one planned AI feature, and {len(pdf.pages)} pages.')
