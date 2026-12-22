import re

from flask import Blueprint, request, g
from pymongo import ReturnDocument
from pymongo.errors import DuplicateKeyError

from app.db import get_db
from app.utils.auth import role_required
from app.utils.helpers import serialize, to_oid, today_str, utcnow
from app.utils.responses import success, error

bp = Blueprint("registrations", __name__)

STATUSES = ("Registered", "Approved", "Cancelled")


def _release_seat(event_id, count=1):
    get_db().events.update_one(
        {
            "_id": event_id,
            "registered_count": {"$gte": count}
        },
        {
            "$inc": {"registered_count": -count}
        }
    )


def _validate_team(data, event):
    errors = {}

    team_name = str(data.get("team_name") or "").strip()
    members = data.get("team_members")

    if not team_name:
        errors["team_name"] = "Team name is required"

    if not isinstance(members, list):
        errors["team_members"] = "Team members must be a list"
        return None, errors

    total_members = len(members) + 1

    min_size = event.get("min_team_size", 2)
    max_size = event.get("max_team_size", 4)

    if total_members < min_size:
        errors["team_members"] = (
            f"Team must have at least {min_size} members including leader"
        )

    if total_members > max_size:
        errors["team_members"] = (
            f"Team cannot have more than {max_size} members including leader"
        )

    clean_members = []
    emails = set()

    leader_email = (
        g.user.get("email") or ""
    ).strip().lower()

    if leader_email:
        emails.add(leader_email)

    for index, member in enumerate(members):

        if not isinstance(member, dict):
            errors["team_members"] = "Invalid team member details"
            continue

        name = str(member.get("name") or "").strip()
        email = str(member.get("email") or "").strip().lower()

        if not name:
            errors["team_members"] = (
                f"Member {index + 1}: Name is required"
            )
            continue

        if not re.match(
            r"^[^@\s]+@[^@\s]+\.[^@\s]+$",
            email
        ):
            errors["team_members"] = (
                f"Member {index + 1}: Enter a valid email"
            )
            continue

        if email in emails:
            errors["team_members"] = (
                f"Duplicate email found: {email}"
            )
            continue

        emails.add(email)

        clean_members.append({
            "name": name,
            "email": email
        })

    if errors:
        return None, errors

    return {
        "team_name": team_name,
        "team_members": clean_members,
        "seat_count": total_members
    }, {}


# Participant registration - Free events
@bp.post("/events/<event_id>/register")
@role_required("participant")
def register_for_event(event_id):

    db = get_db()
    oid = to_oid(event_id)

    if not oid:
        return error("Invalid event id", 400)

    event = db.events.find_one({"_id": oid})

    if not event:
        return error("Event not found", 404)

    if event.get("payment_type", "Free") == "Paid":
        return error(
            "Please complete demo payment before registration",
            402
        )

    today = today_str()

    if event.get("status") == "cancelled":
        return error("Event is cancelled", 409)

    if event.get("status") != "open":
        return error("Registration is closed for this event", 409)

    if (
        event.get("registration_deadline", "") < today
        or event.get("date", "") < today
    ):
        return error("Registration deadline has passed", 409)

    data = request.get_json(silent=True) or {}

    participation_type = event.get(
        "participation_type", "Individual"
    )

    selected_type = data.get(
        "participation_type", "Individual"
    )

    if selected_type not in ("Individual", "Team"):
        return error("Invalid participation type", 400)

    if (
        participation_type == "Individual"
        and selected_type != "Individual"
    ):
        return error(
            "This event supports individual registration only",
            400
        )

    if (
        participation_type == "Team"
        and selected_type != "Team"
    ):
        return error(
            "This event supports team registration only",
            400
        )

    registration_data = {
        "participation_type": selected_type,
        "team_name": None,
        "team_members": [],
        "seat_count": 1
    }

    if selected_type == "Team":

        team_data, validation_errors = _validate_team(
            data, event
        )

        if validation_errors:
            return error(
                "Please correct team details",
                400,
                validation_errors
            )

        registration_data.update(team_data)

    existing = db.registrations.find_one({
        "event_id": oid,
        "user_id": g.user["_id"]
    })

    if existing and existing.get("status") != "Cancelled":
        return error(
            "You are already registered for this event",
            409
        )

    old_seats = (
        existing.get("seat_count", 1)
        if existing else 0
    )

    required_seats = registration_data["seat_count"]

    updated = db.events.find_one_and_update(
        {
            "_id": oid,
            "status": "open",
            "$expr": {
                "$gte": [
                    {
                        "$subtract": [
                            "$capacity",
                            "$registered_count"
                        ]
                    },
                    required_seats
                ]
            }
        },
        {
            "$inc": {
                "registered_count": required_seats
            }
        },
        return_document=ReturnDocument.AFTER
    )

    if updated is None:
        return error("Not enough seats available", 409)

    now = utcnow()

    try:

        if existing:

            result = db.registrations.update_one(
                {
                    "_id": existing["_id"],
                    "status": "Cancelled"
                },
                {
                    "$set": {
                        **registration_data,
                        "status": "Registered",
                        "registered_at": now,
                        "updated_at": now
                    },
                    "$unset": {
                        "payment": ""
                    }
                }
            )

            if result.matched_count == 0:
                _release_seat(oid, required_seats)

                return error(
                    "You are already registered for this event",
                    409
                )

            if old_seats:
                _release_seat(oid, old_seats)

        else:

            db.registrations.insert_one({
                "event_id": oid,
                "user_id": g.user["_id"],
                **registration_data,
                "status": "Registered",
                "registered_at": now,
                "updated_at": now
            })

    except DuplicateKeyError:

        _release_seat(oid, required_seats)

        return error(
            "You are already registered for this event",
            409
        )

    except Exception:

        _release_seat(oid, required_seats)
        raise

    latest_event = db.events.find_one({"_id": oid})

    seats_left = max(
        latest_event["capacity"] - latest_event["registered_count"],
        0
    )

    return success(
        "Registration successful",
        {
            "status": "Registered",
            "participation_type": selected_type,
            "team_name": registration_data["team_name"],
            "team_size": required_seats,
            "seats_left": seats_left
        },
        201
    )


