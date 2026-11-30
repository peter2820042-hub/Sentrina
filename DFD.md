# Sentrina - Data Flow Diagrams (DFD)

Sentrina HOA Management System
Black text. Compact spacing. Even right-angle bends.

Legend:
- Rectangle = External Entity
- Circle = Process
- Cylinder = Data Store

---

## Figure 3.1 Context Diagram (DFD Level 0) of the Proposed System

```mermaid
%%{init: {"flowchart": {"curve": "stepBefore", "nodeSpacing": 22, "rankSpacing": 30, "padding": 6}, "theme": "base", "themeVariables": {"primaryColor": "#ffffff", "primaryTextColor": "#000000", "primaryBorderColor": "#000000", "secondaryColor": "#ffffff", "secondaryTextColor": "#000000", "secondaryBorderColor": "#000000", "tertiaryColor": "#ffffff", "tertiaryTextColor": "#000000", "tertiaryBorderColor": "#000000", "textColor": "#000000", "nodeTextColor": "#000000", "lineColor": "#000000", "edgeLabelBackground": "#ffffff", "clusterBkg": "#ffffff", "clusterBorder": "#000000", "titleColor": "#000000"}}}%%
flowchart TB
    AD["Admin"]
    HO["Homeowner"]

    SYS(("WEB-BASED SUBDIVISION MANAGEMENT SYSTEM WITH BLOCKCHAIN TECHNOLOGY PAYMENT INTEGRATION FOR SENTRINA SUBDIVISION"))

    ST["Staff"]
    PM["PayMongo GCash Gateway"]

    AD -->|"Manages System"| SYS
    SYS -->|"Reports and Status"| AD
    HO -->|"Reports and Payments"| SYS
    SYS -->|"Bills and Notices"| HO
    ST -->|"Assists Operations"| SYS
    SYS -->|"Task Status"| ST
    SYS -->|"Payment Request"| PM
    PM -->|"Payment Confirmation"| SYS
```

---

## Figure 3.2 Data Flow Diagram (Level 1) of the Proposed System

```mermaid
%%{init: {"flowchart": {"curve": "stepBefore", "nodeSpacing": 20, "rankSpacing": 28, "padding": 6}, "theme": "base", "themeVariables": {"primaryColor": "#ffffff", "primaryTextColor": "#000000", "primaryBorderColor": "#000000", "secondaryColor": "#ffffff", "secondaryTextColor": "#000000", "secondaryBorderColor": "#000000", "tertiaryColor": "#ffffff", "tertiaryTextColor": "#000000", "tertiaryBorderColor": "#000000", "textColor": "#000000", "nodeTextColor": "#000000", "lineColor": "#000000", "edgeLabelBackground": "#ffffff", "clusterBkg": "#ffffff", "clusterBorder": "#000000", "titleColor": "#000000"}}}%%
flowchart TB
    HO["Homeowner"]
    AD["Admin"]
    ST["Staff"]
    PM["PayMongo GCash Gateway"]

    P1(("1.0 Authenticate User"))
    P2(("2.0 Manage Accounts"))
    P3(("3.0 Process Billing"))
    P4(("4.0 Process Payments"))
    P5(("5.0 Manage Violations"))

    D1[("D1 | User Accounts")]
    D2[("D2 | Bill Records")]
    D3[("D3 | Payment Records")]
    D4[("D4 | Violation Records")]

    HO -->|"Login Credentials"| P1
    P1 -->|"Access Granted"| HO
    P1 -->|"Verify Credentials"| D1
    D1 -->|"Account Data"| P1

    AD -->|"Account Request"| P2
    P2 -->|"Account Status"| AD
    P2 -->|"Store Account"| D1
    D1 -->|"Account Info"| P2
    ST -->|"Account Request"| P2
    P2 -->|"Account Status"| ST
    P2 -->|"Approved Homeowner"| P3

    AD -->|"Bill Details"| P3
    P3 -->|"Store Bill"| D2
    D2 -->|"Bill Records"| P3
    P3 -->|"Bill Statement"| HO

    HO -->|"Payment Request"| P4
    P4 -->|"Charge Request"| PM
    PM -->|"Payment Result"| P4
    P4 -->|"Store Payment"| D3
    P4 -->|"Mark Bill Paid"| D2
    D3 -->|"Payment History"| P4

    ST -->|"Violation Report"| P5
    P5 -->|"Store Violation"| D4
    D4 -->|"Violation Records"| P5
    HO -->|"Appeal Request"| P5
    P5 -->|"Appeal Decision"| HO
    P5 -->|"Penalty Due"| P4
```

