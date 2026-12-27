# PharmaLink backend

REST API for PharmaLink: find the nearest pharmacy that has a medicine,
get same-active-ingredient alternatives, and reserve it.

Stack: NestJS 12 (TypeScript), Prisma 7, PostgreSQL 16, Vitest + Supertest.

## Run it locally

You need Node.js 22 and PostgreSQL running on your machine.

```bash
cd backend
cp .env.example .env          # change DATABASE_URL if your postgres user/password differ
npm install                   # also generates the Prisma client
npx prisma migrate dev        # creates the tables
npm run db:seed               # fills demo pharmacies, medicines and stock
npm run start:dev             # API on http://localhost:3000
```

Open http://localhost:3000 and you should see `{"status":"ok"}`.

`npm run db:seed` empties the tables first, so never run it on the live database.
To add only the shop categories to a database that already has drugs, run
`npm run db:categories`. It deletes nothing and is safe to run twice.

## Tests

| Command | What it runs |
| --- | --- |
| `npm test` | Unit tests (`src/**/*.spec.ts`): one class at a time, database replaced by a fake. |
| `npm run test:e2e` | End-to-end tests (`test/*.e2e-spec.ts`): the whole app with real HTTP calls and a real database. |
| `npm run test:cov` | Unit tests with a coverage report. |

The e2e tests need a separate empty database called `pharmalink_test`
(`createdb pharmalink_test`). They create the tables in it themselves.

GitHub Actions (`.github/workflows/backend-ci.yml`) runs lint, build, unit and
e2e tests on every pull request.

## Folder map

```
backend/
  prisma/schema.prisma     database tables (Pharmacy, Medicine, Stock, Reservation)
  prisma/migrations/       SQL history of the schema
  prisma/seed.ts           demo data
  src/prisma/              database connection used by every module
  src/app.controller.ts    GET /  health check
  src/tracking/            F9: customer tracks a reservation by its code
  test/                    end-to-end tests
```

## Stock rule

`available = quantity - reserved`. A new reservation adds its requested
quantity to `reserved`. When the pharmacist marks it **Collected**, `quantity`
and `reserved` both go down by the reserved amount. When it is **Cancelled**,
`reserved` goes down by that amount so the units are free again.

## API

### `POST /reservations` (F3)

Creates a reservation without requiring a customer account. Use the `stockItemId`
from a search result.

```json
{
  "stockItemId": 2,
  "customerName": "Mona Ali",
  "customerPhone": "01012345678",
  "quantity": 2
}
```

Returns **201** with a `PENDING` reservation and its pickup code. The requested
quantity is added to `reserved`, not subtracted from `quantity`. The phone must
be an 11-digit Egyptian mobile number starting with `01`; quantity and stock
item ID must be positive integers. Unknown stock item → **404**; insufficient
available stock → **409**.

### `GET /search?drug=Panadol&lat=30.04&lng=30.97` (F1)

Finds drugs whose name contains `drug` (any letter case) and returns the
pharmacies that have them now (`available > 0`), nearest first.
`lat`/`lng` are the customer's location and are optional; without them
`distanceKm` is `null` and the pharmacy with the most units comes first.

```json
{
  "query": "Panadol",
  "matchedDrugs": [{ "id": 1, "name": "Panadol", "strength": "500 mg", "form": "tablet" }],
  "results": [
    {
      "stockItemId": 2,
      "pharmacy": { "id": 3, "name": "Nour Pharmacy", "address": "6th of October", "phone": "010…", "latitude": 29.97, "longitude": 30.94 },
      "drug": { "id": 1, "name": "Panadol", "strength": "500 mg", "form": "tablet", "activeIngredient": "Paracetamol" },
      "available": 3,
      "price": 54,
      "distanceKm": 8.1,
      "updatedAt": "2026-12-12T10:00:00.000Z"
    }
  ],
  "alternatives": []
}
```

Use `pharmacy.latitude/longitude` for the map markers and `stockItemId`
when creating a reservation. Bad input (no `drug`, 1 letter, latitude
outside -90..90) returns **400**.

When **no pharmacy** has the drug, `results` is empty and `alternatives`
(F2) lists pharmacies that have an equivalent drug instead, in the same
format and order.

### `GET /drugs/:id/alternatives?lat=30.04&lng=30.97` (F2)

Equivalent drugs that are in stock, nearest first. Equivalent means the
**same active ingredient, strength and form**: Panadol 500 mg tablet →
Paramol 500 mg tablet, but not Panadol syrup. The drug itself is never
suggested.

```json
{ "drug": { "id": 1, "name": "Panadol", "...": "..." }, "alternatives": [ /* same shape as results */ ] }
```

Unknown id → **404**, id that is not a number → **400**.

### `GET /reservations/track/PL-3F2A9B7C1D0E` (F9)

The customer types the code they got after reserving and sees its status.
Public (no login), because the customer has no account. It never returns
the customer's name or phone. Lower case and spaces are accepted.

```json
{
  "code": "PL-3F2A9B7C1D0E",
  "status": "PENDING",
  "quantity": 2,
  "createdAt": "2026-12-18T10:00:00.000Z",
  "updatedAt": "2026-12-18T10:00:00.000Z",
  "drug": { "name": "Panadol", "strength": "500 mg", "form": "tablet" },
  "pharmacy": { "name": "Dawaa Pharmacy", "address": "Dokki", "phone": "0100…", "latitude": 30.03, "longitude": 31.21 }
}
```

Unknown code → **404**, text that is not a code → **400**.