# Demo payment - Paid events
@bp.post("/events/<event_id>/demo-payment")
@role_required("participant")
def demo_payment(event_id):

    db = get_db()
    oid = to_oid(event_id)

    if not oid:
        return error("Invalid event id", 400)

    event = db.events.find_one({"_id": oid})

    if not event:
        return error("Event not found", 404)

    if event.get("payment_type", "Free") != "Paid":
        return error(
            "This event does not require payment",
            400
        )

    if event.get("status") == "cancelled":
        return error("Event is cancelled", 409)

    if event.get("status") != "open":
        return error("Registration is closed", 409)

    today = today_str()

    if (
        event.get("registration_deadline", "") < today
        or event.get("date", "") < today
    ):
        return error("Registration deadline has passed", 409)

    data = request.get_json(silent=True) or {}

    payment_method = data.get("payment_method")
    payment_result = data.get("payment_result", "Success")

    if payment_method not in ("UPI", "Card", "Net Banking"):
        return error("Invalid payment method", 400)

    if payment_result not in ("Success", "Failed"):
        return error("Invalid payment result", 400)

    if payment_result == "Failed":
        return error(
            "Demo payment failed. Registration was not completed.",
            402
        )

    selected_type = data.get(
        "participation_type", "Individual"
    )

    event_type = event.get(
        "participation_type", "Individual"
    )

    if selected_type not in ("Individual", "Team"):
        return error("Invalid participation type", 400)

    if (
        event_type == "Individual"
        and selected_type != "Individual"
    ):
        return error("Individual registration only", 400)

    if (
        event_type == "Team"
        and selected_type != "Team"
    ):
        return error("Team registration only", 400)

    registration_data = {
        "participation_type": selected_type,
        "team_name": None,
        "team_members": [],
        "seat_count": 1
    }

    if selected_type == "Team":

        team_data, validation_errors = _validate_team(
            data, event
        )

        if validation_errors:
            return error(
                "Please correct team details",
                400,
                validation_errors
            )

        registration_data.update(team_data)

    existing = db.registrations.find_one({
        "event_id": oid,
        "user_id": g.user["_id"]
    })

    if existing and existing.get("status") != "Cancelled":
        return error(
            "You are already registered for this event",
            409
        )

    required_seats = registration_data["seat_count"]

    old_seats = (
        existing.get("seat_count", 1)
        if existing else 0
    )

    updated = db.events.find_one_and_update(
        {
            "_id": oid,
            "status": "open",
            "$expr": {
                "$gte": [
                    {
                        "$subtract": [
                            "$capacity",
                            "$registered_count"
                        ]
                    },
                    required_seats
                ]
            }
        },
        {
            "$inc": {
                "registered_count": required_seats
            }
        },
        return_document=ReturnDocument.AFTER
    )

    if updated is None:
        return error("Not enough seats available", 409)

    now = utcnow()

    fee = event.get("registration_fee", 0)
    amount = fee * required_seats

    payment_data = {
        "status": "Success",
        "method": payment_method,
        "amount": amount,
        "transaction_id": "DEMO-" + str(oid)[:8].upper(),
        "is_demo": True
    }

    try:

        if existing:

            result = db.registrations.update_one(
                {
                    "_id": existing["_id"],
                    "status": "Cancelled"
                },
                {
                    "$set": {
                        **registration_data,
                        "status": "Registered",
                        "payment": payment_data,
                        "registered_at": now,
                        "updated_at": now
                    }
                }
            )

            if result.matched_count == 0:
                _release_seat(oid, required_seats)

                return error(
                    "Registration already exists",
                    409
                )

            if old_seats:
                _release_seat(oid, old_seats)

        else:

            db.registrations.insert_one({
                "event_id": oid,
                "user_id": g.user["_id"],
                **registration_data,
                "status": "Registered",
                "payment": payment_data,
                "registered_at": now,
                "updated_at": now
            })

    except DuplicateKeyError:

        _release_seat(oid, required_seats)

        return error(
            "You are already registered",
            409
        )

    except Exception:

        _release_seat(oid, required_seats)
        raise

    latest_event = db.events.find_one({"_id": oid})

    seats_left = max(
        latest_event["capacity"] - latest_event["registered_count"],
        0
    )

    return success(
        "Demo payment successful. Registration completed.",
        {
            "payment": payment_data,
            "amount": amount,
            "team_size": required_seats,
            "seats_left": seats_left,
            "status": "Registered"
        },
        201
    )


