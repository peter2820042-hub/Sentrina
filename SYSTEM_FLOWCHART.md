# Sentrina HOA — System Flowcharts

Mga flowchart ng Sentrina Subdivision Management System (React + Vite frontend, Express + PostgreSQL backend, Socket.IO real-time, PayMongo payments).

---

## 1. High-Level System Architecture

```mermaid
flowchart TB
    subgraph Clients["👥 Clients (React + Vite SPA)"]
        A1["Landing / Auth Pages<br/>Login · Signup · Forgot Password"]
        A2["Admin Portal<br/>Dashboard · Accounts · Payments · Billing · Violations · Reports · Audit Logs"]
        A3["Staff Portal<br/>Dashboard · Accounts · Payments · Billing · Violations · Reports"]
        A4["Homeowner Portal<br/>Dashboard · Bills · Payment · Violations · Profile"]
    end

    subgraph Server["⚙️ Backend (Express + Socket.IO)"]
        B1["Global Middleware<br/>CORS · Rate Limit · JWT Verify"]
        B2["Routes / Controllers"]
        B3["Auth & RBAC Middleware<br/>requireAdmin · requireAdminOrStaff · requireHomeowner"]
        B4["Cron Jobs<br/>Billing Triple-Sweep · Violation Overdue · Pending→Unpaid"]
        B5["Socket.IO<br/>dashboard_update · newNotification"]
        B6["Email Service<br/>Nodemailer"]
    end

    subgraph Data["🗄️ Data & External"]
        C1[("PostgreSQL<br/>admins · staffs · homeowners · bills ·<br/>payments · payment_items · violations ·<br/>violation_reports · summon_notices ·<br/>notifications · audit_logs · household_members")]
        C2["PayMongo<br/>GCash Checkout"]
    end

    A1 -->|"HTTP /api + JWT"| B1
    A2 -->|"HTTP /api + JWT"| B1
    A3 -->|"HTTP /api + JWT"| B1
    A4 -->|"HTTP /api + JWT"| B1

    B1 --> B3 --> B2
    B2 --> C1
    B2 -->|"Online payment"| C2
    B2 --> B6
    B2 -.->|"emit events"| B5
    B4 --> C1
    B4 -.-> B5

    B5 -.->|"WebSocket live updates"| A2
    B5 -.->|"WebSocket live updates"| A3
    B5 -.->|"WebSocket live updates"| A4

    C2 -.->|"webhook / redirect"| B2
```

---

## 2. Authentication & Account Registration Flow

```mermaid
flowchart TD
    S(["Start"]) --> Q{"May account na?"}
    Q -->|"Wala"| REG["Signup Form<br/>(Homeowner applicant)"]
    REG --> VAL["Validate Block/Lot + Email"]
    VAL -->|"Invalid / Taken"| REG
    VAL -->|"Valid"| INS["INSERT signed_accounts<br/>status = pending"]
    INS --> MAIL1["Email: application received"]
    MAIL1 --> ADMIN["Admin/Staff reviews registration"]

    ADMIN --> DEC{"Decision?"}
    DEC -->|"Approve"| APV["Generate temp password<br/>INSERT homeowners (active)<br/>UPDATE signed_accounts = approved"]
    APV --> MAIL2["Email: account approved + credentials"]
    DEC -->|"Reject"| REJ["UPDATE signed_accounts = rejected<br/>+ rejection_reason"]
    REJ --> MAIL3["Email: rejection notice"]

    Q -->|"Mayroon"| LOGIN["Login Form<br/>(username or email + password)"]

    LOGIN --> LK{"Failed attempts<br/>>= 5?"}
    LK -->|"Oo"| LOCK["429 Locked 15 min"]
    LK -->|"Hindi"| FIND["Lookup user:<br/>admins → staffs → homeowners"]

    FIND -->|"Walang nahanap"| CHECKSIGN{"Nasa signed_accounts?"}
    CHECKSIGN -->|"pending"| ERR_PEND["403 Pending verification"]
    CHECKSIGN -->|"rejected"| ERR_REJ["403 Rejected + reason"]
    CHECKSIGN -->|"Wala"| FAIL["Record failed attempt + audit log"]

    FIND -->|"May user"| PWD{"Password correct?"}
    PWD -->|"Hindi"| FAIL
    PWD -->|"Oo"| RESET["Reset attempts, update last_login<br/>log audit Login"]

    RESET --> JWT["Issue JWT (24h)"]
    JWT --> ROLE{"Role?"}
    ROLE -->|"admin"| ADMINDASH["/dashboard Admin Portal]
    ROLE -->|"staff"| STAFFDASH["/dashboard Staff Portal]
    ROLE -->|"homeowner"| HOMDASH["/ Homeowner Portal]

    FAIL --> LOGIN
    LOCK --> LOGIN
```

