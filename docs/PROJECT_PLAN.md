# PharmaLink: Project Plan (Phase 2)

**Course:** CSCI313 Software Engineering · **Team size:** 4 · **Process model:** Scrum

> This is the plan as written on 12 December 2026. The requirements as built are in [`SRS.md`](SRS.md).

---

## 1. The idea in one paragraph

When a patient needs a medicine, they usually call or walk from pharmacy to pharmacy to find it.
**PharmaLink** is a website where the customer types the drug name and immediately sees, on a map,
the **nearest pharmacies that have it in stock**. If no pharmacy has it, the site suggests an
**alternative drug with the same active ingredient**. The customer can **reserve** the drug with a
short form (name + phone, no account needed). The pharmacist sees the reservation on a
**dashboard**, and when the customer picks it up, marks it **Collected**, which lowers the stock
automatically. If the customer does not come, the pharmacist **cancels** it and the held quantity
goes back to stock.

## 2. Scope of this phase

| In scope (graded core) | Out of scope (future work) |
|---|---|
| Search a drug by name | Online payment |
| Map of nearest pharmacies that have it | Delivery |
| Alternative drug (same active ingredient) | Supplier and distributor accounts |
| Reserve with a form (name + phone) | Barcode stock, monthly auto refill |
| Pharmacist login + reservations dashboard | AI assistant, Arabic UI, dark mode |
| Collected: stock goes down · Cancel: hold released | |

## 3. Technology

| Layer | Tool |
|---|---|
| Frontend | React + TypeScript (Vite), Leaflet + OpenStreetMap for the map |
| Backend | NestJS (REST API) |
| Database | PostgreSQL with Prisma ORM |
| Tests | Vitest (unit) + Supertest (API) |
| CI/CD | GitHub Actions: lint, build and test on every PR |
| Hosting | Railway, with the database on Neon |

## 4. Team roles (Scrum)

Every member owns **at least 2 features**, each on its own branch and merged by a Pull Request.

| Member | Scrum role | Technical role | Features they own (branch) |
|---|---|---|---|
| Momen | Scrum Master + Product Owner | Backend + automated tests | **F1** Drug search + nearest pharmacies API (`feature/search-nearest`)<br>**F2** Alternatives by active ingredient (`feature/alternatives`)<br>Project skeleton + CI test pipeline (`feature/ci-tests`, merges first) |
| Ahmed Elkhateb | Developer | Backend | **F3** Create reservation API, holds stock (`feature/reservation-create`)<br>**F4** Pharmacist dashboard API: list, collect, cancel (`feature/reservation-manage`) |
| Ahmed Heaba | Developer | Frontend | **F5** Search page with map (`feature/ui-search-map`)<br>**F6** Reservation form + pharmacist dashboard pages (`feature/ui-reserve-dashboard`) |
| Abdullah (Raay) | Developer | Database + integration | **F7** Database schema + seed data for real pharmacies and drugs (`feature/db-schema-seed`)<br>**F8** Pharmacist login + connect frontend to API + live deployment (`feature/auth-deploy`) |

**What the Scrum Master does here:** runs the short daily stand-up, keeps the GitHub backlog
up to date, writes the meeting notes in `docs/scrum/`, and removes blockers.
**What the Product Owner does here:** decides what is in the backlog and its priority.

## 5. Plan and deadlines

Discussion day is **Wednesday 16 December 2026**. The work is split into short sprints.

| Sprint | Dates | Goal | Done when |
|---|---|---|---|
| Sprint 0 (planning) | Sat 12 Dec | Backlog on GitHub, diagrams, roles, repo + branches ready | Issues created and assigned, this plan merged |
| Sprint 1 | Sat 12 → Sun 13 Dec | Each feature works on its own | CI + NestJS skeleton merged first, then F7 (schema); F1–F6 APIs and pages work locally with seed data |
| Sprint 2 | Mon 14 → Tue 15 Dec | Everything connected, tested and live | F8 merged, all tests green in GitHub Actions, app deployed, README has the live link |
| Rehearsal | Tue 15 Dec (evening) | Each member explains their own features and commits | Everyone can show their PRs and walk through their code |
| Discussion | Wed 16 Dec | Demo to the doctor | |

