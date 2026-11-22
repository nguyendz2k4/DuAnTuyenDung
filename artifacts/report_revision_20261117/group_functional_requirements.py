from collections import OrderedDict
from pathlib import Path
from zipfile import ZipFile
import sys

from docx import Document
from docx.enum.table import WD_CELL_VERTICAL_ALIGNMENT, WD_TABLE_ALIGNMENT
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Cm, Pt, RGBColor
from lxml import etree
from pypdf import PdfReader


root = Path(__file__).resolve().parent
source = root / 'Đồ án tốt nghiệp 2026 - yêu cầu chức năng.docx'
final = root / 'Đồ án tốt nghiệp 2026 - bảng chức năng theo tác nhân.docx'
review = root / 'grouped_requirements_render'


def text_nodes(element):
    return [node for node in element.iter(qn('w:t')) if node.text]


def section_body(document):
    body = list(document.element.body)
    start = next(i for i, element in enumerate(body) if element.tag == qn('w:p')
                 and ''.join(t.text for t in text_nodes(element)).startswith('1.4.1.'))
    stop = next(i for i, element in enumerate(body[start+1:], start+1) if element.tag == qn('w:p')
                and ''.join(t.text for t in text_nodes(element)).startswith('1.4.2.'))
    return body[:start+1], body[start+1:stop], body[stop:]


def requirement_groups(document):
    source_table = document.tables[1]
    groups = OrderedDict()
    for row in source_table.rows[1:]:
        actor, feature, description = (cell.text for cell in row.cells)
        groups.setdefault(actor, []).append((feature, description))
    return groups


def append_xml(parent, tag, **attributes):
    el = OxmlElement(f'w:{tag}')
    for key, value in attributes.items():
        el.set(qn(f'w:{key}'), str(value))
    parent.append(el)
    return el


def style_cell(cell, text, *, bold=False, keep_next=True):
    cell.vertical_alignment = WD_CELL_VERTICAL_ALIGNMENT.CENTER
    p = cell.paragraphs[0]
    p.alignment = WD_ALIGN_PARAGRAPH.LEFT
    format_ = p.paragraph_format
    format_.space_before = format_.space_after = Pt(2)
    format_.line_spacing = 1.15
    format_.keep_with_next = keep_next
    format_.keep_together = True
    for index, line in enumerate(text.split('\n')):
        if index:
            p.add_run().add_break()
        run = p.add_run(line)
        run.font.name = 'Times New Roman'
        run.font.size = Pt(12)
        run.font.bold = bold or line == 'Dự kiến phát triển'
        run.font.color.rgb = RGBColor(0, 0, 0)
        run._element.get_or_add_rPr().get_or_add_rFonts().set(qn('w:eastAsia'), 'Times New Roman')


def write_package(input_file, output_file, document):
    with ZipFile(input_file) as original, ZipFile(output_file, 'w') as updated:
        xml = etree.tostring(document.element, encoding='UTF-8', xml_declaration=True, standalone=True)
        for info in original.infolist():
            updated.writestr(info, xml if info.filename == 'word/document.xml' else original.read(info))


