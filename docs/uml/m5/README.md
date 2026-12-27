# M5 diagrams

These diagrams show the code as it is today. GitHub and VS Code (with a Mermaid extension) draw them.

## Use cases

```mermaid
flowchart LR
  S([Student]) --> A[Browse the marketplace]
  S --> B[Enrol now, or cart and checkout]
  S --> C[Send a slip: upload or WhatsApp]
  S --> D[See XP, badges, streak, leaderboard]
  S --> E[Read notifications and choose emails]
  L([Lecturer]) --> F[Set the price of a month]
  L --> G[Post a course announcement]
  L -. only if PAYMENT_LECTURER_VERIFY=true .-> H[Check a payment]
  AD([Admin]) --> H
  AD --> I[Post a platform announcement]
  AD --> J[Set bank account and WhatsApp number]
```

## Classes

```mermaid
classDiagram
  class INotificationService {
    <<interface>>
    NotifyAsync()
    NotifyManyAsync()
    NotifyCourseStudentsAsync()
  }
  class IEngagementService {
    <<interface>>
    RecordActivityAsync()
  }
  class IEmailSender {
    <<interface>>
    SendAsync()
  }
  INotificationService <|.. NotificationService
  NotificationService --> NotificationEmails
  NotificationEmails --> EmailQueue
  EmailQueueService --> EmailQueue
  EmailQueueService --> IEmailSender
  IEngagementService <|.. EngagementService
  EngagementService --> StreakSaver
  EngagementService --> BadgeService
  StreakSaver --> EngagementRules
  BadgeService --> INotificationService
  ApprovePaymentController --> PaymentVerifiers
  ApprovePaymentController --> PaidMonths
  RejectPaymentController --> PaymentVerifiers
  PaidMonths --> IMonthAccessService : M2
```

## Sequence: payment

```mermaid
sequenceDiagram
  actor S as Student
  participant API as LearnX backend
  participant DB as PostgreSQL
  actor V as Admin or lecturer
  S->>API: POST /registrations/checkout
  API->>DB: One transaction: lock cart, payment AWAITING_SLIP, registrations, empty cart
  API-->>S: Reference REG-YYYY-NNNNN and bank account
  S->>API: POST /payments/{id}/slip
  API->>DB: Payment PENDING, registrations PAYMENT_SUBMITTED
  API-->>V: Notification: slip to check
  V->>API: POST /admin/payments/{id}/approve
  API->>DB: One transaction: lock payment, APPROVED, registrations ACTIVE, open the paid months
  API-->>S: Notification and email
```

## Sequence: result notification

```mermaid
sequenceDiagram
  actor L as Lecturer
  participant M3 as M3 results
  participant N as NotificationService
  participant Q as EmailQueue
  participant B as BadgeService
  L->>M3: Release results
  M3->>N: NotifyAsync (RESULT, Email: true)
  N->>N: Save it, if the student wants it in LearnX
  N->>Q: Add an email, if the student wants emails
  M3->>B: ResultsReleased (EngagementOnResults)
  B->>N: New badge: Quiz Master or Improving Student
  Q-->>Q: EmailQueueService sends in the background
```

## Activity: pay for a month

```mermaid
flowchart TD
  A([Start]) --> B[Choose a month and enrol]
  B --> C[Pay at the bank with the reference]
  C --> D{How to send the slip?}
  D -->|Upload| E[Check type, size, amount and date]
  E -->|wrong| D
  E -->|fine| F[Payment is PENDING]
  D -->|WhatsApp| F
  F --> G{Slip is correct?}
  G -->|No| H[Rejected with a reason]
  H --> D
  G -->|Yes| I[Paid months open]
  I --> J([End])
```

## Components

```mermaid
flowchart LR
  UI[React: modules/engagement] --> API[Modules/Engagement]
  API --> N[Common/Notifications]
  N --> E[Common/Email]
  E --> SMTP[(Mail server)]
  API --> F[Common/Files]
  API --> M2[M2: IMonthAccessService]
  API --> V[M3 views: v_exam_results, v_upcoming_exams]
  API --> DB[(PostgreSQL)]
```

## States: payment

```mermaid
stateDiagram-v2
  [*] --> AWAITING_SLIP: checkout or enrol now
  AWAITING_SLIP --> PENDING: slip sent
  AWAITING_SLIP --> APPROVED: verifier already has the slip
  AWAITING_SLIP --> CANCELLED: student cancels
  PENDING --> APPROVED: approve
  PENDING --> REJECTED: reject with a reason
  REJECTED --> PENDING: new slip
  REJECTED --> CANCELLED: student cancels
  APPROVED --> [*]
  CANCELLED --> [*]
```

## States: registration

```mermaid
stateDiagram-v2
  [*] --> PENDING_PAYMENT
  PENDING_PAYMENT --> PAYMENT_SUBMITTED: slip sent
  PENDING_PAYMENT --> ACTIVE: approved without a slip in LearnX
  PENDING_PAYMENT --> CANCELLED
  PAYMENT_SUBMITTED --> ACTIVE: approved
  PAYMENT_SUBMITTED --> REJECTED: rejected
  REJECTED --> PAYMENT_SUBMITTED: new slip
  REJECTED --> CANCELLED
```