---

## 3. Violation System Flow (Citizen Report → Penalty → Settlement)

```mermaid
flowchart TD
    subgraph Entry["Entry Points"]
        E1["Homeowner<br/>POST /api/violations/report"]
        E2["Admin/Staff<br/>POST /api/violations"]
    end

    E1 --> SELF{"Self-reporting?<br/>(sariling Block/Lot)"}
    SELF -->|"Oo"| BLOCK1["Reject: cannot report own lot"]
    SELF -->|"Hindi"| REP["INSERT violation_reports<br/>status = pending<br/>(reporter identity hidden)"]
    REP --> ADMREVIEW["Admin reviews report"]

    E2 --> DIRECT["Create official citation<br/>status = unpaid / warning"]

    ADMREVIEW --> RDEC{"Approve or Reject?"}
    RDEC -->|"Reject"| RREJ["status = rejected + reason"]
    RDEC -->|"Approve"| CAT["Get category from violation_types<br/>(Minor / Major)"]
    CAT --> OFF["Count prior offenses<br/>(homeowner + violation_type)"]

    OFF --> MATRIX{"Penalty Matrix"}
    MATRIX -->|"Minor 1st"| P0["₱0 · status = warning"]
    MATRIX -->|"Minor 2nd"| P500["₱500 · status = unpaid"]
    MATRIX -->|"Minor 3rd+"| P1000["₱1,000 · status = unpaid"]
    MATRIX -->|"Major (any)"| P5000["₱5,000 · status = unpaid"]

    P1000 --> SUMMON["Auto-generate summon_notices<br/>hearing in 7 days"]
    P5000 --> SUMMON
    SUMMON --> EMAILS["Email: Citation + Summon"]

    P0 --> APEALWIN
    P500 --> APEALWIN
    P1000 --> APEALWIN
    P5000 --> APEALWIN

    APEALWIN["3-day appeal window<br/>from issuance"] --> WAIT{"Homeowner files<br/>appeal in time?"}

    WAIT -->|"Yes: POST /:id/appeal"| APPEAL["status = under_appeal"]
    APPEAL --> AREV{"Admin review appeal"}
    AREV -->|"Grant"| GRANT["status = resolved · ₱0"]
    AREV -->|"Deny"| DENY["status = unpaid / warning<br/>(original penalty)"]

    WAIT -->|"No / after window"| SETTLE

    subgraph Settlement["Settlement Options (OTC)"]
        SETTLE["Choose settlement"]
        SETTLE --> OTC["pay-otc → status = paid"]
        SETTLE --> CS["convert-community-service<br/>→ for_community_service"]
        SETTLE --> PN["promissory-note<br/>→ promissory_pending (extended due date)"]
    end

    GRANT --> DONE(["Resolved"])
    DENY --> DONE
    OTC --> DONE
```

---

## 4. Violation Lifecycle (Statuses & Automation)

```mermaid
stateDiagram-v2
    [*] --> pending: report filed
    pending --> approved: admin approve
    pending --> rejected: admin reject

    approved --> warning: 1st Minor (₱0)
    approved --> unpaid: fine > 0

    unpaid --> under_appeal: homeowner appeals
    warning --> under_appeal: homeowner appeals

    under_appeal --> resolved: appeal granted
    under_appeal --> unpaid: appeal denied
    under_appeal --> warning: appeal denied (no fine)

    unpaid --> paid: paid (OTC / PayMongo)
    unpaid --> overdue: past due_date (cron)
    warning --> overdue: past due_date (cron)

    unpaid --> for_community_service: convert to hours
    unpaid --> promissory_pending: promissory note

    promissory_pending --> overdue: extended due date lapsed
    promissory_pending --> paid: paid

    overdue --> final_summon: 30+ days delinquent (cron)
    overdue --> paid: paid

    paid --> [*]
    resolved --> [*]
    rejected --> [*]
    for_community_service --> [*]
```

