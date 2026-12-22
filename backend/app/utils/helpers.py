import re
from datetime import datetime, timezone, timedelta

from bson import ObjectId
from bson.errors import InvalidId

IST = timezone(timedelta(hours=5, minutes=30))
EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


def utcnow():
    return datetime.now(timezone.utc).replace(tzinfo=None)  # stored as naive UTC


def today_str():
    """Today's date in India (office) time, YYYY-MM-DD."""
    return datetime.now(IST).strftime("%Y-%m-%d")


def to_oid(value):
    try:
        return ObjectId(str(value))
    except (InvalidId, TypeError):
        return None


def valid_date(value):
    if not isinstance(value, str) or len(value) != 10:
        return False
    try:
        datetime.strptime(value, "%Y-%m-%d")
        return True
    except ValueError:
        return False


def valid_time(value):
    if not isinstance(value, str) or len(value) != 5:
        return False
    try:
        datetime.strptime(value, "%H:%M")
        return True
    except ValueError:
        return False


def to_int(value):
    if isinstance(value, bool):
        return None
    if isinstance(value, int):
        return value
    if isinstance(value, str) and value.strip().lstrip("-").isdigit():
        return int(value.strip())
    return None


def serialize(value):
    """ObjectId -> str, datetime -> ISO (UTC), and never leak password hashes."""
    if isinstance(value, dict):
        return {("id" if k == "_id" else k): serialize(v) for k, v in value.items() if k != "password_hash"}
    if isinstance(value, list):
        return [serialize(v) for v in value]
    if isinstance(value, ObjectId):
        return str(value)
    if isinstance(value, datetime):
        return value.isoformat() + "Z"
    return value
