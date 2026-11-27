# Kheto (খেতো)
Farmer-to-buyer agri marketplace for Bangladesh. Full spec: docs/SRS.md

## Stack
- Frontend: Next.js (PWA), mobile-first, Bangla default (i18n ready)
- Backend: Node.js + Express REST API
- Database: MySQL

## Backend commands (run in backend/)
- First time: copy `.env.example` to `.env`, set DB_PASSWORD and JWT_SECRET, then `npm run db:init`
- `npm run dev` starts the API on port 4000
- `npm run make-admin -- 01XXXXXXXXX` makes a phone number an admin (then log in with OTP)
- `npm test` runs the Newman API tests (server must be running, NODE_ENV not production)
- Tests are Postman collections in `backend/tests/postman/`, one per FR; `tests/run-all.js` runs them all and makes a fresh admin each run
- DB changes: new tables go in `db/schema.sql`; changes to existing tables go in a new numbered file in `db/migrations/` (runs once via `npm run db:init`); starting data in `db/seeds/`
- SMS is a console stub (`src/services/sms.js`); in non-production, tests read sent SMS from `GET /api/dev/sms?phone=`
- Photos: public in `backend/uploads/` (served at /uploads), private (NID) in `backend/private/` (admin-only routes)

## Frontend commands (run in frontend/)
- Next.js 16 (App Router, JavaScript), Tailwind CSS 4, next-intl (Bangla default, English via `locale` cookie)
- `npm run dev` starts it on port 3000 (backend must run on 4000); `/api` and `/uploads` are forwarded to the backend
- `npm run lint` and `npm run build` must pass
- Text lives in `frontend/messages/bn.json` and `en.json`; keep both in sync
- `npm run test:e2e` runs the Playwright UI tests (phone screen, port 3050; backend must run on 4000). Tests read labels from `messages/bn.json`
- Write a UI test for each new user flow in `frontend/tests/e2e/`

## Rules
- Build one FR ID at a time (see SRS section 4); P1 features only for now
- Write API tests for every endpoint
- Simple code, short comments that are easy to read at a glance
- Ask before adding new libraries