---

## Figure 3.3 Data Flow Diagram (Level 2) of the Proposed System

Decomposition of process 4.0 Process Payments.

```mermaid
%%{init: {"flowchart": {"curve": "stepBefore", "nodeSpacing": 22, "rankSpacing": 30, "padding": 6}, "theme": "base", "themeVariables": {"primaryColor": "#ffffff", "primaryTextColor": "#000000", "primaryBorderColor": "#000000", "secondaryColor": "#ffffff", "secondaryTextColor": "#000000", "secondaryBorderColor": "#000000", "tertiaryColor": "#ffffff", "tertiaryTextColor": "#000000", "tertiaryBorderColor": "#000000", "textColor": "#000000", "nodeTextColor": "#000000", "lineColor": "#000000", "edgeLabelBackground": "#ffffff", "clusterBkg": "#ffffff", "clusterBorder": "#000000", "titleColor": "#000000"}}}%%
flowchart TB
    HO["Homeowner"]
    PM["PayMongo GCash Gateway"]

    P41(("4.1 Create Payment"))
    P42(("4.2 Verify Payment"))
    P43(("4.3 Issue Receipt"))

    D2[("D2 | Bill Records")]
    D3[("D3 | Payment Records")]

    HO -->|"Payment Request"| P41
    P41 -->|"Payment Details"| P42
    P42 -->|"Charge Request"| PM
    PM -->|"Payment Result"| P42
    P42 -->|"Record Payment"| D3
    P42 -->|"Update Bill Status"| D2
    P42 -->|"Verified Payment"| P43
    P43 -->|"Receipt"| HO
    P43 -->|"Store Receipt"| D3
```

---

## Figure 3.4 Data Flow Diagram (Level 2) - Decomposition of process 1.0 Authenticate User

```mermaid
%%{init: {"flowchart": {"curve": "stepBefore", "nodeSpacing": 22, "rankSpacing": 30, "padding": 6}, "theme": "base", "themeVariables": {"primaryColor": "#ffffff", "primaryTextColor": "#000000", "primaryBorderColor": "#000000", "secondaryColor": "#ffffff", "secondaryTextColor": "#000000", "secondaryBorderColor": "#000000", "tertiaryColor": "#ffffff", "tertiaryTextColor": "#000000", "tertiaryBorderColor": "#000000", "textColor": "#000000", "nodeTextColor": "#000000", "lineColor": "#000000", "edgeLabelBackground": "#ffffff", "clusterBkg": "#ffffff", "clusterBorder": "#000000", "titleColor": "#000000"}}}%%
flowchart TB
    HO["Homeowner"]
    AD["Admin"]
    ST["Staff"]

    P11(("1.1 Validate Credentials"))
    P12(("1.2 Issue Access"))

    D1[("D1 | User Accounts")]

    HO -->|"Login Credentials"| P11
    AD -->|"Login Credentials"| P11
    ST -->|"Login Credentials"| P11
    P11 -->|"Verify Credentials"| D1
    D1 -->|"Account Data"| P11
    P11 -->|"Validated User"| P12
    P12 -->|"Access Granted"| HO
    P12 -->|"Access Granted"| AD
    P12 -->|"Access Granted"| ST
```

---

## Figure 3.5 Data Flow Diagram (Level 2) - Decomposition of process 2.0 Manage Accounts

