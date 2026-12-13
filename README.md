# 🎟️ EventFlow: Event Ticket Booking System

A full-stack event ticketing application built for the **Incubyte Software Craftsperson Apprentice
TDD kata**. Visitors browse and search events, registered users book and cancel tickets, and
administrators manage events and seats. Booking rules are enforced on the server inside **MongoDB
transactions**, including protection against overselling when many people book the last seats at once.

**Stack:** React + Vite + Tailwind CSS · Node.js + Express · **MongoDB Atlas + Mongoose** · JWT + bcrypt · Jest + Supertest · Vitest + React Testing Library · GitHub Actions

---

## Table of contents

1. [Project overview](#1-project-overview)
2. [Technology stack](#2-technology-stack)
3. [Architecture](#3-architecture)
4. [MongoDB Atlas setup (overview)](#4-mongodb-atlas-setup-overview)
5. [Create an Atlas cluster](#5-create-an-atlas-cluster)
6. [Create a database user](#6-create-a-database-user)
7. [Configure network access](#7-configure-network-access)
8. [Get the connection string](#8-get-the-connection-string)
9. [Configure `.env`](#9-configure-env)
10. [Install backend dependencies](#10-install-backend-dependencies)
11. [Install frontend dependencies](#11-install-frontend-dependencies)
12. [Seed MongoDB](#12-seed-mongodb)
13. [Run the backend](#13-run-the-backend)
14. [Run the frontend](#14-run-the-frontend)
15. [API documentation](#15-api-documentation)
16. [Database collections and relationships](#16-database-collections-and-relationships)
17. [Booking transactions explained](#17-booking-transactions-explained)
18. [Testing](#18-testing)
19. [Sample development credentials](#19-sample-development-credentials)
20. [Deployment](#20-deployment)
21. [My AI Usage](#21-my-ai-usage)
22. [Design decisions and future improvements](#22-design-decisions-and-future-improvements)

---

## 1. Project overview

EventFlow has two parts:

- **`backend/`**: a REST API (Express + Mongoose) that owns all data and business rules.
- **`frontend/`**: a React single-page app (Vite + Tailwind) that talks to the API.

The API never trusts the browser: every rule (valid ticket counts, seat limits, past events,
ownership, admin-only actions) is checked on the server.

**Features**

- **Visitors:** landing page with search and categories; event list with filters (name, venue, category, date range, price range) kept in the URL; event details with live availability.
- **Users:** registration and login with validation; quantity selector with a live total. The Book button is disabled when the event is sold out, has started, or the visitor is not logged in. "My bookings" lists bookings, with a confirmation dialog before cancelling.
- **Admins:** dashboard with totals and per-event sales; create, edit and delete events; add seats. Events that have bookings cannot be deleted.
- **Quality:** layered architecture, central error handling, transactions with atomic seat updates, rate-limited auth, Helmet and CORS, accessible UI, CI with a real MongoDB replica set.

## 2. Technology stack

| Layer | Technology | Why |
|---|---|---|
| Frontend | React 18, Vite 6, React Router 6, Axios, Context API, Tailwind CSS v4 | Fast dev loop, simple routing, one place for auth state |
| Backend | Node.js 20+, Express 4 | Small, explicit, easy to test with Supertest |
| Database | **MongoDB Atlas** (replica set) + **Mongoose 8** | Managed database with multi-document transactions; Mongoose adds schemas, validation and indexes |
| Validation | zod (requests) + Mongoose schema validators (documents) | Validation at the edge and again before data is stored |
| Auth | JWT (`jsonwebtoken`), bcrypt (`bcryptjs`) | Stateless tokens, salted password hashes |
| Security | helmet, cors, express-rate-limit | Sensible HTTP defaults, brute-force protection |
| Testing | Jest + Supertest + **mongodb-memory-server (replica set)**; Vitest + React Testing Library | Real MongoDB with transactions in tests, no manual setup |
| Tooling | ESLint 9, Prettier, GitHub Actions, Docker Compose (optional local MongoDB) | Consistent code, automated checks |

## 3. Architecture

```
 React SPA ──HTTP/JSON──▶ Express app
 (pages → services/axios)   routes ─▶ middleware (authenticate, authorize, validate, rate limit)
                                   ─▶ controllers (HTTP only)
                                   ─▶ services (business rules, transactions)
                                   ─▶ Mongoose models ─▶ MongoDB Atlas (replica set)
```

- **`config/database.js`**: `connectDatabase(uri)` connects with `mongoose.connect()`, logs disconnects and reconnects, and builds indexes. `server.js` starts listening **only after** it succeeds.
- **Models** (`src/models`): `User`, `Event`, `Booking`, with schema validation and indexes.
- **Services** hold all business logic; **controllers** only translate HTTP. **Serializers** map documents to the API contract (e.g. `eventCode` → `code`, `date` → `startsAt`), so the frontend is independent of database field names.
- **Errors**: services throw `AppError` (status + code + message); one error handler returns `{ "error": { code, message, details? } }`. Unexpected errors become a generic 500.

```
incubyte-event-ticket-booking/
├── backend/
│   ├── scripts/seed.js            # repeatable seed (admin, demo user, 10 events)
│   ├── src/
│   │   ├── config/                # env.js, database.js
│   │   ├── models/                # User, Event, Booking (Mongoose)
│   │   ├── controllers/ routes/ middleware/ services/ validators/ utils/
│   │   └── app.js
│   ├── tests/                     # integration (Supertest + MongoDB replica set), unit, helpers, setup
│   └── server.js
├── frontend/                      # src/{components,pages,layouts,context,hooks,services,utils}, tests/
├── docs/                          # test report, Git/TDD workflow
├── prompts/                       # AI chat history (see prompts/README.md)
├── screenshots/
├── .github/workflows/ci.yml
└── docker-compose.yml             # optional local MongoDB replica set
```

## 4. MongoDB Atlas setup (overview)

> **Transactions need a replica set.** Booking and cancellation use multi-document transactions.
> Every MongoDB Atlas cluster, including the free **M0** tier, is a replica set, so they work out of
> the box. A plain standalone `mongod` does **not** support transactions; for local use, run the
> provided Docker replica set (§9).

You need: a cluster (§5), a database user (§6), network access (§7) and the connection string (§8).

## 5. Create an Atlas cluster

1. Sign in at [cloud.mongodb.com](https://cloud.mongodb.com) and create (or open) a **Project**.
2. Click **Create** (or **Build a Database**), choose the free **M0** tier, a cloud provider and a nearby region (e.g. Mumbai `ap-south-1`).
3. Name the cluster (e.g. `eventflow`) and create it. Provisioning takes a few minutes.

## 6. Create a database user

1. In the project sidebar open **Security → Database Access → Add New Database User**.
2. Authentication method: **Password**. Enter a username and a strong password. Avoid `@ : / ? # [ ]` in the password, or URL-encode them in the connection string.
3. Database user privileges: **Read and write to any database** (or a custom role limited to `incubyte_booking` and `incubyte_booking_test`).
4. Save. These are the credentials that go into `MONGODB_URI`. They are **not** your Atlas login.

## 7. Configure network access

1. Open **Security → Network Access → Add IP Address**.
2. For local development choose **Add Current IP Address**.
3. For a hosted backend (Render, Railway…) whose IP changes, you can allow `0.0.0.0/0` (anywhere). The database user's password then becomes the main protection, so keep it strong.
4. Changes can take a minute to apply. A connection timeout usually means your IP is not on this list.

## 8. Get the connection string

1. On the cluster, click **Connect → Drivers** (Node.js).
2. Copy the string, which looks like:
   `mongodb+srv://<username>:<password>@eventflow.xxxxx.mongodb.net/?retryWrites=true&w=majority`
3. Replace `<username>` and `<password>`, and **add the database name** after `.net/`:
   `mongodb+srv://jemil:S3cret@eventflow.xxxxx.mongodb.net/incubyte_booking?retryWrites=true&w=majority`

The `incubyte_booking` database and its collections are created automatically on first use.

## 9. Configure `.env`

```bash
cp backend/.env.example backend/.env      # Windows: copy backend\.env.example backend\.env
cp frontend/.env.example frontend/.env
```

`backend/.env`:

```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb+srv://YOUR_USERNAME:YOUR_PASSWORD@YOUR_CLUSTER.mongodb.net/incubyte_booking
JWT_SECRET=replace_with_a_secure_secret
JWT_EXPIRES_IN=1d
CLIENT_URL=http://localhost:5173
SEED_ADMIN_EMAIL=admin@eventflow.dev
SEED_ADMIN_PASSWORD=Admin@12345
SEED_USER_EMAIL=user@eventflow.dev
SEED_USER_PASSWORD=User@12345
```

- `JWT_SECRET`: generate one with `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`. Required; at least 32 characters in production.
- `CLIENT_URL`: the frontend origin(s) allowed by CORS (comma-separated).
- `TEST_MONGODB_URI` (optional): see §18.

`frontend/.env`: `VITE_API_URL=http://localhost:5000/api`

`.env` files are git-ignored. **Never commit real credentials.**

**Local MongoDB instead of Atlas (optional):**

```bash
docker compose up -d      # MongoDB 7 as single-node replica set "rs0"
# then in backend/.env:
MONGODB_URI=mongodb://localhost:27017/incubyte_booking?replicaSet=rs0
```

## 10. Install backend dependencies

```bash
cd backend
npm install
```

Node.js 20 or newer is required.

## 11. Install frontend dependencies

```bash
cd frontend
npm install
```

## 12. Seed MongoDB

```bash
cd backend
npm run seed
```

This creates 10 upcoming events across all 7 categories, with different venues, prices (including a
free workshop) and seat counts (including one with 3 seats and one sold out). It also creates the admin
and demo user from the `SEED_*` variables. It is **repeatable**: users are matched by email and events
by event code, so nothing is duplicated, and seat counts of existing events are not reset. Event dates
are relative to the seed date, so re-run it if they have passed.

## 13. Run the backend

```bash
cd backend
npm run dev        # or: npm start
```

You should see `EventFlow API listening on http://localhost:5000`. If the database cannot be reached,
the server prints the error and exits instead of starting half-working.
Health check: `curl http://localhost:5000/api/health` → `{"status":"ok"}`.

## 14. Run the frontend

```bash
cd frontend
npm run dev        # http://localhost:5173
npm run build      # production build into dist/
```

## 15. API documentation

Base URL `http://localhost:5000/api`. Protected routes need `Authorization: Bearer <token>`.
Resource ids are MongoDB ObjectIds; a malformed id returns `404` (never a 500).

**Error format:**

```json
{ "error": { "code": "VALIDATION_ERROR", "message": "Ticket count must be at least 1",
             "details": [{ "field": "tickets", "message": "Ticket count must be at least 1" }] } }
```

| Status | Codes |
|---|---|
| 400 | `VALIDATION_ERROR`, `INVALID_JSON` |
| 401 | `AUTH_REQUIRED`, `INVALID_TOKEN`, `INVALID_CREDENTIALS` |
| 403 | `FORBIDDEN`, `NOT_BOOKING_OWNER` |
| 404 | `EVENT_NOT_FOUND`, `BOOKING_NOT_FOUND`, `ROUTE_NOT_FOUND` |
| 409 | `DUPLICATE_EVENT_CODE`, `EMAIL_ALREADY_REGISTERED`, `INSUFFICIENT_SEATS`, `SOLD_OUT`, `EVENT_ALREADY_STARTED`, `BOOKING_ALREADY_CANCELLED`, `EVENT_HAS_BOOKINGS` |
| 429 | `TOO_MANY_REQUESTS` (login/registration) |

| Method | Route | Access | Purpose |
|---|---|---|---|
| POST | `/auth/register` | Public | Create a USER account |
| POST | `/auth/login` | Public | Log in, get a JWT |
| GET | `/auth/me` | User | Current user (restores the SPA session) |
| GET | `/events` | Public | Upcoming events, soonest first |
| GET | `/events/search` | Public | Search upcoming events |
| GET | `/events/:id` | Public | One event |
| POST | `/events` | Admin | Create event |
| PUT | `/events/:id` | Admin | Update event details |
| DELETE | `/events/:id` | Admin | Delete an event without bookings |
| POST | `/events/:id/add-seats` | Admin | Add seats |
| POST | `/events/:id/book` | User | Book tickets |
| GET | `/bookings/me` | User | My bookings, newest first |
| POST | `/bookings/:id/cancel` | Owner | Cancel my booking |
| GET | `/admin/stats` | Admin | Sales statistics |
| GET | `/health` | Public | Health check |

**Auth**

```json
// POST /auth/register
{ "name": "Asha Patel", "email": "asha@example.com", "password": "SecurePass1" }
// 201
{ "token": "eyJhbGciOi…", "user": { "id": "675b…", "name": "Asha Patel", "email": "asha@example.com", "role": "USER" } }
```

Name 2-80 characters; valid email (stored lower-case, unique); password 8-72 characters with a letter
and a number. A `role` in the body is ignored. `POST /auth/login` takes `{ email, password }` and
returns the same shape; a wrong password and an unknown email give the same `401`.

**Event object**

```json
{ "id": "675b…", "code": "IPL-MI-CSK", "name": "Mumbai Indians vs Chennai Super Kings",
  "venue": "Wankhede Stadium, Mumbai", "category": "SPORTS", "startsAt": "2027-01-12T13:30:00.000Z",
  "ticketPrice": 1800, "availableSeats": 1200, "totalSeats": 1200, "hasStarted": false, "isSoldOut": false }
```

- `GET /events/search?q=rock&venue=arena&category=CONCERT&from=2027-01-01&to=2027-01-31&minPrice=500&maxPrice=2000`: all parameters are optional and combinable. Name and venue are case-insensitive partial matches (user text is regex-escaped). A plain-date `to` includes that whole day. Invalid values → `400`.
- `POST /events` (admin): `{ "code": "rock-2027", "name": "Rock Night", "venue": "Arena Mumbai", "category": "concert", "startsAt": "2027-03-01T14:30:00.000Z", "ticketPrice": 1499.5, "availableSeats": 300 }` → `201 { "event": … }`. The code is stored upper-case and must be unique (`409` otherwise); the date must be in the future; price ≥ 0 with at most 2 decimals; seats a whole number ≥ 0.
- `PUT /events/:id` (admin): any of `code, name, venue, category, startsAt, ticketPrice`. Seats cannot be overwritten here.
- `DELETE /events/:id` (admin) → `204`, or `409 EVENT_HAS_BOOKINGS`.
- `POST /events/:id/add-seats` (admin): `{ "seats": 50 }` → `200 { "event": … }`.

**Bookings**

```json
// POST /events/:id/book
{ "tickets": 2 }
// 201
{ "booking": { "id": "675c…", "tickets": 2, "unitPrice": 1800, "totalPrice": 3600, "status": "CONFIRMED",
  "bookedAt": "2026-12-13T08:15:02.120Z", "cancelledAt": null, "canCancel": true, "event": { …Event } } }
```

- `GET /bookings/me` → `{ "bookings": [Booking, …] }` (cancelled bookings included).
- `POST /bookings/:id/cancel` → `200 { "booking": { …, "status": "CANCELLED", "cancelledAt": "…" } }`.
- `GET /admin/stats` → `{ "totals": { events, upcomingEvents, seatsAvailable, ticketsSold, confirmedBookings, revenue }, "events": [ { …Event, ticketsSold, confirmedBookings, revenue } ] }`.

## 16. Database collections and relationships

```
users                         events                          bookings
─────                         ──────                          ────────
_id        ObjectId           _id             ObjectId        _id                   ObjectId
name                          eventCode       UNIQUE          user        ──────▶   users._id
email      UNIQUE, lowercase  name, venue                     event       ──────▶   events._id
password   bcrypt hash,       category        enum            tickets               integer ≥ 1
           never returned     date            indexed         ticketPriceAtBooking  price snapshot
role       USER | ADMIN       price           ≥ 0, 2 decimals totalPrice            ≥ 0
createdAt, updatedAt          totalSeats      integer ≥ 0     bookedAt
                              availableSeats  integer ≥ 0     status   CONFIRMED | CANCELLED
                              createdAt, updatedAt            cancelledAt, createdAt, updatedAt
```

- **Relationships:** a booking references one user and one event by ObjectId (`ref`), and the API populates the event when returning bookings. One user has many bookings; one event has many bookings.
- **Indexes:** unique `users.email` and `events.eventCode`; `events.date`, `events.{category, date}` and `events.price` for listing and filters; `bookings.{user, bookedAt}` for "my bookings"; `bookings.{event, status}` for statistics and the delete check. They are created at startup (`Model.init()`).
- **History is preserved:** cancelling only changes `status` and sets `cancelledAt`. Events with bookings cannot be deleted, and the price snapshot means later price changes never alter existing bookings.
- **Passwords:** hashed in a Mongoose `pre('save')` hook; the field has `select: false` and is stripped from JSON output.

## 17. Booking transactions explained

**Booking** (`bookingService.bookTickets`), inside `session.withTransaction()`:

1. Ticket count already validated by zod (whole number ≥ 1).
2. Start the transaction.
3. Find the event (`404` if missing).
4. Reject if it has started (`409 EVENT_ALREADY_STARTED`).
5. Reject if there are not enough seats (`409 INSUFFICIENT_SEATS` / `SOLD_OUT`).
6. **Atomic conditional decrement:**
   ```js
   Event.findOneAndUpdate(
     { _id, date: { $gt: now }, availableSeats: { $gte: tickets } },
     { $inc: { availableSeats: -tickets } },
     { new: true, session },
   )
   ```
   A single-document update is atomic in MongoDB, so the seat check and the decrement cannot be split by another request. If seats ran out in the meantime, the filter matches nothing and the booking is rejected.
7. Total = price snapshot × tickets, computed in paise to avoid floating-point errors.
8. Insert the booking.
9. Commit. **Any error aborts the transaction**, so seats are never taken without a booking. This is tested by forcing the insert to fail and checking that the seats come back.

**Why this is safe under concurrency:** if two requests want the last seat, both transactions try to
update the same event document. MongoDB lets one proceed and reports a *write conflict* to the other.
The driver's `withTransaction()` retries that callback, which now sees `availableSeats = 0` and returns
`409`. Result: exactly one booking.

**Cancellation** (`cancelBooking`), in one transaction: find the booking → check the caller owns it
(`403`) → check it is `CONFIRMED` (`409` otherwise) → check the event has not started (`409`) →
conditionally set `CANCELLED` (only matches if still `CONFIRMED`, so two simultaneous cancels cannot
both succeed) → `$inc` the seats back → commit.

## 18. Testing

```bash
# Backend: no setup needed. The tests start a real MongoDB replica set in memory
# (mongodb-memory-server downloads a mongod binary on the first run, about 100 MB).
cd backend
npm test
npm run test:coverage
npm test -- bookings          # one file

# Frontend (API calls mocked)
cd frontend
npm test
npm run test:coverage

# Lint / format (both folders)
npm run lint
npm run format:check
```

- **Dedicated test database:** tests use `TEST_MONGODB_URI`, which is set automatically to the in-memory replica set. They never read `MONGODB_URI`, and they refuse to run against a database whose name does not contain `test`.
- **Cleanup:** every collection is emptied before each test and after each test file.
- **Real transactions:** the transaction and concurrency tests run against a real replica set and are not mocked. On a standalone server (no replica set), bookings fail and these tests fail instead of passing silently.
- **Use your own replica set** (e.g. a corporate network blocks the binary download): set `TEST_MONGODB_URI=mongodb://localhost:27017/incubyte_booking_test?replicaSet=rs0` (Docker, §9) or an Atlas URI ending in `/incubyte_booking_test`.

**Coverage:** auth (register, duplicate/invalid email, weak password, login, wrong credentials, missing/invalid/expired/forged JWT), events (CRUD, duplicate codes, admin-only, add seats, search by every filter and combinations, malformed ids), bookings (correct total and price snapshot, seat reduction, persistence, invalid counts 0/-2/1.5/"2"/null/missing, insufficient seats, sold out, past events, rollback on failure, **2 simultaneous requests for the last seat**, **12 parallel requests for 5 seats**), history, cancellation (owner only, double, racing cancels, after start, seat restoration), admin stats, and frontend pages and forms.

**Actual results:** see [`docs/TEST_REPORT.md`](docs/TEST_REPORT.md). The full Jest and Vitest suites must be
run locally; paste the summary here:

```
Backend  (Jest):    <paste "Tests:" line and coverage summary>
Frontend (Vitest):  <paste "Tests" line and coverage summary>
CI:                 <link to green GitHub Actions run>
```

## 19. Sample development credentials

| Role | Email | Password |
|---|---|---|
| Admin | `admin@eventflow.dev` | `Admin@12345` |
| User | `user@eventflow.dev` | `User@12345` |

These are **development-only** defaults, used by `npm run seed` when the `SEED_*` variables are unset.
In production the seed requires `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD` and creates no demo user.
Public registration always creates `USER` accounts; there is no public admin sign-up.

## 20. Deployment

**Database:** your MongoDB Atlas cluster (§5-8). Allow the host's IPs in Network Access, or `0.0.0.0/0` with a strong password.

**Backend on Render** (`render.yaml` blueprint): New → Blueprint → select the repo. Set `MONGODB_URI`
(Atlas string), `CLIENT_URL` (your frontend URL), `SEED_ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD`.
`JWT_SECRET` is generated for you. After the first deploy, run `npm run seed` once from the Render shell
to create the admin.

**Frontend on Vercel:** import the repo, set Root Directory to `frontend` and framework to Vite, and add
`VITE_API_URL=https://<your-api>.onrender.com/api`. `frontend/vercel.json` makes deep links work. Add the
Vercel URL to the backend's `CLIENT_URL`.

## 21. My AI Usage

> Review and personalise this section before submitting: it must describe **your** experience.

**Tools used**
- **Claude (Anthropic), claude.ai**: in one chat it first generated the whole project (initially on PostgreSQL + Prisma) from a detailed prompt that included the assessment PDFs, then, on a second request, migrated the database layer to MongoDB Atlas + Mongoose. The chat history is in [`prompts/`](prompts/).
- *(Add any other tools you used.)*

**What AI did**
- Designed the architecture and API; generated backend, frontend, tests, CI and documentation.
- Migrated Prisma/PostgreSQL to Mongoose: models, transaction-based booking and cancellation, a repeatable seed, and a test harness that starts a real in-memory replica set.
- Kept the API contract unchanged during the migration (serializers map `eventCode/date/price` to `code/startsAt/ticketPrice`), so the frontend needed only a port change.

**Limitations the AI reported honestly**
- Its sandbox had no npm registry access and no MongoDB server. It could not install Mongoose, Jest, Vitest or Vite, so **the integration tests, the transactions and the frontend build were not executed by the AI**. It ran only what was possible: unit tests of pure logic, lint, formatting and a frontend compile (see `docs/TEST_REPORT.md`).
- Tests and code were generated together, so the commit history must not claim strict test-first development for this code (see `docs/GIT_AND_TDD_WORKFLOW.md`).

**How I reviewed the output** *(fill in honestly)*
- Ran `npm install`, all tests, lint and the build locally; fixed: …
- Walked through `bookingService.js` and the concurrency tests; tested booking the last seat from two browsers.
- Manual changes: …

**Reflection** *(your own words)*

## 22. Design decisions and future improvements

- **Public browsing:** listing and search expose no personal data, so they are public; every write needs a token, and admin writes need the ADMIN role.
- **No deleting events with bookings**, so booking records are preserved; **seats are not editable** through update, only through bookings, cancellations and add-seats.
- **409 vs 400:** malformed input is `400`; a valid request that conflicts with current state (sold out, started, duplicate) is `409`.
- **Money as Number in paise-precision:** prices are validated to 2 decimals and totals are computed in paise. `Decimal128` would be the next step for multi-currency.
- **Vitest on the frontend** reuses the Vite config; **Jest** on the backend as required. **`bcryptjs`** is bcrypt without a native build step (no Windows install issues).

Future: payments and e-tickets, seat maps, pagination, refresh tokens in httpOnly cookies, email
confirmations, an admin "cancel event" flow with refunds, waitlists, Playwright end-to-end tests,
and a live deployment link.

---

Licensed under the [MIT License](LICENSE).