---

## 5. Billing & Payment Flow (Monthly Dues + PayMongo)

```mermaid
flowchart TD
    CRON["Cron: 11:59 PM daily<br/>Billing Triple-Sweep"] --> SWEEP

    subgraph Sweep["Triple Sweep"]
        SWEEP["Run sweep"]
        SWEEP --> S1{"Month-end?<br/>(tomorrow = 1st)"}
        S1 -->|"Yes"| GEN["Auto-generate next month dues<br/>₱1,000 / homeowner, due on 25th"]
        S1 -->|"No"| S2
        GEN --> S2

        S2["Overdue Sweep:<br/>unpaid & past due_date"] --> PEN["Mark overdue + add ₱100 penalty"]
        PEN --> S3

        S3["Reminder Sweep:<br/>15 / 7 / 3 / 0 days before due"] --> REM["Insert notifications<br/>emit notification_update"]
    end

    REM --> HOMEMENU

    subgraph Pay["Homeowner Pays (POST /api/payments/multi)"]
        HOMEMENU["Homeowner selects bills/violations"] --> PAYMETHOD{"Payment method?"}
        PAYMETHOD -->|"Cash (OTC / admin)"| CASH["Record payment<br/>status = paid"]
        PAYMETHOD -->|"GCash / PayMongo"| PMCREATE["Create pending payment<br/>+ payment_items"]
        PMCREATE --> PMREDIR["Create PayMongo checkout_session<br/>redirect to GCash"]
        PMREDIR --> PMHOOK{"PayMongo result"}
        PMHOOK -->|"success (webhook / verify)"| PMOK["Update payment = paid<br/>mark linked bills & violations paid"]
        PMHOOK -->|"cancel"| PMCANCEL["payment_cancelled · bill stays unpaid"]
    end

    CASH --> UPD["Update bills/violations = paid<br/>emit dashboard_update"]
    PMOK --> UPD
    UPD --> NOTIF["Notify homeowner + audit log"]
```

---

## 6. Real-Time Notification & Audit Flow

```mermaid
flowchart LR
    TRIG["Event / Mutating request<br/>(POST/PUT/DELETE)"] --> RESP["Response 2xx"]
    RESP --> EMIT["io.emit('dashboard_update')"]
    EMIT --> REFRESH["All portals auto-refresh"]

    ACTION["User action<br/>(violation, payment, account, etc.)"] --> AUDIT["logAudit()"]
    AUDIT --> ALOG[("audit_logs")]

    NOTIF["Notification trigger<br/>(cron, settlement, notice)"] --> CREATE["createNotification()"]
    CREATE --> NROW[("notifications")]
    CREATE --> SOCK["io.to(user:id:role).emit('newNotification')"]
    SOCK --> TOAST["Live toast on user portal"]
```

---

## 7. Roles & Access Matrix

```mermaid
flowchart TB
    subgraph Roles["User Roles (RBAC)"]
        R1["admin<br/>Full access + system config + audit logs"]
        R2["staff<br/>Accounts · Billing · Payments · Violations · Reports"]
        R3["homeowner<br/>Own Dashboard · Bills · Payments · Violations · Profile"]
    end

    R1 --> PERM1["requireAdmin<br/>(clear data, waive penalty, delete accounts)"]
    R1 --> PERM2["requireAdminOrStaff"]
    R2 --> PERM2
    R3 --> PERM3["requireHomeowner /<br/>assertHomeownerAccess (own lot only)"]
```

---

## Legend

- Solid arrow (`-->`) = main flow / synchronous step
- Dotted arrow (`-.->`) = async / event-driven (WebSocket, webhook, email)
- `{ }` = decision / branch
- `[ ]` = process step
- `([ ])` = start / end
- `((" "))` = database / store