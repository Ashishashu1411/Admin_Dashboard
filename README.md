# Gautam Buddha University (GBU) Service & Maintenance Management System

Full project with:
- React + Vite frontend (`client/`)
- MySQL backend (`server-mysql/`) using Node.js + Express + JWT + RBAC

## Frontend (React Vite)
Path: `client/`

### Run frontend
```bash
cd client
npm install
npm run dev
```

Frontend URL:
- `http://localhost:5173`

Seed credentials:
- `admin@gbu.ac.in` / `Password123!`
- `vendor@gbu.ac.in` / `Password123!`
- `tech@gbu.ac.in` / `Password123!`
- `student@gbu.ac.in` / `Password123!`
- `faculty@gbu.ac.in` / `Password123!`
- `caretaker@gbu.ac.in` / `Password123!`
- `warden@gbu.ac.in` / `Password123!`

## MySQL Backend
Path: `server-mysql/`

### 1) Configure env
Copy `server-mysql/.env.example` to `server-mysql/.env` and set MySQL credentials.

### 2) Install dependencies
```bash
cd server-mysql
npm install
```

### 3) Initialize DB schema
```bash
npm run init-db
```

If you already imported old schema in phpMyAdmin, also run:
- `server-mysql/sql/migration_otp_phone.sql`
- `server-mysql/sql/migration_roles_location.sql`

### 4) Seed data
```bash
npm run seed
```

### 5) Run server
```bash
npm run dev
```

Backend URL:
- `http://localhost:5001`
- Health: `http://localhost:5001/api/health`

## MySQL API Modules
- Auth: `/api/auth`
- Complaints: `/api/complaints`
- Assignments: `/api/assignments`
- Inventory: `/api/inventory`
- Feedback: `/api/feedback`
- Vendor: `/api/vendor`
- Billing: `/api/billing`

## Notes
- Existing Mongo backend remains in `server/`.
- New MySQL backend is added in `server-mysql/` as requested.
- Frontend is now React + Vite based (static `app.js/register.js` is no longer the primary UI).
- Forgot password OTP flow is implemented (`email + phone`). In local dev, OTP is also returned as `otpPreview` for testing.
- Complaint location now supports `Hostel` / `Department` with admin-managed options.
- Roles now include `student`, `faculty`, `caretaker`, `warden` (legacy `user` is migrated to `student`).
- One-click startup helper: `start.bat`
