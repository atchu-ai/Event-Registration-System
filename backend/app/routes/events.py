import re

from flask import Blueprint, request, g

from app.db import get_db
from app.utils.auth import role_required, optional_user
from app.utils.helpers import (
    serialize, to_oid, today_str, utcnow, valid_date,
    valid_time, to_int
)
from app.utils.responses import success, error

bp = Blueprint("events", __name__)


def event_view(e):
    d = serialize(e)

    seats_left = max(e["capacity"] - e.get("registered_count", 0), 0)
    today = today_str()

    d["seats_left"] = seats_left
    d["is_full"] = seats_left == 0

    d["registration_open"] = (
        e["status"] == "open"
        and e["registration_deadline"] >= today
        and e["date"] >= today
        and seats_left > 0
    )

    # Payment details
    d["payment_type"] = e.get("payment_type", "Free")
    d["registration_fee"] = e.get("registration_fee", 0)

    # Participation details
    d["participation_type"] = e.get(
        "participation_type", "Individual"
    )
    d["min_team_size"] = e.get("min_team_size", 1)
    d["max_team_size"] = e.get("max_team_size", 1)

    return d


def validate_event(data, existing=None):

    errors, clean = {}, {}
    creating = existing is None

    # Basic fields
    for f in ("title", "venue"):

        if creating or f in data:

            v = str(data.get(f) or "").strip()

            if v:
                clean[f] = v
            else:
                errors[f] = "Required"

    # Description and Category
    for f in ("description", "category"):

        if creating or f in data:

            v = str(data.get(f) or "").strip()

            clean[f] = v or (
                "General" if f == "category" else ""
            )

    # Date validation
    for f in ("date", "registration_deadline"):

        if creating or f in data:

            if valid_date(data.get(f)):
                clean[f] = data[f]
            else:
                errors[f] = "Use a valid date (YYYY-MM-DD)"

    # Time validation
    for f in ("start_time", "end_time"):

        if creating or f in data:

            if valid_time(data.get(f)):
                clean[f] = data[f]
            else:
                errors[f] = "Use a valid time (HH:MM)"

    # Capacity validation
    if creating or "capacity" in data:

        cap = to_int(data.get("capacity"))

        if cap is None or cap < 1:

            errors["capacity"] = (
                "Capacity must be a whole number, at least 1"
            )

        else:
            clean["capacity"] = cap

    # Payment validation
    if (
        creating
        or "payment_type" in data
        or "registration_fee" in data
    ):

        payment_type = data.get(
            "payment_type",
            (existing or {}).get("payment_type", "Free")
        )

        if payment_type not in ("Free", "Paid"):

            errors["payment_type"] = "Select Free or Paid"

        else:

            clean["payment_type"] = payment_type

            if payment_type == "Free":

                clean["registration_fee"] = 0

            else:

                fee = to_int(
                    data.get(
                        "registration_fee",
                        (existing or {}).get("registration_fee")
                    )
                )

                if fee is None or fee < 1:

                    errors["registration_fee"] = (
                        "Registration fee must be at least ₹1"
                    )

                else:
                    clean["registration_fee"] = fee

    # Participation type validation
    if (
        creating
        or "participation_type" in data
        or "min_team_size" in data
        or "max_team_size" in data
    ):

        participation_type = data.get(
            "participation_type",
            (existing or {}).get(
                "participation_type", "Individual"
            )
        )

        if participation_type not in (
            "Individual", "Team", "Both"
        ):

            errors["participation_type"] = (
                "Select Individual, Team or Both"
            )

        else:

            clean["participation_type"] = participation_type

            if participation_type == "Individual":

                clean["min_team_size"] = 1
                clean["max_team_size"] = 1

            else:

                min_size = to_int(
                    data.get(
                        "min_team_size",
                        (existing or {}).get("min_team_size", 2)
                    )
                )

                max_size = to_int(
                    data.get(
                        "max_team_size",
                        (existing or {}).get("max_team_size", 4)
                    )
                )

                if min_size is None or min_size < 2:

                    errors["min_team_size"] = (
                        "Minimum team size must be at least 2"
                    )

                if max_size is None or max_size < 2:

                    errors["max_team_size"] = (
                        "Maximum team size must be at least 2"
                    )

                if (
                    min_size is not None
                    and max_size is not None
                    and min_size > max_size
                ):

                    errors["max_team_size"] = (
                        "Maximum team size must be greater than "
                        "or equal to minimum"
                    )

                if (
                    "min_team_size" not in errors
                    and "max_team_size" not in errors
                ):

                    clean["min_team_size"] = min_size
                    clean["max_team_size"] = max_size

    # Combined validation
    merged = {**(existing or {}), **clean}

    # Event date cannot be in the past
    if "date" in clean and clean["date"] < today_str():

        errors["date"] = "Event date cannot be in the past"

    # End time validation
    if (
        "start_time" not in errors
        and "end_time" not in errors
    ):

        if (
            merged.get("start_time")
            and merged.get("end_time")
            and merged["end_time"] <= merged["start_time"]
        ):

            errors["end_time"] = (
                "End time must be after start time"
            )

    # Registration deadline validation
    if (
        "date" not in errors
        and "registration_deadline" not in errors
    ):

        if (
            merged.get("date")
            and merged.get("registration_deadline")
            and merged["registration_deadline"] > merged["date"]
        ):

            errors["registration_deadline"] = (
                "Deadline must be on or before the event date"
            )

    return clean, errors


