# Module 1: accounts and sign-in

Every file in one line. The text comes from the comment at the top of each file.

## Backend: `backend/LearnX.Api/Modules/Identity/`

### Top folder

| File | What it does |
|---|---|
| `IdentityModule.cs` | Module 1: accounts, sign-in and profiles. This list tells ASP.NET which classes it may create for the controllers. |

### Admin

| File | What it does |
|---|---|
| `AccountReviewStore.cs` | Account status, lecturer approval and the admin numbers. |
| `AccountStatusController.cs` | Activate, suspend or deactivate an account. |
| `AccountStatusRules.cs` | Who may change an account's status, and which changes are possible. |
| `AdminAccountsController.cs` | Create admin accounts. Only a super admin may do this. |
| `AdminLecturersController.cs` | Create lecturers, and approve or reject lecturers who signed up. |
| `AdminStatsController.cs` | Numbers and system health for the admin. |
| `AdminUsersController.cs` | All users: search and open an account, and see what happened in it. |
| `CreateAdminRequest.cs` | What a super admin fills in for a new admin account. |
| `CreateLecturerRequest.cs` | What an admin fills in for a new lecturer account. |
| `LecturerPasswordController.cs` | Helps a lecturer who cannot sign in: the admin sets a new temporary password. |
| `TemporaryPasswordRequest.cs` | The new temporary password that an admin gives to a lecturer. |
| `UserSearchStore.cs` | User list and account activity for the admin. |

### Profile

| File | What it does |
|---|---|
| `DevicesController.cs` | Devices where the user is signed in, and "sign out everywhere else". |
| `ProfileController.cs` | The user's own profile and activity. |
| `SecurityStore.cs` | Security facts for the user's own profile: devices and last sign-ins. |

### Shared

| File | What it does |
|---|---|
| `AccountCreator.cs` | Creates student accounts. |
| `AdminCreator.cs` | Creates admin accounts. |
| `IdentityDtos.cs` | The shape of the data: `UserDto`, `AdminStats`, `SecuritySummary`, `SessionDto`. |
| `IdentityEmails.cs` | The emails about a lecturer application. |
| `IdentityRows.cs` | The shape of the data: `UserRow`, `ProfileRow`, `ActivityRow`, `SessionRow`. |
| `LecturerCreator.cs` | Creates lecturer accounts. |
| `NewLecturer.cs` | Everything that LecturerCreator needs to make one lecturer account. |
| `ProfileRequests.cs` | The shape of the data: `UpdateProfileRequest`, `ChangeStatusRequest`, `ReviewLecturerRequest`. |
| `UserInsert.cs` | Adds one row to the users table. Student and lecturer accounts both use it. |
| `UserStore.cs` | Finds users and changes their profile. |

### SignIn

| File | What it does |
|---|---|
| `ClosedAccountText.cs` | The message a user gets when the password is right but the account cannot be used. |
| `LoginController.cs` | Sign in, sign out and "who am I?". |
| `PasswordController.cs` | Change a password, or reset a forgotten one by email. |
| `PasswordStore.cs` | Saves new passwords and one-time reset codes. Only the hash is stored, never the password. |
| `RegisterController.cs` | Sign up as a student or as a lecturer. |
| `RegisterLecturerRequest.cs` | What a lecturer fills in to apply. |
| `SessionStore.cs` | Sign-in sessions and the lock after too many wrong passwords. |
| `SignInCookie.cs` | Creates the secure cookie that keeps a user signed in. |
| `SignInRequests.cs` | The shape of the data: `LoginRequest`, `RegisterStudentRequest`, `ChangePasswordRequest`, `ForgotPasswordRequest`, `ResetPasswordRequest`. |
| `UserMapper.cs` | Turns a user row into the safe user data for the browser (without the password hash). |

## Frontend: `frontend/src/modules/identity/`

### Top folder

| File | What it does |
|---|---|
| `index.tsx` | The pages, sidebar links and dashboard cards of this module. |

### admin

| File | What it does |
|---|---|
| `ApplicationCard.tsx` | One lecturer application: the details, and the buttons to approve or reject it. |
| `CreateAdminPage.tsx` | For the super admin: make an account for another admin. |
| `CreateLecturerFields.tsx` | What the admin types in the form. |
| `CreateLecturerPage.tsx` | For the admin: make an account for a lecturer. |
| `CreatedNotice.tsx` | Shows the sign-in details once, after the account is made. |
| `LecturerApprovalsPage.tsx` | Lecturers who applied for an account. The admin approves or rejects them here. |
| `LecturerDetailsCard.tsx` | For the admin: what the lecturer wrote about the qualifications and the teaching. |
| `LecturerDetailsList.tsx` | The qualifications and the teaching experience of one lecturer, line by line. |
| `LecturerPasswordCard.tsx` | For the admin: give a lecturer who cannot sign in a new temporary password. |
| `LecturerReviewButtons.tsx` | Approve or reject a lecturer. |
| `SecurityActivityPage.tsx` | Page where the admin sees sign-ins and account changes, with filters. |
| `SignInDetails.tsx` | The email and password that the admin gives to the new user, with a copy button. |
| `TemporaryPassword.tsx` | The first password, picked by the admin. |
| `UserActionsCard.tsx` | Approve, activate, suspend or deactivate the account. |
| `UserDetailsPage.tsx` | For the admin: one account, its details and its activity. |
| `UserFilters.tsx` | Search by name, role and status. |
| `UserProfileCard.tsx` | The details of the account. |
| `UserTable.tsx` | One page of users. |
| `UsersPage.tsx` | For the admin: all accounts. |
| `accountActions.ts` | Which buttons an account gets in each status. |

