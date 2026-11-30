# Proposed Website Flowchart

Sentrina HOA — proposed website flow. Short words. Even right-angle bends. All text black.

---

## Master

```mermaid
%%{init: {"flowchart": {"curve": "stepBefore"}, "theme": "base", "themeVariables": {"primaryColor": "#ffffff", "primaryTextColor": "#000000", "primaryBorderColor": "#000000", "secondaryColor": "#ffffff", "secondaryTextColor": "#000000", "secondaryBorderColor": "#000000", "tertiaryColor": "#ffffff", "tertiaryTextColor": "#000000", "tertiaryBorderColor": "#000000", "textColor": "#000000", "nodeTextColor": "#000000", "lineColor": "#000000", "edgeLabelBackground": "#ffffff", "clusterBkg": "#ffffff", "clusterBorder": "#000000", "titleColor": "#000000"}}}%%
flowchart TD
    S(["Start"]) --> L["Landing"]
    L --> C{"Action?"}

    C -->|"Sign Up"| SU["Sign Up"]
    C -->|"Login"| LI["Login"]
    C -->|"Info"| LG["Legal"]

    SU --> V{"Valid?"}
    V -->|"Yes"| P["Pending"]
    V -->|"No"| SU
    P --> W["Wait Approval"]

    LI --> LV{"Valid?"}
    LV -->|"Yes"| R{"Role?"}
    LV -->|"No"| LI

    R -->|"Admin"| AD["Admin"]
    R -->|"Staff"| ST["Staff"]
    R -->|"Home"| HM["Homeowner"]

    W --> E(["End"])
    LG --> E
    AD --> E
    ST --> E
    HM --> E
```

---

## Admin

```mermaid
%%{init: {"flowchart": {"curve": "stepBefore"}, "theme": "base", "themeVariables": {"primaryColor": "#ffffff", "primaryTextColor": "#000000", "primaryBorderColor": "#000000", "secondaryColor": "#ffffff", "secondaryTextColor": "#000000", "secondaryBorderColor": "#000000", "tertiaryColor": "#ffffff", "tertiaryTextColor": "#000000", "tertiaryBorderColor": "#000000", "textColor": "#000000", "nodeTextColor": "#000000", "lineColor": "#000000", "edgeLabelBackground": "#ffffff", "clusterBkg": "#ffffff", "clusterBorder": "#000000", "titleColor": "#000000"}}}%%
flowchart TD
    S(["Start"]) --> D["Admin"]
    D --> M{"Menu"}

    M -->|"Accounts"| A1["Accounts"]
    M -->|"Payments"| P1["Payments"]
    M -->|"Billing"| B1["Billing"]
    M -->|"Violations"| V1["Violations"]
    M -->|"Reports"| R1["Reports"]
    M -->|"Audit"| U1["Audit"]
    M -->|"Profile"| F1["Profile"]

    A1 --> E(["End"])
    P1 --> E
    B1 --> E
    V1 --> E
    R1 --> E
    U1 --> E
    F1 --> E
```

---

## Staff

```mermaid
%%{init: {"flowchart": {"curve": "stepBefore"}, "theme": "base", "themeVariables": {"primaryColor": "#ffffff", "primaryTextColor": "#000000", "primaryBorderColor": "#000000", "secondaryColor": "#ffffff", "secondaryTextColor": "#000000", "secondaryBorderColor": "#000000", "tertiaryColor": "#ffffff", "tertiaryTextColor": "#000000", "tertiaryBorderColor": "#000000", "textColor": "#000000", "nodeTextColor": "#000000", "lineColor": "#000000", "edgeLabelBackground": "#ffffff", "clusterBkg": "#ffffff", "clusterBorder": "#000000", "titleColor": "#000000"}}}%%
flowchart TD
    S(["Start"]) --> D["Staff"]
    D --> M{"Menu"}

    M -->|"Accounts"| A1["Accounts"]
    M -->|"Payments"| P1["Payments"]
    M -->|"Billing"| B1["Billing"]
    M -->|"Violations"| V1["Violations"]
    M -->|"Reports"| R1["Reports"]
    M -->|"Profile"| F1["Profile"]

    A1 --> E(["End"])
    P1 --> E
    B1 --> E
    V1 --> E
    R1 --> E
    F1 --> E
```

