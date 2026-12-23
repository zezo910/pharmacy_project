# Scrum meeting notes

Copy the template for every stand-up or sprint meeting. Newest at the top.

---

## Template

**Date:** · **Type:** Daily stand-up / Sprint planning / Sprint review
**Attended:**

| Member | Done since last meeting | Will do next | Blockers |
|---|---|---|---|
| Momen | | | |
| Member 2 | | | |
| Member 3 | | | |
| Member 4 | | | |

**Decisions:**

---

## Sat 12 Dec 2026 · Sprint 0 planning

**Attended:** all members

- Agreed the graded core scope (search + map, alternatives, reservation form, pharmacist dashboard).
- Chose Scrum with 2 short sprints before the discussion on Wed 16 Dec.
- Split 8 features, at least 2 per member (see `PROJECT_PLAN.md` section 4).
- Agreed on feature branches + Pull Requests, no direct push to `main`.

**Decisions:** customers reserve with name + phone only (no account) to keep the scope small.

### Progress after this meeting

Dates are the merge dates on GitHub.

| Member | Planned on 12 December | Added later |
|---|---|---|
| Momen | F1 search and F2 alternatives (13 Dec), CI and tests (13 and 17 Dec) | F9 track a reservation (19 Dec), new website design (22 Dec), SRS and updated UML (23 Dec) |
| Ahmed Elkhateb | F3 create reservation (14 Dec), F4 collect and cancel (16 Dec) | F6 reservation form and dashboard (21 Dec) |
| Ahmed Heaba | F5 search page with map (18 Dec) | Shop by Category (20 Dec), customer cancels own reservation (22 Dec) |
| Abdullah | F7 database and demo data (13 Dec), F8 pharmacist login (16 Dec) and live links (21 Dec) | Demo data for all governorates (17 Dec), customer account (21 Dec) |

### Problems and solutions

| Problem | Solution |
|---|---|
| The automated tests stopped because Docker Hub refused the PostgreSQL download (error 429, too many requests). | Use the PostgreSQL already installed on the GitHub runner (17 Dec). |
| The interface improvements of PR 23 were merged into another branch, so they did not reach `main`. | Bring the same changes into `main` with PR 26 (20 Dec). |

---

## Fri 4 Dec 2026 · Project structure and features

**Attended:** all members

- Agreed the general structure of the project: what it will look like and how it will work.
- Discussed the features we could build.

**Decisions:** split the work between the members.
