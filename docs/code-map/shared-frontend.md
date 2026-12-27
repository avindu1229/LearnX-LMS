# Shared frontend code

Every file in one line. The text comes from the comment at the top of each file.

## Frontend: `frontend/src/app/`

### Top folder

| File | What it does |
|---|---|
| `AuthContext.tsx` | What every page can ask about the signed-in user. */ interface AuthState { /** undefined = still checking, null = signed out */ user: CurrentUser \| null \| undefined signIn: (email: string, password: string) => Promise<CurrentUser> signOut: () => Promise<void> refresh: () => Promise<void> sessionEnded: boolean } |
| `useAccountWatch.ts` | Notices when another account signs in from another tab of the same browser. |
| `guards.tsx` | Hides a page from people who are signed out or have the wrong role. This is for user experience only: the BACKEND must still check every request. |
| `modules.ts` | Every module of the app. Sidebar links appear in this order. You should not need to edit this file: change your own module's index.tsx instead. |
| `publicRoutes.tsx` | The pages that open without signing in: landing, sign-in, sign-up and forgotten password. |
| `router.tsx` | Every page address in the app, and which page it opens. |
| `sections.ts` | One foldable group of links in the sidebar. |
| `types.ts` | The three kinds of users. |

### layout

| File | What it does |
|---|---|
| `AppLayout.tsx` | Sidebar + top bar around every signed-in page. |
| `CommandPalette.tsx` | Quick search (Ctrl+K / ⌘K): type a few letters of a page name and press Enter to open it. |
| `SearchBox.tsx` | The box to type in. |
| `SearchResults.tsx` | The pages that fit the text. |
| `SideBar.tsx` | The menu on the left: the logo, my role and the links of each module. |
| `SideLink.tsx` | One link in the menu. |
| `SideSection.tsx` | One module's section in the sidebar. Click the title to fold it away; it opens again by itself when you visit one of its pages. |
| `TopBar.tsx` | The bar at the top: page name, search, bell and my menu. |
| `UserMenu.tsx` | My name at the top right: profile, password and sign out. |

## Frontend: `frontend/src/components/`

### Top folder

| File | What it does |
|---|---|
| `AiText.tsx` | Very small Markdown renderer for AI answers: headings, bullet lists, bold. Text only, no HTML is ever injected. |
| `Badge.tsx` | Coloured label for a status, role or event code. |
| `Button.tsx` | The button of the app. `loading` shows a small spinner and blocks a second click. |
| `Card.tsx` | A white panel. `icon` shows a small coloured icon next to the title. `ai` gives the violet AI look — use it ONLY for AI features. |
| `ComingSoon.tsx` | Placeholder for a page a module member has not built yet. |
| `FormFields.tsx` | What every form field can have. */ interface FieldProps { label: string hint?: string error?: string } |
| `Loader.tsx` | Shows loading / error / content for data from useApi. |
| `Logo.tsx` | The mark and the name LearnX together. |
| `Messages.tsx` | A coloured message box: error, success, info or warning. |
| `Modal.tsx` | A centred dialog. Closes on Escape or a click outside. |
| `PageHeader.tsx` | The title at the top of a page, with buttons on the right. |
| `MoreMenu.tsx` | One button with three dots that opens a small menu. |
| `Pagination.tsx` | "Previous" and "Next" buttons under a long list. |
| `StatCard.tsx` | A number tile for dashboards. |
| `Tabs.tsx` | Simple tab bar. |

### charts

| File | What it does |
|---|---|
| `AreaTrend.tsx` | Change over time. Example: <AreaTrend data={rows} xKey="day" series={[{ key: 'hours', label: 'Study hours' }]} /> |
| `BarCompare.tsx` | Compares amounts. Example: <BarCompare data={rows} xKey="topic" series={[{ key: 'score', label: 'Avg score' }]} unit="%" />. `horizontal` puts long labels on the left. |
| `ChartParts.tsx` | The small box that shows the numbers under the mouse. |
| `Donut.tsx` | Parts of a whole (5 or fewer). Example: <Donut data={[{ name: 'Students', value: 120 }]} centerLabel="users" /> |
| `ProgressRing.tsx` | A circular progress meter (0-100). Example: <ProgressRing value={72} label="of weekly goal" /> |
| `Sparkline.tsx` | A tiny line with no axes, for inside a stat tile. Example: <Sparkline data={[3, 5, 4, 8]} /> |
| `chartStyle.ts` | Same values as --chart-1 … --chart-5 in theme.css. |

