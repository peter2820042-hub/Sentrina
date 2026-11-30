# Sentrina - Website Flowchart

4 flowchart: Landing Page, Admin, Staff, Homeowners.
Black text. Even right-angle bends. Compact spacing.

---

## 1. Landing Page

```mermaid
%%{init: {"flowchart": {"curve": "stepBefore", "nodeSpacing": 20, "rankSpacing": 25, "padding": 6}, "theme": "base", "themeVariables": {"primaryColor": "#ffffff", "primaryTextColor": "#000000", "primaryBorderColor": "#000000", "secondaryColor": "#ffffff", "secondaryTextColor": "#000000", "secondaryBorderColor": "#000000", "tertiaryColor": "#ffffff", "tertiaryTextColor": "#000000", "tertiaryBorderColor": "#000000", "textColor": "#000000", "nodeTextColor": "#000000", "lineColor": "#000000", "edgeLabelBackground": "#ffffff", "clusterBkg": "#ffffff", "clusterBorder": "#000000", "titleColor": "#000000"}}}%%
flowchart TD
    S(["Start"]) --> L["Landing"]
    L --> Q{"Action?"}
    Q -->|"Sign Up"| SU["Sign Up"]
    Q -->|"Login"| LI["Login"]
    Q -->|"Info"| LG["Legal"]
    SU --> SV{"Valid?"}
    SV -->|"No"| SU
    SV -->|"Yes"| SP["Pending"]
    SP --> W["Wait Approval"]
    LI --> LV{"Valid?"}
    LV -->|"No"| LI
    LV -->|"Yes"| R{"Role?"}
    R -->|"Admin"| A(["Admin"])
    R -->|"Staff"| B(["Staff"])
    R -->|"Homeowner"| C(["Homeowner"])
    LG --> E(["End"])
    W --> E
```

---

## 2. Admin

```mermaid
%%{init: {"flowchart": {"curve": "stepBefore", "nodeSpacing": 18, "rankSpacing": 22, "padding": 5}, "theme": "base", "themeVariables": {"primaryColor": "#ffffff", "primaryTextColor": "#000000", "primaryBorderColor": "#000000", "secondaryColor": "#ffffff", "secondaryTextColor": "#000000", "secondaryBorderColor": "#000000", "tertiaryColor": "#ffffff", "tertiaryTextColor": "#000000", "tertiaryBorderColor": "#000000", "textColor": "#000000", "nodeTextColor": "#000000", "lineColor": "#000000", "edgeLabelBackground": "#ffffff", "clusterBkg": "#ffffff", "clusterBorder": "#000000", "titleColor": "#000000"}}}%%
flowchart TD
    A(["Admin"]) --> M{"Menu"}
    M -->|"Accounts"| A1["Accounts"]
    M -->|"Payments"| A2["Payments"]
    M -->|"Billing"| A3["Billing"]
    M -->|"Violations"| A4["Violations"]
    M -->|"Reports"| A5["Reports"]
    M -->|"Audit"| A6["Audit"]
    M -->|"Profile"| A7["Profile"]
    A3 --> AB{"Action"}
    AB -->|"Add"| AB1["Add"]
    AB -->|"Gen"| AB2["Generate"]
    AB -->|"Pay"| AB3["Pay"]
    AB -->|"Del"| AB4["Delete"]
    A4 --> AV{"Action"}
    AV -->|"Create"| AV1["Create"]
    AV -->|"Review"| AV2{"Approve?"}
    AV -->|"Settle"| AV3{"Type"}
    AV2 -->|"Yes"| AV2Y["Penalty"]
    AV2 -->|"No"| AV2N["Reject"]
    AV3 -->|"Cash"| AV3C["Paid"]
    AV3 -->|"Service"| AV3S["Service"]
    AV3 -->|"Promise"| AV3P["Promise"]
    A1 --> E(["End"])
    A2 --> E
    AB1 --> E
    AB2 --> E
    AB3 --> E
    AB4 --> E
    AV1 --> E
    AV2Y --> E
    AV2N --> E
    AV3C --> E
    AV3S --> E
    AV3P --> E
    A5 --> E
    A6 --> E
    A7 --> E
```

---

