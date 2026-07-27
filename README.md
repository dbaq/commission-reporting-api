> **Note:** This project was developed as a backend take-home assignment and focuses on correctness, maintainability, and testability over framework complexity.
# Commission Reporting API

A backend service that exposes reporting APIs for commission data. The application provides:

- A paginated commission listing endpoint with filtering.
- A reporting summary endpoint that aggregates commission and allocation data.
- Unit and integration tests backed by a real PostgreSQL database.

---

# Tech Stack

- TypeScript
- Node.js
- Fastify
- PostgreSQL
- TypeORM (DataSource only)
- Vitest

---

# Project Structure

```
src/
├── config/
├── controllers/
├── db/
├── errors/
├── repositories/
├── routes/
├── schemas/
├── services/
├── types/
├── app.ts
└── server.ts

tests/
├── integration/
├── setup/
└── unit/

db/
└── init.sql
```

The application follows a layered architecture:

```
HTTP Request
      │
      ▼
Route
      │
      ▼
Controller
      │
      ▼
Service
      │
      ▼
Repository
      │
      ▼
PostgreSQL
```

Each layer has a single responsibility:

- **Routes** define HTTP endpoints and validation.
- **Controllers** translate HTTP requests into service calls.
- **Services** contain business rules and orchestration.
- **Repositories** encapsulate all SQL.
- **Database** is responsible only for persistence.

---

# Running the application

## Install dependencies

```bash
npm install
```

## Start PostgreSQL

```bash
docker compose up -d
```

## Start the API

```bash
npm run dev
```

Health endpoint:

```
GET /health
```

---

# Running tests

Run the complete test suite:

```bash
npm test
```

The test runner automatically:

- starts an isolated PostgreSQL test database
- loads the seed data
- executes unit and integration tests
- shuts down and removes the test database

Run only unit tests:

```bash
npm run test:unit
```

Run only integration tests (requires the test database to already be running):

```bash
npm run test:integration
```

---

# API Endpoints

## List commissions

```
GET /api/v1/commissions
```

Supported query parameters:

| Parameter | Description |
|------------|-------------|
| teamId | Filter by team |
| status | draft, pending_approval, approved, finalized |
| startDate | Inclusive close date |
| endDate | Inclusive close date |
| page | Pagination page |
| limit | Results per page |

Example:

```
GET /api/v1/commissions?teamId=<uuid>&startDate=2025-03-01&endDate=2025-03-31&page=1&limit=20
```

---

## Reporting summary

```
GET /api/v1/reports/summary
```

Required parameters:

| Parameter | Description |
|------------|-------------|
| startDate | Beginning of reporting period |
| endDate | End of reporting period |

Optional:

| Parameter | Description |
|------------|-------------|
| teamId | Restrict reporting to a single team |

Example:

```
GET /api/v1/reports/summary?startDate=2025-03-01&endDate=2025-03-31
```

---

# Design Decisions

## Why raw SQL?

Although TypeORM is included, the reporting queries require:

- aggregation
- JSON construction
- grouping
- pagination

Raw SQL keeps these queries explicit and easier to optimize while still using TypeORM for connection management.

---

## Why Repository / Service architecture?

Separating SQL from business logic makes each layer easier to understand and test.

Repositories:

- database access only

Services:

- validation
- pagination logic
- business rules
- response composition

Controllers remain intentionally thin.

---

## Why perform aggregation in PostgreSQL?

PostgreSQL is optimized for:

- filtering
- grouping
- aggregation

Returning already aggregated results avoids unnecessary application-side processing and reduces memory usage.

---

## Why keep monetary values as integers?

Commission totals and allocation amounts are represented in cents to avoid floating-point rounding errors.

Percentages are returned as strings because PostgreSQL stores them as NUMERIC values with exact precision.

---

# Error Handling

The API returns consistent error responses.

Example:

```json
{
  "code": "INVALID_DATE_RANGE",
  "message": "startDate must be on or before endDate"
}
```

Validation errors return HTTP 400.

Unexpected failures return HTTP 500.

---

# Testing

The project includes:

- Unit tests
- Integration tests
- Real PostgreSQL database tests

The integration tests verify:

- routing
- validation
- controller behavior
- service logic
- SQL queries
- repository mapping
- PostgreSQL integration

without mocking the database.

---

# Performance Considerations

The sample dataset is intentionally small, so additional indexes were not added to the provided schema.

For a production deployment, I would evaluate query plans using `EXPLAIN ANALYZE` and consider indexes such as:

- `(team_id, close_date)` on `commissions`
- `(status)` on `commissions`
- `(commission_id)` on `allocations`

based on observed query patterns and workload characteristics.

---

# Future Improvements

If this service continued to evolve, I would consider:

- cursor-based pagination
- OpenAPI / Swagger documentation
- structured request tracing
- metrics (Prometheus)
- response caching for expensive reporting queries
- database migrations
- CI pipeline for automated testing

--- 

# AI Usage

AI-assisted tools were used during development to:

- Review architecture decisions
- Generate boilerplate for repetitive code
- Suggest testing strategies
- Review SQL queries and TypeScript implementation
- Improve documentation

All generated code and suggestions were manually reviewed, adapted, tested, and validated before inclusion in the final solution. Design decisions, implementation choices, debugging, and verification were performed by the author.