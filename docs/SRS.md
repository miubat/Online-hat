# Kheto (খেতো) — SRS & Business Model
Nov 26, 2026 · Mohammad Ziaur Rahman

## 1. Introduction
We are building a mobile-first online marketplace where farmers and local producers sell their own produce directly to retail (khuchra) and wholesale (paikari) buyers across Bangladesh, without middlemen.

| Item | Detail |
|---|---|
| Working name | Kheto (খেতো). Tagline: ক্ষেত থেকে, সরাসরি আপনার কাছে |
| Purpose of this document | Explain what we are building, for whom, with which features, and in what order, so the founding team shares one plan |
| Scope (Version 1) | Bangladesh only; web app (PWA) that works like an app on smartphones; Bangla-first |
| Long-term vision | One place to find every district's famous produce; later an AI-powered agri platform usable in other countries (SaaS) |
| Haat vision (Nov 2026) | Feel like a village haat online: every seller and buyer, retail and wholesale, in one place, and prices settled by bargaining (dordam). Simple enough that a village farmer is not afraid to use it |
| Core idea in one line | Search "good gur" → see verified gur sellers from Natore/Jashore → compare → order, retail or 50 mon in bulk |

## 2. Problem and solution
Farmers get low wholesale prices while middlemen resell the same produce at much higher prices; we give farmers a direct channel to buyers in Dhaka and every district.

| Problem today | Our solution |
|---|---|
| Farmers sell cheap to middlemen and never get a fair price | Farmers set their own retail and wholesale price on our platform |
| Buyers must visit many places or Facebook pages to find good, authentic produce | One place to find each district's famous produce (gur, rice, mango, etc.) |
| No trust: buyer does not know if seller or product is genuine | Verified seller badge, photos, ratings and reviews |
| Wholesale buyers cannot reach farmers directly for large orders | Bulk request (RFQ): "I need 50 mon rice", sellers send offers |
| Facebook sellers lose orders in inbox and pay for boosts | Order dashboard, shop link, free search traffic |

We do not stock or store produce. We are a platform that connects verified sellers and buyers; sellers handle packing and dispatch through courier partners.

## 3. Users and roles
The platform has four roles; Version 1 targets sellers who already run Facebook pages.

| Role | Who | Main goals |
|---|---|---|
| Seller | Interested farmers and local producers (e.g. gur makers), often already selling on Facebook | List produce, set retail and wholesale price, receive and manage orders, get paid |
| Retail buyer (khuchra) | Families and individuals in Dhaka and other districts | Find authentic district produce, compare sellers, order small quantities |
| Wholesale buyer (paikari) | Shopkeepers, wholesalers, restaurants | Buy large quantities direct from farm, request quotes, negotiate |
| Admin (our team) | Founders and later support staff | Verify sellers, manage categories and districts, handle disputes, track commission |

## 4. Functional requirements
Priority: P1 = Version 1 (MVP), P2 = Version 2, P3 = later.

