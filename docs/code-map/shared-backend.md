# Shared backend code

Every file in one line. The text comes from the comment at the top of each file.

## Backend: `backend/LearnX.Api/Common/`

### Activity

| File | What it does |
|---|---|
| `ActivityLogger.cs` | Event names for Account Activity. Add new ones here so the UI can show them nicely. |

### Ai

| File | What it does |
|---|---|
| `AiErrors.cs` | The errors: `AiLimitReachedException`, `AiUnavailableException`, `AiProviderBusyException`. |
| `AiExceptionFilter.cs` | Turns AI errors into the agreed responses (registered once in Startup/ControllerSetup.cs): AiLimitReachedException → 429 { error, code: "ai_limit_reached" } AiUnavailableException → 503 { error, code: "ai_unavailable" } |
| `AiOptions.cs` | AI settings from .env (read once at start-up). |
| `AiReference.cs` | Puts course text safely into a request, so a document cannot give orders to the AI. |
| `AiRequest.cs` | Which feature is calling the AI. Saved in ai_usage.feature (e.g. ASK_COURSE). |
| `AiService.cs` | The one door to the AI for all modules. It checks the daily limit, asks the AI and logs the use. |
| `AiSetup.cs` | Chooses the AI: real Gemini, or the mock when there is no key. |
| `AiUsageLog.cs` | Saves every AI request, and counts today's requests for the daily limit. |
| `GeminiFormat.cs` | Writes our request in Gemini's JSON format, and reads the text out of its answer. |
| `GeminiProvider.cs` | Sends requests to Google Gemini. When the first model is busy, it tries the second one. |
| `IAiService.cs` | The one AI connection (Gemini or the mock). Modules do NOT use this directly: use IAiService. |
| `MockAiProvider.cs` | A pretend AI with fixed answers: used when GEMINI_API_KEY is empty or AI_PROVIDER=mock. |

### Config

| File | What it does |
|---|---|
| `DotEnv.cs` | For `dotnet run` on your own PC: reads the repo's .env file so you do not have to set environment variables by hand. Real environment variables (Docker) always win. |

### Database

