# Mini HR & Attendance Management System

[Open the live WorkTrack demo](https://hr-attendance-system-new.vercel.app/)

Use the test accounts below. Sessions expire after seven days. Please use fictional employee data only and log out when finished.

A small web app where an **administrator** manages employee accounts and reviews attendance, and **employees** check in and check out to record their working hours.

- **Frontend:** Next.js 16 (React 19), in `frontend/`
- **Backend:** Node.js + Express 5 REST API, in `backend/`
- **Database:** MongoDB (Atlas) with Mongoose
- **Security:** JWT in an httpOnly cookie, bcrypt password hashing, role-based access, zod validation, helmet, login rate limit

Clone the repository and follow the setup instructions below to run the app locally.

```sh
git clone https://github.com/Asamahamed/hr-attendance-system-new.git
cd hr-attendance-system-new
```

## Test logins (test data only)
| Role | Email | Password |
|---|---|---|
| Admin (Sanduni Fernando) | `admin@hr-demo.test` | `Admin@2027` |
| Employee | `nimal@hr-demo.test` | `Employee@2027` |
| Employee | `fathima@hr-demo.test` | `Employee@2027` |

The seed script creates these accounts plus about 4 weeks of sample attendance, so the monthly report has data. To try the **first-login flow**:
1. Log in as the admin and add a new employee.
2. Copy the temporary password, log out, and log in as that employee.
3. The app asks for a new password before anything else.

## Features
**Admin**
- Dashboard: summary cards (active, checked in now, present today, deactivated) and a live **"Checked in now"** list.
- Employee list with **search by name** and a status filter (active / deactivated).
- Add an employee:
  - an employee ID (`EMP-0003`, …) and a **temporary password** are generated
  - the password is shown once and only its hash is stored
- Employee profile: ID, name, email, phone, department, designation.
- Edit details, **deactivate / reactivate**, reset password.
- **Monthly report:** pick an employee and a month to see:
  - each day's sessions
  - each day's total
  - the month's total hours, days worked and average per day
  - a **bar chart of hours per day**
  - a **CSV download**

**Employee**
- **Check in / check out** with one big button on a card with a live clock. Times come from the server clock.
- Many sessions per day (for example morning and evening).
- Today's sessions with a live total, and history by month.
- Must change the temporary password at first login.

**Rules enforced on the server**
- An employee can't check in while already checked in, or check out without an open check-in. Both give a clear `409` error.
- Employees can only read and change **their own** attendance. The server uses the logged-in user, never an ID sent by the browser.
- Admin-only routes give `403` to employees.
- Deactivated users can't log in, and their open sessions stop working at once.

## Architecture
Full diagrams (system, request flow, data model, login flow, access rules): open [`docs/architecture.html`](docs/architecture.html) in a browser.

```mermaid
flowchart LR
  U[Admin / Employee<br/>browser] -- HTTPS --> F[Next.js frontend<br/>Vercel]
  F -- "rewrite /api/*" --> B[Express REST API<br/>Vercel]
  B -- Mongoose --> D[(MongoDB Atlas<br/>users · attendancesessions · counters)]
  subgraph API [Inside the API]
    direction TB
    S[helmet · CORS · JSON · cookies] --> A[requireAuth] --> P[requirePasswordChanged] --> R[requireRole] --> V[validate zod] --> C[controller] --> SV[service] --> M[model]
  end
  B -.- API
```

```mermaid
erDiagram
  USER ||--o{ ATTENDANCE_SESSION : "has many"
  USER {
    ObjectId _id
    string employeeId "unique EMP-0001"
    string fullName
    string email "unique"
    string phone
    string department
    string designation
    string role "admin | employee"
    string passwordHash "bcrypt"
    bool mustChangePassword
    bool isActive
    int tokenVersion
  }
  ATTENDANCE_SESSION {
    ObjectId _id
    ObjectId user "FK to USER"
    date checkIn
    date checkOut "null while working"
    string workDate "YYYY-MM-DD Sri Lanka"
    int durationMinutes
  }
```

## Project structure
```
backend/
  src/
    app.js                 Express app: security middleware, routes, error handler
    server.js              connects to MongoDB and starts the server
    config/                env settings, database connection
    models/                User, AttendanceSession, Counter (Mongoose schemas)
    middleware/            auth (JWT cookie, roles), validate (zod), error handler
    validators/schemas.js  every request rule in one place
    controllers/           auth, employees, attendance, reports
    services/              attendance logic (check-in/out, today, month report)
    utils/                 time (Sri Lanka time zone), passwords, CSV, errors
  scripts/seed.js          demo accounts + sample attendance
  tests/                   Jest + Supertest API tests (in-memory MongoDB)
frontend/
  app/                     pages: login, change-password, attendance, admin/*
  components/              layout, page guard, forms, tables
  lib/                     API helper, date/time formatting
```

## Database design
**users**: one document per admin or employee.
| Field | Notes |
|---|---|
| `employeeId` | unique, e.g. `EMP-0001` (made with an atomic counter) |
| `fullName`, `email`, `phone`, `department`, `designation` | `email` is unique and lowercase |
| `role` | `admin` or `employee` |
| `passwordHash` | bcrypt hash, never returned by the API |
| `mustChangePassword` | true after the account is created or the password is reset |
| `isActive` | false = deactivated (we never delete, so history is kept) |
| `tokenVersion` | goes up on password change or deactivation, so old login tokens stop working |

**attendancesessions**: one document per check-in.
| Field | Notes |
|---|---|
| `user` | reference to `users` |
| `checkIn`, `checkOut` | dates from the server clock; `checkOut` is `null` while working |
| `workDate` | the Sri Lanka date (`YYYY-MM-DD`) of the check-in, used for "today" and reports |
| `durationMinutes` | set at check-out |

**Indexes**
- `{ user, workDate, checkIn }`: fast "today" and monthly report queries.
- **Partial unique index** on `{ user }` where `checkOut` is `null`: the database itself allows only **one open session per user**, so even two check-in clicks at the same moment can't create two open sessions.

**Rules for time**
- All dates use Sri Lanka time (`Asia/Colombo`).
- A session belongs to the day it **started**.
- Report totals count finished sessions. A session still open is shown as "in progress".

## API
Base URL `/api`. Every error looks like `{ "error": { "code", "message", "details?" } }`.

| Method | Path | Access | Purpose |
|---|---|---|---|
| POST | `/auth/login` | public | log in (sets the cookie) |
| POST | `/auth/logout` | public | log out (clears the cookie) |
| GET | `/auth/me` | logged in | current user |
| POST | `/auth/change-password` | logged in | change the password (`currentPassword`, `newPassword`) |
| GET | `/employees?search=&status=&page=&limit=` | admin | list / search employees |
| POST | `/employees` | admin | create; returns `tempPassword` once |
| GET | `/employees/:id` | admin | profile |
| PATCH | `/employees/:id` | admin | edit details |
| PATCH | `/employees/:id/status` | admin | `{ isActive }` deactivate / reactivate |
| POST | `/employees/:id/reset-password` | admin | new temporary password |
| GET | `/dashboard/summary` | admin | dashboard numbers |
| GET | `/reports/attendance?employeeId=&month=YYYY-MM` | admin | monthly report (JSON) |
| GET | `/reports/attendance.csv?employeeId=&month=YYYY-MM` | admin | monthly report (CSV) |
| POST | `/attendance/check-in` | employee | start a session |
| POST | `/attendance/check-out` | employee | end the open session |
| GET | `/attendance/today` | employee | today's sessions and status |
| GET | `/attendance/history?month=YYYY-MM` | employee | own month history |

All routes except login, logout, me and change-password are blocked while the user still has a temporary password (`403 PASSWORD_CHANGE_REQUIRED`).

## Run it locally
**You need:** Node.js 20 or newer, and a MongoDB connection string (a free MongoDB Atlas cluster, or a local MongoDB).

**1. Backend**
```bash
cd backend
npm install
cp .env.example .env      # then fill in MONGODB_URI and JWT_SECRET
npm run seed              # demo accounts + sample attendance
npm run dev               # API on http://localhost:4000/api
```

**2. Frontend** (in a second terminal)
```bash
cd frontend
npm install
cp .env.example .env.local   # API_URL=http://localhost:4000
npm run dev                  # app on http://localhost:3000
```

**3. Tests** (no database setup needed: they start an in-memory MongoDB)
```bash
cd backend
npm test
```

## Environment variables
**backend/.env** (see `backend/.env.example`)
| Name | Required | Meaning |
|---|---|---|
| `MONGODB_URI` | yes | MongoDB connection string |
| `JWT_SECRET` | yes | long random string used to sign login tokens |
| `CORS_ORIGINS` | no | allowed frontend URL(s), comma separated, default `http://localhost:3000` |
| `PORT` | no | default `4000` |
| `NODE_ENV` | no | `production` on the server (turns on secure cookies) |
| `LOGIN_RATE_LIMIT` | no | login attempts per IP per 15 minutes, default `10` |
| `SEED_ADMIN_PASSWORD`, `SEED_EMPLOYEE_PASSWORD` | no | passwords for the seeded demo accounts |

**frontend/.env.local**
| Name | Required | Meaning |
|---|---|---|
| `API_URL` | Local or separate backend | backend URL without `/api`, e.g. `http://localhost:4000` |

## Live deployment

Vercel serves both applications from the repository root. The root vercel.json routes /api/* to Express and all other requests to Next.js. Set MONGODB_URI and JWT_SECRET in Production and leave API_URL unset. Allow the backend to connect in Atlas. Run the seed command once against an empty demo database. Running it again resets the sample accounts and attendance.

## Alternative deployment with Render
1. **MongoDB Atlas:**
   - create a free M0 cluster and a database user
   - allow network access from `0.0.0.0/0`
   - copy the connection string
2. **Render (backend):** the repo has a `render.yaml` Blueprint (Render → New → Blueprint picks it up and asks only for `MONGODB_URI` and `CORS_ORIGINS`; `JWT_SECRET` is generated). Or by hand:
   - New → Web Service → this repo, root directory `backend`
   - build command `npm install`, start command `npm start`
   - add the environment variables: `NODE_ENV=production`, `MONGODB_URI`, `JWT_SECRET`, `CORS_ORIGINS` (the Vercel URL)
   - after the first deploy, run `npm run seed` once from the Render shell, or locally with the same `MONGODB_URI`
3. **Vercel (frontend):**
   - import the repo, root directory `frontend`
   - add `API_URL` (the Render URL) **before** the first build: the `/api` rewrite is set at build time
   - deploy

The browser only talks to the Vercel site. Next.js forwards `/api/*` to Render, so the login cookie stays first-party.

Note: Render's free plan sleeps when idle, so the first request after a while can take up to a minute.

## Security notes
- Passwords are hashed with bcrypt (cost 12) using `bcryptjs`, a pure-JavaScript bcrypt with nothing to compile.
- Temporary passwords are random (10 characters, no look-alike characters).
- The login token is a JWT in an **httpOnly, SameSite=Lax** cookie (`Secure` in production):
  - JavaScript can't read it (protects against XSS)
  - it isn't sent on cross-site form posts (protects against CSRF)
- On every request the server re-loads the user. A deactivated user or an old token (after a password change) is refused immediately.
- The same error message is shown for a wrong email or a wrong password, so nobody can guess which emails exist.
- Failed logins are rate-limited (10 failed tries per 15 minutes per IP). Successful logins are not counted.
- Every input is validated on the server with zod. Unknown fields are rejected, so an admin can't sneak `role: "admin"` into a new employee.
- Search text is escaped before it goes into a database regex.
- Responses use `Cache-Control: no-store`.
- `helmet` sets security headers.
- Secrets live only in environment variables.

## Known limits / next steps
- If an employee forgets to check out, the session stays open until they check out. A next step would be an admin "close session" tool or an automatic cut-off.
- No email delivery of credentials: the admin copies the temporary password from the screen.
