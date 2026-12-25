# Course model: course, lecturer, class, month

LearnX works like an education centre. A student chooses a course, then a lecturer, then the classes and months they need.
This file explains the database design, what Module 2 does now, and what the Module 5 owner has to add.

**Names.** People see "course" and "class". The code and the database have older names, because other modules use them:

| People see | Example | Table | In the code |
|---|---|---|---|
| Course | Physics | `subjects` | `Subject` |
| A lecturer in a course | Grade 12 Physics by Mr Perera | `courses` | `Course` |
| Class | Theory, revision, paper | `course_packages` | `Package` |

## 1. The rules

- Only an admin creates a course, and assigns lecturers to it. One course can have many lecturers.
- One lecturer can teach many courses. The same lecturer can teach one course for more than one grade.
- Only an admin adds classes to a lecturer: theory, revision, paper, or another name. A lecturer can ask for one.
- Only the lecturer manages what is inside: topics, months, materials, recordings and live classes. The admin can look, but not change.
- The lecturer publishes the course when the content is ready. An admin can hide it with a reason.
- A topic belongs to one month of one class. A topic without a month is open to every student of that lecturer's course.
- An opened month never expires.
- A card payment opens the month at once. **(Module 5, not built)**
- A bank transfer opens the month after an admin approves the receipt. The slip comes by upload or on WhatsApp. **(built, 24 December)**

## 2. The tables

```
subjects 1───n courses 1───n course_packages 1───n class_months 1───n course_topics 1───n course_materials
                  │                                    │
                  n                                    n
             enrollments                          month_access
        (is in the course)                 (which months are open)
                  n                                    n
                  └─────────────── users ──────────────┘
```

`live_classes` belong to a course and to one month of a class, in the same way as `course_topics`.

| Table | Columns that matter | Why |
|---|---|---|
| `subjects` | `name` | The course, for example Physics. Only an admin adds one |
| `courses` | `subject_id`, `lecturer_id`, `grade` | One lecturer in one course for one grade. An empty grade means every grade |
| `course_packages` | `course_id`, `kind`, `name` | The classes. `kind` is MAIN (theory), REVISION, PAPER or OTHER. The admin chooses them when assigning the lecturer |
| `class_months` | `package_id`, `period`, `title` | The months of a class. The lecturer adds them. The title says what is taught |
| `course_topics` | `package_id`, `period` | `period` is a month such as `2026-12`. Both columns are filled in, or both are empty |
| `month_access` | `student_id`, `package_id`, `period`, `source`, `opened_at` | One row for each opened month. There is no end date, because a month never expires |
| `live_classes` | `package_id`, `period`, `starts_at`, `minutes`, `join_link` | An online class. Its month is the month of its date, in Sri Lankan time. Without a package, every student of the course can join |
| `course_materials` | `kind`, `is_paper`, `lesson_date` | `kind = VIDEO` is a recording. `is_paper = true` is a paper. Everything else is a tute. `lesson_date` is the day of the lesson |
| `enrollments` | `status`, `full_access` | `full_access = true`: the whole course. `false`: only the months in `month_access` |

The database itself stops wrong data:

- a topic cannot use a class of another lecturer (foreign key on `package_id, course_id`);
- a topic, a live class and an opened month must use a month of `class_months`. When it is missing, a trigger adds it, so other modules do not have to;
- a month with topics, live classes or students cannot be deleted;
- the same month cannot be opened twice for one student (`UNIQUE`);
- a class with topics or students cannot be deleted.

Files: `290_course_grade.sql`, `291_course_packages.sql`, `292_month_access.sql`, `293_recordings.sql`, `294_live_classes.sql`,
`295_theory_class_name.sql` (renames "Main class" to "Theory class"), `296_class_months.sql`, `297_lesson_type_and_date.sql`. Students who
were in a course before keep the whole course.

## 3. Who can open a topic

There is one rule, the database function `can_open_month(student, course, package, period)`. Topics use it through
`can_open_topic(student, topic)`. The student must be in the course, and one of these is true:

1. the student has the whole course;
2. the topic or live class has no month;
3. its month is in `month_access`.

C# code asks `TopicAccess.CanOpenAsync(topicId, userId, role)`. Materials, downloads, AI summaries, practice, shared
flashcards, live classes, Ask my course and the AI tutor all use this rule. Exams (Module 3) still check the course only, not the month.

