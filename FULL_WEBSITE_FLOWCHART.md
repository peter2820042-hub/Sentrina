# Sentrina - Full Website Flowchart

Complete flow: Landing to Login to Admin (A), Staff (B), Homeowner (C).
Black text only. Even right-angle bends.

---

## Complete Flow

```mermaid
%%{init: {"flowchart": {"curve": "stepBefore"}, "theme": "base", "themeVariables": {"primaryColor": "#ffffff", "primaryTextColor": "#000000", "primaryBorderColor": "#000000", "secondaryColor": "#ffffff", "secondaryTextColor": "#000000", "secondaryBorderColor": "#000000", "tertiaryColor": "#ffffff", "tertiaryTextColor": "#000000", "tertiaryBorderColor": "#000000", "textColor": "#000000", "nodeTextColor": "#000000", "lineColor": "#000000", "edgeLabelBackground": "#ffffff", "clusterBkg": "#ffffff", "clusterBorder": "#000000", "titleColor": "#000000"}}}%%
flowchart TD
    S(["Start"]) --> L["Landing"]
    L --> Q{"Action?"}

    Q -->|"Sign Up"| SU["Sign Up"]
    Q -->|"Login"| LI["Login"]
    Q -->|"Info"| LG["Legal"]

    SU --> SV{"Valid?"}
    SV -->|"No"| SU
    SV -->|"Yes"| SP["Pending"]
    SP --> SA["Wait Approval"]

    LI --> LV{"Valid?"}
    LV -->|"No"| LI
    LV -->|"Yes"| R{"Role?"}

    R -->|"Admin"| A(["A"])
    R -->|"Staff"| B(["B"])
    R -->|"Homeowner"| C(["C"])

    LG --> EN(["End"])
    SA --> EN
```

---

## A - Admin

```mermaid
%%{init: {"flowchart": {"curve": "stepBefore"}, "theme": "base", "themeVariables": {"primaryColor": "#ffffff", "primaryTextColor": "#000000", "primaryBorderColor": "#000000", "secondaryColor": "#ffffff", "secondaryTextColor": "#000000", "secondaryBorderColor": "#000000", "tertiaryColor": "#ffffff", "tertiaryTextColor": "#000000", "tertiaryBorderColor": "#000000", "textColor": "#000000", "nodeTextColor": "#000000", "lineColor": "#000000", "edgeLabelBackground": "#ffffff", "clusterBkg": "#ffffff", "clusterBorder": "#000000", "titleColor": "#000000"}}}%%
flowchart TD
    A(["A"]) --> AD["Admin"]
    AD --> M{"Menu"}

    M -->|"Accounts"| A1["Accounts"]
    M -->|"Payments"| A2["Payments"]
    M -->|"Billing"| A3["Billing"]
    M -->|"Violations"| A4["Violations"]
    M -->|"Reports"| A5["Reports"]
    M -->|"Audit"| A6["Audit"]
    M -->|"Profile"| A7["Profile"]

    A1 --> EN(["End"])
    A2 --> EN
    A3 --> EN
    A4 --> EN
    A5 --> EN
    A6 --> EN
    A7 --> EN
```

---

## A - Admin: Billing

```mermaid
%%{init: {"flowchart": {"curve": "stepBefore"}, "theme": "base", "themeVariables": {"primaryColor": "#ffffff", "primaryTextColor": "#000000", "primaryBorderColor": "#000000", "secondaryColor": "#ffffff", "secondaryTextColor": "#000000", "secondaryBorderColor": "#000000", "tertiaryColor": "#ffffff", "tertiaryTextColor": "#000000", "tertiaryBorderColor": "#000000", "textColor": "#000000", "nodeTextColor": "#000000", "lineColor": "#000000", "edgeLabelBackground": "#ffffff", "clusterBkg": "#ffffff", "clusterBorder": "#000000", "titleColor": "#000000"}}}%%
flowchart TD
    A(["A"]) --> B["Billing"]
    B --> M{"Action?"}

    M -->|"Add Bill"| B1["Add Bill"]
    M -->|"Generate"| B2["Generate Dues"]
    M -->|"Pay"| B3["Cash Pay"]
    M -->|"Delete"| B4["Delete"]

    B1 --> EN(["End"])
    B2 --> EN
    B3 --> EN
    B4 --> EN
```

