"""Creates (or resets) the admin account. Run once:  python seed_admin.py"""
import os
from pymongo import MongoClient
from werkzeug.security import generate_password_hash
from dotenv import load_dotenv

from app.utils.helpers import utcnow

load_dotenv()

email = os.getenv("ADMIN_EMAIL", "admin@events.test").strip().lower()
password = os.getenv("ADMIN_PASSWORD")
if not password:
    raise SystemExit("Set ADMIN_PASSWORD in backend/.env first.")

client = MongoClient(os.getenv("MONGO_URI"), serverSelectionTimeoutMS=8000)
db = client[os.getenv("DB_NAME", "event_portal")]
db.users.create_index("email", unique=True)

db.users.update_one(
    {"email": email},
    {
        "$set": {
            "name": "Administrator",
            "password_hash": generate_password_hash(password),
            "role": "admin",
            "is_active": True,
        },
        "$setOnInsert": {"phone": "", "organisation": "", "created_at": utcnow()},
    },
    upsert=True,
)
print(f"Admin ready -> {email}")
