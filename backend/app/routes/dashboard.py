from flask import Blueprint, request

from app.db import get_db
from app.utils.auth import role_required
from app.utils.helpers import to_oid, today_str
from app.utils.responses import success, error

bp = Blueprint("dashboard", __name__)


@bp.get("/dashboard")
@role_required("admin")
def dashboard():
    db = get_db()
    by_status = {"Registered": 0, "Approved": 0, "Cancelled": 0}
    for row in db.registrations.aggregate([{"$group": {"_id": "$status", "n": {"$sum": 1}}}]):
        by_status[row["_id"]] = row["n"]
    return success("", {
        "total_events": db.events.count_documents({}),
        "upcoming_events": db.events.count_documents({"date": {"$gte": today_str()}, "status": {"$ne": "cancelled"}}),
        "total_participants": db.users.count_documents({"role": "participant"}),
        "total_registrations": sum(by_status.values()),
        "registrations_by_status": by_status,
    })


@bp.get("/reports/registrations")
@role_required("admin")
def registration_report():
    db = get_db()
    q = {}
    event_id = request.args.get("event_id")
    if event_id:
        oid = to_oid(event_id)
        if not oid:
            return error("Invalid event id", 400)
        q["_id"] = oid

    counts = {}
    for row in db.registrations.aggregate([{"$group": {"_id": {"e": "$event_id", "s": "$status"}, "n": {"$sum": 1}}}]):
        counts[(row["_id"]["e"], row["_id"]["s"])] = row["n"]

    rows = []
    for e in db.events.find(q).sort("date", 1):
        reg, app_, can = (counts.get((e["_id"], s), 0) for s in ("Registered", "Approved", "Cancelled"))
        rows.append({
            "event_id": str(e["_id"]), "title": e["title"], "date": e["date"], "status": e["status"],
            "capacity": e["capacity"], "registered": reg, "approved": app_, "cancelled": can,
            "seats_left": max(e["capacity"] - (reg + app_), 0),
        })
    return success("", {"report": rows})
