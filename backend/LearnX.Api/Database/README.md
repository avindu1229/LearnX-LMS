# Database module

PostgreSQL, accessed with Npgsql and plain SQL (no ORM).

| Item | Where |
|---|---|
| Schema changes | `Migrations/NNN_name.sql`, applied once each, in order, on API start |
| Applied-migration log | `schema_migrations` table |
| Migration runner | `DbMigrator.cs` |
| First admin and optional demo data | `SeedService.cs` |
| SQL helpers | `../Common/DbExtensions.cs` |

## Tables (core)

`roles`, `users`, `students`, `teachers`, `admins`, `teacher_approval_requests`, `courses`, `course_enrolments`.
A full diagram is in `docs/PROJECT_DOCUMENTATION.md`.

## Rules for group members

1. **Never edit a migration that has been merged.** Add a new file, e.g. `003_assessments.sql`. Check the highest number on `dev` first and pick the next one; if two people choose the same number, the later pull request renumbers.
2. Every new table gets `created_at` and `updated_at`, and the trigger from `002`:
   `CREATE TRIGGER x_updated_at BEFORE UPDATE ON x FOR EACH ROW EXECUTE FUNCTION set_updated_at();`
3. Use foreign keys, `CHECK` constraints for status columns, and parameters (`$1`, `$2`) for every value.
4. To reset your local database: `docker compose down -v`.