### Personal deadlines

| Member | Deadline 1 | Deadline 2 |
|---|---|---|
| Abdullah (DB) | F7 schema + seed: **Sat 12 Dec, night** (right after the skeleton) | F8 login + wiring + deployment: **Mon 14 Dec** |
| Momen | Project skeleton + CI pipeline: **Sat 12 Dec** (merges first) · F1 + F2: **Sun 13 Dec** | All tests green: **Mon 14 Dec** |
| Ahmed Elkhateb | F3 + F4: **Sun 13 Dec** | API tests for F3–F4: **Mon 14 Dec** |
| Ahmed Heaba | F5 + F6 with mock data: **Sun 13 Dec** | Connected to the real API: **Mon 14 Dec** |
| Everyone | Final fixes + docs: **Tue 15 Dec, 6 PM** | Rehearsal: **Tue 15 Dec, evening** |

## 6. Product backlog (to copy into GitHub Issues)

| ID | User story | Priority | Owner |
|---|---|---|---|
| F7 | As a developer, I need the database tables and sample data so all features can work | Must | Abdullah |
| F1 | As a customer, I want to search a drug and see the nearest pharmacies that have it on a map | Must | Momen |
| F2 | As a customer, if the drug is not available I want to see a drug with the same active ingredient | Must | Momen |
| F3 | As a customer, I want to reserve a drug using only my name and phone | Must | Ahmed Elkhateb |
| F4 | As a pharmacist, I want to see reservations and mark them Collected or Cancelled | Must | Ahmed Elkhateb |
| F5 | As a customer, I want a clear search page with a map | Must | Ahmed Heaba |
| F6 | As a customer/pharmacist, I want simple reservation and dashboard pages | Must | Ahmed Heaba |
| F8 | As a pharmacist, I want to log in, and as a team we want the app online | Must | Abdullah |
| T1 | As a team, we need the project skeleton and every PR to run the tests automatically | Must | Momen |
| X1 | Reservation expires after 24 hours if not collected | Could | Ahmed Elkhateb |

## 7. Main business rules

1. `available = quantity - reserved`. A pharmacy appears in results only if `available > 0`.
2. Reserving adds to `reserved`; it does **not** reduce `quantity`.
3. **Collected** reduces both `quantity` and `reserved` by the reserved amount.
4. **Cancel** (or expiry) reduces only `reserved`, so the drug is available again.
5. A reservation can be reserved only if `available >= requested quantity`.
6. Alternatives = other drugs with the same active ingredient, strength and form that are in stock.
7. The phone number must be a valid Egyptian mobile number (11 digits, starts with 01).

## 8. Git workflow

1. Pick your issue from the backlog and create a branch: `feature/<name>`.
2. Commit small and often, **from your own account**.
3. Open a Pull Request to `main`. GitHub Actions runs the tests.
4. Another member reviews, then merge. Never push directly to `main`.

## 9. Testing plan (links to Chapter 8)

| Level | What we test | Example |
|---|---|---|
| Unit testing | Services alone | `SearchService` returns nearest first; returns alternatives when stock is 0 |
| Component (API) testing | Each endpoint | `POST /reservations` returns 409 when stock is not enough |
| System testing | Full flow | Search → reserve → collect → stock decreased |
| Release / acceptance | Demo with the doctor's scenario | Run the user stories in section 6 |

Test cases use **partition testing** (valid / invalid inputs, e.g. quantity 0, negative, more than stock)
and **guideline-based testing** (empty search, unknown drug, duplicate actions like collecting twice).

## 10. Diagrams

The requirements are in [`SRS.md`](SRS.md). All system models are in [`DIAGRAMS.md`](DIAGRAMS.md).