| File | What it does |
|---|---|
| `DbMigrator.cs` | Runs every Sql/*.sql file once, in file-name order, and remembers which ones ran (table schema_migrations). |
| `DemoCourses.cs` | Demo subjects, courses and topics, so a new database is not empty (development only). |
| `DevSeeder.cs` | Creates the first admin, and (only when SEED_DEMO_DATA=true) demo accounts and courses so that every member can start on their module without waiting for the others. |
| `FirstAdmin.cs` | Makes sure there is a super admin, so that somebody can create the other admins. |

### Email

| File | What it does |
|---|---|
| `EmailSender.cs` | Sends emails. The rest of the app only knows this interface, not how the mail is really sent. |
| `EmailQueue.cs` | Emails wait here, so a slow mail server never makes a page slow. |
| `EmailQueueService.cs` | Runs in the background and sends the emails of the queue. |
| `EmailTemplates.cs` | How a notification looks as an email. |

### Engagement

| File | What it does |
|---|---|
| `IEngagementService.cs` | Learning activities that earn XP / count for the streak (API_CONTRACT.md §5.4). M5 decides the points. |

### Events

| File | What it does |
|---|---|
| `ResultsReleased.cs` | "Exam results were released" (sent by M3 after its database transaction commits). M4 listens to recalculate analytics; M5 listens to give badges. |

### Files

| File | What it does |
|---|---|
| `FileDownload.cs` | Sends a stored file to the browser with safe headers: var opened = await files.OpenAsync(fileId); if (opened is null) return NotFound(); return this.FileResult(opened.Value.Content, opened.Value.Info); PDFs and images open in the browser ("inline"); Word/PowerPoint/text files download ("attachment"). |
| `FileRejectedException.cs` | Thrown by IFileStorage.SaveAsync when an upload breaks the rules. |
| `FileRejectedFilter.cs` | Registered once in Startup/ControllerSetup.cs for every controller. |
| `FileRules.cs` | What an upload is for. Every category has its own rules. |
| `IFileStorage.cs` | The details we keep about one uploaded file. |
| `LocalFileStorage.cs` | Stores files on the server's disk in FILE_STORAGE_PATH (Docker volume "storage" at /app/storage). |
| `StoredFileTable.cs` | The SQL for the stored_files table: one row for every uploaded file. |
| `UploadCopy.cs` | Copies an upload to the disk and checks it on the way. |

### Notifications

| File | What it does |
|---|---|
| `INotificationService.cs` | A notification with more detail (API_CONTRACT.md §5.3). |
| `NotificationEmails.cs` | Sends a notification by email too, to the users who want emails of that kind. |
| `NotificationService.cs` | Saves notifications for users, and sends emails. It leaves out kinds that the user switched off. |
| `NotificationSql.cs` | The SQL for new notifications, and the kinds of notifications that exist. |

### Security

| File | What it does |
|---|---|
| `CurrentUser.cs` | Who is calling. ALWAYS take the user id from here, never from the request body or URL: var me = User.GetUserId(); |
| `PasswordHasher.cs` | bcrypt password hashing (the M1 spec asks for Argon2id or bcrypt). |
| `PasswordPolicy.cs` | 8–72 characters (bcrypt ignores anything past 72 bytes), with at least one letter and one digit. Put [StrongPassword] on any request property that sets a new password. |
| `Roles.cs` | Role names. Use them in [Authorize(Roles = Roles.Lecturer)]. |
| `SessionValidator.cs` | Runs on EVERY authenticated request. |
| `TemporaryPasswordRule.cs` | Who must replace the password that an admin gave them before they can work. |

### Web

| File | What it does |
|---|---|
| `ApiError.cs` | Error bodies are always { "error": "message" } (plus an optional "code") so the frontend can show them. return this.Error(409, "This email is already registered."); return this.Error(409, "This topic still has materials.", ErrorCodes.InUse); |
| `PagedResult.cs` | One page of a long list. Every list endpoint that can grow returns this shape: { "items": [...], "total": 57, "page": 1, "pageSize": 20 } |
| `PhoneNumber.cs` | The rules for a phone number. |
| `SecurityMiddleware.cs` | Extra safety for every request: safe headers and a check that the request came from our own website. |
| `TextInput.cs` | Small helper for text that people type into forms. |
| `WebJson.cs` | One shared JSON setting, so JSON saved in the database looks the same as JSON sent to the browser. |

## Backend: `backend/LearnX.Api/Startup/`

### Top folder

| File | What it does |
|---|---|
| `ControllerSetup.cs` | Controllers, and the error answers. An error always looks like { "error": "..." }. |
| `DatabaseSetup.cs` | Connects to PostgreSQL and prepares the tables. |
| `RequestLimits.cs` | Limits how many requests one person can send in a minute. |
| `SharedServices.cs` | Services that every module can use. |
| `SignInSetup.cs` | Sign-in with a secure cookie. The session is checked in the database on every request. |

## Backend: `backend/LearnX.Tests/`

### Common

| File | What it does |
|---|---|
| `AiTests.cs` | Checks the AI rules without calling the real AI. |
| `FileRulesTests.cs` | Upload rules: the real first bytes of a file must match its extension (API_CONTRACT.md §1.6). |
| `GeminiFormatTests.cs` | Checks how requests are written for Gemini and how its answers are read. The real AI is not called. |
| `PageQueryTests.cs` | Checks how lists are cut into pages. |
| `PhoneNumberTests.cs` | Checks which phone numbers are accepted. |

### Modules

| File | What it does |
|---|---|
| `AccountRulesTests.cs` | Module 1 rules: who may change an account, and what a closed account is told. |
| `AnalyticsRulesTests.cs` | Module 4 rules: topic status bands, trend, readiness formula, priorities and study plans. |
| `AssessmentRulesTests.cs` | Module 3 rules: question checks, automatic marking, exam phase, integrity and shuffling. |
| `EngagementRulesTests.cs` | Module 5 rules: XP per activity, levels, streaks and privacy-safe leaderboard names. |
| `EngagementNotificationTests.cs` | Module 5: the 7-day bonus, the notification emails and the reminder time. |
| `LearningRulesTests.cs` | Module 2 rules: AI practice checking, flashcard spacing, material text splitting and search words. |
