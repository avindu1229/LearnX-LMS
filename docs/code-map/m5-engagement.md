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
| `CatalogSubjectsController.cs` | The subjects in the marketplace, for the filter buttons at the top. |
| `MonthForSale.cs` | Finds a month that is on sale, and checks if a student has it already. |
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
| `ApprovePaymentController.cs` | The admin approves a payment. The student gets the paid months at the same moment. |
| `CancelPaymentController.cs` | The student changed their mind and cancels the whole order. |
| `CheckoutController.cs` | Turns the cart into one payment with a reference number. |
| `CheckoutSteps.cs` | The database steps of a checkout. All of them run in one transaction. |
| `EnrolNowController.cs` | "Enrol now" on a course card: one course and one month, without the cart. |
| `MyPaymentsController.cs` | The student's payments, and downloading a slip. |
| `PaidMonths.cs` | Opens the months of an approved payment. Other months of the course stay closed. |
| `PaymentInputs.cs` | The shape of the data: `PricingInput`, `PricingUpdate`, `CartAdd`, `RejectInput`, `SlipForm`. |
| `PaymentReader.cs` | Reads one payment with its courses and slips. |
| `PaymentSettings.cs` | The bank account and the WhatsApp number. Reads and saves them. |
| `PaymentSettingsController.cs` | Everybody reads the payment settings, only an admin changes them. |
| `RegistrationReader.cs` | Reads course registrations with the course and payment. |
| `RegistrationsController.cs` | The student's course registrations. |
| `RejectPaymentController.cs` | The admin rejects a payment and writes the reason. |
| `SlipSteps.cs` | The steps after a student sent a slip. The same for an uploaded slip and for WhatsApp. |
| `UploadSlipController.cs` | The student uploads the bank slip of a payment. |
| `WhatsAppNumber.cs` | Makes a phone number ready for a WhatsApp link. |
| `WhatsAppSlipController.cs` | The student sends the slip to the admin on WhatsApp. LearnX only remembers that it was sent. |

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
| `CardBuy.tsx` | The bottom of a course card: the price, and the button that fits the chosen month. |
| `CardFacts.tsx` | The title, the lecturer, the classes and how much is inside. |
| `CatalogCard.tsx` | One course in the marketplace: the cover, the lecturer, the months and the "Enrol now" button. |
| `EnrolWindow.tsx` | Opens after "Enrol now" and shows how to pay. |
| `MarketplacePage.tsx` | All courses that a student can buy. |
| `MarketplaceTop.tsx` | The banner of the marketplace, with the search box and the cart. |
| `MonthButtons.tsx` | The months of a course as buttons. |
| `PriceTable.tsx` | All months with their prices. |
| `PricingPanel.tsx` | For the lecturer: the months and prices of a course. |
| `SubjectButtons.tsx` | One button for each subject on sale. |
| `useBuyMonth.ts` | The two ways to buy a month: enrol at once, or put it in the cart. |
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
| `PaymentSettingsCard.tsx` | Where students pay and send the slip. The admin sees at once what is missing. |
| `PaymentSettingsForm.tsx` | The admin changes the WhatsApp number and the bank account. |
| `PaymentTable.tsx` | One page of payments. |
| `ReviewButtons.tsx` | Activate the paid months, or reject the slip with a reason. |
| `ReviewPaymentModal.tsx` | The window to check one payment. |
| `SlipPlace.tsx` | Where the admin finds the slip: here in LearnX, or in WhatsApp. |
| `useReviewPayment.ts` | Sends the admin's decision to the server. |

### payments

| File | What it does |
|---|---|
| `BankBox.tsx` | The bank account, the amount and the reference. |
| `HowToPay.tsx` | How to pay, in three steps: pay, send the slip, wait for the admin. |
| `PayActions.tsx` | What the student can do now: pay and send the slip, open WhatsApp again, or cancel. |
| `PaymentCard.tsx` | One of my payments, with its status and slips. |
| `PaymentMessage.tsx` | What the status of the payment means for the student. |
| `PaymentsPage.tsx` | All my payments. |
| `SlipForm.tsx` | Upload the bank slip. |
| `whatsAppLink.ts` | The WhatsApp link and the ready message. |
| `WhatsAppSlipButton.tsx` | Opens the admin's WhatsApp with a ready message. |
