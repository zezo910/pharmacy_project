# PharmaLink: System Models

The requirements behind these models are in [`SRS.md`](SRS.md).

These diagrams apply the models from **Chapter 5 (System Modeling)** and the labs to PharmaLink.
Sources are in [`diagrams/src`](diagrams/src) as PlantUML (`.puml`), so they can be edited and re-rendered.

| # | Model (from the lectures) | Perspective | Diagram |
|---|---|---|---|
| 1 | Context model | External | [Context](#1-context-model) |
| 2 | Process model (business process) | External | [Process](#2-process-model) |
| 3 | Use case diagram + tabular use cases | Interaction | [Use cases](#3-use-case-model) |
| 4 | Sequence diagrams (4) | Interaction | [Sequences](#4-sequence-diagrams) |
| 5 | Class diagram | Structural | [Class](#5-class-diagram) |
| 6 | Generalization + aggregation | Structural | [Generalization](#6-generalization-and-aggregation) |
| 7 | Activity diagram (data-driven model) | Behavioral | [Activity](#7-activity-diagram-data-driven) |
| 8 | State diagram (event-driven model) | Behavioral | [State](#8-state-diagram-event-driven) |
| 9 | Architectural model | Architecture | [Architecture](#9-architectural-model) |
| 10 | CI/CD and Git workflow | DevOps | [CI/CD](#10-cicd-pipeline) |
| 11 | Scrum process | Process | [Scrum](#11-scrum-process) |

---

## 1. Context model
Shows what is **outside** the system boundary: the users and the other systems PharmaLink depends on.

![Context model](diagrams/01-context.png)

## 2. Process model
A business process with swimlanes: how a customer gets a medicine, from search to pickup.

![Process model](diagrams/02-business-process.png)

## 3. Use case model
![Use case diagram](diagrams/03-use-case.png)

**«include»**: searching always shows the map, and every dashboard action needs a login. **«extend»**: alternatives appear only when the drug is not available, and a customer can cancel only while the reservation is PENDING.
**Actors:** Customer (guest, or signed in with an optional account), Pharmacist, Map Service (external system).

### Tabular description: Reserve a drug

| | |
|---|---|
| **Actors** | Customer |
| **Description** | The customer reserves a quantity of a drug at a chosen pharmacy without creating an account. |
| **Data** | Customer name, phone, quantity, selected pharmacy stock item |
| **Stimulus** | Customer clicks "Reserve" on a pharmacy from the search results |
| **Response** | Reservation created with status PENDING and a code; the quantity is held |
| **Comments** | Rejected if the available quantity is less than requested, or the phone is invalid |

### Tabular description: Search for a drug

| | |
|---|---|
| **Actors** | Customer, Map Service |
| **Description** | The customer searches a drug by name and sees the pharmacies that have it, nearest first. |
| **Data** | Drug name, customer location (latitude, longitude) |
| **Stimulus** | Customer types the drug name and presses Search |
| **Response** | Map markers + list of pharmacies; if none, alternatives with the same active ingredient, strength and form |
| **Comments** | If location is not allowed, results are shown without distance sorting |

### Tabular description: Mark reservation as Collected

| | |
|---|---|
| **Actors** | Pharmacist |
| **Description** | The pharmacist confirms that the customer picked up the drug. |
| **Data** | Reservation id |
| **Stimulus** | Pharmacist clicks "Collected" on the dashboard |
| **Response** | Status becomes COLLECTED; stock quantity decreases by the reserved amount |
| **Comments** | Only PENDING reservations of the pharmacist's own pharmacy can be collected |

## 4. Sequence diagrams
### 4.1 Search drug (with alternative)
![Sequence: search](diagrams/04-seq-search.png)

### 4.2 Reserve a drug
![Sequence: reserve](diagrams/05-seq-reserve.png)

### 4.3 Collect or cancel a reservation
![Sequence: collect or cancel](diagrams/06-seq-collect.png)

### 4.4 Track and cancel by the customer
![Sequence: track and cancel](diagrams/14-seq-track-cancel.png)

## 5. Class diagram
Classes, attributes, operations, associations with multiplicity, an enumeration, inheritance and aggregation.

![Class diagram](diagrams/07-class.png)

## 6. Generalization and aggregation
- **Generalization:** `Customer` and `Pharmacist` share the name, email and password of a `Person`. This is a design view: in the database they are two separate tables.
- **Aggregation:** a `Pharmacy` is made of its `StockItem`s; an `ActiveIngredient` groups all `Drug`s that contain it (alternatives = same ingredient, strength and form); a `Category` groups the drugs shown together in the shop.

![Generalization and aggregation](diagrams/08-generalization-aggregation.png)

## 7. Activity diagram (data-driven)
How the system **processes the input data** of a search request into an output.

![Activity diagram](diagrams/09-activity-search.png)

## 8. State diagram (event-driven)
How a reservation **reacts to events**. Each transition is written as `event [guard] / action`.

![State diagram](diagrams/10-state-reservation.png)

| State | Description |
|---|---|
| Pending | Quantity is held; reservation shows on the pharmacist's dashboard |
| Collected | Customer took the drug; stock decreased |
| Cancelled | Pharmacist or customer cancelled; held quantity returned |
| Expired | Planned, not implemented yet: not collected in 24 hours; held quantity returned |

## 9. Architectural model
A **layered client-server** architecture: presentation (controllers), business logic (services) and data access (Prisma).

![Architecture](diagrams/11-architecture.png)

## 10. CI/CD pipeline
GitHub Actions runs the checks on every Pull Request. The app is hosted on Railway; the workflow files have no deploy step.

![CI/CD](diagrams/12-cicd.png)

## 11. Scrum process
Outline planning → sprint cycles → project closure (Chapter 3, Agile).

![Scrum](diagrams/13-scrum.png)
