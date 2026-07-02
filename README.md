# Full-Stack Event Management Platform

<p align="center">
	A database-driven event management system built with <strong>Node.js</strong>, <strong>Express</strong>, <strong>MySQL</strong>, and a static frontend served from the same app.
</p>

<p align="center">
	<img src="https://img.shields.io/badge/Node.js-20%2B-339933?style=for-the-badge&logo=nodedotjs&logoColor=white" alt="Node.js badge" />
	<img src="https://img.shields.io/badge/Express-API-000000?style=for-the-badge&logo=express&logoColor=white" alt="Express badge" />
	<img src="https://img.shields.io/badge/MySQL-Database-4479A1?style=for-the-badge&logo=mysql&logoColor=white" alt="MySQL badge" />
</p>

## Why this project stands out

This repository shows end-to-end full-stack work rather than a single-page demo:

- Database-backed workflows for sponsorships, registrations, payments, accommodations, and reports.
- A structured Express API that serves both the frontend and the data layer.
- MySQL joins, aggregates, capacity checks, and transactional writes.
- Recruiter-friendly project presentation with visuals and a clear setup path.

## Live preview

> A true live demo cannot run directly on GitHub Pages because this app depends on a Node.js server and a MySQL database. Instead, the repo includes visual previews and a database flow diagram so reviewers can understand the product quickly.

### Website preview

![Website preview](docs/preview/website-preview.svg)

### Database connection flow

![Database connection flow](docs/preview/database-connection.svg)

## Core features

- Sponsor onboarding with category selection and payment handling.
- Participant registration with event capacity validation.
- Accommodation request workflow with payment recording.
- Admin-style report endpoints for participation, categories, sponsors, and funds.
- Static frontend pages served from the same Express app.

## Tech stack

- Frontend: HTML, CSS, client-side form pages.
- Backend: Node.js, Express.
- Database: MySQL with `mysql2`.
- Tooling: `dotenv` for environment-driven database config.

## Database highlights

- Uses relational tables for events, participants, sponsors, payments, accommodations, venues, judges, and schedules.
- Reads and writes across multiple linked tables.
- Uses aggregated reporting queries with joins, `COUNT`, `SUM`, `GROUP_CONCAT`, and capacity calculations.
- Wraps accommodation request plus payment creation in a transaction.

## Configuration

Create a local `.env` file from the example below:

```bash
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_password
DB_NAME=nascon
PORT=3000
```

## Run locally

```bash
npm install
npm start
```

Then open `http://localhost:3000`.

## Project structure

```text
.
├── admin.js
├── database.js
├── public/
├── server.js
├── docs/
│   └── preview/
│       ├── database-connection.svg
│       └── website-preview.svg
└── README.md
```

## API surface

- `GET /api/events`
- `GET /api/participants`
- `GET /api/sponsors`
- `POST /api/register`
- `POST /api/payments`
- `POST /api/accommodations/request`
- `GET /api/reports/*`

## Notes for reviewers

- The repository is intentionally organized to show both database implementation and user-facing presentation.
- The visuals in this README are included so recruiters can scan the project quickly without running it first.
- If you want a fully live public demo later, the backend will need deployment to a Node host and the database to a managed MySQL service.