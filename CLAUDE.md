# Rules for LearnX code

Follow `docs/CODE_STYLE.md` for everything you write:

- Keep every code file to about 50 to 100 lines. Split a longer file by purpose.
- One file, one job, and a file name that says the job.
- A simple comment in plain words on every class, function and component.
- No long or complicated code. Readers have basic coding knowledge.
- Never change, rename or split an existing file in `backend/LearnX.Api/Sql/`. Add a new numbered file.

`docs/CODE_MAP.md` shows where everything is. When you add a file, add its line in `docs/code-map/`.

Checks before you finish:
- `dotnet build backend/LearnX.Api -warnaserror` and `dotnet test backend/LearnX.Tests`
- in `frontend/`: `npm run lint` and `npm run build`
- `node tests/api/full-flow.mjs`, with the backend running and `SEED_DEMO_DATA=true`