## 3. Staff

```mermaid
%%{init: {"flowchart": {"curve": "stepBefore", "nodeSpacing": 18, "rankSpacing": 22, "padding": 5}, "theme": "base", "themeVariables": {"primaryColor": "#ffffff", "primaryTextColor": "#000000", "primaryBorderColor": "#000000", "secondaryColor": "#ffffff", "secondaryTextColor": "#000000", "secondaryBorderColor": "#000000", "tertiaryColor": "#ffffff", "tertiaryTextColor": "#000000", "tertiaryBorderColor": "#000000", "textColor": "#000000", "nodeTextColor": "#000000", "lineColor": "#000000", "edgeLabelBackground": "#ffffff", "clusterBkg": "#ffffff", "clusterBorder": "#000000", "titleColor": "#000000"}}}%%
flowchart TD
    B(["Staff"]) --> M{"Menu"}
    M -->|"Accounts"| B1["Accounts"]
    M -->|"Payments"| B2["Payments"]
    M -->|"Billing"| B3["Billing"]
    M -->|"Violations"| B4["Violations"]
    M -->|"Reports"| B5["Reports"]
    M -->|"Profile"| B6["Profile"]
    B3 --> SB{"Action"}
    SB -->|"Add"| SB1["Add"]
    SB -->|"Pay"| SB2["Pay"]
    B4 --> SV{"Action"}
    SV -->|"Review"| SV2{"Approve?"}
    SV -->|"Settle"| SV3{"Type"}
    SV2 -->|"Yes"| SV2Y["Penalty"]
    SV2 -->|"No"| SV2N["Reject"]
    SV3 -->|"Cash"| SV3C["Paid"]
    SV3 -->|"Service"| SV3S["Service"]
    SV3 -->|"Promise"| SV3P["Promise"]
    B1 --> E(["End"])
    B2 --> E
    SB1 --> E
    SB2 --> E
    SV2Y --> E
    SV2N --> E
    SV3C --> E
    SV3S --> E
    SV3P --> E
    B5 --> E
    B6 --> E
```

---

## 4. Homeowners

```mermaid
%%{init: {"flowchart": {"curve": "stepBefore", "nodeSpacing": 18, "rankSpacing": 22, "padding": 5}, "theme": "base", "themeVariables": {"primaryColor": "#ffffff", "primaryTextColor": "#000000", "primaryBorderColor": "#000000", "secondaryColor": "#ffffff", "secondaryTextColor": "#000000", "secondaryBorderColor": "#000000", "tertiaryColor": "#ffffff", "tertiaryTextColor": "#000000", "tertiaryBorderColor": "#000000", "textColor": "#000000", "nodeTextColor": "#000000", "lineColor": "#000000", "edgeLabelBackground": "#ffffff", "clusterBkg": "#ffffff", "clusterBorder": "#000000", "titleColor": "#000000"}}}%%
flowchart TD
    C(["Homeowner"]) --> M{"Menu"}
    M -->|"Bills"| C1["Bills"]
    M -->|"Payment"| C2["Payment"]
    M -->|"Violations"| C3["Violations"]
    M -->|"Profile"| C4["Profile"]
    C1 --> CB{"Action"}
    CB -->|"Pay All"| CB1["Pay All"]
    CB -->|"Pay One"| CB2["Pay One"]
    CB1 --> CP{"Via?"}
    CB2 --> CP
    CP -->|"Cash"| CPC["Cash"]
    CP -->|"GCash"| CPG["GCash"]
    CPG --> CPO{"Paid?"}
    CPO -->|"Yes"| CPC
    CPO -->|"No"| CPN["Unpaid"]
    CPC --> CR["Receipt"]
    C3 --> CV{"Action"}
    CV -->|"Report"| CV1["Report"]
    CV -->|"Review"| CV2["Review"]
    CV -->|"Appeal"| CV3{"3 Days?"}
    CV3 -->|"No"| CV3N["Closed"]
    CV3 -->|"Yes"| CV3Y["Appeal"]
    C2 --> E(["End"])
    CR --> E
    CPN --> E
    CV1 --> E
    CV2 --> E
    CV3N --> E
    CV3Y --> E
    C4 --> E
```