```mermaid
%%{init: {"flowchart": {"curve": "stepBefore", "nodeSpacing": 22, "rankSpacing": 30, "padding": 6}, "theme": "base", "themeVariables": {"primaryColor": "#ffffff", "primaryTextColor": "#000000", "primaryBorderColor": "#000000", "secondaryColor": "#ffffff", "secondaryTextColor": "#000000", "secondaryBorderColor": "#000000", "tertiaryColor": "#ffffff", "tertiaryTextColor": "#000000", "tertiaryBorderColor": "#000000", "textColor": "#000000", "nodeTextColor": "#000000", "lineColor": "#000000", "edgeLabelBackground": "#ffffff", "clusterBkg": "#ffffff", "clusterBorder": "#000000", "titleColor": "#000000"}}}%%
flowchart TB
    AD["Admin"]
    ST["Staff"]

    P21(("2.1 Create Account"))
    P22(("2.2 Update Account"))
    P23(("2.3 Deactivate Account"))

    D1[("D1 | User Accounts")]

    AD -->|"Account Request"| P21
    ST -->|"Account Request"| P21
    P21 -->|"Store Account"| D1
    D1 -->|"Account Info"| P22
    AD -->|"Account Update"| P22
    P22 -->|"Store Account"| D1
    AD -->|"Deactivation Request"| P23
    P23 -->|"Store Account"| D1
    P21 -->|"Account Status"| AD
    P22 -->|"Account Status"| AD
    P23 -->|"Account Status"| AD
    P21 -->|"Approved Homeowner"| P3
```

---

## Figure 3.6 Data Flow Diagram (Level 2) - Decomposition of process 3.0 Process Billing

```mermaid
%%{init: {"flowchart": {"curve": "stepBefore", "nodeSpacing": 22, "rankSpacing": 30, "padding": 6}, "theme": "base", "themeVariables": {"primaryColor": "#ffffff", "primaryTextColor": "#000000", "primaryBorderColor": "#000000", "secondaryColor": "#ffffff", "secondaryTextColor": "#000000", "secondaryBorderColor": "#000000", "tertiaryColor": "#ffffff", "tertiaryTextColor": "#000000", "tertiaryBorderColor": "#000000", "textColor": "#000000", "nodeTextColor": "#000000", "lineColor": "#000000", "edgeLabelBackground": "#ffffff", "clusterBkg": "#ffffff", "clusterBorder": "#000000", "titleColor": "#000000"}}}%%
flowchart TB
    AD["Admin"]
    HO["Homeowner"]

    P31(("3.1 Create Bill"))
    P32(("3.2 Send Notice"))
    P33(("3.3 Update Bill"))

    D2[("D2 | Bill Records")]

    AD -->|"Bill Details"| P31
    P31 -->|"Store Bill"| D2
    D2 -->|"Bill Records"| P31
    P31 -->|"Bill Data"| P32
    P32 -->|"Bill Statement"| HO
    P33 -->|"Store Bill"| D2
    D2 -->|"Bill Records"| P33
```

---

## Figure 3.7 Data Flow Diagram (Level 2) - Decomposition of process 5.0 Manage Violations

```mermaid
%%{init: {"flowchart": {"curve": "stepBefore", "nodeSpacing": 22, "rankSpacing": 30, "padding": 6}, "theme": "base", "themeVariables": {"primaryColor": "#ffffff", "primaryTextColor": "#000000", "primaryBorderColor": "#000000", "secondaryColor": "#ffffff", "secondaryTextColor": "#000000", "secondaryBorderColor": "#000000", "tertiaryColor": "#ffffff", "tertiaryTextColor": "#000000", "tertiaryBorderColor": "#000000", "textColor": "#000000", "nodeTextColor": "#000000", "lineColor": "#000000", "edgeLabelBackground": "#ffffff", "clusterBkg": "#ffffff", "clusterBorder": "#000000", "titleColor": "#000000"}}}%%
flowchart TB
    ST["Staff"]
    HO["Homeowner"]

    P51(("5.1 Report Violation"))
    P52(("5.2 Review Appeal"))
    P53(("5.3 Record Penalty"))

    D4[("D4 | Violation Records")]

    ST -->|"Violation Report"| P51
    P51 -->|"Store Violation"| D4
    D4 -->|"Violation Records"| P51
    HO -->|"Appeal Request"| P52
    P52 -->|"Violation Records"| D4
    D4 -->|"Violation Records"| P52
    P52 -->|"Appeal Decision"| HO
    P52 -->|"Penalty Due"| P53
    P53 -->|"Store Violation"| D4
```