### motion

| File | What it does |
|---|---|
| `CountUp.tsx` | Counts from 0 up to `value` when it first appears. |
| `FadeIn.tsx` | Fades + slides its content in once. |
| `Stagger.tsx` | Shows its children one after another. |
| `ease.ts` | The speed curve that all animations use. |

## Frontend: `frontend/src/lib/`

### Top folder

| File | What it does |
|---|---|
| `api.ts` | The only way the frontend talks to the backend. |
| `format.ts` | A date with the time: "22 Dec 2026, 14:30". |
| `notify.ts` | Small pop-up messages in the corner. |
| `useApi.ts` | Loads data when the component appears, and again when a value in `deps` changes. |

## Frontend: `frontend/src/styles/`

### Top folder

| File | What it does |
|---|---|
| `app.css` | The list of all style files. The order matters: a later file wins over an earlier one. Colours come from theme.css. Never write a colour directly in a page. |
| `theme.css` | LearnX design tokens — the ONE place for colours, fonts, radius and shadows. Every page and component reads these variables, so a change here restyles the whole app. |

### base

| File | What it does |
|---|---|
| `badges.css` | Small coloured labels. |
| `buttons.css` | All buttons. |
| `cards.css` | White cards and their titles. |
| `forms.css` | Form fields, labels and errors. |
| `lists.css` | Toolbars, simple lists and progress bars. |
| `messages.css` | Alerts, spinner, empty pages and loading blocks. |
| `page.css` | The basics: page, headings, links and text. |
| `stat-tile-parts.css` | Number tiles: the icon, the number and the trend. |
| `stat-tiles.css` | Number tiles: the box and its colours. |
| `tables.css` | Tables, page buttons and detail lists. |

### dashboard

| File | What it does |
|---|---|
| `activity-squares.css` | The coloured activity squares. |
| `card-effects.css` | Light that follows the mouse, and the shiny button. |
| `charts.css` | Charts, chart labels and their pop-up. |
| `coming-soon.css` | Pages that come later. |
| `continue-learning.css` | The "Continue learning" card. |
| `course-list.css` | The course list on the dashboard. |
| `hero-effects.css` | Dashboard banner: the moving light effects. |
| `hero-panel.css` | Dashboard banner: the panel with numbers on the right. |
| `hero-status.css` | Dashboard banner: the flame, the live dots and the week days. |
| `hero.css` | Dashboard banner: the box, the text and the buttons. |
| `leaderboard.css` | Leaderboard places and badge tiles. |
| `live-activity.css` | The admin's live activity list. |
| `module-tile-links.css` | The "Your modules" tiles: the links. |
| `module-tiles.css` | The "Your modules" tiles: the box. |
| `needs-attention.css` | The admin's "Needs attention" list. |
| `preview.css` | The preview of a part that comes later. |
| `quick-create.css` | The "Quick create" buttons. |
| `today-line.css` | The "Today" list: the line and the items. |
| `today-text.css` | The "Today" list: the text of each item. |

### features

