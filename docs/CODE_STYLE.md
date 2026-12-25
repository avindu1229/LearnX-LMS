# LearnX code style

These rules are for **all** code in LearnX, old and new. The goal: someone with basic coding knowledge can open any file and understand it.

## The rules

1. **Short files.** A file has about 50 to 100 lines. When a file gets longer, split it by purpose.
2. **One file, one job.** If you need the word "and" to say what a file does, it is probably two files.
3. **The file name says the job.** `UploadSlipController.cs`, `EnrollForm.tsx`. Not `Helper.cs` or `utils2.ts`.
4. **A simple comment on every class, function and component.** Say what it does, or why it is needed, in plain words. Do not repeat the code.
5. **No long or clever code.** Short functions, clear names, one step per line.
6. **Every file has its place.** See the folders below, and `docs/CODE_MAP.md`.

`npm run lint` shows an error when a frontend file is longer than 100 lines.

## Backend: one folder per feature

`backend/LearnX.Api/Modules/<Module>/<Feature>/`

| File name ends with | What is inside |
|---|---|
| `Controller.cs` | The addresses (endpoints). Checks who you are, then calls the other classes. |
| `Store.cs`, `Reader.cs`, `Saver.cs` | The SQL. A Reader only reads, a Saver only writes, a Store can do both. |
| `Rules.cs` | Pure rules and maths. No database, so it is easy to test. |
| `Inputs.cs` | What the browser sends to us. |
| `Models.cs` | What we send back, and the database rows. |
| `Access.cs` | Who is allowed to see or change something. |
| `<Module>Module.cs` | The list of classes in this module. **Add every new class here**, or the backend will not start. |

## Frontend: one folder per feature

`frontend/src/modules/<module>/<feature>/`

| File name | What is inside |
|---|---|
| `...Page.tsx` | One whole page. It puts the smaller parts together. |
| `...Card.tsx`, `...Form.tsx`, `...Modal.tsx`, `...Row.tsx` | One part of a page. |
| `...Widget.tsx` | One card on the dashboard. |
| `use....ts` | The logic of a page: loading, saving, counting. |
| `api/...Api.ts` | The calls to the backend, and the shape of the answers. |
| `index.tsx` | The pages, sidebar links and dashboard cards of the module. |

## Styles

One file per part of the screen in `frontend/src/styles/`. `app.css` lists them all. **The order in `app.css` matters**, so add a new file at the end of its group. Colours come only from `theme.css`.

## The one exception: database files

Never change, rename or split a file in `backend/LearnX.Api/Sql/`. The database remembers these files by name, so a renamed file would run a second time. This is why `Sql/dev/900_demo_class_activity.sql` is longer than 100 lines. To change a table, add a new numbered file.