### api

| File | What it does |
|---|---|
| `profileApi.ts` | Calls for my own profile. |
| `signInApi.ts` | Calls for signing up and for passwords. |
| `usersApi.ts` | Calls for managing accounts (admin). |

### landing

| File | What it does |
|---|---|
| `AiBubble.tsx` | A mini AI chat that "types" its answer. |
| `FeaturesSection.tsx` | What LearnX can do. |
| `FinalSection.tsx` | The last box, with a button to sign up. |
| `HeroButtons.tsx` | "Create free account" and "I already have an account". |
| `HeroMockup.tsx` | A drawing of the app with small floating cards. |
| `HeroSection.tsx` | The first screen: the big title and the picture of the app. |
| `HighlightsStrip.tsx` | Four numbers in a row. |
| `LandingMenu.tsx` | The menu at the top. |
| `LandingPage.tsx` | The public home page of LearnX. |
| `MockWindow.tsx` | The drawn app window. |
| `RoleTabs.tsx` | Click a role to see what it can do. |
| `StepsSection.tsx` | How to start, in three steps. |
| `landingTexts.ts` | The texts of the feature cards. |
| `reveal.ts` | Parts fade in when you scroll to them. |
| `roleTexts.ts` | The texts for students, lecturers and admins. |

### profile

| File | What it does |
|---|---|
| `AccountDetails.tsx` | The details that the person cannot change. |
| `ChangePasswordPage.tsx` | Change my password. |
| `DeviceList.tsx` | The devices where I am signed in. |
| `EditProfileForm.tsx` | The details that the person can change. |
| `MyActivityPage.tsx` | What happened in my account. |
| `ProfilePage.tsx` | My profile. |
| `RoleProfileFields.tsx` | What the person can change on the profile page. |
| `SecurityPanel.tsx` | Account security: last sign-in, failed tries, and devices that are signed in. |
| `TemporaryPasswordReminder.tsx` | Reminds a lecturer to replace the password from the admin. It goes away after the change. |

### shared

| File | What it does |
|---|---|
| `ActivityTable.tsx` | Account Activity rows. `showUser` adds the account column (admin view). |
| `PasswordFields.tsx` | New password and "type it again". |
| `PhoneField.tsx` | The phone number box. |
| `qualificationLevels.ts` | The highest qualification a lecturer can pick. |

### signIn

| File | What it does |
|---|---|
| `AccountTypeChoice.tsx` | Two cards at the top of the sign-up pages: student or lecturer. |
| `AuthChips.tsx` | Three small cards that float: AI tutor, streak and badge. |
| `AuthShell.tsx` | Frame for the public sign-in / sign-up pages: a brand panel on the left with rotating highlights, and the form on the right. On phones only the form is shown. |
| `AuthSidePanel.tsx` | The coloured panel on the left. |
| `AuthSlides.tsx` | Short texts about LearnX that change by themselves. |
| `ForgotPasswordPage.tsx` | Ask for an email with a link to set a new password. |
| `LecturerContactFields.tsx` | Part 1 of the application: who you are and how we can reach you. |
| `LecturerQualificationFields.tsx` | Part 2 of the application: what you studied. |
| `LecturerSignUpClosed.tsx` | Shown when lecturers cannot apply by themselves. |
| `LecturerTeachingFields.tsx` | Part 3 of the application: what you teach and your experience. |
| `lecturerForm.ts` | What a lecturer types in the application form. |
| `LoginPage.tsx` | The sign-in page for everyone. The account decides which dashboard opens. |
| `PasswordInput.tsx` | The password box, with an eye button to show the password. |
| `RegisterLecturerPage.tsx` | Apply for a lecturer account. An admin checks the details before the account opens. |
| `RegisterStudentPage.tsx` | Sign up as a student. |
| `ResetPasswordPage.tsx` | Set a new password with the link from the email. |
| `SignInForm.tsx` | Email, password and the sign-in button. Students, lecturers and admins use the same form. |
| `StudentDetails.tsx` | Email, phone, school and learning language. |
| `useSignIn.ts` | The logic of the sign-in form: send the details, then open the right page. |

### widgets

| File | What it does |
|---|---|
| `AccountWidget.tsx` | Dashboard card: my account. |
| `AdminStatsWidget.tsx` | Dashboard card: how many users and courses there are. |
| `FailedSignInsWidget.tsx` | Dashboard card: wrong passwords today. |
| `QuickAdminActionsWidget.tsx` | Dashboard card: buttons for common admin work. |
| `RecentActivityWidget.tsx` | Dashboard card: my last sign-ins and changes. |
| `UsersByRoleWidget.tsx` | Donut of users by role, from the real /admin/stats numbers. |