# My registrations
@bp.get("/registrations/mine")
@role_required("participant")
def my_registrations():

    db = get_db()

    regs = list(
        db.registrations.find({
            "user_id": g.user["_id"]
        }).sort("registered_at", -1)
    )

    events = {
        e["_id"]: e
        for e in db.events.find({
            "_id": {
                "$in": [r["event_id"] for r in regs]
            }
        })
    }

    out = []

    for r in regs:

        d = serialize(r)
        e = events.get(r["event_id"])

        d["event"] = (
            serialize({
                k: e.get(k)
                for k in (
                    "_id",
                    "title",
                    "date",
                    "start_time",
                    "end_time",
                    "venue",
                    "status"
                )
            })
            if e else None
        )

        out.append(d)

    return success("", {"registrations": out})


# Cancel registration
@bp.patch("/registrations/<reg_id>/cancel")
@role_required()
def cancel_registration(reg_id):

    db = get_db()
    oid = to_oid(reg_id)

    if not oid:
        return error("Invalid registration id", 400)

    reg = db.registrations.find_one({"_id": oid})

    if not reg:
        return error("Registration not found", 404)

    if (
        g.user["role"] != "admin"
        and reg["user_id"] != g.user["_id"]
    ):
        return error(
            "You can cancel only your own registration",
            403
        )

    result = db.registrations.update_one(
        {
            "_id": oid,
            "status": {"$in": ["Registered", "Approved"]}
        },
        {
            "$set": {
                "status": "Cancelled",
                "updated_at": utcnow()
            }
        }
    )

    if result.modified_count == 0:
        return error("Registration is already cancelled", 409)

    _release_seat(
        reg["event_id"],
        reg.get("seat_count", 1)
    )

    return success(
        "Registration cancelled",
        {"status": "Cancelled"}
    )


# Approve registration
@bp.patch("/registrations/<reg_id>/approve")
@role_required("admin")
def approve_registration(reg_id):

    db = get_db()
    oid = to_oid(reg_id)

    if not oid:
        return error("Invalid registration id", 400)

    result = db.registrations.update_one(
        {
            "_id": oid,
            "status": "Registered"
        },
        {
            "$set": {
                "status": "Approved",
                "updated_at": utcnow()
            }
        }
    )

    if result.matched_count == 0:

        if db.registrations.find_one({"_id": oid}):
            return error(
                "Only a Registered booking can be approved",
                409
            )

        return error("Registration not found", 404)

    return success(
        "Registration approved",
        {"status": "Approved"}
    )


