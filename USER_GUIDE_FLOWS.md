# Sentrina — How to Use (Website Guide)

A guide on how to use the website. Only what is visible on screen.
Each flow: **Start** → steps → **End**.

---

## 👤 HOMEOWNER (Resident)

### 1. Sign Up (First-Time Registration)

```mermaid
flowchart TD
    S(["Start"]) --> A["Open the Landing Page"]
    A --> B["Click SIGNUP"]
    B --> C["Enter: Name, Block, Lot, Email, Password"]
    C --> D["Upload Proof of Residency (optional)"]
    D --> E["Click Sign Up"]
    E --> F{"Accepted?"}
    F -->|"No: error"| G["Error message appears"] --> C
    F -->|"Yes"| H["Status: Pending"]
    H --> I["Email: 'Application received'"]
    I --> J["Wait for approval"]
    J --> K["Email: approved + login details"]
    K --> L(["End"])
```

### 2. Login and Dashboard

```mermaid
flowchart TD
    S(["Start"]) --> A["Open the site"]
    A --> B["Click LOGIN"]
    B --> C["Enter username/email + password"]
    C --> D{"Correct?"}
    D -->|"No"| E["Error: invalid login"] --> C
    D -->|"Yes"| F["Homeowner Dashboard"]
    F --> G["View: dues, announcements, violations"]
    G --> H(["End"])
```

### 3. Pay Bills (GCash)

```mermaid
flowchart TD
    S(["Start"]) --> A["Click BILLS in sidebar"]
    A --> B["View the list of bills"]
    B --> C{"Any balance?"}
    C -->|"None"| D(["End: nothing to pay"])
    C -->|"Yes"| E{"How to pay?"}
    E -->|"One only"| F["Click Pay on the bill"]
    E -->|"All"| G["Click Pay All Now"]
    F --> H["Redirect to GCash"]
    G --> H
    H --> I["Pay via GCash"]
    I --> J{"Paid?"}
    J -->|"Yes"| K["Mark paid + receipt"]
    J -->|"No"| L["Cancelled · stays unpaid"]
    K --> M["Click Payment for the receipt"]
    L --> D
    M --> D
```

### 4. Report a Violation

```mermaid
flowchart TD
    S(["Start"]) --> A["Click VIOLATIONS in sidebar"]
    A --> B["Click 'Report a Violation'"]
    B --> C["Choose: type, Block, Lot, Description"]
    C --> D{"Own lot?"}
    D -->|"Yes"| E["Cannot report"] --> A
    D -->|"No"| F["Submit report"]
    F --> G["Status: Pending · under 'My Submitted Reports'"]
    G --> H["Wait for review"]
    H --> I(["End"])
```

### 5. Appeal a Violation

```mermaid
flowchart TD
    S(["Start"]) --> A["Click VIOLATIONS"]
    A --> B["Find the citation (My Unit Citations)"]
    B --> C["Click REVIEW for details"]
    C --> D{"Still within 3 days? (appeal window)"}
    D -->|"No"| E["'Appeal Closed' · disabled"] --> Z
    D -->|"Yes"| F["Click 'File Appeal'"]
    F --> G["Write the reason · Submit"]
    G --> H["Status: Appeal Under Review"]
    H --> I["Wait for decision"]
    I --> J{"Decision?"}
    J -->|"Granted"| K["Resolved · ₱0"]
    J -->|"Denied"| L["Back to Unpaid / Warning"]
    K --> Z
    L --> Z
    E --> Z(["End"])
```

### 6. Update Profile

```mermaid
flowchart TD
    S(["Start"]) --> A["Click PROFILE in sidebar"]
    A --> B{"What to change?"}
    B -->|"Edit Profile"| C["Change name/contact"]
    B -->|"Change House"| D["Change address/house info"]
    B -->|"Change Password"| E["Enter old + new password"]
    C --> F["Click Save"]
    D --> F
    E --> G{"Old password correct?"}
    G -->|"No"| H["Error"] --> E
    G -->|"Yes"| F
    F --> I["Saved · toast appears"]
    I --> J(["End"])
```

---

## 🛡️ ADMIN

### 7. Approve or Reject a Sign Up

```mermaid
flowchart TD
    S(["Start"]) --> A["Log in as Admin"]
    A --> B["Click ACCOUNTS"]
    B --> C["Go to Approvals tab"]
    C --> D["View pending applications"]
    D --> E{"Action?"}
    E -->|"Approve"| F["Create account + temp password"]
    F --> G["Email login details to applicant"]
    E -->|"Reject"| H["Enter reason"]
    H --> I["Email rejection to applicant"]
    G --> J(["End"])
    I --> J
```