## 4. What works now in Module 2

- An admin creates a course, assigns lecturers with a grade and classes, edits the details, and adds or removes classes (**Courses**).
- One course page, the same for the lecturer and the student: choose a class, then click a month box. Each month has its own page with its lessons and topics. A click on a topic shows only its content, in groups: recordings, tutes, papers.
- The lecturer adds months, and adds tutes, papers, recordings and live classes (Zoom) to a month. Every lesson shows its date.
  **Ask for a class** sends every admin a message.
- A student sees the titles and dates of a closed month, with a lock and a link to the **Course marketplace**.
- Module 2 sells nothing. Prices, the cart and payments are only in Module 5 (`/student/register-courses`).
- An admin opens the whole course or one month for a student by hand (**Courses → Activate a student**).
- The student sees closed topics with a lock. The AI does not read closed months.
- A student gets the Zoom link and the recordings only for opened months. The next live classes are also on **My courses**.
- The AI tutor knows which lessons the student has. It uses the lecturer's notes when they fit the question and shows them,
  in Sinhala, English or Singlish.

Limits: the AI reads notes and files, not the sound of a recording. A person who has a Zoom or video link can still share it,
so lecturers should use unlisted videos and a Zoom waiting room.

## 5. Hand-over for the Module 5 owner

Done on 24 December 2026, in Module 5: an approved payment opens **only the paid month**, in every class of that lecturer's course
(`PaidMonths.cs`); a student can buy more months later (`MonthForSale.cs`); the slip can come on WhatsApp (`570_whatsapp_slips.sql`).

Still open:

- past months cannot be bought (`CatalogController`, `CatalogReader` and `CartController` only accept this month or later);
- classes have no price of their own;
- there is no card payment;
- the lecturer sets the monthly price (in the "Add a month" window; one price for all classes of the course). If the admin should set it, change `PricingController` and `MonthTools.tsx`.

### 5.1 Database (new file in the 500 range)

| Table | Change |
|---|---|
| `course_pricing` | Add `package_id` (old rows get the theory class, `kind = 'MAIN'`). Replace `UNIQUE (course_id, period)` with `UNIQUE (package_id, period)` |
| `course_registrations` | Add `package_id`. The "one live row" index becomes student + package + period |
| `payments` | Allow `CARD` in `payment_method`. Add `card_reference`, unique, for the payment company's number, so one payment cannot be used twice |
| `payment_history` | Allow the action `CARD_PAID` |

Use the foreign key `(package_id, course_id)` → `course_packages (id, course_id)` in the first two tables.

Be careful: `Sql/dev/540_m5_sample_pricing.sql` uses the old rule `UNIQUE (course_id, period)`. On a new database it runs after all
real migrations and will fail when that rule is gone. It needs a replacement for the new rule.

### 5.2 Open the paid month

**Done for the bank transfer** (`PaidMonths.cs`). When a class gets its own price, open only the paid class. The first plan was:

In `ApprovePaymentController`, inside the same transaction, replace `enrollments.ActivateAsync(...)` with one call for each paid registration:

```csharp
await monthAccess.OpenAsync(conn, tx, studentId, packageId, period, "PAYMENT");
```

`IMonthAccessService` is ready in `Modules/Courses/Shared/MonthAccessService.cs`. It puts the student in the course and opens the
month. Calling it twice is safe.

### 5.3 Card payment

- The payment company tells the server that the money arrived. Check its signature, set the payment to APPROVED, and call the same `OpenAsync`.
- Never open a month because the browser says "paid". Never ask for or save a card number.
- A company such as PayHere needs a merchant account and a public web address. Its confirmation cannot reach `localhost`.
- For a demo, use a page that is clearly marked "Test card payment", switched off by default.

### 5.4 Shop and cart

- Show course (`subjects`), then lecturer (`courses`), then classes (`course_packages`) with their months and prices.
  The words on the shop pages should be "Course" and "Class", not "Subject" and "Package". `GET /api/courses/{id}/packages` needs access to the course,
  so the public shop has to read `course_packages` itself.
- Let a student buy a past month, and more months of a course they are already in.
- Refuse a month that is already in `month_access`, and refuse a student who has `full_access`.