---

## Homeowner

```mermaid
%%{init: {"flowchart": {"curve": "stepBefore"}, "theme": "base", "themeVariables": {"primaryColor": "#ffffff", "primaryTextColor": "#000000", "primaryBorderColor": "#000000", "secondaryColor": "#ffffff", "secondaryTextColor": "#000000", "secondaryBorderColor": "#000000", "tertiaryColor": "#ffffff", "tertiaryTextColor": "#000000", "tertiaryBorderColor": "#000000", "textColor": "#000000", "nodeTextColor": "#000000", "lineColor": "#000000", "edgeLabelBackground": "#ffffff", "clusterBkg": "#ffffff", "clusterBorder": "#000000", "titleColor": "#000000"}}}%%
flowchart TD
    S(["Start"]) --> D["Homeowner"]
    D --> M{"Menu"}

    M -->|"Bills"| B1["Bills"]
    M -->|"Payment"| P1["Payment"]
    M -->|"Violations"| V1["Violations"]
    M -->|"Profile"| F1["Profile"]

    B1 --> E(["End"])
    P1 --> E
    V1 --> E
    F1 --> E
```

---

## Pay

```mermaid
%%{init: {"flowchart": {"curve": "stepBefore"}, "theme": "base", "themeVariables": {"primaryColor": "#ffffff", "primaryTextColor": "#000000", "primaryBorderColor": "#000000", "secondaryColor": "#ffffff", "secondaryTextColor": "#000000", "secondaryBorderColor": "#000000", "tertiaryColor": "#ffffff", "tertiaryTextColor": "#000000", "tertiaryBorderColor": "#000000", "textColor": "#000000", "nodeTextColor": "#000000", "lineColor": "#000000", "edgeLabelBackground": "#ffffff", "clusterBkg": "#ffffff", "clusterBorder": "#000000", "titleColor": "#000000"}}}%%
flowchart TD
    S(["Start"]) --> B["Pick Bills"]
    B --> C{"Pay Via?"}

    C -->|"Cash"| K["Cash"]
    C -->|"GCash"| G["GCash"]

    G --> O{"Paid?"}
    O -->|"Yes"| K
    O -->|"No"| N["Unpaid"]

    K --> R["Receipt"]

    N --> E(["End"])
    R --> E
```

---

## Violation

```mermaid
%%{init: {"flowchart": {"curve": "stepBefore"}, "theme": "base", "themeVariables": {"primaryColor": "#ffffff", "primaryTextColor": "#000000", "primaryBorderColor": "#000000", "secondaryColor": "#ffffff", "secondaryTextColor": "#000000", "secondaryBorderColor": "#000000", "tertiaryColor": "#ffffff", "tertiaryTextColor": "#000000", "tertiaryBorderColor": "#000000", "textColor": "#000000", "nodeTextColor": "#000000", "lineColor": "#000000", "edgeLabelBackground": "#ffffff", "clusterBkg": "#ffffff", "clusterBorder": "#000000", "titleColor": "#000000"}}}%%
flowchart TD
    S(["Start"]) --> R["Report"]
    R --> V{"Review?"}

    V -->|"Approve"| P["Penalty"]
    V -->|"Reject"| X["Closed"]

    P --> A{"Appeal?"}

    A -->|"Yes"| G{"Granted?"}
    A -->|"No"| T{"Settle"}

    G -->|"Yes"| Y["Resolved"]
    G -->|"No"| T

    T -->|"Cash"| C["Paid"]
    T -->|"Service"| S["Service"]
    T -->|"Promise"| M["Promise"]

    X --> E(["End"])
    Y --> E
    C --> E
    S --> E
    M --> E
```