# Sweety – Blood Glucose Tracker

Sweety is a small full-stack web app where a person with diabetes records up to **four blood glucose readings a day** and views **daily, month-to-date and monthly reports**.

| Layer    | Tech |
|----------|------|
| API      | Node.js 18+, Express 4, JWT auth, bcrypt |
| Database | PostgreSQL 14+ (`pg`, plain SQL, no ORM) |
| Client   | React 18, Vite, React Router, Axios, Recharts |
| Tests    | Jest + Supertest (unit tests and API integration tests against a real PostgreSQL test database) |

![Readings page](docs/screenshots/02-readings.png)

## Features

- **Sign up / log in** with name, email and password. Passwords are hashed with bcrypt; the API issues a JWT and every reading query is scoped to the logged-in user.
- **Add, view, edit and delete readings.** Each reading has a date, one of four slots (Morning (fasting), After breakfast, After lunch, After dinner) and a value in mg/dl.
- **Validation** on both client and server, with the exact messages from the brief:

  | Rule | Message |
  |------|---------|
  | Value is required | Please enter a glucose value. |
  | Whole number between 40 and 600 | Value must be between 40 and 600 mg/dl. |
  | One reading per slot per day | You already have an After lunch reading for this date. |
  | Maximum 4 readings per day | You can add only 4 readings per day. |
  | Date cannot be in the future | Date cannot be in the future. |

  The database also enforces these with a `UNIQUE (user_id, reading_date, slot)` constraint and a `CHECK (value_mgdl BETWEEN 40 AND 600)`, so the rules hold even if the API is bypassed or two requests race.
- **Reports** with highest, lowest, average (1 decimal) and count, plus a friendly empty state:
  - Daily: the selected date, listing each reading with its slot
  - Month-to-date: 1st of the month to the selected date
  - Monthly: the whole previous month
- **Bonus:** pagination on `GET /readings?page=1&limit=20` and a Recharts line chart of readings over the month.

## Project structure

```
sweety/
├── server/                     Express API
│   ├── src/
│   │   ├── config/env.js       Environment loading and validation
│   │   ├── constants/          Slots, limits, report types
│   │   ├── controllers/        HTTP layer (parse request, send response)
│   │   ├── services/           Business logic and SQL
│   │   ├── validators/         Input validation and all user-facing messages
│   │   ├── middleware/         JWT auth, error handling
│   │   ├── routes/             Route definitions
│   │   ├── utils/              Date helpers, AppError, asyncHandler
│   │   ├── db/                 Pool, schema.sql, migrate and seed scripts
│   │   ├── app.js              Express app factory (used by tests)
│   │   └── server.js           Entry point
│   └── tests/{unit,integration}
├── client/                     React app (Vite)
│   └── src/{api,components,context,pages,utils,constants}
├── docs/screenshots/
└── docker-compose.yml          Optional local PostgreSQL
```

## Getting started

### 1. Prerequisites

- Node.js 18 or newer
- PostgreSQL 14 or newer (installed locally **or** via Docker)

### 2. Install dependencies

```bash
git clone <your-repo-url> sweety
cd sweety
npm run install:all          # installs server and client dependencies
```

### 3. Set up the database

**Option A – Docker (quickest)**

```bash
docker compose up -d         # starts PostgreSQL with databases "sweety" and "sweety_test"
```

**Option B – local PostgreSQL**

```bash
psql -U postgres -c "CREATE USER sweety WITH PASSWORD 'sweety';"
psql -U postgres -c "CREATE DATABASE sweety OWNER sweety;"
psql -U postgres -c "CREATE DATABASE sweety_test OWNER sweety;"
```

### 4. Configure environment variables

```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```

Set `JWT_SECRET` in `server/.env` to a long random string. Every variable is documented in the two `.env.example` files.

### 5. Create the tables and the demo user

```bash
npm run db:setup             # = npm run db:migrate + npm run db:seed (inside /server)
```

The seed creates a demo account with realistic readings from the 1st of the previous month up to today, so every report has data:

> **Email:** `demo@sweety.app` **Password:** `Demo@1234`

Re-running the seed resets the demo user's data.

### 6. Run the app

In two terminals:

```bash
npm run dev:server           # API on http://localhost:5000/api
npm run dev:client           # React app on http://localhost:5173
```

### 7. Run the tests

```bash
cd server
npm test                     # all tests (needs TEST_DATABASE_URL)
npm run test:unit            # only unit tests, no database needed
npm run test:integration     # only API tests
```

Integration tests run against `TEST_DATABASE_URL`, which is **truncated before every test**; never point it at real data. If `TEST_DATABASE_URL` is not set the integration suite is skipped.

