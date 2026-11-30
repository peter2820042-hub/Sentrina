# Sentrina Website — Button Flows (Short Words)

Buong website. Bawat button may flow. Desisyon may **Yes** / **No**. May **Start** at **End**.

---

## 1. Landing Page

```mermaid
flowchart TD
    ST(["Start"]) --> L["Landing"]
    L --> B1{"Click?"}
    B1 -->|"Login button"| A["Login page"]
    B1 -->|"Sign Up button"| S["Signup page"]
    B1 -->|"Privacy / Terms / Support"| P["Legal page"]
    A --> EN(["End"])
    S --> EN
    P --> EN
```

---

## 2. Login Page

```mermaid
flowchart TD
    ST(["Start"]) --> L["Login"]
    L --> BTN{"Click Login"}
    BTN -->|"No"| EN(["End"])
    BTN -->|"Yes"| V{"Valid + not locked?"}
    V -->|"No"| ERR["Error message"]
    ERR --> EN
    V -->|"Yes"| JWT["Get JWT + user"]
    JWT --> ROLE{"Role?"}
    ROLE -->|"Admin"| AD["Admin portal"]
    ROLE -->|"Staff"| STF["Staff portal"]
    ROLE -->|"Homeowner"| HM["Homeowner portal"]
    AD --> EN
    STF --> EN
    HM --> EN
```

---

## 3. Header Buttons (All Portals)

```mermaid
flowchart TD
    ST(["Start"]) --> H["Header"]
    H --> B{"Click?"}
    B -->|"Menu icon"| SB["Toggle sidebar"]
    B -->|"Bell icon"| NT["Open notifications"]
    B -->|"Profile icon"| PD["Profile dropdown"]
    PD --> B2{"Click?"}
    B2 -->|"My Profile"| PR["Go to Profile"]
    B2 -->|"Logout"| LO["Log out"]
    SB --> EN(["End"])
    NT --> EN
    PR --> EN
    LO --> EN
```

---

## 4. Admin — Sidebar Menu

```mermaid
flowchart TD
    ST(["Start"]) --> M["Sidebar"]
    M --> C{"Click menu?"}
    C -->|"Dashboard"| D["Dashboard"]
    C -->|"Accounts"| AC["Accounts"]
    C -->|"Payments"| PY["Payments"]
    C -->|"Billing"| BL["Billing"]
    C -->|"Violations"| VI["Violations"]
    C -->|"Reports"| RP["Reports"]
    C -->|"Audit Logs"| AU["Audit Logs"]
    C -->|"Profile"| PF["Profile"]
    D --> EN(["End"])
    AC --> EN
    PY --> EN
    BL --> EN
    VI --> EN
    RP --> EN
    AU --> EN
    PF --> EN
```

---

## 5. Admin — Dashboard Quick Actions

```mermaid
flowchart TD
    ST(["Start"]) --> Q{"Click Quick Action?"}
    Q -->|"Issue Bill"| B1["Open Create Bill modal"]
    Q -->|"Send Notice"| N1["Open Send Notice modal"]
    Q -->|"Issue Citation"| V1["Open Create Violation modal"]
    Q -->|"New Homeowner"| H1["Open Add Homeowner modal"]
    Q -->|"Notify Unpaid"| U1["Confirm dialog"]

    B1 --> B2{"Submit?"}
    B2 -->|"Yes"| B3["Save bill + toast"]
    B2 -->|"No"| B4["Close"]

    U1 --> U2{"Confirm?"}
    U2 -->|"Yes"| U3["Send to all unpaid"]
    U2 -->|"No"| U4["Cancel"]

    B3 --> EN(["End"])
    B4 --> EN
    N1 --> EN
    V1 --> EN
    H1 --> EN
    U3 --> EN
    U4 --> EN
```

---

## 6. Admin — Accounts Buttons

