from pathlib import Path
from zipfile import ZipFile

from docx import Document
from docx.oxml.ns import qn
from lxml import etree
from pypdf import PdfReader


root = Path(__file__).resolve().parent
source = root / 'Đồ án tốt nghiệp 2026 - bảng chức năng theo tác nhân.docx'
final = root / 'Đồ án tốt nghiệp 2026 - phân tích yêu cầu và Use Case.docx'
render = root / 'chapter2_render'


def text_nodes(node):
    return [element for element in node.iter(qn('w:t')) if element.text]


def text(node):
    return ''.join(element.text for element in text_nodes(node))


def toc_paragraphs(doc):
    toc = next(doc.element.body.iter(qn('w:sdt')))
    return list(toc.iter(qn('w:p')))


def parts(doc):
    body = list(doc.element.body)
    def position(prefix):
        return next(i for i, node in enumerate(body) if node.tag == qn('w:p') and text(node).startswith(prefix))
    analysis = position('2.1.1.')
    actors = position('2.1.2.')
    model = position('2.2. Mô hình')
    overview = position('2.2.1.')
    after = position('2.2. Đặc tả')
    sections = (body[analysis+1:actors], body[actors+1:model], body[overview:after])
    other = [node for node in body[:analysis+1] if node.tag != qn('w:sdt')]
    other.extend(node for node in sections[0] if node.tag != qn('w:tbl'))
    other.extend((body[actors], body[model]))
    other.extend(body[after:])
    return sections, [etree.tostring(el, method='c14n') for el in other]


original = Document(source)
edition = Document(final)
word = Document(render / 'word-review.docx')
original_sections, original_other = parts(original)
sections, other = parts(edition)
assert other == original_other
assert len(edition.inline_shapes) == len(original.inline_shapes)
assert len(edition.tables) == len(original.tables)
assert len(edition.tables[5].rows) == 12
assert 'Dự kiến phát triển' in text(edition.tables[5]._tbl)
assert all(role in text(sections[1][0]) for role in ['JobSeeker', 'Employer', 'Support', 'Admin'])
assert len(list(sections[2][-2].iter(qn('w:drawing')))) == 1
assert 'Hình 2.1.' in text(sections[2][-1])

ours, rendered = toc_paragraphs(edition), toc_paragraphs(word)
assert len(ours) == len(rendered)
for before, after in zip(ours, rendered):
    a, b = text_nodes(before), text_nodes(after)
    assert [n.text for n in a[:-1]] == [n.text for n in b[:-1]]
    if a and a[-1].text != b[-1].text:
        assert a[-1].text.isdecimal() and b[-1].text.isdecimal()
        a[-1].text = b[-1].text

pdf = PdfReader(render / 'updated.pdf')
pages = [' '.join(page.extract_text().split()) for page in pdf.pages]
for prefix in ('2.1.1.', '2.1.2.', '2.2.1.'):
    row = next(x for x in ours if text(x).startswith(prefix))
    index = int(text_nodes(row)[-1].text)
    assert prefix in pages[index-1]
    print(f'{prefix} page {index}')
    if prefix == '2.2.1.':
        assert 'Hình 2.1.' in pages[index-1]
assert any('STT Nội dung Mục đích' in p and '11 Thống kê' in p for p in pages)

updated = render / 'verified.docx'
with ZipFile(final) as draft, ZipFile(updated, 'w') as output:
    xml = etree.tostring(edition.element, encoding='UTF-8', xml_declaration=True, standalone=True)
    for info in draft.infolist():
        output.writestr(info, xml if info.filename == 'word/document.xml' else draft.read(info))
with ZipFile(source) as inputs, ZipFile(updated) as output:
    assert output.testzip() is None
    changed_parts = {'word/document.xml', 'word/_rels/document.xml.rels', '[Content_Types].xml'}
    assert all(inputs.read(part) == output.read(part) for part in inputs.namelist() if part not in changed_parts)
    assert len(set(output.namelist()) - set(inputs.namelist())) == 1
updated.replace(final)
print(f'Checked chart and caption on the same page, scope unchanged outside the three requested edits, {len(pages)} pages.')