### 8. Issue a Bill

```mermaid
flowchart TD
    S(["Start"]) --> A["Dashboard · Click 'Issue Bill'"]
    A --> B["Choose Block/Lot, type, amount, due date"]
    B --> C["Click Submit"]
    C --> D{"Valid?"}
    D -->|"No"| E["Error"] --> B
    D -->|"Yes"| F["Bill saved"]
    F --> G["Homeowner sees it right away"]
    G --> H(["End"])
```

### 9. Verify a Payment

```mermaid
flowchart TD
    S(["Start"]) --> A["Click PAYMENTS"]
    A --> B["Find the pending payment"]
    B --> C["Click VIEW for details"]
    C --> D{"Approve?"}
    D -->|"Yes"| E["Click Verify · mark paid"]
    E --> F["Bills/violations marked paid"]
    D -->|"No"| G["Click Reject · with reason"]
    F --> H["Homeowner gets notified"]
    G --> H
    H --> I(["End"])
```

### 10. Handle a Violation Report

```mermaid
flowchart TD
    S(["Start"]) --> A["Click VIOLATIONS"]
    A --> B["Go to 'Reported Violations' tab"]
    B --> C["Click REVIEW on the report"]
    C --> D{"Approve or Reject?"}
    D -->|"Reject"| E["Dismiss · with reason"] --> Z
    D -->|"Approve"| F["Penalty matrix (Minor / Major)"]
    F --> G["Create citation + summon (if needed)"]
    G --> H["Email citation + summon"]
    H --> Z(["End"])
    E --> Z
```

### 11. Settle a Violation (OTC)

```mermaid
flowchart TD
    S(["Start"]) --> A["Open the violation"]
    A --> B["Click Settle"]
    B --> C{"Which settlement?"}
    C -->|"Cash (OTC)"| D["Enter cash · mark paid"]
    C -->|"Community Service"| E["Convert to hours"]
    C -->|"Promissory Note"| F["Extend the due date"]
    D --> G["Status: Paid / Resolved"]
    E --> H["Status: For Community Service"]
    F --> I["Status: Promissory Pending"]
    G --> J(["End"])
    H --> J
    I --> J
```

### 12. Manage Accounts

```mermaid
flowchart TD
    S(["Start"]) --> A["Click ACCOUNTS"]
    A --> B{"What to do?"}
    B -->|"Add Homeowner"| C["Fill form · Save"]
    B -->|"Add Staff"| D["Fill form · Save"]
    B -->|"Edit"| E["Change · Save"]
    B -->|"Delete/Deactivate"| F["Confirm"]
    C --> G["Saved · email if any"]
    D --> G
    E --> G
    F --> H["Account updated"]
    G --> I(["End"])
    H --> I
```

### 13. Reports and Audit Logs

```mermaid
flowchart TD
    S(["Start"]) --> A{"What to view?"}
    A -->|"Reports"| B["Click REPORTS · pick a table"]
    A -->|"Audit Logs"| C["Click AUDIT LOGS · filter"]
    B --> D["Export or view the data"]
    C --> D
    D --> E(["End"])
```

---

## 👷 STAFF (Limited)

### 14. Daily Tasks

```mermaid
flowchart TD
    S(["Start"]) --> A["Log in as Staff"]
    A --> B{"What to handle?"}
    B -->|"Accounts"| C["View homeowners"]
    B -->|"Billing"| D["Create bills"]
    B -->|"Payments"| E["Verify / Reject"]
    B -->|"Violations"| F["Review / Settle"]
    B -->|"Reports"| G["View reports"]
    C --> H(["End"])
    D --> H
    E --> H
    F --> H
    G --> H
```

### 15. Logout

```mermaid
flowchart TD
    S(["Start"]) --> A["Click Profile icon in header"]
    A --> B["Click Logout"]
    B --> C["Back to Login page"]
    C --> D(["End"])
```

---

## 📋 Full Journey (Quick View)

```mermaid
flowchart LR
    subgraph Homeowner
        H1["Sign Up"] --> H2["Login"] --> H3["View Bills"] --> H4["Pay GCash"] --> H5["View Violations"] --> H6["Appeal (if needed)"]
    end
    subgraph Admin
        A1["Approve Signup"] --> A2["Issue Bills"] --> A3["Verify Payments"] --> A4["Handle Violations"] --> A5["View Reports"]
    end
    subgraph Staff
        S1["Login"] --> S2["Assist Billing/Payments"] --> S3["Review Violations"]
    end
    A1 -.->|"approve"| H2
    A2 -.->|"bill"| H3
    A4 -.->|"citation"| H5
```