## What this PR does

<!-- e.g. M3: question bank CRUD API + page -->

## Checklist

- [ ] `dotnet build` and `npm run build && npm run lint` pass
- [ ] New endpoints have `[Authorize(Roles = …)]` and ownership checks
- [ ] User id comes from `User.GetUserId()`, not from the request
- [ ] Inputs validated; SQL uses `@parameters`
- [ ] No secrets / passwords / API keys in code or logs
- [ ] New tables are in a NEW numbered migration file
- [ ] Tested as each role (allowed and not allowed)
