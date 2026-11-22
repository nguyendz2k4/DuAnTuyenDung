"""Limit the revision to the user's latest requested scope."""
from pathlib import Path
from copy import deepcopy
import ast
import json
from docx import Document
from docx.shared import Pt, Cm, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml.ns import qn
from lxml import etree

root = Path(__file__).resolve().parent
source = Path(r'C:\Users\vtrun\OneDrive\Tài liệu\đồ án tốt nghiệp 2026.docx')
output = root / 'Đồ án tốt nghiệp 2026 - đã chỉnh sửa.docx'
doc = Document(source)
paras = list(doc.paragraphs)

# Reuse only the approved prose; do not execute the broader revision builder.
tree = ast.parse((root / 'revise_report.py').read_text(encoding='utf-8'))
sections = next(ast.literal_eval(node.value) for node in tree.body
                if isinstance(node, ast.Assign)
                and any(isinstance(t, ast.Name) and t.id == 'sections' for t in node.targets))
sections = sections[:next(i for i, (_, text) in enumerate(sections)
                          if text.startswith('1.2.6.'))]

def add_paragraph(text, level):
    p = paras[66].insert_paragraph_before(text)
    p.style = doc.styles[f'Heading {level}'] if level else doc.styles['Normal']
    f = p.paragraph_format
    f.alignment = WD_ALIGN_PARAGRAPH.LEFT if level else WD_ALIGN_PARAGRAPH.JUSTIFY
    f.first_line_indent = Cm(0 if level else 1)
    f.left_indent = f.right_indent = Cm(0)
    f.space_before = Pt(6 if level else 0)
    f.space_after = Pt(6)
    f.line_spacing = 1.5
    f.keep_with_next = bool(level)
    f.keep_together = bool(level)
    f.widow_control = True
    f.page_break_before = False
    for r in p.runs:
        r.font.name = 'Times New Roman'
        r.font.size = Pt(14)
        r.font.bold = bool(level)
        r.font.italic = False
        r.font.color.rgb = RGBColor(0, 0, 0)
        r._element.get_or_add_rPr().get_or_add_rFonts().set(qn('w:eastAsia'), 'Times New Roman')

for level, text in sections:
    add_paragraph(text, level)
for p in paras[35:66]:
    p._p.getparent().remove(p._p)
paras[34].paragraph_format.page_break_before = True

# Rebuild only the TOC in Word later. The rest of the body is kept verbatim,
# including the existing figures, tables, styles, and section properties.
doc.save(output)

# Verify exact OOXML identity for every body element from 1.2.6 onward.
check = Document(output)
original_body = list(Document(source).element.body)
new_body = list(check.element.body)
def tail_index(body):
    return next(i for i, el in enumerate(body)
                if ''.join(t.text or '' for t in el.iter(qn('w:t'))).startswith('1.2.6. Mô tả'))
old_tail = original_body[tail_index(original_body):]
new_tail = new_body[tail_index(new_body):]
assert len(old_tail) == len(new_tail)
for a, b in zip(old_tail, new_tail):
    assert etree.tostring(a, method='c14n') == etree.tostring(b, method='c14n')
assert len(check.tables) == len(Document(source).tables)
assert len(check.inline_shapes) == len(Document(source).inline_shapes)
(root / 'revision_notes.json').write_text(json.dumps({
    'output': str(output),
    'edited': ['Chapter 1 introductory paragraph', '1.1', '1.2 introductory paragraph', '1.2.1–1.2.5'],
    'preserved_verbatim': 'Every body element from section 1.2.6 onward, including tables and figures',
    'verified': 'Canonical OOXML equality of all body elements from 1.2.6 onward before TOC refresh'
}, ensure_ascii=False, indent=2), encoding='utf-8')
print('PASS: all body elements from 1.2.6 onward exactly match the original')
print(output)
