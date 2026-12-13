"""Read text from the submitted document and remove identifying details locally."""

from io import BytesIO
from pathlib import Path
import re
import unicodedata
from xml.etree import ElementTree
from zipfile import BadZipFile, ZipFile

from ai_service import ServiceError
from experience_dates import is_month_range, summarize_experience


MAX_FILE_BYTES = 5 * 1024 * 1024
MAX_PDF_PAGES = 12
MAX_CONTENT_BYTES = 4 * 1024 * 1024
MAX_REVIEW_CHARS = 24_000
WORD = "{http://schemas.openxmlformats.org/wordprocessingml/2006/main}"
EMAIL = re.compile(r"[\w.+-]+@[\w.-]+\.[\w-]{2,}")
LINK = re.compile(r"\b(?:https?://|www\.)[^\s]+", re.IGNORECASE)
PHONE = re.compile(r"(?<!\w)(?:\+\s*\d|0)(?:[ ().-]*\d){8,13}(?!\w)")
PRIVATE_CRITERION = re.compile(
    r"\b(?:tuổi|độ tuổi|năm sinh|ngày sinh|giới tính|nam giới|nữ giới|nam\s*/\s*nữ|chỉ (?:nam|nữ)|"
    r"(?:nam|nữ)\s+[0-9]{2}|phụ nữ|đàn ông|chủng tộc|dân tộc|quốc tịch|quê quán|tôn giáo|hôn nhân|"
    r"độc thân|kết hôn|mang thai|có con|khuyết tật|sức khỏe|ngoại hình|"
    r"chiều cao|cân nặng|hộ khẩu|nơi ở|địa chỉ nhà|thường trú|tạm trú|cccd|cmnd|"
    r"age|date of birth|gender|male|female|race|ethnicity|nationality|religion|"
    r"marital status|pregnant|pregnancy|disability|appearance|home address|"
    r"sexual orientation|xu hướng tính dục)\b|^\s*(?:nam|nữ)\s*$", re.IGNORECASE,
)
PERSONAL_LINE = re.compile(
    r"^[ \t]*(?:họ (?:và )?tên|tên đầy đủ|full name|ngày sinh|date of birth|dob|"
    r"năm sinh|giới tính|sex|gender|địa chỉ|address|tình trạng hôn nhân|"
    r"marital status|cccd|cmnd|passport(?: number)?)\s*[:：][^\n]*",
    re.IGNORECASE | re.MULTILINE,
)
CLAUSE_BREAK = re.compile(
    r"\n|[;!?•]|(?<=\.)\s+|\b(?:but|however|nhưng|tuy nhiên|mặc dù)\b"
    r"|,\s*(?=(?:đã|từng|built|used|created|implemented|developed)\b)"
)
NEGATED_EXPERIENCE = re.compile(
    r"\b(?:no|not(?!\s+only\b)|never|without|unfamiliar with|new to|still learning|currently learning|"
    r"lack(?:s| of)?|chưa|không(?!\s+(?:chỉ|những)\b)|đang học|chỉ mới học|mong muốn học)\b"
)
MANUAL_MESSAGE = "Hãy mở CV để kiểm tra thủ công. Không trích được văn bản phù hợp để đối chiếu AI."
STRENGTH_RATIONALES = {
    "exact": "Bằng chứng trong CV nêu trực tiếp tiêu chí.",
    "equivalent": "Bằng chứng trong CV tương đương tiêu chí theo ngữ cảnh công việc.",
    "related": "Bằng chứng có liên quan đến tiêu chí. HR cần xem phạm vi kinh nghiệm cụ thể.",
}


def clean_text(text):
    normalized = unicodedata.normalize("NFKC", text).replace("\r\n", "\n").replace("\r", "\n")
    return "".join(char for char in normalized
                   if char in "\n\t" or unicodedata.category(char)[0] != "C")


def normalized_excerpt(text):
    return " ".join(clean_text(text).split()).casefold()


def literal_pattern(value):
    words = r"\s+".join(re.escape(word) for word in value.split())
    return r"(?<![\w+#.])" + words + r"(?![\w+#]|\.\w)"


