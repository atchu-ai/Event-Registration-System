import re

from flask import Blueprint, request

from app.db import get_db
from app.utils.auth import role_required
from app.utils.helpers import serialize, to_oid
from app.utils.responses import success, error

bp = Blueprint("participants", __name__)


@bp.get("")
@role_required("admin")
def list_participants():
    db = get_db()
    q = {"role": "participant"}
    search = (request.args.get("search") or "").strip()
    if search:
        rx = {"$regex": re.escape(search), "$options": "i"}
        q["$or"] = [{"name": rx}, {"email": rx}, {"organisation": rx}]

    counts = {}
    for row in db.registrations.aggregate([
        {"$match": {"status": {"$in": ["Registered", "Approved"]}}},
        {"$group": {"_id": "$user_id", "n": {"$sum": 1}}},
    ]):
        counts[row["_id"]] = row["n"]

    out = []
    for u in db.users.find(q).sort("created_at", -1):
        d = serialize(u)
        d["active_registrations"] = counts.get(u["_id"], 0)
        out.append(d)
    return success("", {"participants": out})


@bp.patch("/<user_id>")
@role_required("admin")
def set_active(user_id):
    oid = to_oid(user_id)
    if not oid:
        return error("Invalid participant id", 400)
    data = request.get_json(silent=True) or {}
    if not isinstance(data.get("is_active"), bool):
        return error("is_active must be true or false", 400, {"is_active": "Required boolean"})
    res = get_db().users.update_one({"_id": oid, "role": "participant"}, {"$set": {"is_active": data["is_active"]}})
    if res.matched_count == 0:
        return error("Participant not found", 404)
    return success("Participant updated", {"is_active": data["is_active"]})
