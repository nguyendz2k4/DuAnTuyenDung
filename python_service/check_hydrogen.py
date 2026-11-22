"""Run live Hydrogen checks through the CV service using a fictional resume."""

import argparse
from datetime import datetime
from io import BytesIO
import json
from time import monotonic
from zipfile import ZipFile

from app_cv import HYDROGEN_MODEL, app


PROJECT = "Tạo ba báo cáo bằng SQL để tổng hợp số lượng đơn hàng."


def project_docx():
    file = BytesIO()
    with ZipFile(file, "w") as doc:
        doc.writestr("[Content_Types].xml",
                     '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">'
                     '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>'
                     '<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>')
        doc.writestr("_rels/.rels",
                     '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
                     '<Relationship Id="r1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>')
        doc.writestr("word/document.xml",
                     '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">'
                     f'<w:body><w:p><w:r><w:t>{PROJECT}</w:t></w:r></w:p></w:body></w:document>')
    file.seek(0)
    return file


def check_draft(client, headers):
    response = client.post("/internal/cv/draft", headers=headers, json={
        "targetRole": "Chuyên viên phân tích dữ liệu", "language": "vi", "projectNotes": PROJECT,
    })
    bullets = response.get_json()["data"]["project_bullets"] if response.status_code == 200 else []
    return response, next((line for line in bullets if "sql" in line.casefold()), "")


def check_review(client, headers):
    response = client.post("/internal/applications/review", headers=headers, data={
        "file": (project_docx(), "cv-gia-lap.docx"),
        "criteria": json.dumps([{"id": "sql", "label": "SQL", "priority": "required"}]),
    })
    if response.status_code == 200:
        data = response.get_json()["data"]
        for row in data["criteria"]:
            quote = row["quote"]
            if (data["state"] == "reviewed" and row["id"] == "sql" and row["status"] == "evidence"
                    and "sql" in quote.casefold() and quote in PROJECT):
                return response, quote
    return response, ""


def main():
    checks = {
        "draft": ("Tạo nháp CV", "GEMINI_CV_MODEL", check_draft),
        "review": ("Đối chiếu ứng viên", "GEMINI_REVIEW_MODEL", check_review),
    }
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--only", choices=checks, help="Chỉ kiểm tra một chức năng.")
    args = parser.parse_args()
    selected = [args.only] if args.only else list(checks)
    print(datetime.now().astimezone().isoformat(timespec="seconds"), HYDROGEN_MODEL, flush=True)
    if not app.config["AI_INTERNAL_TOKEN"]:
        print("FAIL  Thiếu AI_INTERNAL_TOKEN trong cấu hình Flask.")
        return 1
    headers = {"X-AI-Internal-Token": app.config["AI_INTERNAL_TOKEN"]}
    passed = 0
    with app.test_client() as client:
        for name in selected:
            label, setting, check = checks[name]
            if app.config[setting] != HYDROGEN_MODEL:
                print(f"FAIL  {label} — {setting} chưa trỏ tới {HYDROGEN_MODEL}.", flush=True)
                continue
            start = monotonic()
            print(f"Đang thử {label.lower()}…", flush=True)
            response, evidence = check(client, headers)
            seconds = monotonic() - start
            if evidence:
                print(f"PASS  {label} ({seconds:.1f}s) — {evidence}", flush=True)
                passed += 1
            elif response.status_code == 200:
                print(f"FAIL  {label} ({seconds:.1f}s) — Có phản hồi nhưng thiếu bằng chứng SQL mong đợi.", flush=True)
            else:
                error = response.get_json()
                print(f"FAIL  {label} ({seconds:.1f}s) — HTTP {response.status_code} "
                      f"{error['code']}: {error['message']}", flush=True)
    print(f"{passed}/{len(selected)} chức năng đạt.", flush=True)
    return 0 if passed == len(selected) else 1


if __name__ == "__main__":
    raise SystemExit(main())
