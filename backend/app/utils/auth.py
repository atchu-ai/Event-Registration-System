from functools import wraps

from flask import g
from flask_jwt_extended import verify_jwt_in_request, get_jwt_identity

from app.db import get_db
from app.utils.helpers import to_oid
from app.utils.responses import error


def role_required(*roles):
    """Protects an API. No roles given = any logged-in user."""

    def decorator(fn):
        @wraps(fn)
        def wrapper(*args, **kwargs):
            verify_jwt_in_request()
            uid = to_oid(get_jwt_identity())
            user = get_db().users.find_one({"_id": uid}) if uid else None
            if not user:
                return error("Account not found", 401)
            if not user.get("is_active", True):
                return error("Account is deactivated", 403)
            if roles and user["role"] not in roles:
                return error("You do not have permission for this action", 403)
            g.user = user
            return fn(*args, **kwargs)

        return wrapper

    return decorator


def optional_user():
    """Returns the logged-in user if a valid token is sent, else None."""
    try:
        verify_jwt_in_request(optional=True)
        uid = to_oid(get_jwt_identity())
        if not uid:
            return None
        user = get_db().users.find_one({"_id": uid})
        return user if user and user.get("is_active", True) else None
    except Exception:  # noqa
        return None
