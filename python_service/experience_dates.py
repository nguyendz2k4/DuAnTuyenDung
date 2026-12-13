"""Count stated work-experience months without double-counting concurrent jobs."""

import re
from datetime import datetime, timedelta, timezone


MONTHS = {
    name: month
    for month, variants in enumerate((
        "jan january", "feb february", "mar march", "apr april", "may", "jun june",
        "jul july", "aug august", "sep sept september", "oct october",
        "nov november", "dec december",
    ), start=1)
    for name in variants.split()
}
MONTH_NUMBER = r"(?:0?[1-9]|1[0-2])"
YEAR = r"(?:19\d{2}|20\d{2})"
MONTH_NAME = "(?:" + "|".join(sorted(MONTHS, key=len, reverse=True)) + ")"
MONTH_DATE = (
    rf"(?:{YEAR}[-/.]{MONTH_NUMBER}|(?:tháng\s+)?{MONTH_NUMBER}[-/.]{YEAR}"
    rf"|{MONTH_NAME}\.?\s+{YEAR}|tháng\s+{MONTH_NUMBER}\s+(?:năm\s+)?{YEAR})"
)
DATE = rf"(?:{MONTH_DATE}|(?:năm\s+)?{YEAR})"
PRESENT = r"(?:hiện\s+(?:tại|nay)|đến\s+nay|nay|present|current|ongoing|now|today|to date)"
PERIOD = re.compile(
    rf"(?<![\w/])(?P<start>{DATE})\s*(?:[-–—−]|\b(?:đến|tới|to|until|through)\b)"
    rf"\s*(?P<end>{DATE}|{PRESENT})(?![\w/])",
    re.IGNORECASE,
)
STANDALONE_DATE = re.compile(rf"(?<![\w/]){DATE}(?![\w/])", re.IGNORECASE)
EXPERIENCE_HEADING = re.compile(
    r"^(?:(?:kinh nghiệm(?:\s+(?:làm việc|nghề nghiệp|chuyên môn))?|quá trình công tác|lịch sử làm việc|"
    r"(?:(?:professional|relevant|employment|career|working|work)\s+)?experience|"
    r"(?:work|employment|career) history))\s*(?::\s*(?P<content>.*))?$",
    re.IGNORECASE,
)
OTHER_HEADING = re.compile(
    r"^(?:học vấn|giáo dục|trình độ học vấn|kỹ năng(?: chuyên môn)?|dự án(?: cá nhân)?|chứng chỉ|"
    r"bằng cấp|hoạt động|giải thưởng|sở thích|người tham chiếu|ngoại ngữ|thông tin liên hệ|"
    r"education(?: and training)?|(?:technical )?skills|(?:personal |selected )?projects|"
    r"certifications?|qualifications|activities|awards|interests|references|languages|contact)"
    r"\s*(?::.*)?$", re.IGNORECASE,
)
VIETNAM_TIME = timezone(timedelta(hours=7))


def month_index(value):
    parts = re.findall(r"\d+|[a-z]+", value.casefold())
    year = next(int(part) for part in parts if len(part) == 4 and part.isdecimal())
    month = next((int(part) for part in parts if len(part) <= 2 and part.isdecimal()), None)
    if month is None:
        month = next((MONTHS[part] for part in parts if part in MONTHS), None)
    return year * 12 + month - 1 if month is not None else None


def is_month_range(value):
    match = PERIOD.fullmatch(value.strip())
    return bool(match and re.fullmatch(MONTH_DATE, match["start"], re.IGNORECASE)
                and re.fullmatch(MONTH_DATE, match["end"], re.IGNORECASE))


def summarize_experience(text, as_of=None):
    """Return known calendar months and whether the CV needs HR verification."""
    today = as_of or datetime.now(VIETNAM_TIME).date()
    current_month = today.year * 12 + today.month - 1
    in_experience = False
    experience_lines = []
    for line in text.splitlines():
        line = line.strip().lstrip("#•●▪ ")
        heading = EXPERIENCE_HEADING.fullmatch(line)
        if heading:
            in_experience = True
            line = heading["content"] or ""
        elif OTHER_HEADING.fullmatch(line):
            in_experience = False
        if in_experience and line:
            experience_lines.append(line)

    periods = []
    needs_verification = False
    work_history = "\n".join(experience_lines)
    for match in PERIOD.finditer(work_history):
        start = month_index(match["start"])
        end = current_month if re.fullmatch(PRESENT, match["end"], re.IGNORECASE) else month_index(match["end"])
        if start is None or end is None or not start <= end <= current_month:
            needs_verification = True
        else:
            periods.append((start, end + 1))
    if not periods:
        return None, True
    if STANDALONE_DATE.search(PERIOD.sub("", work_history)):
        needs_verification = True

    total_months = 0
    covered_until = -1
    for start, end in sorted(periods):
        total_months += max(0, end - max(covered_until, start))
        covered_until = max(covered_until, end)
    return total_months, needs_verification