```mermaid
flowchart TD
    ST(["Start"]) --> A["Accounts"]
    A --> T{"Active tab?"}
    T -->|"Homeowners"| H["Homeowner list"]
    T -->|"Staff"| SF["Staff list"]
    T -->|"Approvals"| AP["Pending registrations"]

    H --> HB{"Button?"}
    HB -->|"Add Homeowner"| HA["Open form"]
    HB -->|"View"| HV["View details"]
    HB -->|"Edit"| HE["Edit credentials"]
    HB -->|"Delete"| HD["Confirm + deactivate"]

    SF --> SB{"Button?"}
    SB -->|"Add Staff"| SA["Open form"]
    SB -->|"Edit"| SE["Edit credentials"]
    SB -->|"Delete"| SD["Confirm + delete"]

    AP --> AB{"Button?"}
    AB -->|"Approve"| AA["Make account + email"]
    AB -->|"Reject"| AR["Ask reason + email"]

    HA --> EN(["End"])
    HV --> EN
    HE --> EN
    HD --> EN
    SA --> EN
    SE --> EN
    SD --> EN
    AA --> EN
    AR --> EN
```

---

## 7. Admin — Payments Buttons

```mermaid
flowchart TD
    ST(["Start"]) --> P["Payments"]
    P --> B{"Button?"}
    B -->|"Export CSV"| E["Download file"]
    B -->|"Verify"| V{"Confirm?"}
    V -->|"Yes"| VY["Mark paid + update bills"]
    V -->|"No"| VN["Cancel"]
    B -->|"Reject"| R{"Confirm?"}
    R -->|"Yes"| RY["Mark rejected"]
    R -->|"No"| RN["Cancel"]
    B -->|"View"| VW["Open details"]
    E --> EN(["End"])
    VY --> EN
    VN --> EN
    RY --> EN
    RN --> EN
    VW --> EN
```

---

## 8. Admin / Staff — Billing Buttons

```mermaid
flowchart TD
    ST(["Start"]) --> BL["Billing"]
    BL --> T{"Toggle tab?"}
    T -->|"Bills"| L1["Show bills"]
    T -->|"Archive"| L2["Show archived"]

    L1 --> B{"Button?"}
    B -->|"Add Bill"| A1["Open form"]
    B -->|"Generate Dues"| G1["Confirm + generate"]
    B -->|"Pay (Cash)"| C1["Open cash modal"]
    B -->|"Delete"| D1["Confirm + remove"]
    B -->|"Export CSV"| E1["Download file"]

    C1 --> C2{"Cash valid?"}
    C2 -->|"Yes"| C3["Save payment + mark paid"]
    C2 -->|"No"| C4["Show error"]

    L2 --> R{"Button?"}
    R -->|"Restore"| R1["Restore bill"]
    R -->|"Delete"| R2["Confirm + delete"]

    A1 --> EN(["End"])
    G1 --> EN
    C3 --> EN
    C4 --> EN
    D1 --> EN
    E1 --> EN
    R1 --> EN
    R2 --> EN
```

---

## 9. Admin / Staff — Violations Buttons

```mermaid
flowchart TD
    ST(["Start"]) --> V["Violations"]
    V --> T{"Tab?"}
    T -->|"Citations"| C["Official list"]
    T -->|"Reported"| RP["Reported list"]

    C --> CB{"Button?"}
    CB -->|"Create Violation"| CR["Open form"]
    CB -->|"View"| CV["View details"]
    CB -->|"Delete"| CD["Confirm + remove"]

    RP --> RB{"Button?"}
    RB -->|"Review"| RV["Review report"]
    RV --> RD{"Approve?"}
    RD -->|"Yes"| RA["Apply penalty + summon"]
    RD -->|"No"| RJ["Reject + reason"]

    CB -->|"Settle / Pay"| SP["Open settlement"]
    SP --> SD{"Type?"}
    SD -->|"Cash"| SC["Mark paid"]
    SD -->|"Service"| SS["Convert to hours"]
    SD -->|"Promise"| SN["Extend due date"]

    CR --> EN(["End"])
    CV --> EN
    CD --> EN
    RA --> EN
    RJ --> EN
    SC --> EN
    SS --> EN
    SN --> EN
```

