# Event Registration and Management System

Admins create events with capacity and deadlines; participants register; admins approve or cancel.
Capacity is never exceeded (atomic seat reservation in MongoDB).

**Stack:** React (Vite) · Flask (Blueprints) · MongoDB Atlas · JWT · Bootstrap

## Features
- Admin (seeded) and Participant panels, JWT auth, role checks on the backend
- Events: create, edit, cancel, search by title / category / date, seats left
- Registration: one per participant per event, atomic capacity check, re-register after cancel
- Admin: approve / cancel registrations, activate / deactivate participants, dashboard, report

## Setup

### 1. Backend
```bash
cd backend
python -m venv venv
venv\Scripts\activate          # Windows   (Mac/Linux: source venv/bin/activate)
pip install -r requirements.txt
copy .env.example .env         # then fill MONGO_URI, JWT_SECRET_KEY, ADMIN_PASSWORD
python seed_admin.py           # creates the admin account
python run.py                  # http://localhost:5000
```

### 2. Frontend
```bash
cd frontend
npm install
npm run dev                    # http://localhost:5173
```

## API (base `/api`)
| Method | Endpoint | Access |
|---|---|---|
| POST | /auth/register, /auth/login | Public |
| GET | /auth/me | Auth |
| GET | /events (?search=&category=&date=), /events/{id}, /events/categories | Public |
| POST / PUT / DELETE | /events, /events/{id} (DELETE = cancel) | Admin |
| POST | /events/{id}/register | Participant |
| GET | /registrations/mine | Participant |
| PATCH | /registrations/{id}/cancel | Owner or Admin |
| GET | /registrations (?event_id=&status=&search=) | Admin |
| PATCH | /registrations/{id}/approve | Admin |
| GET | /participants, PATCH /participants/{id} | Admin |
| GET | /dashboard, /reports/registrations | Admin |

## Indexes
- `users.email` unique
- `registrations (event_id, user_id)` unique

## Known limitations
- Prototype: no email notifications, no CSV export.
- Tokens are kept in localStorage.
