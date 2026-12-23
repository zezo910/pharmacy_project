# PharmaLink: Software Requirements Specification (SRS)

**Course:** CSCI313 Software Engineering, Nile University (Fall 2026) · **Phase:** 2 · **Version:** 2.0 (23 December 2026)

This document says what PharmaLink must do. The UML models are in [`DIAGRAMS.md`](DIAGRAMS.md)
and the plan is in [`PROJECT_PLAN.md`](PROJECT_PLAN.md).

---

## 1. Introduction

### 1.1 Purpose
Describe the functional and non-functional requirements of PharmaLink, so the team, the course
staff and any new developer agree on what the system does and how to check it.

### 1.2 Scope
PharmaLink is a website that helps a customer find a medicine. The customer searches for a drug and
sees the nearest pharmacies that have it. If no pharmacy has it, the system suggests a drug with the
same active ingredient, strength and form. The customer reserves the drug with a short form, and the
pharmacist hands it over and updates the reservation from a dashboard.

The current version uses **demo data**: pharmacies, prices and stock are simulated.

### 1.3 Definitions

| Term | Meaning |
|---|---|
| Active ingredient | The chemical that makes the drug work, e.g. Paracetamol |
| Alternative | Another drug with the same active ingredient, strength and form |
| Quantity | Units of a drug that are physically in the pharmacy |
| Reserved | Units held for customers who have not collected them yet |
| Available | `quantity - reserved` |
| Reservation code | The code the customer shows at the pharmacy, e.g. `PL-3F2A9B7C1D0E` |

---

## 2. Overall description

### 2.1 Users

| User | What they need | Login |
|---|---|---|
| Customer | Find a medicine nearby, reserve it, follow or cancel the reservation | Not required. An account is optional |
| Pharmacist | See the pending reservations of their own pharmacy and close them | Required |

### 2.2 Operating environment
- **Frontend:** React + TypeScript (Vite), Leaflet with OpenStreetMap, any modern browser.
- **Backend:** NestJS REST API on Node.js 22.
- **Database:** PostgreSQL with Prisma ORM.
- **Hosting:** Railway, with the database on Neon.

### 2.3 Assumptions and dependencies
- The map needs an internet connection to load OpenStreetMap tiles.
- Distance is a straight line between two points (Haversine formula), not the driving distance.
- If the customer does not share their location, the search still works but shows no distance.
- Pharmacist accounts are created by the team with a script. There is no public pharmacist sign-up.

---

## 3. User requirements

| ID | User story |
|---|---|
| UR-1 | As a customer, I want to search for a drug and see the nearest pharmacies that have it. |
| UR-2 | As a customer, I want a suitable alternative when the drug is not available. |
| UR-3 | As a customer, I want to browse medicines by category. |
| UR-4 | As a customer, I want to reserve a drug with only my name and phone. |
| UR-5 | As a customer, I want to follow my reservation using its code. |
| UR-6 | As a customer, I want to cancel my reservation if I no longer need it. |
| UR-7 | As a customer, I want an optional account. |
| UR-8 | As a pharmacist, I want to log in and see my pharmacy's pending reservations. |
| UR-9 | As a pharmacist, I want to mark a reservation as Collected or Cancelled and have the stock updated. |

---

## 4. Functional requirements (system requirements)

Priority: **Must** = core of the project, **Should** = added after the core, **Could** = optional.

### 4.1 Search and nearest pharmacies (F1, F5)

| ID | The system shall… | Priority |
|---|---|---|
| FR-1.1 | search drugs by part of the name, in any letter case. | Must |
| FR-1.2 | show only pharmacies where `available > 0`. | Must |
| FR-1.3 | sort the results from nearest to farthest when the location is known. | Must |
| FR-1.4 | sort by available units, highest first, when the location is not known. | Must |
| FR-1.5 | show the results on a map and in a list, with price, available units and distance. | Must |
| FR-1.6 | reject invalid input (a one-letter name, or a wrong latitude or longitude) with error 400. | Must |

