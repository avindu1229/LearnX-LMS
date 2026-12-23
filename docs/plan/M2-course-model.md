# Course model: subject, lecturer, package, month

LearnX works like an education centre. A student chooses a subject, then a lecturer, then the months and packages they need.
This file explains the database design, what Module 2 does now, and what the Module 5 owner has to add.

## 1. The rules

- A subject has many courses. A course is one lecturer's class for one subject and one grade.
- One lecturer can have many courses, also in different subjects.
- A course has packages: main class, revision class, paper class.
- A topic belongs to one month of one package. A topic without a month is open to every student of the course.
- An opened month never expires.
- A card payment opens the month at once. **(Module 5, not built)**
- A bank transfer opens the month after an admin approves the receipt. **(Module 5, today it opens the whole course)**

## 2. The tables

```
subjects 1───n courses 1───n course_packages 1───n course_topics (one month each) 1───n course_materials
                  │                  │
                  n                  n
             enrollments        month_access
        (is in the course)   (which months are open)
                  n                  n
                  └────── users ─────┘
```

`live_classes` belong to a course and to one month of a package, in the same way as `course_topics`.

| Table | Columns that matter | Why |
|---|---|---|
| `courses` | `subject_id`, `lecturer_id`, `grade` | Subject, then grade, then lecturer. An empty grade means every grade |
| `course_packages` | `course_id`, `kind`, `name` | `kind` is MAIN, REVISION, PAPER or OTHER. Every new course starts with a main class |
| `course_topics` | `package_id`, `period` | `period` is a month such as `2026-12`. Both columns are filled in, or both are empty |
| `month_access` | `student_id`, `package_id`, `period`, `source`, `opened_at` | One row for each opened month. There is no end date, because a month never expires |
| `live_classes` | `package_id`, `period`, `starts_at`, `minutes`, `join_link` | An online class. Its month is the month of its date, in Sri Lankan time. Without a package, every student of the course can join |
| `course_materials` | `kind` | New kind `VIDEO`: the link of a recording. It opens with the month of its topic |
| `enrollments` | `status`, `full_access` | `full_access = true`: the whole course. `false`: only the months in `month_access` |

The database itself stops wrong data:

- a topic cannot use a package of another course (foreign key on `package_id, course_id`);
- the same month cannot be opened twice for one student (`UNIQUE`);
- a package with topics or students cannot be deleted.

Files: `290_course_grade.sql`, `291_course_packages.sql`, `292_month_access.sql`, `293_recordings.sql`, `294_live_classes.sql`. They only add columns and tables. Students who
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

- An admin or a lecturer adds a course.
- The lecturer adds packages, and chooses the package and month of each topic.
- The lecturer adds recordings to a topic, and live classes with a Zoom link (**Live classes** tab).
- An admin opens the whole course or one month for a student by hand (**Subjects & courses → Enrol a student**).
- The student sees closed topics with a lock. The AI does not read closed months.
- A student gets the Zoom link and the recordings only for opened months. The next live classes are also on **My courses**.
- The AI tutor knows which lessons the student has. It uses the lecturer's notes when they fit the question and shows them,
  in Sinhala, English or Singlish.

Limits: the AI reads notes and files, not the sound of a recording. A person who has a Zoom or video link can still share it,
so lecturers should use unlisted videos and a Zoom waiting room.

## 5. Hand-over for the Module 5 owner

Module 2 did not change any Module 5 file or table. Until this list is done:

- an approved bank transfer opens the **whole course**, not only the paid month;
- a student who is already in a course cannot buy another month (`CartController` refuses it);
- past months cannot be bought (`CatalogController`, `CatalogReader` and `CartController` only accept this month or later);
- packages have no price of their own;
- there is no card payment.

### 5.1 Database (new file in the 500 range)

| Table | Change |
|---|---|
| `course_pricing` | Add `package_id` (old rows get the main class of their course). Replace `UNIQUE (course_id, period)` with `UNIQUE (package_id, period)` |
| `course_registrations` | Add `package_id`. The "one live row" index becomes student + package + period |
| `payments` | Allow `CARD` in `payment_method`. Add `card_reference`, unique, for the payment company's number, so one payment cannot be used twice |
| `payment_history` | Allow the action `CARD_PAID` |

Use the foreign key `(package_id, course_id)` → `course_packages (id, course_id)` in the first two tables.

Be careful: `Sql/dev/540_m5_sample_pricing.sql` uses the old rule `UNIQUE (course_id, period)`. On a new database it runs after all
real migrations and will fail when that rule is gone. It needs a replacement for the new rule.

### 5.2 Open the paid month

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

- Show subject, then lecturer, then packages with their months and prices. `GET /api/courses/{id}/packages` needs access to the course,
  so the public shop has to read `course_packages` itself.
- Let a student buy a past month, and more months of a course they are already in.
- Refuse a month that is already in `month_access`, and refuse a student who has `full_access`.
