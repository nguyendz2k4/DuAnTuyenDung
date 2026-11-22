from pathlib import Path
from zipfile import ZipFile

from docx import Document
from docx.oxml.ns import qn
from lxml import etree
from pypdf import PdfReader


root = Path(__file__).resolve().parent
source = root / 'Đồ án tốt nghiệp 2026 - đã chỉnh sửa.docx'
final = root / 'Đồ án tốt nghiệp 2026 - cập nhật mục 1.2.6 đến 1.2.8.docx'
review = root / 'feedback_render'
repacked = review / 'repacked.docx'
edited = Document(final)
word = Document(review / 'word-review.docx')


def text_nodes(el):
    return [node for node in el.iter(qn('w:t')) if node.text]


def text_of(el):
    return ''.join(node.text for node in text_nodes(el))


def toc(doc):
    return next(doc.element.body.iter(qn('w:sdt')))


def canonical(el):
    return etree.tostring(el, method='c14n')


cache_entries = list(toc(edited).iter(qn('w:p')))
render_entries = list(toc(word).iter(qn('w:p')))
assert len(cache_entries) == len(render_entries)
replaced_pages = 0
for cached, refreshed in zip(cache_entries, render_entries):
    original = text_nodes(cached)
    current = text_nodes(refreshed)
    assert [t.text for t in original[:-1]] == [t.text for t in current[:-1]]
    if original and original[-1].text != current[-1].text:
        assert original[-1].text.isdecimal() and current[-1].text.isdecimal()
        original[-1].text = current[-1].text
        replaced_pages += 1

with ZipFile(final) as draft, ZipFile(repacked, 'w') as updated:
    for info in draft.infolist():
        data = (etree.tostring(edited.element, encoding='UTF-8', xml_declaration=True, standalone=True)
                if info.filename == 'word/document.xml' else draft.read(info))
        updated.writestr(info, data)

with ZipFile(source) as prior, ZipFile(repacked) as checked:
    assert checked.testzip() is None and set(prior.namelist()) == set(checked.namelist())
    assert all(prior.read(name) == checked.read(name)
               for name in prior.namelist() if name != 'word/document.xml')


def split_sections(doc):
    elements = list(doc.element.body)
    start = next(i for i, el in enumerate(elements) if text_of(el).startswith('1.2.6.') and el.tag == qn('w:p'))
    stop = next(i for i, el in enumerate(elements[start:], start) if text_of(el).startswith('1.3.'))
    return elements[:start], elements[start:stop], elements[stop:]


before, target, after = split_sections(Document(repacked))
prior_before, prior_target, prior_after = split_sections(Document(source))
assert [canonical(el) for el in before if el.tag != qn('w:sdt')] == [
    canonical(el) for el in prior_before if el.tag != qn('w:sdt')]
assert [canonical(el) for el in after] == [canonical(el) for el in prior_after]
assert [text_of(el) for el in target] == [text_of(el) for el in split_sections(word)[1]]
assert [text_of(el) for el in target if text_of(el).startswith('1.2.')] == [
    text_of(el) for el in prior_target if text_of(el).startswith('1.2.')]
assert len(target) == 12 and 'thủ công' not in ' '.join(map(text_of, target)).casefold()

pdf = PdfReader(review / 'updated.pdf')
pages = {i: page.extract_text() for i, page in enumerate(pdf.pages[:13], start=1)}
for i in range(6, 9):
    prefix = f'1.2.{i}.'
    heading = next(text_of(el) for el in target if text_of(el).startswith(prefix))
    page = next(n for n, string in pages.items() if n > 5 and ' '.join(heading.split()) in ' '.join(string.split()))
    entry = next(row for row in render_entries if text_of(row).startswith(prefix))
    assert int(text_nodes(entry)[-1].text) == page
    print(f'{prefix} on page {page}')

repacked.replace(final)
print(f'Verified scope, all other package parts, and {replaced_pages} refreshed page numbers.')
print(f'Final report: {len(pdf.pages)} pages. {final}')