---

## A - Admin: Violation

```mermaid
%%{init: {"flowchart": {"curve": "stepBefore"}, "theme": "base", "themeVariables": {"primaryColor": "#ffffff", "primaryTextColor": "#000000", "primaryBorderColor": "#000000", "secondaryColor": "#ffffff", "secondaryTextColor": "#000000", "secondaryBorderColor": "#000000", "tertiaryColor": "#ffffff", "tertiaryTextColor": "#000000", "tertiaryBorderColor": "#000000", "textColor": "#000000", "nodeTextColor": "#000000", "lineColor": "#000000", "edgeLabelBackground": "#ffffff", "clusterBkg": "#ffffff", "clusterBorder": "#000000", "titleColor": "#000000"}}}%%
flowchart TD
    A(["A"]) --> V["Violation"]
    V --> M{"Action?"}

    M -->|"Create"| M1["Create"]
    M -->|"Review"| M2["Review"]
    M -->|"Settle"| M3["Settle"]

    M2 --> R{"Approve?"}
    R -->|"Yes"| P["Penalty"]
    R -->|"No"| X["Reject"]

    P --> AP{"Appeal?"}
    AP -->|"Yes"| G{"Granted?"}
    AP -->|"No"| T

    M3 --> T{"Type?"}
    G -->|"Yes"| Y["Resolved"]
    G -->|"No"| T
    T -->|"Cash"| T1["Paid"]
    T -->|"Service"| T2["Service"]
    T -->|"Promise"| T3["Promise"]

    M1 --> EN(["End"])
    X --> EN
    Y --> EN
    T1 --> EN
    T2 --> EN
    T3 --> EN
```

---

## B - Staff

```mermaid
%%{init: {"flowchart": {"curve": "stepBefore"}, "theme": "base", "themeVariables": {"primaryColor": "#ffffff", "primaryTextColor": "#000000", "primaryBorderColor": "#000000", "secondaryColor": "#ffffff", "secondaryTextColor": "#000000", "secondaryBorderColor": "#000000", "tertiaryColor": "#ffffff", "tertiaryTextColor": "#000000", "tertiaryBorderColor": "#000000", "textColor": "#000000", "nodeTextColor": "#000000", "lineColor": "#000000", "edgeLabelBackground": "#ffffff", "clusterBkg": "#ffffff", "clusterBorder": "#000000", "titleColor": "#000000"}}}%%
flowchart TD
    B(["B"]) --> ST["Staff"]
    ST --> M{"Menu"}

    M -->|"Accounts"| B1["Accounts"]
    M -->|"Payments"| B2["Payments"]
    M -->|"Billing"| B3["Billing"]
    M -->|"Violations"| B4["Violations"]
    M -->|"Reports"| B5["Reports"]
    M -->|"Profile"| B6["Profile"]

    B1 --> EN(["End"])
    B2 --> EN
    B3 --> EN
    B4 --> EN
    B5 --> EN
    B6 --> EN
```

---

## B - Staff: Billing

```mermaid
%%{init: {"flowchart": {"curve": "stepBefore"}, "theme": "base", "themeVariables": {"primaryColor": "#ffffff", "primaryTextColor": "#000000", "primaryBorderColor": "#000000", "secondaryColor": "#ffffff", "secondaryTextColor": "#000000", "secondaryBorderColor": "#000000", "tertiaryColor": "#ffffff", "tertiaryTextColor": "#000000", "tertiaryBorderColor": "#000000", "textColor": "#000000", "nodeTextColor": "#000000", "lineColor": "#000000", "edgeLabelBackground": "#ffffff", "clusterBkg": "#ffffff", "clusterBorder": "#000000", "titleColor": "#000000"}}}%%
flowchart TD
    B(["B"]) --> BL["Billing"]
    BL --> M{"Action?"}

    M -->|"Add Bill"| B1["Add Bill"]
    M -->|"Pay"| B2["Cash Pay"]

    B1 --> EN(["End"])
    B2 --> EN
```