What is tested: every validation rule and message, report date ranges (including January → December and leap years), time-zone handling of "today", bcrypt storage, login, auth protection, per-user data isolation, editing without tripping the duplicate rule, pagination, and report statistics with 1-decimal rounding.

## API reference

All endpoints except register, login and health need `Authorization: Bearer <token>`.

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET    | `/api/health` | Health check |
| POST   | `/api/auth/register` | `{ name, email, password }` → `{ user, token }` |
| POST   | `/api/auth/login` | `{ email, password }` → `{ user, token }` |
| GET    | `/api/auth/me` | Current user |
| GET    | `/api/readings?page=1&limit=20&from=&to=` | Paginated readings, newest first; `limit` max 100; `from`/`to` optional (YYYY-MM-DD) |
| POST   | `/api/readings` | `{ date, slot, value }` → created reading |
| GET    | `/api/readings/:id` | One reading |
| PUT    | `/api/readings/:id` | `{ date, slot, value }` → updated reading |
| DELETE | `/api/readings/:id` | 204 No Content |
| GET    | `/api/reports/daily?date=YYYY-MM-DD` | Daily report |
| GET    | `/api/reports/month-to-date?date=YYYY-MM-DD` | 1st of month → date |
| GET    | `/api/reports/monthly?date=YYYY-MM-DD` | Whole previous month |

`slot` is one of `MORNING_FASTING`, `AFTER_BREAKFAST`, `AFTER_LUNCH`, `AFTER_DINNER`.

Errors share one shape:

```json
{ "error": { "message": "Date cannot be in the future.", "field": "date", "fields": { "date": "Date cannot be in the future." } } }
```

Status codes: `400` validation, `401` not logged in / bad credentials, `404` not found (also for another user's reading, so ids are not leaked), `409` business-rule conflict (duplicate slot, daily limit, email taken).

Example report response:

```json
{
  "data": {
    "type": "month-to-date",
    "selectedDate": "2026-10-15",
    "range": { "from": "2026-10-01", "to": "2026-10-15" },
    "summary": { "count": 52, "highest": 248, "lowest": 71, "average": 146.3 },
    "readings": [ { "id": 1, "date": "2026-10-01", "slot": "MORNING_FASTING", "slotLabel": "Morning (fasting)", "value": 104 } ]
  }
}
```

## Screenshots

| | |
|---|---|
| ![Login](docs/screenshots/01-login.png) | ![Validation](docs/screenshots/03-validation.png) |
| ![Daily report](docs/screenshots/04-report-daily.png) | ![Month-to-date report](docs/screenshots/05-report-month-to-date.png) |
| ![Monthly report](docs/screenshots/06-report-monthly.png) | ![Mobile](docs/screenshots/07-mobile.png) |

## Notes

### Assumptions

- **What "today" means.** The server decides whether a date is in the future using `APP_TIMEZONE` (default `Asia/Kolkata`). The client uses the browser's local date for the date pickers. For a user in a very different time zone the two could disagree around midnight; a per-user time zone setting would fix this.
- **Dates are calendar dates, not timestamps.** They travel as `YYYY-MM-DD` strings end to end and are stored as `DATE`, so readings never shift a day because of time zones.
- **Rule order.** With exactly four slots and one reading per slot, a fifth reading is always also a duplicate slot. When a day already has four readings the API returns "You can add only 4 readings per day." because it is the more useful message; otherwise a taken slot returns the duplicate-slot message.
- **Value input.** Only whole numbers are accepted. Decimals (e.g. `120.5`), negatives and text fail with the 40–600 message, as the brief groups "whole number" and "range" into one rule.
- **Editing** re-checks all rules but ignores the reading being edited, so you can change a value without "duplicating" yourself.
- **Reports** reject a future selected date (consistent with readings) and default to today when no date is passed.
- **Passwords** must be at least 8 characters with a letter and a number (the brief did not specify; bcrypt only uses the first 72 bytes, so that is the maximum).
- **Status colours** (low below 70, high above 130 fasting or above 180 after meals) are visual hints using common general thresholds, not medical advice.
- **Sessions** use a JWT stored in `localStorage` with a 1-day expiry; an expired token logs the user out automatically.

### What I'd improve with more time

- Store the JWT in an httpOnly cookie with refresh tokens instead of `localStorage`.
- Per-user time zone and unit preference (mg/dl or mmol/L) and configurable target ranges.
- Versioned migrations (e.g. node-pg-migrate) instead of a single idempotent schema file.
- Frontend tests (Vitest + React Testing Library) and an end-to-end flow with Playwright.
- CI on GitHub Actions running lint and tests against a PostgreSQL service container.
- CSV/PDF export of reports to share with a doctor, and reminders for missed slots.
- OpenAPI documentation for the API.
