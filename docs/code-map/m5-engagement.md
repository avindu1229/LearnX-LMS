# Module 5: notifications, badges and payments

Every file in one line. The text comes from the comment at the top of each file.

## Backend: `backend/LearnX.Api/Modules/Engagement/`

### Top folder

| File | What it does |
|---|---|
| `EngagementModule.cs` | Module 5: notifications, announcements, XP, badges and payments. This list tells ASP.NET which classes it may create for the controllers. |

### Achievements

| File | What it does |
|---|---|
| `BadgeService.cs` | Checks the badge rules and gives new badges. |
| `BadgesController.cs` | All badges, and how close the student is to each one. |
| `EngagementOnResults.cs` | When results are released, checks the badges that depend on results (Quiz Master, Improving Student). |
| `EngagementReportController.cs` | How active students are: one course for lecturers, everything for admins. |
| `EngagementRules.cs` | Rules for points, levels, streaks and short names. Change the XP numbers here. |
| `EngagementService.cs` | Gives XP when a student learns something. Every activity counts only once. |
| `LeaderboardController.cs` | XP ranking inside one course. It shows short names only, never marks or emails. |
| `LearningToday.cs` | Today's date in Sri Lanka, as SQL. |
| `PointsController.cs` | The student's XP: level, totals and history. |
| `StreakController.cs` | Learning days in a row, for the calendar. |

### Announcements

| File | What it does |
|---|---|
| `AnnouncementModels.cs` | The shape of the data: `AnnouncementInput`, `AnnouncementRow`. |
| `AnnouncementStore.cs` | Reads announcements that a user may see. |
| `AnnouncementsController.cs` | Announcements: list and open the ones I may see. |
| `EditAnnouncementController.cs` | Change or delete an announcement. |
| `NewAnnouncementController.cs` | Write a new announcement. A lecturer can only write to their own courses. |

### Marketplace

| File | What it does |
|---|---|
| `CartController.cs` | The student's shopping cart. |
| `CartReader.cs` | Reads the cart with today's prices. |
| `CatalogController.cs` | The course marketplace. Everybody can look at it, also without an account. |
| `CatalogReader.cs` | Builds one course card for the marketplace. |
| `PeriodText.cs` | Shows a month such as 2026-12 as "December 2026". |
| `PricingController.cs` | Monthly prices of a course, set by its lecturer or an admin. |

### Notifications

| File | What it does |
|---|---|
| `ExamReminderService.cs` | Every hour: a reminder to students 24 hours before each scheduled exam (sent once per exam). |
| `NotificationModels.cs` | The shape of the data: `NotificationRow`, `ReadAllInput`, `PreferenceInput`, `PreferencesInput`. |
| `NotificationSettingsController.cs` | Which kinds of notifications the user wants. Security messages are always on. |
| `NotificationsController.cs` | My notifications: list, count, mark as read and delete. |

### Payments

| File | What it does |
|---|---|
| `AdminPaymentsController.cs` | All payments for the admin, those waiting for checking first. |
| `ApprovePaymentController.cs` | The admin approves a payment. The student gets the courses at the same moment. |
| `BankDetails.cs` | The bank account that students pay into. It comes from the .env file. |
| `CheckoutController.cs` | Turns the cart into one payment with a reference number. |
| `CheckoutSteps.cs` | The database steps of a checkout. All of them run in one transaction. |
| `MyPaymentsController.cs` | The student's payments, and downloading a slip. |
| `PaymentInputs.cs` | The shape of the data: `PricingInput`, `PricingUpdate`, `CartAdd`, `RejectInput`, `SlipForm`. |
| `PaymentReader.cs` | Reads one payment with its courses and slips. |
| `RegistrationReader.cs` | Reads course registrations with the course and payment. |
| `RegistrationsController.cs` | The student's course registrations. |
| `RejectPaymentController.cs` | The admin rejects a payment and writes the reason. |
| `UploadSlipController.cs` | The student uploads the bank slip of a payment. |

## Frontend: `frontend/src/modules/engagement/`

### Top folder