| File | What it does |
|---|---|
| `achievements.css` | Leaderboard points, badges and the streak squares. |
| `ai-chat-input.css` | AI chat: the sources, the text box and the typing dots. |
| `ai-chat.css` | AI chat: the chat list and the messages. |
| `ai-chat-welcome.css` | AI chat: the empty chat with ready questions. |
| `answers.css` | Text boxes for answers, exam cards and the score ring. |
| `course-cards.css` | Course cards. |
| `add-course-card.css` | The empty card that opens the form for a new course. |
| `exam-taking.css` | Taking an exam: the timer and the question buttons. |
| `flashcards.css` | The big flashcard that turns around. |
| `flashcard-sets.css` | The sets of flashcards as small piles of cards. |
| `flashcard-study.css` | Studying: the progress bar, the four answers and the end. |
| `helpers.css` | Small helper classes: rows, columns and small text. |
| `class-tiles.css` | The classes of a lecturer on the admin's page. |
| `lecturer-numbers.css` | The numbers and buttons of a lecturer card. |
| `month-cards.css` | The months of a class as boxes. |
| `month-page.css` | The page of one month. |
| `notifications.css` | The menu under the bell, the notification filters and the slip picture. |
| `topic-nav.css` | The list of topics on a month page, and the top of the chosen topic. |
| `subject-banner.css` | The big top of the admin's page of one course. |
| `market-card.css` | The course cards of the marketplace. |
| `market-parts.css` | The marketplace: the search box in the banner, and the month buttons on a card. |
| `pay-steps.css` | How to pay in three steps, the bank account, and the WhatsApp button. |
| `payment-reference.css` | The payment reference, big numbers and link buttons. |
| `questions.css` | AI text, and questions with their answer options. |
| `practice-setup.css` | The page to start a practice. |
| `practice-quiz.css` | One question at a time, and the result. |
| `choices.css` | Choices as buttons, and the banner of the study pages. |
| `tabs.css` | Tabs. |
| `topic-table.css` | The class topic table and simple bars. |
| `pick-cards.css` | The cards to choose a class and a month, and the box with the lessons. |
| `ready-steps.css` | The steps before students can buy a course, on the lecturer's course page. |
| `lesson-cards.css` | Tutes, papers, recordings and live classes as a list with dates. |
| `lesson-tools.css` | The "Add" buttons, the filter and the small buttons on a month page. |

### layout

| File | What it does |
|---|---|
| `dropdown.css` | Menus that open from the top bar. |
| `final-rules.css` | Less movement for people who want that, and long link names. Must stay last. |
| `page-content.css` | The page area, its title and the columns. |
| `pop-up-messages.css` | Small pop-up messages in the corner. |
| `search-box.css` | The search box that opens with Ctrl+K. |
| `sidebar-foot.css` | The bottom of the sidebar, and the folded sidebar. |
| `sidebar-groups.css` | The foldable groups in the sidebar. |
| `sidebar-links.css` | The role label and the links in the sidebar. |
| `sidebar.css` | The sidebar box and the logo. |
| `small-screens.css` | The layout on tablets and phones. |
| `topbar-user.css` | The bell, the user button and the round picture. |
| `topbar.css` | The bar at the top: page name and search button. |

### public

| File | What it does |
|---|---|
| `ai-bubble.css` | Landing page: the floating cards and the AI chat example. |
| `brand-text.css` | Coloured text and small labels on the public pages. |
| `landing-end.css` | Landing page: the steps, the languages, the last call to action and the footer. |
| `landing-features.css` | Landing page: the feature cards. |
| `landing-hero.css` | Landing page: the big first section. |
| `landing-menu.css` | Landing page: the page itself and the menu at the top. |
| `landing-roles.css` | Landing page: the tabs for student, lecturer and admin. |
| `landing-sections.css` | Landing page: the strip of highlights and the section titles. |
| `mock-window.css` | Landing page: the small picture of the product. |
| `public-small-screens.css` | Public pages on tablets and phones. |
| `sign-in-fields.css` | Sign-in pages: the password box, notes and the "or" line. |
| `account-type.css` | Sign-up: the two cards "Student" and "Lecturer". |
| `form-parts.css` | Sign-up: the title of each part of a long form. |
| `sign-in-form.css` | Sign-in pages: the form side. |
| `sign-in-side.css` | Sign-in pages: the coloured side panel. |
| `sign-in-slides.css` | Sign-in pages: the text slides and labels on the side panel. |
