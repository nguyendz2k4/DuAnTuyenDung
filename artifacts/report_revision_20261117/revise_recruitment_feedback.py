from copy import deepcopy
from pathlib import Path
from zipfile import ZipFile

from docx import Document
from docx.oxml.ns import qn
from docx.text.paragraph import Paragraph
from lxml import etree


root = Path(__file__).resolve().parent
source = root / 'Đồ án tốt nghiệp 2026 - đã chỉnh sửa.docx'
output = root / 'Đồ án tốt nghiệp 2026 - cập nhật mục 1.2.6 đến 1.2.8.docx'
document = Document(source)
paragraphs = list(document.paragraphs)

sections = {
    '1.2.6.': (
        'Thông tin chi tiết của một đơn ứng tuyển cho biết ứng viên đã nộp hồ sơ vào vị trí nào và đơn đang ở bước xử lý nào. Nhà tuyển dụng xem thông tin vị trí và hình thức làm việc từ tin tuyển dụng, đồng thời tra cứu thời điểm nộp, thông tin liên hệ, CV và thư ứng tuyển nếu có từ đơn ứng tuyển.',
        'Khi ứng viên gửi hồ sơ, hệ thống ghi nhận đơn và liên kết đơn với tin tuyển dụng tương ứng. Nhà tuyển dụng mở hồ sơ từ danh sách ứng tuyển của tin, xem CV và đối chiếu thông tin với yêu cầu công việc trước khi quyết định bước xử lý tiếp theo.',
        'Trong quá trình sàng lọc, phỏng vấn và xem xét kết quả, nhà tuyển dụng cập nhật trạng thái theo tiến độ của từng đơn. Ứng viên có thể tra cứu trạng thái trong danh sách việc làm đã ứng tuyển. Nếu cần bổ sung hồ sơ hoặc trao đổi về bước tiếp theo, nhà tuyển dụng gửi phản hồi cho ứng viên.',
    ),
    '1.2.7.': (
        'Phản hồi tuyển dụng là thông tin nhà tuyển dụng gửi cho ứng viên về một lần ứng tuyển. Sau khi xem hồ sơ hoặc phỏng vấn, nhà tuyển dụng có thể yêu cầu bổ sung thông tin, mời ứng viên tham gia bước tiếp theo hoặc thông báo kết quả. Nội dung phản hồi cần nêu rõ vị trí liên quan và việc ứng viên cần thực hiện, nếu có.',
        'Nhà tuyển dụng kiểm tra đơn ứng tuyển, cập nhật trạng thái phù hợp và gửi nội dung trao đổi qua chức năng nhắn tin khi cần giải thích hoặc cung cấp hướng dẫn. Hệ thống ghi nhận thời điểm gửi và thông báo cho ứng viên khi có tin nhắn mới hoặc khi trạng thái đơn thay đổi.',
        'Ứng viên xem trạng thái của từng đơn, đọc tin nhắn và trả lời khi nhà tuyển dụng cần thêm thông tin. Khi đã có quyết định cuối cùng, nhà tuyển dụng cập nhật kết quả trên đơn tương ứng để ứng viên biết quá trình xét tuyển đã kết thúc.',
    ),
    '1.2.8.': (
        'Thông tin chi tiết của phản hồi cho biết nhận xét hoặc kết quả đánh giá nào dẫn đến bước xử lý tiếp theo của một đơn ứng tuyển. Với vị trí có nhiều vòng tuyển dụng, mỗi nhận xét cần xác định đơn ứng tuyển, vòng đánh giá, người đánh giá, thời điểm, kết quả và đề xuất xử lý.',
        'Sau mỗi vòng, người phụ trách đối chiếu hồ sơ hoặc kết quả phỏng vấn với yêu cầu của vị trí. Nhận xét cần chỉ rõ tiêu chí đã đáp ứng, nội dung cần xác minh thêm và đề xuất tiếp tục xét tuyển hay kết thúc quy trình. Chẳng hạn, nếu cần làm rõ kinh nghiệm thực hiện một dự án, nhà tuyển dụng có thể yêu cầu ứng viên bổ sung minh chứng trước khi quyết định mời phỏng vấn.',
        'Khi tổng hợp kết quả, nhà tuyển dụng căn cứ vào nhận xét của các vòng để quyết định và cập nhật trạng thái đơn ứng tuyển. Phần thông tin gửi cho ứng viên gồm kết quả và hướng dẫn cần thiết, chẳng hạn lịch phỏng vấn hoặc thời hạn bổ sung hồ sơ. Các nhận xét phục vụ việc ra quyết định được sử dụng trong phạm vi nghiệp vụ của nhà tuyển dụng.',
    ),
}


def locate(prefix):
    return next(i for i, paragraph in enumerate(paragraphs)
                if paragraph.text.strip().startswith(prefix))


def template(parent, content):
    node = deepcopy(parent._p)
    for attribute in list(node.attrib):
        del node.attrib[attribute]
    paragraph = Paragraph(node, parent._parent)
    run_properties = deepcopy(parent.runs[0]._element.rPr)
    paragraph.clear()
    run = paragraph.add_run(content)
    if run_properties is not None:
        run._element.insert(0, run_properties)
    return node


body_example = paragraphs[locate('1.2.5.') + 1]
heading_example = paragraphs[locate('1.2.5.')]
doc_body = document.element.body
stops = ('1.2.7.', '1.2.8.', '1.3.')
for (prefix, content), stop in zip(sections.items(), stops):
    heading = paragraphs[locate(prefix)]
    anchor = paragraphs[locate(stop)]
    # Keep the existing heading text and Word bookmark while matching 1.2.5.
    heading._p.replace(heading._p.pPr, deepcopy(heading_example._p.pPr))
    for run in heading.runs:
        if run._element.rPr is not None:
            run._element.remove(run._element.rPr)
        run._element.insert(0, deepcopy(heading_example.runs[0]._element.rPr))
    old_content = list(doc_body)[doc_body.index(heading._p)+1:doc_body.index(anchor._p)]
    assert all(node.tag == qn('w:p') and not node.xpath('.//w:drawing | .//w:fldChar | .//w:sectPr')
               for node in old_content)
    for node in old_content:
        doc_body.remove(node)
    for paragraph in content:
        anchor._p.addprevious(template(body_example, paragraph))

with ZipFile(source) as existing, ZipFile(output, 'w') as updated:
    for info in existing.infolist():
        data = (etree.tostring(document.element, encoding='UTF-8', xml_declaration=True, standalone=True)
                if info.filename == 'word/document.xml' else existing.read(info))
        updated.writestr(info, data)

print(output)