| File | What it does |
|---|---|
| `index.tsx` | The pages, sidebar links and dashboard cards of this module. |

### achievements

| File | What it does |
|---|---|
| `AchievementsPage.tsx` | My XP, badges and learning days. |
| `AdminEngagementPage.tsx` | For the admin: how active all students are. |
| `BadgeTile.tsx` | One badge: earned, or how far I am. |
| `BadgesWidget.tsx` | Dashboard card with the newest badges. |
| `EngagementTiles.tsx` | Four tiles: XP, level, streak and badges. |
| `LeaderboardPage.tsx` | The most active students of a course. |
| `LeaderboardWidget.tsx` | Dashboard card: the top students of my first course. |
| `StreakGrid.tsx` | 12 weeks of learning days, like a GitHub contribution grid. Darker = more activities that day. |
| `XpHistoryCard.tsx` | Where my XP came from. |

### announcements

| File | What it does |
|---|---|
| `AnnouncementCard.tsx` | One announcement, with edit and delete for its author. |
| `AnnouncementForm.tsx` | Write or change an announcement. |
| `AnnouncementModal.tsx` | The window for a new or changed announcement. |
| `AnnouncementsPage.tsx` | News from lecturers and admins. |
| `PriorityOptions.tsx` | How important it is, and until when it is shown. |
| `useSaveAnnouncement.ts` | Saves the announcement on the server. |

### api

| File | What it does |
|---|---|
| `achievementsApi.ts` | Calls for XP, badges, streaks and the leaderboard. |
| `announcementsApi.ts` | Calls for announcements. |
| `marketplaceApi.ts` | Calls for the marketplace, the cart and course prices. |
| `notificationsApi.ts` | Calls for notifications. |
| `paymentsApi.ts` | Calls for payments and bank slips. |

### cart

| File | What it does |
|---|---|
| `CartCard.tsx` | The courses in the cart, the total and the checkout button. |
| `CartPage.tsx` | My cart and the checkout. |
| `CartRow.tsx` | One course in the cart. |
| `CheckoutDone.tsx` | The order is made: this is how to pay. |
| `useCartActions.ts` | Removes a course, or checks out. |

### marketplace

| File | What it does |
|---|---|
| `AddPriceCard.tsx` | Open the course for one more month. |
| `CatalogCard.tsx` | One course in the marketplace, with an "Add to cart" button. |
| `MarketplacePage.tsx` | All courses that a student can buy. |
| `PriceTable.tsx` | All months with their prices. |
| `PricingPanel.tsx` | For the lecturer: the months and prices of a course. |
| `usePriceActions.ts` | Adds and changes prices. |

### notifications

| File | What it does |
|---|---|
| `NotificationBell.tsx` | The bell in the top bar. Checks the unread count when the page changes and every 60 seconds. |
| `NotificationList.tsx` | One page of notifications. Click one to open it. |
| `NotificationsPage.tsx` | All my notifications, with filters and settings. |
| `NotificationsWidget.tsx` | Dashboard card: the newest notifications. |
| `PreferencesForm.tsx` | Turn each kind of notification on or off. Security messages are always on. |

### paymentReview

| File | What it does |
|---|---|
| `AdminPaymentsPage.tsx` | For the admin: all payments that need a check. |
| `PaymentDetails.tsx` | Who paid, how much and when. |
| `PaymentFilters.tsx` | Search payments by status, name or reference. |
| `PaymentReview.tsx` | One payment with its slip, ready to approve or reject. |
| `PaymentTable.tsx` | One page of payments. |
| `ReviewButtons.tsx` | Approve the payment, or reject it with a reason. |
| `ReviewPaymentModal.tsx` | The window to check one payment. |
| `useReviewPayment.ts` | Sends the admin's decision to the server. |

### payments

| File | What it does |
|---|---|
| `BankBox.tsx` | The bank account, the amount and the reference. |
| `PaymentCard.tsx` | One of my payments, with its status and slips. |
| `PaymentsPage.tsx` | All my payments. |
| `SlipForm.tsx` | Upload the bank slip. |
