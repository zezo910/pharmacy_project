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
  test/                    end-to-end tests
```

## Stock rule

`available = quantity - reserved`. A new reservation adds 1 to `reserved`.
When the pharmacist marks it **Collected**, `quantity` and `reserved` both go
down by 1. When it is **Cancelled**, `reserved` goes down by 1 so the unit is
free again.
