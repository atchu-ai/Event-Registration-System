from flask import Blueprint, request, g
from flask_jwt_extended import create_access_token
from pymongo.errors import DuplicateKeyError
from werkzeug.security import generate_password_hash, check_password_hash

from app.db import get_db
from app.utils.auth import role_required
from app.utils.helpers import EMAIL_RE, utcnow, serialize
from app.utils.responses import success, error

bp = Blueprint("auth", __name__)


def user_view(u):
    return serialize({k: u.get(k) for k in ("_id", "name", "email", "phone", "organisation", "role")})


@bp.post("/register")
def register():
    data = request.get_json(silent=True) or {}
    name = str(data.get("name") or "").strip()
    email = str(data.get("email") or "").strip().lower()
    phone = str(data.get("phone") or "").strip()
    organisation = str(data.get("organisation") or "").strip()
    password = str(data.get("password") or "")

    errors = {}
    if not name:
        errors["name"] = "Name is required"
    if not EMAIL_RE.match(email):
        errors["email"] = "Enter a valid email"
    if not (phone.isdigit() and 10 <= len(phone) <= 15):
        errors["phone"] = "Phone must be 10 to 15 digits"
    if not organisation:
        errors["organisation"] = "Organisation is required"
    if len(password) < 6:
        errors["password"] = "Password must be at least 6 characters"
    if errors:
        return error("Please correct the highlighted fields", 400, errors)

    doc = {
        "name": name, "email": email, "phone": phone, "organisation": organisation,
        "password_hash": generate_password_hash(password),
        "role": "participant", "is_active": True, "created_at": utcnow(),
    }
    try:
        res = get_db().users.insert_one(doc)
    except DuplicateKeyError:
        return error("Email is already registered", 409, {"email": "Email is already registered"})
    return success("Registration successful", {"id": str(res.inserted_id)}, 201)


@bp.post("/login")
def login():
    data = request.get_json(silent=True) or {}
    email = str(data.get("email") or "").strip().lower()
    password = str(data.get("password") or "")
    if not email or not password:
        return error("Email and password are required", 400)

    user = get_db().users.find_one({"email": email})
    if not user or not check_password_hash(user["password_hash"], password):
        return error("Invalid email or password", 401)
    if not user.get("is_active", True):
        return error("Account is deactivated", 403)

    token = create_access_token(identity=str(user["_id"]))
    return success("Login successful", {"token": token, "user": user_view(user)})


@bp.get("/me")
@role_required()
def me():
    return success("", {"user": user_view(g.user)})