---

## 10. Homeowner — Sidebar & Dashboard

```mermaid
flowchart TD
    ST(["Start"]) --> M["Sidebar"]
    M --> C{"Click menu?"}
    C -->|"Dashboard"| D["Dashboard"]
    C -->|"Bills"| B["Bills"]
    C -->|"Payment"| PY["Payment history"]
    C -->|"Violations"| V["Violations"]
    C -->|"Profile"| P["Profile"]

    D --> Q{"Notice click?"}
    Q -->|"Bill type"| Q1["Go to Bills"]
    Q -->|"Violation type"| Q2["Go to Violations"]
    Q -->|"Announcement"| Q3["View only"]

    D --> EN(["End"])
    B --> EN
    PY --> EN
    V --> EN
    P --> EN
    Q1 --> EN
    Q2 --> EN
    Q3 --> EN
```

---

## 11. Homeowner — Bills Buttons

```mermaid
flowchart TD
    ST(["Start"]) --> B["Bills"]
    B --> A{"Button?"}
    A -->|"Pay All Now"| PA["GCash checkout (all)"]
    A -->|"Statement (SOA)"| SA["View SOA"]
    A -->|"Pay this bill"| PB["GCash checkout (1)"]

    PA --> PAY{"Paid?"}
    PB --> PAY
    PAY -->|"Yes"| OK["Mark paid + receipt"]
    PAY -->|"No"| NO["Cancel · stays unpaid"]

    SA --> EN(["End"])
    OK --> EN
    NO --> EN
```

---

## 12. Homeowner — Violations Buttons

```mermaid
flowchart TD
    ST(["Start"]) --> V["Violations"]
    V --> T{"Tab?"}
    T -->|"My Citations"| C["My citations"]
    T -->|"My Reports"| R["My submitted reports"]

    V --> ADD["Report a Violation button"]

    ADD --> AV{"Report own lot?"}
    AV -->|"Yes"| AX["Blocked"]
    AV -->|"No"| AS["Save report (pending)"]

    C --> CB{"Button?"}
    CB -->|"Review"| CV["View details"]
    CB -->|"File Appeal"| CA{"Within 3 days?"}
    CA -->|"No"| CC["Appeal Closed"]
    CA -->|"Yes"| CS["Open appeal form"]
    CB -->|"Receipt"| CR["View receipt"]

    AS --> EN(["End"])
    CV --> EN
    CC --> EN
    CS --> EN
    CR --> EN
    AX --> EN
```

---

## 13. Homeowner — Profile Buttons

```mermaid
flowchart TD
    ST(["Start"]) --> P["Profile"]
    P --> B{"Button?"}
    B -->|"Edit Profile"| E1["Edit form"]
    B -->|"Change House"| E2["Edit house info"]
    B -->|"Change Password"| E3["Old + new password"]

    E1 --> S1{"Save?"}
    E1 -->|"Yes"| S1Y["Update + toast"]
    E1 -->|"No"| S1N["Cancel"]

    E2 --> S2{"Save?"}
    E2 -->|"Yes"| S2Y["Update + toast"]
    E2 -->|"No"| S2N["Cancel"]

    E3 --> S3{"Password correct?"}
    S3 -->|"Yes"| S3Y["Update password"]
    S3 -->|"No"| S3N["Error"]

    S1Y --> EN(["End"])
    S1N --> EN
    S2Y --> EN
    S2N --> EN
    S3Y --> EN
    S3N --> EN
```

---

## 14. Staff — Access (Short)

```mermaid
flowchart TD
    ST(["Start"]) --> S["Staff Login"]
    S --> A{"Authenticated?"}
    A -->|"No"| L["Back to Login"]
    A -->|"Yes"| M{"Menu?"}
    M -->|"Dashboard / Accounts / Payments / Billing / Violations / Reports / Profile"| OK["Open page"]
    L --> EN(["End"])
    OK --> EN
```