### 4.2 Alternatives (F2)

| ID | The system shall… | Priority |
|---|---|---|
| FR-2.1 | suggest alternatives only when no pharmacy has the searched drug. | Must |
| FR-2.2 | treat a drug as an alternative only if the active ingredient, strength **and** form are the same. | Must |
| FR-2.3 | suggest only alternatives that are in stock, and never the searched drug itself. | Must |

### 4.3 Categories (Shop by Category)

| ID | The system shall… | Priority |
|---|---|---|
| FR-3.1 | list the medicine categories. | Should |
| FR-3.2 | filter the search by category, with or without a drug name. | Should |

### 4.4 Reservation (F3, F6)

| ID | The system shall… | Priority |
|---|---|---|
| FR-4.1 | create a reservation from a name, phone number and quantity, without an account. | Must |
| FR-4.2 | accept only an 11-digit mobile number that starts with 01. | Must |
| FR-4.3 | refuse the reservation with error 409 if the available units are not enough. | Must |
| FR-4.4 | hold the units (`reserved += quantity`) and set the status to PENDING. | Must |
| FR-4.5 | give the customer a unique reservation code. | Must |

### 4.5 Track and cancel by the customer (F9)

| ID | The system shall… | Priority |
|---|---|---|
| FR-5.1 | show the status, drug, quantity and pharmacy of a reservation from its code. | Should |
| FR-5.2 | never show the customer's name or phone on the tracking page. | Should |
| FR-5.3 | let the customer cancel a PENDING reservation using the code and the same phone number. | Should |
| FR-5.4 | release the held units when the customer cancels (`reserved -= quantity`). | Should |

### 4.6 Pharmacist dashboard (F4, F6, F8)

| ID | The system shall… | Priority |
|---|---|---|
| FR-6.1 | let a pharmacist log in with email and password. | Must |
| FR-6.2 | show the PENDING reservations of the pharmacist's own pharmacy only. | Must |
| FR-6.3 | on **Collected**, reduce both `quantity` and `reserved` by the reserved units. | Must |
| FR-6.4 | on **Cancel**, reduce only `reserved`, so the units are available again. | Must |
| FR-6.5 | refuse to collect or cancel a reservation that is not PENDING. | Must |

### 4.7 Customer account (F10)

| ID | The system shall… | Priority |
|---|---|---|
| FR-7.1 | let a customer sign up, log in and sign out. | Should |
| FR-7.2 | refuse a second account with the same email. | Should |
| FR-7.3 | keep reservations working without an account. | Should |

### 4.8 Planned, not implemented yet

| ID | The system shall… | Priority |
|---|---|---|
| FR-8.1 | expire a reservation that is not collected within 24 hours and release its units (X1). The status `EXPIRED` exists in the database, but nothing sets it yet. | Could |

---

## 5. Non-functional requirements

### 5.1 Product requirements

| ID | Type | Requirement |
|---|---|---|
| NFR-1 | Security | Passwords are stored hashed, never as plain text. |
| NFR-2 | Security | Dashboard endpoints need a valid login token, which expires after 1 hour. |
| NFR-3 | Security | Customer sign-up and login accept at most 20 attempts per minute from one IP address. |
| NFR-4 | Privacy | Tracking a reservation never returns the customer's name or phone. |
| NFR-5 | Reliability | Stock and reservation change in one database transaction: both are saved, or neither. |
| NFR-6 | Reliability | Two customers cannot reserve the same last unit. |
| NFR-7 | Usability | A customer can reserve with three fields only: name, phone and quantity. |

### 5.2 Organizational requirements

| ID | Type | Requirement |
|---|---|---|
| NFR-8 | Process | Every feature is built on its own branch and merged with a Pull Request approved by another member. |
| NFR-9 | Testing | Lint, build, unit tests and end-to-end tests run on every Pull Request. The backend `test` check must pass before merging. |
| NFR-10 | Maintainability | The backend is split into layers: controllers, services and data access. |

