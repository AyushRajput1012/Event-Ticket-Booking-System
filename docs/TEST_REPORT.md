# Test Report

Generated on **13 Dec 2026** with Node.js 22 / Vitest 4.

| Suite | Test files | Tests | Result | Statements | Branches | Functions | Lines |
|---|---:|---:|---|---:|---:|---:|---:|
| Backend (API + PostgreSQL) | 8 | **113** | ✅ all passing | 90.69 % | 84.24 % | 95.87 % | 92.76 % |
| Frontend (React) | 12 | **43** | ✅ all passing | 90.69 % | 89.20 % | 85.06 % | 91.21 % |
| **Total** | **20** | **156** | ✅ | | | | |

## How the tests run

**Backend:** Vitest + Supertest exercise the real Express app against a **real PostgreSQL database**
(a separate Neon branch, or a local Postgres). Migrations are applied once before the run and every test
starts from empty tables. No database mocks are used, so constraints, transactions and SQL are tested
for real.

**Frontend:** Vitest + React Testing Library in jsdom, with the API mocked at the network level by
MSW. Tests interact through accessible roles and labels, the way a user would.

## Backend: what is covered

| File | Tests | Covers |
|---|---:|---|
| `tests/auth.test.ts` | 16 | Register (validation, duplicate email, email normalisation, no self-assigned admin), login (generic 401, case-insensitive email) |
| `tests/unit/authMiddleware.test.ts` | 8 | Missing / malformed / forged / expired JWTs; admin-only guard |
| `tests/events.test.ts` | 50 | Admin-only create/update/delete/add-seats, **unique event code** (create + update, case-insensitive), field validation, upcoming-only listing, search by name / venue / category / date range / price range, LIKE-wildcard safety |
| `tests/bookings.test.ts` | 24 | **All booking rules**: ticket count is a whole number ≥ 1 and ≤ seats (seats unchanged on rejection), sold out, no booking after start, price snapshot + total, my bookings, owner-only cancel, no double cancel, cancel blocked after start, seats returned, **no overselling under 6 concurrent requests** |
| `tests/seed.test.ts` | 5 | Admin + sample-data seeding is correct and idempotent |
| `tests/health.test.ts` | 3 | Health check, JSON 404, malformed JSON body |
| `tests/unit/*.test.ts` | 7 | Validation helpers and PostgreSQL error detection |

## Frontend: what is covered

| File | Tests | Covers |
|---|---:|---|
| `EventCard.test.tsx` | 4 | Details, **Book disabled when sold out or started** |
| `BookingModal.test.tsx` | 3 | Quantity limited to 1…seats, live total, API success and error |
| `EventsPage.test.tsx` | 6 | Listing, search + category, advanced filters, clear, empty and error states |
| `MyBookingsPage.test.tsx` | 4 | Booking details, **Cancel only when allowed**, cancel flow, empty state |
| `AdminPage.test.tsx` | 6 | Table, form validation, create, edit (incl. duplicate-code error), delete, add seats |
| `LoginPage` / `RegisterPage` | 5 | Login, API errors, password rules, register flow |
| `ProtectedRoute` / `Navbar` | 7 | Guest redirect, admin-only pages, admin link, logout |
| `eventRules` / `format` / `api/events` | 8 | Booking/cancel rules, currency and date helpers, search query building |

## Reproduce

```bash
cd backend && npm run test:coverage     # needs backend/.env.test (see .env.example)
cd frontend && npm run test:coverage
```

HTML coverage reports are written to `backend/coverage/` and `frontend/coverage/` (git-ignored).

## Raw output (summary)

```
backend   Test Files  8 passed (8)
          Tests  113 passed (113)
          All files | 90.69 % Stmts | 84.24 % Branch | 95.87 % Funcs | 92.76 % Lines

frontend  Test Files  12 passed (12)
          Tests  43 passed (43)
          All files | 90.69 % Stmts | 89.20 % Branch | 85.06 % Funcs | 91.21 % Lines
```