| ID | Module | Requirement | Priority |
|---|---|---|---|
| FR-01 | Account | Users sign up and log in with phone number + OTP, no password | P1 |
| FR-02 | Account | Users can log in with Facebook | P2 |
| FR-03 | Account | A user chooses a role at signup: buyer or seller (a seller can also buy). Each role (buyer, retail seller, wholesale seller, admin) has its own page; after login everyone lands on the home page (Dec 2026) | P1 |
| FR-04 | Seller profile | Seller sets shop name, how they sell (retail only, wholesale only, or both), district, upazila, photo, short story and gets a shop link (site.com/shop-name). Retail-only shops cannot set wholesale prices; wholesale-only shops must; the type can change only if all products fit the new type | P1 |
| FR-05 | Verification | Seller submits NID and phone; admin approves and the shop shows a "Verified" badge | P1 |
| FR-06 | Listing | Seller adds a product in 3 steps: photo → name and category → price and stock | P1 |
| FR-07 | Listing | Each product has a retail price (per kg/piece) and an optional wholesale price (per mon, minimum quantity) | P1 |
| FR-08 | Listing | Seller can mark harvest season and pre-booking availability | P2 |
| FR-09 | Listing | Seller can share any product to Facebook in one tap | P1 |
| FR-10 | Listing | Import products from the seller's Facebook page | P3 |
| FR-11 | Discovery | Buyer browses by district (e.g. Rajshahi → mango) and by category | P1 |
| FR-12 | Discovery | Search by product name in Bangla and English ("gur", "গুড়") | P1 |
| FR-13 | Discovery | Filter by district, price, retail/wholesale, verified, rating | P1 |
| FR-14 | Discovery | Voice search in Bangla | P1 (moved up, Nov 2026) |
| FR-15 | Ordering | Buyer adds to cart and places a retail order with delivery address | P1 |
| FR-16 | Ordering | Payment by Cash on Delivery or bKash/Nagad | P1 (COD), P2 (online) |
| FR-17 | Bulk / RFQ | Wholesale buyer posts a request (product, quantity, district, date); matching sellers send offers; buyer accepts one (it becomes an agreed bargain, FR-27, to order within 24 hours) | P1 (moved up, Nov 2026) |
| FR-18 | Bulk / RFQ | Wholesale orders support advance payment held by the platform until delivery is confirmed (escrow) | P3 |
| FR-19 | Order management | Seller sees new orders, confirms, marks shipped with courier tracking number | P1 |
| FR-20 | Notifications | Seller and buyer get SMS (later WhatsApp) on new order and status change | P1 (SMS) |
| FR-21 | Reviews | Buyer rates seller and product after delivery | P1 |
| FR-22 | Delivery | Integrate courier partner API for booking and tracking | P2 |
| FR-23 | Admin | Admin manages users, sellers, categories, districts, featured products | P1 |
| FR-24 | Admin | Admin dashboard: orders, sales, commission owed per seller | P2 |
| FR-25 | Monetisation | Commission calculated per order; seller subscription plans; featured listings | P2 |
| FR-26 | AI | Daily market price display and price suggestion for sellers | P3 |
| FR-27 | Haat / Bargaining | Buyer offers a price (dordam); seller accepts, rejects or counters; at most 3 moves (buyer, seller, buyer); an agreed price is held for that buyer for 24 hours and goes straight to checkout. Works for retail and wholesale. On by default; seller can turn it off per product | P1 |
| FR-28 | Haat / Wholesale | Buyer orders directly at the wholesale price (per mon or kg, at least the minimum quantity); stock is reduced in the retail unit (1 mon = 40 kg) | P1 |
| FR-29 | Ease of use | "Listen" button reads the screen aloud in Bangla | P1 |
| FR-30 | Ease of use | One-tap "Help" button calls the Kheto helpline | P1 |

## 5. Non-functional requirements
The app must feel easy for a farmer with a basic smartphone and slow internet.

| ID | Area | Requirement |
|---|---|---|
| NFR-01 | Mobile-first | Every screen designed for phones first; installable as a PWA from the browser |
| NFR-02 | Language | Bangla is the default; English available; all text stored for translation (i18n) from day one |
| NFR-03 | Simplicity | Large fonts and buttons; key tasks (post a product, place an order) in 3 taps or fewer |
| NFR-04 | Performance | Home and search pages load in under 3 seconds on a 3G connection; images auto-compressed |
| NFR-05 | Security | HTTPS everywhere; OTP rate limits; NID images stored privately, visible only to admin |
| NFR-06 | Payments | No card data stored by us; payment handled by bKash/Nagad/SSLCommerz gateways |
| NFR-07 | Availability | 99% uptime target; daily database backup |
| NFR-08 | Scalability | Multi-currency, units (kg, mon, lb) and multi-tenant ready, so other countries can be added later |
| NFR-09 | Quality | Automated API and UI tests in CI before each release |
| NFR-10 | Farmer-friendly | A village farmer with little reading can use it without fear: one main action per screen, big buttons with icons, few words, quick-pick buttons instead of typing, Bangla voice (listen, speak to search), help by phone |

## 6. Key user flows
Three flows carry the whole product; each must work end to end in Version 1 (RFQ in Version 2).

**Flow A: Seller lists a product**
1. Seller signs up with phone + OTP and picks "Seller".
2. Fills shop name, district, photo; uploads NID for verification.
3. Admin verifies; shop gets the Verified badge.
4. Seller taps "Add product": photo → name and category → retail price, optional wholesale price and minimum quantity, stock.
5. Product goes live; seller shares it to Facebook in one tap.

**Flow B: Retail buyer orders**
1. Buyer searches "gur" or browses Jashore → Patali Gur.
2. Compares sellers by price, rating and verified badge.
3. Adds to cart, gives address, chooses COD or bKash.
4. Seller gets SMS, confirms, ships by courier and adds tracking number.
5. Buyer receives, rates the seller; commission is recorded.

**Flow D: Bargaining like a village haat (FR-27)**
1. Buyer opens a product, picks retail or wholesale and the quantity, taps "Dordam" and offers a price (quick buttons: ৳50 less, ৳100 less).
2. Seller gets an SMS and taps Agree, No, or "My price" with a counter price.
3. Buyer can agree, say no, or make one last offer; the seller then agrees or says no.
4. On agreement the buyer has 24 hours to order at that price; checkout works as usual (COD).