### 5.3 External requirements

| ID | Type | Requirement |
|---|---|---|
| NFR-11 | Safety | The site tells the customer to ask a pharmacist before replacing a medicine. |
| NFR-12 | Course rules | The application is deployed online and its link is in the README. |

---

## 6. External interfaces

### 6.1 User interface

| Page | User | Purpose |
|---|---|---|
| Home / Search | Customer | Search, categories, map, results, reservation form |
| Track | Customer | Reservation status and cancellation |
| Customer account | Customer | Sign up, log in, sign out |
| Pharmacist login | Pharmacist | Log in |
| Dashboard | Pharmacist | Pending reservations, Collect, Cancel |

### 6.2 REST API

| Method and path | Purpose | Login |
|---|---|---|
| `GET /search?drug=&category=&lat=&lng=` | Nearest pharmacies, or alternatives | No |
| `GET /drugs/:id/alternatives` | Alternatives of one drug | No |
| `GET /categories` | List the categories | No |
| `GET /categories/:slug/drugs` | Drugs in one category | No |
| `POST /reservations` | Create a reservation | No |
| `GET /reservations/track/:code` | Track a reservation | No |
| `PATCH /reservations/track/:code/cancel` | Customer cancels (phone in the body) | No |
| `POST /auth/login` | Pharmacist login | No |
| `GET /auth/me` | Current pharmacist | Pharmacist |
| `GET /pharmacy/reservations` | Pending reservations | Pharmacist |
| `PATCH /reservations/:id/collect` | Mark as Collected | Pharmacist |
| `PATCH /reservations/:id/cancel` | Pharmacist cancels | Pharmacist |
| `POST /customer-auth/register` | Customer sign-up | No |
| `POST /customer-auth/login` | Customer login | No |
| `GET /customer-auth/me` | Current customer | Customer |
| `POST /customer-auth/logout` | Customer sign-out | Customer |

### 6.3 External systems
- **OpenStreetMap:** map tiles shown with Leaflet.
- **Browser Geolocation:** the customer's location, only if they allow it.

---

## 7. Traceability

Each group of requirements is linked to its model, code and tests. Paths are inside `backend/`.

| Requirements | Feature | Diagrams | Code | Tests |
|---|---|---|---|---|
| FR-1.x | F1, F5 | Sequence 4.1, Activity | `src/drugs/` | `search.service.spec.ts`, `geo.spec.ts`, `search.e2e-spec.ts` |
| FR-2.x | F2 | Sequence 4.1, Activity | `src/drugs/` | `search.service.spec.ts`, `alternatives.e2e-spec.ts` |
| FR-3.x | Shop by Category | Use case, Class | `src/categories/` | `categories.service.spec.ts`, `categories.e2e-spec.ts` |
| FR-4.x | F3, F6 | Sequence 4.2, State | `src/reservations/` | `reservations.service.spec.ts`, `reservations.e2e-spec.ts` |
| FR-5.x | F9 | Sequence 4.4, State | `src/tracking/` | `tracking.service.spec.ts`, `tracking.e2e-spec.ts` |
| FR-6.x | F4, F6, F8 | Sequence 4.3, State | `src/auth/`, `src/reservations/` | `auth.service.spec.ts`, `pharmacist-auth.guard.spec.ts`, `system-flow.e2e-spec.ts` |
| FR-7.x | F10 | Use case, Class | `src/customer-auth/` | `customer-auth.spec.ts`, `customer-auth.e2e-spec.ts` |
| FR-8.1 | X1 | State (dashed) | Not implemented | None |

---

## 8. Out of scope
Online payment, delivery, supplier and distributor accounts, barcode stock, automatic refill,
an AI assistant, an Arabic interface and dark mode.
