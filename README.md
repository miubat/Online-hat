<p align="center">
  <img src="frontend/public/og.png" alt="Kheto — ক্ষেত থেকে, সরাসরি আপনার কাছে" width="600">
</p>

# Kheto (খেতো)

**ক্ষেত থেকে, সরাসরি আপনার কাছে** — From the field, straight to you.

Kheto is a mobile-first online marketplace for Bangladesh. Farmers and local producers sell their own produce (gur, rice, mango and more) directly to retail (খুচরা) and wholesale (পাইকারি) buyers, without middlemen.

The goal is to make it feel like a **village haat (হাট)** online: every seller and buyer in one place, with prices agreed by bargaining (দরদাম). It should be simple enough that a village farmer is not afraid to use it.

> Status: all Version 1 (P1) features are built and tested. It is not deployed yet.

## Features

| Area | What it does |
|---|---|
| Login | Phone number + OTP, no password. A user signs up as a buyer or a seller |
| Seller shop | Shop name, district, photo, short story, and a shop link (`/shop-name`). Admin checks the NID and gives a **Verified** badge |
| Listing | Add a product in 3 steps (photo → name → price). Retail price per kg/piece, optional wholesale price per mon |
| Discovery | Browse by district and category, search in Bangla or English ("gur" / "গুড়"), filters, Bangla voice search |
| Bargaining (দরদাম) | Buyer offers a price, seller accepts, rejects or counters. An agreed price is held for 24 hours |
| Wholesale | Order at the wholesale price (1 mon = 40 kg). Buyers can post a request ("I need 50 mon rice") and sellers send offers |
| Orders | Cart, checkout with Cash on Delivery, seller confirms and adds a courier tracking number, SMS on every status change |
| Reviews | Buyer rates the seller and product after delivery |
| Easy to use | Bangla by default (English too), a "Listen" button that reads the screen aloud, one-tap helpline button, installs as an app (PWA) |
| Admin | Manage users, sellers, categories, districts and featured products |

The full plan is in [docs/SRS.md](docs/SRS.md).

## Tech stack

- **Frontend:** Next.js 16 (App Router, JavaScript), Tailwind CSS 4, next-intl, PWA
- **Backend:** Node.js + Express 5 REST API, JWT auth
- **Database:** MySQL
- **Tests:** Postman/Newman for the API, Playwright for the UI (phone screen)

## Project layout

```
backend/    Express API (port 4000)
  src/        routes, services, middleware
  db/         schema.sql, migrations/, seeds/
  tests/      Postman collections, one per feature
frontend/   Next.js app (port 3000)
  src/app/    pages
  messages/   Bangla (bn.json) and English (en.json) text
  tests/e2e/  Playwright UI tests
docs/       SRS and business model
```

## Getting started

You need **Node.js 20+** and **MySQL 8**.

### 1. Backend

```bash
cd backend
npm install
cp .env.example .env      # set DB_PASSWORD and a new JWT_SECRET
npm run db:init           # creates tables and starting data
npm run dev               # API on http://localhost:4000
```

### 2. Frontend

```bash
cd frontend
npm install
cp .env.example .env.local
npm run dev               # app on http://localhost:3000
```

The frontend forwards `/api` and `/uploads` to the backend, so keep both running.

### 3. Log in

SMS is a console stub in development: the OTP code is printed in the backend terminal.

To make a phone number an admin:

```bash
cd backend
npm run make-admin -- 01XXXXXXXXX
```

## Tests

```bash
# API tests (backend must be running, NODE_ENV not production)
cd backend && npm test

# UI tests (backend must be running on 4000)
cd frontend && npm run test:e2e

# Lint and build
cd frontend && npm run lint && npm run build
```

## Roadmap

Next (Version 2): Facebook login, bKash/Nagad payments, courier API, admin sales dashboard, commission and seller plans. See section 9 of [docs/SRS.md](docs/SRS.md).
