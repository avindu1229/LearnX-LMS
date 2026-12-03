# LearnX-LMS

Software project in UOM. React + TypeScript frontend, ASP.NET Core (.NET 10) API, PostgreSQL.

## Run it

1. Install Docker Desktop and start it.
2. Copy `.env.example` to `.env` and fill in all three values.
3. Run `docker compose up --build`.
4. Open http://localhost:3000. API docs are at http://localhost:5296/swagger.

## Accounts

| Role | How the account is created |
|---|---|
| Student | Signs up on the website |
| Teacher | Created by an admin |
| Admin | First one comes from `.env`; more are created by an admin |

## Frontend development

With the containers running, use `cd frontend && npm ci && npm run dev`.

## Before putting this online

This setup is for local development. A public deployment needs HTTPS,
`ASPNETCORE_ENVIRONMENT=Production` and database backups.