def redact_review_text(text, known_values):
    text = PERSONAL_LINE.sub("", clean_text(text))
    for value in sorted(set(known_values), key=len, reverse=True):
        parts = clean_text(value).split()
        if parts:
            pattern = r"(?<!\w)" + r"\s+".join(map(re.escape, parts)) + r"(?!\w)"
            text = re.sub(pattern, "[đã ẩn]", text, flags=re.IGNORECASE)
    text = EMAIL.sub("[đã ẩn]", text)
    text = LINK.sub("[đã ẩn]", text)
    return PHONE.sub(lambda match: match[0] if is_month_range(match[0]) else "[đã ẩn]", text).strip()


def extract_document(file, payload):
    text = redact_review_text(read_review_text(file), payload.redactions)
    if len(text) > MAX_REVIEW_CHARS or not any(char.isalpha() for char in text.replace("[đã ẩn]", "")):
        return {"state": "manual", "message": MANUAL_MESSAGE, "text": "", "experience_months": None,
                "experience_needs_verification": True}
    months, needs_verification = summarize_experience(text)
    return {"state": "extracted", "text": text, "experience_months": months,
            "experience_needs_verification": needs_verification}


def review_job_context(payload):
    context = {}
    for key, value in payload.job_context.model_dump().items():
        text = redact_review_text(value, payload.redactions)
        safe = "\n".join(line for line in text.splitlines() if not PRIVATE_CRITERION.search(line))
        if safe:
            context[key] = safe
    return context


def eligible_criteria(payload):
    return [index for index, criterion in enumerate(payload.criteria)
            if not PRIVATE_CRITERION.search(clean_text(criterion.label))
            and redact_review_text(criterion.label, payload.redactions) == clean_text(criterion.label).strip()]


def review_document(service, file, payload):
    extraction = extract_document(file, payload)
    text = extraction.pop("text")
    if extraction["state"] == "manual":
        return {**extraction, "criteria": review_rows(payload)}

    eligible = eligible_criteria(payload)
    if not eligible:
        return {**extraction, "state": "manual",
                "message": "Hãy dùng tiêu chí về kỹ năng, kinh nghiệm hoặc bằng cấp liên quan đến công việc.",
                "criteria": review_rows(payload)}

    result = service.review_application(text, [payload.criteria[index] for index in eligible], review_job_context(payload))
    return {**extraction, "state": "reviewed",
            "message": "Đã đối chiếu văn bản CV. Hãy kiểm tra bằng chứng trước khi cập nhật hồ sơ.",
            "criteria": validate_review_evidence(text, payload, eligible, result)}


def review_rows(payload):
    return [dict(criterion.model_dump(exclude_none=True), status="verify", quote="", strength="none",
                 rationale="Cần xem thêm bằng chứng cho tiêu chí này.") for criterion in payload.criteria]


def find_quote(text, quote):
    if not quote or "[đã ẩn]" in quote:
        return False, False
    found = False
    negated = False
    for match in re.finditer(literal_pattern(quote), text):
        found = True
        prefix = CLAUSE_BREAK.split(text[max(0, match.start() - 256):match.start()])[-1]
        suffix = CLAUSE_BREAK.split(text[match.end():match.end() + 128], maxsplit=1)[0]
        if NEGATED_EXPERIENCE.search(prefix + match[0] + suffix):
            negated = True
    return found, negated


def validate_review_evidence(text, payload, eligible, result):
    rows = review_rows(payload)

    if sorted(item.index for item in result.criteria) != list(range(1, len(eligible) + 1)):
        raise ServiceError("ai_invalid_response", "AI chưa trả đủ kết quả theo tiêu chí. Hãy thử lại.", 502)
    normalized = "\n".join(normalized_excerpt(line) for line in text.splitlines())
    for item in result.criteria:
        row = rows[eligible[item.index - 1]]
        if item.status == "not_found":
            row.update(status="not_found", rationale="Chưa thấy bằng chứng cho tiêu chí này trong CV.")
            continue
        quote = normalized_excerpt(item.quote)
        grounded, negated = find_quote(normalized, quote)
        if not grounded:
            continue
        row["quote"] = item.quote
        if negated:
            row["rationale"] = "Trích dẫn có ngữ cảnh phủ định hoặc đang học. HR cần xác minh."
            continue
        if item.status == "verify":
            continue
        strength = item.strength
        label = normalized_excerpt(row["label"])
        exact_term_in_quote = bool(re.search(literal_pattern(label), quote))
        if "strength" not in item.model_fields_set:
            strength = "exact" if exact_term_in_quote else "related"
        elif strength == "exact" and re.fullmatch(r"[\w.+#-]+", label) and not exact_term_in_quote:
            continue
        if strength == "none":
            continue
        explanation = redact_review_text(item.rationale, payload.redactions)
        if not explanation or PRIVATE_CRITERION.search(explanation) or "[đã ẩn]" in explanation:
            explanation = STRENGTH_RATIONALES[strength]
        row.update(status="evidence", strength=strength, rationale=" ".join(explanation.split()))
    return rows