def build():
    doc = Document(source)
    body = doc.element.body
    _, in_section, after = section_body(doc)
    assert len(in_section) == 2 and in_section[1].tag == qn('w:tbl')
    anchor = after[0]
    groups = requirement_groups(doc)
    widths = (4.6, 11.3)

    for index, (actor, requirements) in enumerate(groups.items()):
        if index:
            spacer = doc.add_paragraph()
            spacer.paragraph_format.space_before = spacer.paragraph_format.space_after = Pt(0)
            spacer.paragraph_format.line_spacing = Pt(7)
            spacer.paragraph_format.keep_with_next = True
            anchor.addprevious(spacer._p)

        table = doc.add_table(rows=len(requirements)+2, cols=2)
        table.alignment = WD_TABLE_ALIGNMENT.CENTER
        table.autofit = False
        for column, width in zip(table.columns, widths):
            column.width = Cm(width)
        properties = table._tbl.tblPr
        table_width = properties.find(qn('w:tblW'))
        table_width.set(qn('w:type'), 'dxa')
        table_width.set(qn('w:w'), str(Cm(sum(widths)).twips))
        borders = append_xml(properties, 'tblBorders')
        for edge in ('top', 'left', 'bottom', 'right', 'insideH', 'insideV'):
            append_xml(borders, edge, val='single', sz=4, color='A6A6A6')
        margins = append_xml(properties, 'tblCellMar')
        for edge, value in [('top', 50), ('left', 110), ('bottom', 50), ('right', 110)]:
            append_xml(margins, edge, w=value, type='dxa')

        for row_number, row in enumerate(table.rows):
            flags = row._tr.get_or_add_trPr()
            append_xml(flags, 'cantSplit')
            if row_number < 2:
                append_xml(flags, 'tblHeader')
            for cell, width in zip(row.cells, widths):
                cell.width = Cm(width)

        label = table.cell(0, 0).merge(table.cell(0, 1))
        style_cell(label, actor, bold=True)
        append_xml(label._tc.get_or_add_tcPr(), 'shd', fill='E8E8E8')
        for cell, value in zip(table.rows[1].cells, ('Yêu cầu chức năng', 'Mô tả')):
            style_cell(cell, value, bold=True)
        for row_number, values in enumerate(requirements, start=2):
            for cell, value in zip(table.rows[row_number].cells, values):
                style_cell(cell, value, keep_next=row_number < len(table.rows)-1)
        anchor.addprevious(table._tbl)

    body.remove(in_section[1])
    write_package(source, final, doc)
    print(final)


def verify_and_refresh():
    doc = Document(final)
    refreshed = Document(review / 'word-review.docx')
    original = Document(source)

    def toc_rows(document):
        return list(next(document.element.body.iter(qn('w:sdt'))).iter(qn('w:p')))

    existing, rendered = toc_rows(doc), toc_rows(refreshed)
    assert len(existing) == len(rendered)
    for old, new in zip(existing, rendered):
        a, b = text_nodes(old), text_nodes(new)
        assert [n.text for n in a[:-1]] == [n.text for n in b[:-1]]
        if a and a[-1].text != b[-1].text:
            assert a[-1].text.isdecimal() and b[-1].text.isdecimal()
            a[-1].text = b[-1].text

    _, new_section, _ = section_body(doc)
    before_source, old_section, after_source = section_body(original)
    before, _, after = section_body(doc)
    exact = lambda elements: [etree.tostring(e, method='c14n') for e in elements if e.tag != qn('w:sdt')]
    assert exact(before) == exact(before_source) and exact(after) == exact(after_source)
    assert exact(new_section[:1]) == exact(old_section[:1])

    groups = requirement_groups(original)
    table_count = sum(e.tag == qn('w:tbl') for e in new_section)
    assert table_count == len(groups) == 4
    totals = 0
    for (actor, requirements), table in zip(groups.items(), doc.tables[1:5]):
        assert table.rows[0].cells[0].text == actor
        assert [tuple(cell.text for cell in row.cells) for row in table.rows[2:]] == requirements
        totals += len(requirements)
    assert totals == 17

    pdf = PdfReader(review / 'updated.pdf')
    pages = [' '.join(page.extract_text().split()) for page in pdf.pages]
    for prefix in ('1.4.1.', '1.4.2.'):
        row = next(e for e in existing if ''.join(t.text for t in text_nodes(e)).startswith(prefix))
        index = int(text_nodes(row)[-1].text)
        assert prefix in pages[index - 1]
        print(f'{prefix} page {index}')
    print('AI pages:', [i for i, page in enumerate(pages, 1) if 'Dự kiến phát triển' in page])
    updated = review / 'verified.docx'
    write_package(final, updated, doc)
    with ZipFile(source) as old_package, ZipFile(updated) as new_package:
        assert new_package.testzip() is None and set(old_package.namelist()) == set(new_package.namelist())
        assert all(old_package.read(name) == new_package.read(name)
                   for name in old_package.namelist() if name != 'word/document.xml')
    updated.replace(final)
    print(f'Verified four groups with {totals} unchanged requirements. {len(pdf.pages)} pages.')


if __name__ == '__main__':
    if '--verify' in sys.argv:
        verify_and_refresh()
    else:
        build()