# Get all events
@bp.get("")
def list_events():

    user = optional_user()
    is_admin = bool(user and user["role"] == "admin")

    today = today_str()
    q = {}

    if not is_admin:

        q["status"] = {"$ne": "cancelled"}
        q["date"] = {"$gte": today}

    search = (request.args.get("search") or "").strip()

    if search:

        q["title"] = {
            "$regex": re.escape(search),
            "$options": "i"
        }

    category = (request.args.get("category") or "").strip()

    if category:

        q["category"] = {
            "$regex": f"^{re.escape(category)}$",
            "$options": "i"
        }

    date = (request.args.get("date") or "").strip()

    if date:

        if not valid_date(date):
            return error("date must be YYYY-MM-DD", 400)

        q["date"] = (
            date if is_admin else {"$eq": date, "$gte": today}
        )

    status = (request.args.get("status") or "").strip()

    if is_admin and status:

        if status not in ("open", "closed", "cancelled"):
            return error("Invalid status", 400)

        q["status"] = status

    events = get_db().events.find(q).sort(
        [("date", 1), ("start_time", 1)]
    )

    return success("", {
        "events": [event_view(e) for e in events]
    })


# Get event categories
@bp.get("/categories")
def categories():

    cats = sorted(
        c for c in get_db().events.distinct("category") if c
    )

    return success("", {"categories": cats})


# Get single event details
@bp.get("/<event_id>")
def event_details(event_id):

    oid = to_oid(event_id)

    if not oid:
        return error("Invalid event id", 400)

    event = get_db().events.find_one({"_id": oid})

    if not event:
        return error("Event not found", 404)

    data = event_view(event)
    user = optional_user()

    if user and user["role"] == "participant":

        reg = get_db().registrations.find_one({
            "event_id": oid,
            "user_id": user["_id"]
        })

        data["my_registration"] = (
            {
                "id": str(reg["_id"]),
                "status": reg["status"]
            }
            if reg else None
        )

    return success("", {"event": data})


# Create event
@bp.post("")
@role_required("admin")
def create_event():

    data = request.get_json(silent=True) or {}

    clean, errors = validate_event(data)

    if errors:

        return error(
            "Please correct the highlighted fields",
            400,
            errors
        )

    now = utcnow()

    clean.update({
        "registered_count": 0,
        "status": "open",
        "created_by": g.user["_id"],
        "created_at": now
    })

    res = get_db().events.insert_one(clean)

    event = get_db().events.find_one({
        "_id": res.inserted_id
    })

    return success(
        "Event created",
        {"event": event_view(event)},
        201
    )


# Update event
@bp.put("/<event_id>")
@role_required("admin")
def update_event(event_id):

    oid = to_oid(event_id)

    if not oid:
        return error("Invalid event id", 400)

    db = get_db()

    event = db.events.find_one({"_id": oid})

    if not event:
        return error("Event not found", 404)

    if event["status"] == "cancelled":
        return error("A cancelled event cannot be edited", 409)

    data = request.get_json(silent=True) or {}

    clean, errors = validate_event(
        data,
        existing=event
    )

    # Status validation
    if "status" in data:

        if data["status"] in ("open", "closed"):

            clean["status"] = data["status"]

        else:

            errors["status"] = (
                "Status must be open or closed (use DELETE to cancel)"
            )

    if errors:

        return error(
            "Please correct the highlighted fields",
            400,
            errors
        )

    # Capacity check
    if "capacity" in clean:

        res = db.events.update_one(
            {
                "_id": oid,
                "registered_count": {
                    "$lte": clean["capacity"]
                }
            },
            {
                "$set": {
                    **clean,
                    "updated_at": utcnow()
                }
            }
        )

        if res.matched_count == 0:

            return error(
                "Capacity cannot be below the current registered count",
                409,
                {
                    "registered_count": event["registered_count"]
                }
            )

    else:

        db.events.update_one(
            {"_id": oid},
            {
                "$set": {
                    **clean,
                    "updated_at": utcnow()
                }
            }
        )

    updated_event = db.events.find_one({"_id": oid})

    return success(
        "Event updated",
        {"event": event_view(updated_event)}
    )


# Cancel event
@bp.delete("/<event_id>")
@role_required("admin")
def cancel_event(event_id):

    oid = to_oid(event_id)

    if not oid:
        return error("Invalid event id", 400)

    db = get_db()

    res = db.events.update_one(
        {
            "_id": oid,
            "status": {"$ne": "cancelled"}
        },
        {
            "$set": {
                "status": "cancelled",
                "registered_count": 0,
                "updated_at": utcnow()
            }
        }
    )

    if res.matched_count == 0:

        if db.events.find_one({"_id": oid}):

            return error("Event is already cancelled", 409)

        return error("Event not found", 404)

    db.registrations.update_many(
        {
            "event_id": oid,
            "status": {"$in": ["Registered", "Approved"]}
        },
        {
            "$set": {
                "status": "Cancelled",
                "updated_at": utcnow()
            }
        }
    )

    return success("Event cancelled", {})