def read_review_text(file):
    extension = Path(file.filename or "").suffix.lower()
    if extension not in (".pdf", ".docx"):
        return ""
    content = file.stream.read(MAX_FILE_BYTES + 1)
    if not content or len(content) > MAX_FILE_BYTES:
        return ""
    if extension == ".pdf":
        return read_pdf(content) if content.startswith(b"%PDF-") else ""
    return read_docx(content) if content.startswith(b"PK\x03\x04") else ""


def read_pdf(content):
    try:
        from pypdf import PdfReader, apply_configuration
        from pypdf.errors import PyPdfError
    except ImportError:
        raise ServiceError("ai_unavailable", "Dịch vụ AI chưa có bộ đọc PDF.", 503) from None

    try:
        with apply_configuration(
            maximum_declared_stream_length=MAX_FILE_BYTES,
            array_based_stream_maximum_output_length=MAX_CONTENT_BYTES,
            jbig2_maximum_output_length=MAX_CONTENT_BYTES,
            lzw_maximum_output_length=MAX_CONTENT_BYTES,
            run_length_maximum_output_length=MAX_CONTENT_BYTES,
            zlib_maximum_output_length=MAX_CONTENT_BYTES,
            brotli_maximum_output_length=MAX_CONTENT_BYTES,
            stream_parsing_work_maximum_count=250_000,
            page_tree_maximum_entries=1024,
            xform_maximum_invocations_per_extraction=100,
            jbig2dec_binary=None,
        ):
            reader = PdfReader(BytesIO(content))
            if reader.is_encrypted or not 0 < len(reader.pages) <= MAX_PDF_PAGES:
                return ""
            text = []
            content_bytes = 0
            for page in reader.pages:
                stream = page.get_contents()
                if stream is not None:
                    content_bytes += len(stream.get_data())
                    if content_bytes > MAX_CONTENT_BYTES:
                        return ""
                text.append(page.extract_text() or "")
        # Give the recruiter a manual review state for scans, including mixed
        # files where one or more pages have no extractable text.
        return "\n".join(text) if all(page.strip() for page in text) else ""
    except (PyPdfError, OSError, ValueError, KeyError, TypeError,
            EOFError, OverflowError, RecursionError, NotImplementedError):
        return ""


def read_docx(content):
    try:
        with ZipFile(BytesIO(content)) as archive:
            document = archive.getinfo("word/document.xml")
            if document.file_size > MAX_CONTENT_BYTES or document.flag_bits & 1:
                return ""
            xml = archive.read(document).decode("utf-8-sig")
        if "<!DOCTYPE" in xml or "<!ENTITY" in xml:
            return ""
        body = ElementTree.fromstring(xml).find(f"{WORD}body")
        if body is None:
            return ""
        if sum(1 for _ in body.iter()) > 12_000:
            return ""
        elements = list(body.iter(f"{WORD}p"))
        if len(elements) > 500:
            return ""
        paragraphs = []
        for paragraph in elements:
            text = []
            for run in paragraph.iter(f"{WORD}r"):
                if run.find(f"{WORD}rPr/{WORD}vanish") is None:
                    for child in run:
                        if child.tag == f"{WORD}t":
                            text.append(child.text or "")
                        elif child.tag in (f"{WORD}tab", f"{WORD}br", f"{WORD}cr"):
                            text.append(" ")
            paragraphs.append("".join(text))
        return "\n".join(paragraphs)
    except (BadZipFile, ElementTree.ParseError, KeyError, OSError,
            ValueError, RuntimeError, NotImplementedError):
        return ""
