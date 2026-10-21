# Sentrina Subdivision Management System
## Community Conflict-Prevention Violation Governance Specification

This document details the improved, conflict-free, end-to-end architecture, privacy safeguards, guard verification buffer, escalation scheme, and amicable dispute workflows for the **Violations & Policy Enforcement Subsystem**.

---

### 1. Conflict-Free End-to-End Workflow Diagram

```mermaid
flowchart TD
    A["Incident Observed in Subdivision"] --> B{"Who is reporting?"}
    
    B -->|Homeowner (Community Report)| C["Homeowner Files Anonymous Report"]
    C -->|Mandatory Photo + Description| D["Privacy Shield: Reporter Identity Masked"]
    D --> E["Staff & Security Review Desk (Status: Under Verification)"]
    
    E --> F["Security Guard Dispatched for On-Site Inspection"]
    F --> G{"Is Infraction Ground-Verified?"}
    G -->|Unsubstantiated / Hearsay / Malicious| H["Silently Dismissed (No Public Stigma)"]
    G -->|Legitimate Infraction Confirmed| I["Neutral Citation Issued by HOA Security Desk"]
    
    B -->|Roving Guard / Official Patrol| I
    
    I --> J["Level 1: Courteous HOA Advisory Notice"]
    J --> K["48-Hour Amicable Rectification Window"]
    
    K --> L{"Homeowner Response within 48h"}
    L -->|Rectified / Satisfactorily Explained| M["Closed: Amicably Resolved (₱0 Fine)"]
    L -->|Dispute Requested| N["Admin Mediation Desk Review"]
    N -->|Dispute Granted| M
    N -->|Dispute Overruled / Ignored after 48h| O{"Historical Unit Offense Count?"}
    
    O -->|1st Offense| P["1st Offense: Formal Written Warning (₱0 Fine)"]
    O -->|2nd Offense| Q["2nd Offense: ₱500 Fine (Status: Unpaid)"]
    O -->|3rd+ Offense| R["3rd+ Offense: ₱1,000 Fine (Status: Unpaid)"]
    
    P --> S["7-Day Settlement / Cure Grace Period"]
    Q --> S
    R --> S
    
    S --> T{"Settlement Action"}
    T -->|Unresolved after 7 Days| U["Automated Background Job Marks as 'OVERDUE'"]
    T -->|Settled via Cash OTC or Online| V["Status: RESOLVED / PAID (✓)"]
```

---

### 2. Four Core Conflict-Prevention Pillars

#### Pillar 1: Blind Anonymous Reporting (Privacy Shield)
- **Problem Avoided:** Retaliation, neighborhood grudges, and shouting matches when neighbors find out who reported them.
- **Specification:**
  - The identity of the reporting resident is **strictly concealed** from the reported party.
  - The notification sent to the reported homeowner reads neutrally:
    > *"Community Standard Advisory: An infraction was verified by Subdivision Security Patrol at Block X, Lot Y."*
  - The reporting homeowner's identity is encrypted and accessible only to authorized Head Security/Admin to prevent anonymous spamming.

#### Pillar 2: Guard Neutral Physical Inspection Buffer
- **Problem Avoided:** False accusations, harassment between neighbors, and hearsay reports.
- **Specification:**
  - A homeowner-submitted report **never** directly becomes a punitive violation ticket.
  - It first enters a queue as **`Under Verification`**.
  - On-duty roving security guards must personally verify the scene and take official evidence photos.
  - If the issue is already resolved or unfounded upon guard arrival, the ticket is **silently dismissed** without alerting or antagonizing the reported homeowner.

#### Pillar 3: 48-Hour "Amicable Resolution Window" (Rectification Period)
- **Problem Avoided:** Frustration and resentment when fines are immediately slapped on homeowners for unintentional mistakes (e.g., guest temporarily parking on the curb).
- **Specification:**
  - Before any monetary fine is charged, a courteous 48-hour cure window is granted.
  - If the homeowner fixes the infraction (moves the car, clears the debris) within 48 hours, the ticket closes with **₱0 penalty** and status `Amicably Resolved`.
  - Fosters a supportive neighborhood culture instead of a punitive atmosphere.

#### Pillar 4: In-App Mediation & Dispute Desk
- **Problem Avoided:** Helplessness and hostility when homeowners feel wrongfully penalized.
- **Specification:**
  - Homeowners have a direct **`[Request Mediation]`** button on their active violation cards.
  - Allows residents to submit counter-evidence or valid justifications (e.g., medical emergency, emergency plumbing repair) directly to the HOA Admin Desk.
  - Temporarily freezes the 7-day overdue timer while the dispute is under review.

---

### 3. Progressive Escalation Scheme

| Offense Tier | Stage / Sanction | Monetary Fine | Timer | Next Action If Ignored |
| :--- | :--- | :--- | :--- | :--- |
| **Stage 0** | Courteous Advisory / Rectification | **₱ 0.00** | 48 Hours | Moves to Formal Warning |
| **Tier 1** | 1st Formal Warning | **₱ 0.00** | 7 Days | Recorded in Property Unit Ledger |
| **Tier 2** | 2nd Offense Citation | **₱ 500.00** | 7 Days | Added to Statement of Account (SOA) |
| **Tier 3** | 3rd+ Habitual Offense | **₱ 1,000.00** | 7 Days | Administrative Hearing / HOA Restrictions |

---

### 4. Technical Implementation & Database Adjustments

- **Table:** `violations`
  - `status`: Enum extended to include:
    - `'under_verification'` (Submitted by resident, pending guard confirmation)
    - `'amicable_cure'` (In 48-hour cure window)
    - `'warning'` (Formal 1st offense)
    - `'unpaid'` (Fined sanction)
    - `'in_dispute'` (Under review by HOA mediation desk)
    - `'resolved'` / `'paid'` (Settled with electronic receipt)
    - `'overdue'` (Exceeded 7 calendar days)
    - `'dismissed'` (Unsubstantiated report silently closed)
  - `dispute_reason`: Text column for resident explanations
  - `dispute_status`: `'none'`, `'pending'`, `'approved'`, `'rejected'`
  - `anonymous_reporter_id`: Foreign key with strict role-based access control (never sent in homeowner API payloads)

