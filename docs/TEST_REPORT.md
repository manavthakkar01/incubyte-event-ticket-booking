# Test report

This file separates **what has actually been executed** from **what you must run yourself**.
No numbers here are estimated or invented.

## 1. Full test suites (run these and paste the real output)

The real test runners are **Jest + Supertest** (backend) and **Vitest + React Testing Library**
(frontend). They were **not** run while generating the project: the build sandbox had no npm registry
access and no MongoDB server, so Mongoose, Jest, mongodb-memory-server, Vitest and Vite could not be
installed or started.

```bash
cd backend
npm run test:coverage 2>&1 | tee ../docs/test-report-backend.txt

cd ../frontend
npm run test:coverage 2>&1 | tee ../docs/test-report-frontend.txt
```

Commit both `.txt` files, copy the summaries into README §18, and take terminal screenshots for `screenshots/`.

| Suite | Covers |
|---|---|
| `backend/tests/integration/auth.test.js` | register, duplicate/invalid email, weak passwords, password stored as bcrypt hash, login, wrong credentials, missing/invalid/expired/forged JWT, deleted user, role self-assignment ignored |
| `backend/tests/integration/events.test.js` | upcoming list, get by id, unknown and malformed ids, create/update/delete (admin only), duplicate codes, validation table, add seats, search by name/venue/category/date/price and combinations |
| `backend/tests/integration/bookings.test.js` | total and price snapshot, seat decrement, persistence, invalid ticket counts, insufficient seats, sold out, past event, **transaction rollback**, **2 simultaneous requests for the last seat**, **12 parallel requests for 5 seats**, booking history, cancellation (owner only, twice, racing cancels, after start, seat restoration) |
| `backend/tests/integration/admin.test.js` | statistics from confirmed bookings, admin only |
| `backend/tests/unit/*.test.js` | validators, serializers/money/ObjectId helpers, MongoDB search filter builder |
| `frontend/tests/*.test.jsx` | login, registration, listing, search and filters, booking interaction and disabled states, my bookings + cancel dialog, admin forms, loading/empty/error states, route protection |

The integration tests run against a **real single-node MongoDB replica set** started by
mongodb-memory-server, or against `TEST_MONGODB_URI`. Transactions are not mocked. If the server were
not a replica set, bookings would fail and these tests would fail.

## 2. What was executed while generating the project (real output)

Tools available in the sandbox: Node 22, zod, ESLint core, Prettier, esbuild, Tailwind CSS v4.
Mongoose and bcryptjs were replaced by **load-only stubs** so that modules defining models could be
imported. No test below touches a database.

### 2.1 Backend unit tests: 38/38

`backend/tests/unit/*.test.js` (validators, serializers, money and ObjectId helpers, search filter
builder), run with Node's built-in test runner through a small Jest-compatible shim. The shim was
checked with a deliberately failing assertion, which it reported as a failure.

```
ℹ tests 38
ℹ pass 38
ℹ fail 0
```

### 2.2 Frontend pure-logic tests: 12/12

`frontend/tests/utils.test.js`, run the same way:

```
ℹ tests 12
ℹ pass 12
ℹ fail 0
```

### 2.3 Static checks

| Check | Result |
|---|---|
| `node --check` on every backend file | pass |
| Every backend module loaded; all relative imports and named exports resolved | 0 problems |
| ESLint core rules on backend + frontend (plugins unavailable here) | 0 problems, apart from a `react-hooks` rule reference that needs the plugin |
| Prettier `--check` | all formatted |
| esbuild compile of the frontend app and of every frontend test file | no errors |
| Tailwind CSS v4 compile | compiled |
| Repository search for PostgreSQL / Prisma references | none in code or config (only the AI-usage history note in README) |

## 3. Not verified in the sandbox

- **MongoDB transactions and concurrent bookings**: not executed. Verified only when you run `npm test` (in-memory replica set) or against Atlas.
- Jest/Supertest integration tests, Vitest/RTL component tests, `vite build`.
- Connecting to MongoDB Atlas and running the seed.
- The GitHub Actions workflow (runs after you push).