**Flow C: Wholesale buyer bulk request (RFQ)**
1. Buyer posts: "50 mon rice, Dinajpur preferred, needed by 15 Jan".
2. Matching sellers get notified and send offers (price, delivery date).
3. Buyer compares offers and accepts one; pays advance.
4. Seller arranges truck delivery; buyer confirms receipt.
5. Platform releases payment to seller minus commission.

## 7. System architecture and tech stack
One web app serves sellers, buyers and admin from a single Node.js API and MySQL database. All three apps (Seller PWA, Buyer PWA, Admin panel) call the same API; only the API touches the database, image storage (product photos; NID files kept private) and outside services (SMS/OTP gateway, bKash/Nagad via SSLCommerz, Courier API, Facebook login/share).

| Layer | Tool | Why |
|---|---|---|
| Frontend | Next.js as a PWA | Installs from the browser, no Play Store needed in Version 1 |
| Backend | Node.js + Express | Founder's existing skill |
| Database | MySQL | Founder's existing skill; relational data fits orders well |
| Login | Phone OTP (e.g. Firebase), Facebook Login later | No passwords for farmers |
| Payments | bKash, Nagad via SSLCommerz | What buyers already use |
| Notifications | SMS gateway, WhatsApp Business API later | Sellers do not need to keep the app open |
| Hosting | Cloud VPS or managed platform with daily backups | Low cost at start |
| Testing | API tests (Postman/Newman) and UI tests in CI | Catch bugs before each release |

## 8. Core data model
Ten tables cover Version 1 and the RFQ module; all live in one MySQL database.

| Table | Key fields | Notes |
|---|---|---|
| users | id, phone, name, role (buyer/seller/admin), language, created_at | One account can buy and sell |
| sellers | id, user_id, shop_name, slug, sell_type (retail/wholesale/both), district_id, upazila, bio, photo, verified (yes/no), nid_file | slug = shop link |
| districts | id, name_bn, name_en, division, famous_products | Seeds the district browse |
| categories | id, name_bn, name_en, parent_id | e.g. Sweeteners → Gur |
| products | id, seller_id, category_id, title, description, images, retail_price, retail_unit, wholesale_price, wholesale_unit, min_wholesale_qty, stock, season, status | Dual pricing in one row |
| orders | id, buyer_id, seller_id, type (retail/wholesale), total, delivery_fee, commission, payment_method, payment_status, status, address | One order per seller |
| order_items | id, order_id, product_id, qty, unit, price | |
| reviews | id, order_id, buyer_id, seller_id, product_id, rating (1-5), comment | Only after delivery |
| rfq_requests | id, buyer_id, category_id, quantity, unit, preferred_district_id, needed_by, status | Version 2 |
| rfq_offers | id, rfq_id, seller_id, price, delivery_date, status | Accepted offer becomes an order |

## 9. MVP scope and roadmap
Version 1 is a free 4-month pilot with only the P1 features from section 4; we start charging and add payments, courier and bulk requests only after the pilot gate is met.

| Phase | When | Contents |
|---|---|---|
| 0. Validate | Month 0-2 | Talk to 10 sellers and 10 buyers; pick launch product; Facebook page pilot; design main screens |
| 1. MVP pilot | Month 3-6, free | OTP login, shops; dual-price listings; district browse; search, COD orders; SMS alerts, reviews; seller verification |
| 2. Grow and earn | Month 7-12 | Commission starts; bKash/Nagad payments; Courier API; Bulk requests (RFQ); admin dashboard; more districts |
| 3. Scale and AI | Year 2-3+ | Subscriptions, ads; escrow, pre-booking; AI price suggestions; Facebook import; native mobile app; SaaS abroad |

**Gate (between phase 1 and 2):** 30 verified sellers, 300 orders/month, 30% repeat buyers. If the gate is missed at month 6, we change the launch product or the model before building Phase 2.

## 10. Business model
We earn mainly through commission on each sale, but only after the first 6 months; the early goal is sellers and buyers, not revenue.

