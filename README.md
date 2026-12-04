# LearnX-LMS

Learning management system for a UOM software project. React + TypeScript frontend, ASP.NET Core (.NET 10) API, PostgreSQL, Docker Compose.

**Status:** core foundation (sign-in, three role dashboards, teacher approval, Coming Soon pages). Most LMS modules are not built yet; see the Coming Soon list in the documentation.

## Quick start

1. Install Docker Desktop and start it.
2. `cp .env.example .env` and fill in `POSTGRES_PASSWORD`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`. For demo accounts also set `SEED_DEMO_DATA=true` and `DEMO_PASSWORD`.
3. `docker compose up --build`
4. Open http://localhost:3000 (API docs: http://localhost:5296/swagger)

## Documentation

- [Project documentation](docs/PROJECT_DOCUMENTATION.md): architecture, database, API, testing checklist, branches, team guide, roadmap
- [User manual](docs/USER_MANUAL.md)
- [Frontend guide](frontend/README.md) | [Backend modules](backend/LearnX.Api/Modules/README.md) | [Database](backend/LearnX.Api/Database/README.md)

## Before putting this online

This setup is for local development. A public deployment needs HTTPS, `ASPNETCORE_ENVIRONMENT=Production` and database backups.
