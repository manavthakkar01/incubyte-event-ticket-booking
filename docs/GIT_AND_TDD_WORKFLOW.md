# Git history and TDD: an honest plan

## The situation

This codebase was produced in an AI-assisted chat (see `prompts/`): first built on PostgreSQL,
then migrated to MongoDB on a second request. Since you start a fresh repository, commit only the
final MongoDB version; mention the migration in the README's AI section rather than in fake history. Tests and
implementation were written together, and the AI could not install npm packages in its sandbox,
so it could not run a literal "write test → watch it fail → make it pass" loop for every feature.
Do **not** create commits that pretend otherwise (for example, back-dating commits or splitting
finished code into fake "failing test" commits). Reviewers spot this, and the assessment values
honesty about AI use.

What you *can* do honestly:

1. Commit the generated work in small, logical stages with accurate messages and the AI co-author trailer.
2. Run the test suites yourself and commit the real reports.
3. Add at least one feature **yourself, with genuine Red-Green-Refactor**, so the history shows
   the TDD discipline for real. A suggested feature is below.

## 1. Create the repository

```bash
cd incubyte-event-ticket-booking
git init -b main
git config user.name "Your Name"
git config user.email "you@example.com"
```

Create an **empty** public repository on GitHub (no README, no licence), then:

```bash
git remote add origin https://github.com/<your-username>/incubyte-event-ticket-booking.git
```

## 2. Commit with the AI co-author trailer

The assessment asks for two blank lines before the trailer. Git normally collapses repeated blank
lines, so use `--cleanup=verbatim` and a message file:

```bash
git add backend/src/models backend/src/config
git commit --cleanup=verbatim -F - <<'EOF'
feat(db): MongoDB connection and Mongoose models

Users, events and bookings with unique email and event code, a price
snapshot on bookings and non-negative seat validation.
Generated with Claude, reviewed by me.


Co-authored-by: Claude <noreply@anthropic.com>
EOF
```

On Windows PowerShell, write the message to a file and run `git commit --cleanup=verbatim -F msg.txt`.

## 3. Suggested commit sequence

Each step is a real, reviewable slice of the finished code. Run the stated tests before each
commit so every commit is green.

| # | What to `git add` | Message |
|---|---|---|
| 1 | `.gitignore .editorconfig .prettierrc.json .prettierignore LICENSE docker-compose.yml` | `chore: project scaffolding, formatting and optional local MongoDB replica set` |
| 2 | `backend/package.json backend/eslint.config.js backend/jest.config.js backend/.env.example backend/src/config backend/src/utils backend/src/models` | `feat(db): MongoDB connection and Mongoose models for users, events and bookings` |
| 3 | `backend/src/middleware/errorHandler.js backend/src/app.js backend/server.js backend/src/routes/index.js backend/tests/setup backend/tests/helpers` | `feat(api): Express app skeleton, central error handling and replica-set test harness` |
| 4 | auth validators, services, middleware, routes, controller + `tests/integration/auth.test.js` | `feat(auth): registration, login, JWT auth and role-based access` |
| 5 | event validators/service/controller/routes + `tests/integration/events.test.js`, `tests/unit/searchFilter.test.js` | `feat(events): admin CRUD, add seats and search with filters` |
| 6 | booking validator/service/controller/routes + `tests/integration/bookings.test.js` | `feat(bookings): book and cancel in MongoDB transactions with atomic seat updates` |
| 7 | stats service/controller/routes, `backend/scripts/seed.js`, `tests/integration/admin.test.js`, remaining unit tests | `feat(admin): sales statistics and repeatable seed script` |
| 8 | `frontend/` config, `src/main.jsx`, `App.jsx`, contexts, services, utils | `feat(web): React app shell, API client and auth context` |
| 9 | frontend components, pages and `frontend/tests/` | `feat(web): events, booking, my bookings and admin pages with tests` |
| 10 | `.github/`, `render.yaml`, `frontend/vercel.json` | `ci: GitHub Actions pipeline and deployment config` |
| 11 | `README.md docs/ prompts/` | `docs: README, MongoDB Atlas setup, test report and AI usage` |
| 12 | `backend/package-lock.json frontend/package-lock.json` (after `npm install`) | `chore: lock dependency versions` |

Add the co-author trailer to every commit that contains AI-generated work (all of the above).
Then push: `git push -u origin main`.

## 4. A genuine Red-Green-Refactor cycle (do this yourself)

**Feature:** a single booking may contain at most 10 tickets.

1. **Red.** Add to `backend/tests/integration/bookings.test.js`:

   ```js
   it('rejects more than 10 tickets in one booking', async () => {
     const event = await createEvent({ availableSeats: 50 });

     const res = await book(event.id, 11);

     expect(res.status).toBe(400);
     expect(res.body.error.details[0].message).toBe('You can book at most 10 tickets at a time');
     expect(await seatsOf(event.id)).toBe(50);
   });
   ```

   Run `npm test -- bookings`. It fails (the API returns 201). Commit only the test:
   `test(bookings): a booking is limited to 10 tickets` (no AI trailer if you wrote it yourself).

2. **Green.** In `backend/src/validators/bookingValidators.js` add
   `.max(10, 'You can book at most 10 tickets at a time')`. Run the tests and see them pass. Commit:
   `feat(bookings): limit a booking to 10 tickets`.

3. **Refactor.** Move `10` into a named constant (`MAX_TICKETS_PER_BOOKING`) and cap the frontend
   quantity selector with it (`Math.min(event.availableSeats, 10)` in `EventDetailsPage.jsx`).
   Tests stay green. Commit: `refactor(bookings): share the per-booking ticket limit`.

This gives reviewers a real, verifiable test-first sequence that you can explain in the interview.

## 5. Optional: Git bundle instead of a public repo

```bash
git bundle create jemil-thakkar.bundle --all
git bundle verify jemil-thakkar.bundle
```
