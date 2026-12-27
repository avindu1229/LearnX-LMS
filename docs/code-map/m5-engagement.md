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
| `StreakSaver.cs` | Saves learning days and streaks, and gives the bonus for 7 days in a row. |

### Announcements

| File | What it does |
|---|---|
| `AnnouncementModels.cs` | The shape of the data: `AnnouncementInput`, `AnnouncementRow`. |
| `AnnouncementNotifier.cs` | Tells the readers about a new or changed announcement. |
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
| `ExamReminderService.cs` | Every 15 minutes: a reminder to students 24 hours before each scheduled exam (sent once per exam). |
| `NotificationModels.cs` | The shape of the data: `NotificationRow`, `ReadAllInput`, `PreferenceInput`, `PreferencesInput`. |
| `NotificationSettingsController.cs` | Which kinds of notifications the user wants. Security messages are always on. |
| `NotificationsController.cs` | My notifications: list, count, mark as read and delete. |

### Payments

| File | What it does |
|---|---|
| `AdminPaymentsController.cs` | All payments for the admin, those waiting for checking first. |
| `ApprovePaymentController.cs` | An admin (or the lecturer, when allowed) approves a payment. The student gets the paid months at the same moment. |
| `CancelPaymentController.cs` | The student changed their mind and cancels the whole order. |
| `CheckoutController.cs` | Turns the cart into one payment with a reference number. |
| `CheckoutSteps.cs` | The database steps of a checkout. All of them run in one transaction. |
| `EnrolNowController.cs` | "Enrol now" on a course card: one course and one month, without the cart. |
| `LecturerPaymentsController.cs` | Payments for the lecturer's own courses. Works only with `PAYMENT_LECTURER_VERIFY=true`. |
| `MyPaymentsController.cs` | The student's payments, and downloading a slip. |
| `PaidMonths.cs` | Opens the months of an approved payment. Other months of the course stay closed. |
| `PaymentHistoryReader.cs` | Reads what happened with one payment, oldest first. |
| `PaymentInputs.cs` | The shape of the data: `PricingInput`, `PricingUpdate`, `CartAdd`, `RejectInput`, `SlipForm`. |
| `PaymentReader.cs` | Reads one payment with its courses and slips. |
| `PaymentSettings.cs` | The bank account and the WhatsApp number. Reads and saves them. |
| `PaymentSettingsController.cs` | Everybody reads the payment settings, only an admin changes them. |
| `PaymentVerifiers.cs` | Who may check a payment, and who is told about a new slip. |
| `RegistrationReader.cs` | Reads course registrations with the course and payment. |
| `RegistrationsController.cs` | The student's course registrations. |
| `RejectPaymentController.cs` | An admin (or the lecturer, when allowed) rejects a payment and writes the reason. |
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
| `AnnouncementsWidget.tsx` | Dashboard card: the 3 newest announcements. |
| `CourseFilter.tsx` | Show only the announcements of one course. |
| `PriorityOptions.tsx` | How important it is, until when it is shown, and if it also goes by email. |
| `useSaveAnnouncement.ts` | Saves the announcement on the server. |

### api

| File | What it does |
|---|---|
| `achievementsApi.ts` | Calls for XP, badges, streaks and the leaderboard. |
| `announcementsApi.ts` | Calls for announcements. |
| `marketplaceApi.ts` | Calls for the marketplace, the cart and course prices. |
| `notificationsApi.ts` | Calls for notifications. |
| `paymentsApi.ts` | Calls for payments and bank slips. |
| `reviewApi.ts` | Calls to check payments, for admins and lecturers. |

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
| `CatalogCoursePage.tsx` | One course of the marketplace, with all its topics. |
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
| `NotificationBell.tsx` | The bell in the top bar, with the unread count. A click shows the newest notifications. |
| `BellMenu.tsx` | The small window under the bell: the 5 newest notifications. |
| `categoryIcons.ts` | The small picture of each kind of notification. |
| `NotificationDays.tsx` | The notifications under the day they came. |
| `NotificationFilters.tsx` | Buttons to show all or only unread, and only one kind. |
| `NotificationList.tsx` | One page of notifications. Click one to open it. |
| `NotificationsPage.tsx` | All my notifications, with filters and settings. |
| `NotificationsWidget.tsx` | Dashboard card: the newest notifications. |
| `useUnreadCount.ts` | How many notifications are unread. Asks every 60 seconds, but not in a hidden tab. |
| `PreferencesForm.tsx` | Turn each kind of notification on or off. Security messages are always on. |

### paymentReview

| File | What it does |
|---|---|
| `AdminPaymentsPage.tsx` | For the admin: all payments that need a check. |
| `LecturerPaymentsPage.tsx` | For the lecturer: payments for my own courses. |
| `LecturerPaymentsWidget.tsx` | Dashboard card: payments that wait for this lecturer. |
| `PaymentDetails.tsx` | Who paid, how much and when. |
| `PaymentFilters.tsx` | Search payments by status, name or reference. |
| `PaymentReview.tsx` | One payment with its slip, ready to approve or reject. |
| `PaymentReviewPage.tsx` | One payment on its own page. The link in the notification opens it. |
| `PaymentSettingsCard.tsx` | Where students pay and send the slip. The admin sees at once what is missing. |
| `PaymentSettingsForm.tsx` | The admin changes the WhatsApp number and the bank account. |
| `PaymentTable.tsx` | One page of payments. |
| `ReviewButtons.tsx` | Activate the paid months, or reject the slip with a reason. |
| `ReviewPaymentModal.tsx` | The window to check one payment. |
| `SlipPlace.tsx` | Where the admin finds the slip: here in LearnX, or in WhatsApp. |
| `useReviewPayment.ts` | Sends the decision to the server. |

### payments

| File | What it does |
|---|---|
| `BankBox.tsx` | The bank account, the amount and the reference. |
| `HowToPay.tsx` | How to pay, in three steps: pay, send the slip, wait for the admin. |
| `PayActions.tsx` | What the student can do now: pay and send the slip, open WhatsApp again, or cancel. |
| `PaymentCard.tsx` | One of my payments, with its status and slips. |
| `PaymentHistory.tsx` | What happened with a payment, oldest first. |
| `PaymentMessage.tsx` | What the status of the payment means for the student. |
| `PaymentPage.tsx` | One of my payments: what to do now, and what happened until now. |
| `PaymentsPage.tsx` | All my payments. |
| `SlipForm.tsx` | Upload the bank slip. |
| `whatsAppLink.ts` | The WhatsApp link and the ready message. |
| `WhatsAppSlipButton.tsx` | Opens the admin's WhatsApp with a ready message. |
