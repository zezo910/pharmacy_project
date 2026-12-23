# PharmaLink — Smart Pharmacy Platform

CSCI313 Software Engineering team project, Nile University (Fall 2026).

A customer opens the site, sees a map of the nearest pharmacies that have
their medicine, gets an alternative with the same active ingredient when
it's not available, and reserves it by filling a short form. The pharmacist
sees the reservations and the stock goes down in the database when the
customer collects it.

| Part | Folder |
| --- | --- |
| Backend API (NestJS + Prisma + PostgreSQL) | [`backend/`](backend/README.md) |
| Frontend (React + Vite + Leaflet) | [`frontend/`](frontend/) |
| Documentation | [`docs/`](docs/) |

## Documentation

- [Requirements (SRS)](docs/SRS.md)
- [UML diagrams and system models](docs/DIAGRAMS.md)
- [Project plan](docs/PROJECT_PLAN.md)
- Scrum: [milestones](docs/scrum/milestones.md) and [meeting notes](docs/scrum/meeting-notes.md)

## Run it locally

You need Node.js 22 and PostgreSQL.

**1. Backend** (API on http://localhost:3000)

```bash
cd backend
cp .env.example .env          # set DATABASE_URL, and a JWT_SECRET of at least 32 characters
npm install
npx prisma migrate dev
npm run db:seed               # demo data; it empties the tables first
npm run start:dev
```

**2. Frontend**, in a second terminal

```bash
cd frontend
npm install
npm run dev                   # opens on http://localhost:5173
```

The frontend calls `http://localhost:3000` unless `VITE_API_URL` is set.

**3. Tests**: run `npm test` and `npm run test:e2e` inside `backend/`. See the
[backend README](backend/README.md) for the test database.

## Live Deployment

- Frontend Demo: https://pharmalink-web-production.up.railway.app/
- Backend API: https://pharmalink-api-production.up.railway.app/

Hosted on Railway with Neon PostgreSQL.
Current frontend deployment is a search and map preview.