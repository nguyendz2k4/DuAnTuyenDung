"""Keep a shared request cap across Flask workers and restarts."""

from contextlib import closing
from datetime import datetime, timedelta, timezone
from pathlib import Path
import sqlite3

from ai_service import ServiceError


MONTHLY_LIMIT = 50
VIETNAM_TIME = timezone(timedelta(hours=7))


def reserve_paid_call(database, limit=MONTHLY_LIMIT):
    month = datetime.now(VIETNAM_TIME).strftime("%Y-%m")
    path = Path(database)
    try:
        path.parent.mkdir(parents=True, exist_ok=True)
        with closing(sqlite3.connect(path, timeout=5)) as connection, connection:
            connection.execute("""
                CREATE TABLE IF NOT EXISTS monthly_usage (
                    month TEXT PRIMARY KEY,
                    requests INTEGER NOT NULL
                )
            """)
            result = connection.execute("""
                INSERT INTO monthly_usage (month, requests) VALUES (?, 1)
                ON CONFLICT(month) DO UPDATE SET requests = requests + 1
                WHERE requests < ?
            """, (month, limit))
            reserved = result.rowcount == 1
    except (OSError, sqlite3.Error):
        raise ServiceError("ai_unavailable", "Không thể kiểm tra hạn mức AI lúc này.", 503) from None

    if not reserved:
        raise ServiceError("ai_monthly_limit", f"Đã dùng hết {limit} lượt Gemini trong tháng này.", 429)