| Revenue stream | How it works | Starts |
|---|---|---|
| Commission | 5-8% on retail orders, 2-3% on wholesale orders, charged to seller | Month 7 |
| Delivery margin | Bulk rate from courier partner, small markup to buyer | Month 7 |
| Seller subscription | Free plan (limited products) and Premium (about ৳300-500/month: unlimited products, lower commission, insights) | Year 2 |
| Featured listings and ads | Top of search, homepage "best of the season", district banners | Year 2 |
| Verified badge fee | One-time small fee for field verification | Optional, any time |
| Bulk (RFQ) fee | Small fee per successful wholesale deal | Year 2 |
| Data and AI | District price and demand reports, price prediction as SaaS for agri companies and NGOs | Year 3+ |
| Finance partnerships | Referral fee from banks/MFS for seller loans and advances | Year 3+ |

Illustration only: 1,000 retail orders (avg ৳1,000) at 6% plus 20 wholesale orders (avg ৳50,000) at 2% plus 50 premium sellers at ৳400 gives about ৳1,00,000 per month. Real numbers will come from the pilot.

## 11. Go-to-market
We start with one famous product (for example gur or mango) and 20-30 sellers who already sell it on Facebook.

1. Pick one launch product and its 2-3 famous districts.
2. Find 20-30 active Facebook pages selling it; message them directly.
3. Offer: no commission for the first 6 months, free shop link, Verified badge.
4. We upload their first products for them (white-glove setup).
5. Promote the platform on Facebook and in buyer groups with real seller stories.
6. Collect reviews from the first buyers; use them in promotion.
7. Add the next product and district once the first one has repeat buyers.
8. Later: local agents and seller referrals to bring in village farmers without Facebook.

Message to sellers in one line: post on Facebook as usual, but take orders and payment through our site so no order gets lost and new buyers find you through search.

## 12. Competitors and differentiation
Several platforms cover parts of this idea, but none combines district specialty discovery, verified sellers, dual retail/wholesale pricing and bulk requests with online ordering.

| Competitor | What it does | Gap we fill |
|---|---|---|
| Food for Nation (government) | Ad-style listings; buyer phones seller directly to negotiate | No online order, payment or delivery; transport cited as a barrier |
| Farmerly | Agro-food marketplace for Facebook sellers, hyperlocal search | No district specialty focus or bulk RFQ |
| Agromukam | Mainly farmers buying inputs from agri companies | Focus is buying, not selling produce |
| Deshi Feriwala / Kenar Hat | Single-district stores (Jashore gur, honey) | One seller, one district, not a marketplace |
| iFarmer, Agroshift, Fashol | B2B sourcing and farmer finance with heavy operations | Not an open multi-seller marketplace for retail buyers |
| Facebook pages and groups | Where most sellers already sell | Our real competitor: we must add search traffic, trust and order management on top |

## 13. Risks and mitigation
The biggest risks are getting sellers off Facebook and delivering fresh produce reliably, not the technology.

| Risk | Impact | Mitigation |
|---|---|---|
| Sellers stay on Facebook only | No supply | Free first 6 months, Facebook share button, we bring them new buyers |
| Perishable produce spoils in transit | Bad reviews, refunds | Start with non-perishables (gur, rice, pulses, honey); mango only in season with tested couriers |
| Fake or low-quality sellers | Loss of buyer trust | NID verification, reviews, ability to suspend sellers |
| Payment disputes and fraud | Money loss | COD first, escrow for bulk orders, clear return policy |
| Founders' limited time alongside jobs | Slow progress | Small MVP scope, fixed weekly hours, keep jobs until traction |
| Commission too high too early | Sellers leave | Charge only after value is proven; keep wholesale commission low |
| Founder relocating abroad | Ground operations suffer | A local partner owns seller onboarding and disputes; tech runs remotely |

## 14. Team, success metrics and next steps
We split the work into tech and ground operations, and judge the pilot by repeat orders, not downloads.

| Role | Owner | Responsibilities |
|---|---|---|
| Tech and product | Mohammad | App development, testing, AI features, roadmap |
| Ground operations and sellers | Partner (to confirm) | Seller onboarding and verification, buyer support, courier coordination |
| Marketing | Shared | Facebook content, seller stories, buyer groups |

| Pilot metric (first 6 months) | Target |
|---|---|
| Verified active sellers | 30 |
| Orders per month by month 6 | 300 |
| Buyers who order again | 30% |
| Average seller rating | 4.0+ |

If we miss these targets by month 6, we change the product focus or model before building more.

Next steps:
- [ ] Check Kheto domain, Facebook page and trademark; agree on launch product and district
- [ ] Talk to 10 sellers and 10 buyers to confirm needs
- [ ] Finalise MVP feature list (P1 rows in section 4)
- [ ] Design main screens (home, search, product, seller dashboard)
- [ ] Build MVP and test with 5 friendly sellers
- [ ] Public launch of pilot
