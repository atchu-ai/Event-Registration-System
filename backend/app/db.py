from pymongo import MongoClient

_client = None
_db = None


def init_db(app):
    """One MongoClient per application + required indexes."""
    global _client, _db
    uri = app.config.get("MONGO_URI")
    if not uri:
        raise SystemExit("MONGO_URI is missing. Create backend/.env from .env.example")
    _client = MongoClient(uri, serverSelectionTimeoutMS=8000)
    _db = _client[app.config["DB_NAME"]]
    try:
        _db.users.create_index("email", unique=True)
        # blocks duplicate registrations for the same event + user
        _db.registrations.create_index([("event_id", 1), ("user_id", 1)], unique=True)
        _db.events.create_index([("date", 1), ("start_time", 1)])
    except Exception as exc:  # noqa
        raise SystemExit(
            "Cannot connect to MongoDB Atlas. Check MONGO_URI, DB user password "
            f"and Network Access (IP list).\nDetails: {type(exc).__name__}"
        )


def get_db():
    return _db