---

## B - Staff: Violation

```mermaid
%%{init: {"flowchart": {"curve": "stepBefore"}, "theme": "base", "themeVariables": {"primaryColor": "#ffffff", "primaryTextColor": "#000000", "primaryBorderColor": "#000000", "secondaryColor": "#ffffff", "secondaryTextColor": "#000000", "secondaryBorderColor": "#000000", "tertiaryColor": "#ffffff", "tertiaryTextColor": "#000000", "tertiaryBorderColor": "#000000", "textColor": "#000000", "nodeTextColor": "#000000", "lineColor": "#000000", "edgeLabelBackground": "#ffffff", "clusterBkg": "#ffffff", "clusterBorder": "#000000", "titleColor": "#000000"}}}%%
flowchart TD
    B(["B"]) --> V["Violation"]
    V --> M{"Action?"}

    M -->|"Review"| M2["Review"]
    M -->|"Settle"| M3["Settle"]

    M2 --> R{"Approve?"}
    R -->|"Yes"| P["Penalty"]
    R -->|"No"| X["Reject"]

    P --> AP{"Appeal?"}
    AP -->|"Yes"| G{"Granted?"}
    AP -->|"No"| T

    M3 --> T{"Type?"}
    G -->|"Yes"| Y["Resolved"]
    G -->|"No"| T
    T -->|"Cash"| T1["Paid"]
    T -->|"Service"| T2["Service"]
    T -->|"Promise"| T3["Promise"]

    X --> EN(["End"])
    Y --> EN
    T1 --> EN
    T2 --> EN
    T3 --> EN
```

---

## C - Homeowner

```mermaid
%%{init: {"flowchart": {"curve": "stepBefore"}, "theme": "base", "themeVariables": {"primaryColor": "#ffffff", "primaryTextColor": "#000000", "primaryBorderColor": "#000000", "secondaryColor": "#ffffff", "secondaryTextColor": "#000000", "secondaryBorderColor": "#000000", "tertiaryColor": "#ffffff", "tertiaryTextColor": "#000000", "tertiaryBorderColor": "#000000", "textColor": "#000000", "nodeTextColor": "#000000", "lineColor": "#000000", "edgeLabelBackground": "#ffffff", "clusterBkg": "#ffffff", "clusterBorder": "#000000", "titleColor": "#000000"}}}%%
flowchart TD
    C(["C"]) --> HM["Homeowner"]
    HM --> M{"Menu"}

    M -->|"Bills"| C1["Bills"]
    M -->|"Payment"| C2["Payment"]
    M -->|"Violations"| C3["Violations"]
    M -->|"Profile"| C4["Profile"]

    C1 --> EN(["End"])
    C2 --> EN
    C3 --> EN
    C4 --> EN
```

---

## C - Homeowner: Pay

```mermaid
%%{init: {"flowchart": {"curve": "stepBefore"}, "theme": "base", "themeVariables": {"primaryColor": "#ffffff", "primaryTextColor": "#000000", "primaryBorderColor": "#000000", "secondaryColor": "#ffffff", "secondaryTextColor": "#000000", "secondaryBorderColor": "#000000", "tertiaryColor": "#ffffff", "tertiaryTextColor": "#000000", "tertiaryBorderColor": "#000000", "textColor": "#000000", "nodeTextColor": "#000000", "lineColor": "#000000", "edgeLabelBackground": "#ffffff", "clusterBkg": "#ffffff", "clusterBorder": "#000000", "titleColor": "#000000"}}}%%
flowchart TD
    C(["C"]) --> P["Pick Bills"]
    P --> M{"Pay Via?"}

    M -->|"Cash"| CA["Cash"]
    M -->|"GCash"| CG["GCash"]

    CG --> O{"Paid?"}
    O -->|"Yes"| CA
    O -->|"No"| CN["Unpaid"]

    CA --> CR["Receipt"]

    CN --> EN(["End"])
    CR --> EN
```