# Admin direct seat allocation
@bp.post("/registrations/allocate")
@role_required("admin")
def allocate_seat():

    db = get_db()

    data = request.get_json(silent=True) or {}

    event_id = data.get("event_id")
    student_email = str(
        data.get("student_email") or ""
    ).strip()

    if not event_id or not student_email:
        return error(
            "Event ID and student email are required",
            400
        )

    if not re.match(
        r"^[^@\s]+@[^@\s]+\.[^@\s]+$",
        student_email
    ):
        return error("Enter a valid student email", 400)

    event_oid = to_oid(event_id)

    if not event_oid:
        return error("Invalid event ID", 400)

    event = db.events.find_one({"_id": event_oid})

    if not event:
        return error("Event not found", 404)

    if event.get("participation_type", "Individual") != "Individual":
        return error(
            "Direct allocation is available only for individual events",
            400
        )

    today = today_str()

    if event.get("status") != "open":
        return error("Event registration is closed", 409)

    if (
        event.get("registration_deadline", "") < today
        or event.get("date", "") < today
    ):
        return error("Registration deadline has passed", 409)

    student = db.users.find_one({
        "email": {
            "$regex": "^" + re.escape(student_email) + "$",
            "$options": "i"
        },
        "role": "participant"
    })

    if not student:
        return error("Student not found", 404)

    existing = db.registrations.find_one({
        "event_id": event_oid,
        "user_id": student["_id"]
    })

    if existing and existing.get("status") != "Cancelled":
        return error(
            "Student is already registered for this event",
            409
        )

    updated_event = db.events.find_one_and_update(
        {
            "_id": event_oid,
            "status": "open",
            "$expr": {
                "$gt": [
                    "$capacity",
                    "$registered_count"
                ]
            }
        },
        {
            "$inc": {
                "registered_count": 1
            }
        },
        return_document=ReturnDocument.AFTER
    )

    if updated_event is None:
        return error("No seats available", 409)

    now = utcnow()

    registration_data = {
        "participation_type": "Individual",
        "team_name": None,
        "team_members": [],
        "seat_count": 1,
        "status": "Registered",
        "registered_at": now,
        "updated_at": now
    }

    try:

        if existing:

            result = db.registrations.update_one(
                {
                    "_id": existing["_id"],
                    "status": "Cancelled"
                },
                {
                    "$set": registration_data,
                    "$unset": {
                        "payment": ""
                    }
                }
            )

            if result.matched_count == 0:
                _release_seat(event_oid, 1)

                return error(
                    "Registration already exists",
                    409
                )

        else:

            db.registrations.insert_one({
                "event_id": event_oid,
                "user_id": student["_id"],
                **registration_data
            })

    except DuplicateKeyError:

        _release_seat(event_oid, 1)

        return error(
            "Student is already registered",
            409
        )

    except Exception:

        _release_seat(event_oid, 1)
        raise

    seats_left = (
        updated_event["capacity"]
        - updated_event["registered_count"]
    )

    return success(
        "Seat allocated successfully",
        {
            "student_name": student.get("name"),
            "student_email": student.get("email"),
            "event_name": event.get("title"),
            "status": "Registered",
            "seats_left": seats_left
        },
        201
    )


# Admin registration list
@bp.get("/registrations")
@role_required("admin")
def list_registrations():

    db = get_db()

    match = {}

    event_id = request.args.get("event_id")

    if event_id:

        eo = to_oid(event_id)

        if not eo:
            return error("Invalid event id", 400)

        match["event_id"] = eo

    status = request.args.get("status")

    if status:

        if status not in STATUSES:
            return error("Invalid status", 400)

        match["status"] = status

    pipeline = [
        {"$match": match},
        {
            "$lookup": {
                "from": "users",
                "localField": "user_id",
                "foreignField": "_id",
                "as": "user"
            }
        },
        {"$unwind": "$user"},
        {
            "$lookup": {
                "from": "events",
                "localField": "event_id",
                "foreignField": "_id",
                "as": "event"
            }
        },
        {"$unwind": "$event"}
    ]

    search = (
        request.args.get("search") or ""
    ).strip()

    if search:

        rx = {
            "$regex": re.escape(search),
            "$options": "i"
        }

        pipeline.append({
            "$match": {
                "$or": [
                    {"user.name": rx},
                    {"user.email": rx},
                    {"event.title": rx}
                ]
            }
        })

    pipeline.append({
        "$sort": {"registered_at": -1}
    })

    out = []

    for r in db.registrations.aggregate(pipeline):

        out.append({
            "id": str(r["_id"]),
            "status": r["status"],
            "registered_at": serialize(r["registered_at"]),

            "participation_type": r.get(
                "participation_type", "Individual"
            ),

            "team_name": r.get("team_name"),
            "team_members": r.get("team_members", []),
            "seat_count": r.get("seat_count", 1),

            "payment": r.get("payment"),

            "user": {
                k: r["user"].get(k)
                for k in (
                    "name",
                    "email",
                    "phone",
                    "organisation"
                )
            },

            "event": {
                "id": str(r["event"]["_id"]),
                "title": r["event"]["title"],
                "date": r["event"]["date"]
            }
        })

    return success(
        "",
        {"registrations": out}
    )