# LearnX LMS User Manual

Version for the `feature/authentication` branch. This release covers the landing page, sign-up, login, and a basic dashboard for each role. Courses, assessments and messaging are not built yet.

## 1. Roles

| Role | How the account is created | What it can do now |
|---|---|---|
| Student | Signs up on the website | Sign in, see the student dashboard |
| Teacher | Created by an admin | Sign in, see the teacher dashboard |
| Admin | The first one comes from `.env`; more are created by an admin | Create teacher and admin accounts, see all users |

## 2. Setting up (for whoever runs the system)

1. Install Docker Desktop and start it.
2. Copy `.env.example` to `.env` and fill in:
   - `POSTGRES_PASSWORD`: a password for the database
   - `ADMIN_EMAIL` and `ADMIN_PASSWORD`: your first admin login (password at least 8 characters)
3. Run `docker compose up --build` in the project folder.
4. Open http://localhost:3000.

The first admin is created when the backend starts. Do not share `.env` or commit it to GitHub.

To stop the system press Ctrl+C. To start again run `docker compose up`. Your data is kept in a Docker volume.

## 3. Students

**Sign up**
1. Open the landing page and click **Sign up** or **Get started**.
2. Enter your full name, email, a password of at least 8 characters, and the password again.
3. Click **Sign up**. You are signed in and taken to your dashboard.

If you see "An account with this email already exists", use **Log in** instead.

**Log in and out**
1. Click **Log in**, enter your email and password, click **Log in**.
2. Click **Log out** at the top right when you finish. Sessions also end after 8 hours.

## 4. Teachers

You cannot sign up yourself. Ask an administrator to create your account and give you a temporary password, then use **Log in**.

## 5. Administrators

1. Log in with your admin account.
2. In **Add a teacher or admin**, enter the person's name, email, a temporary password (8+ characters) and choose the role.
3. Click **Create account**. The person appears in the **All users** table.
4. Tell the person their email and temporary password.

## 6. Troubleshooting

| Problem | What to do |
|---|---|
| "Wrong email or password." | Check both; passwords are case-sensitive |
| "Too many attempts" | Wait a minute and try again |
| "Cannot reach the server" | Check Docker Desktop is running and `docker compose up` is active |
| Compose says POSTGRES_PASSWORD is not set | Create `.env` from `.env.example` |
| Admin login does not work | `ADMIN_EMAIL` and `ADMIN_PASSWORD` are only used when that email does not yet exist |

## 7. Known limits of this release

- No password reset or email verification yet.
- No way to change or delete an account yet.
- Pages use placeholder styling and are not yet matched to the Figma designs.
- For local use only. Public hosting needs HTTPS and production settings.
