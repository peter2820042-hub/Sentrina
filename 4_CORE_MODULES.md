# Sentrina Subdivision Management System
## The 4 Core Architectural & Functional Modules

| Project Metadata | Description |
| :--- | :--- |
| **System Name** | Calamba Sentrina Subdivision Management Platform |
| **Application Type** | Multi-Role Community Management Web App (Admin · Staff · Homeowner) |
| **Subdivision Master Map** | **Blocks 1–16** (**307 Total Residential Lots**; **Block 5 = Subdivision Amenities Area**) |
| **Architecture Grouping** | 4-Pillar Modular Decomposition (Standard for Capstone & System Documentation) |

---

```mermaid
graph TD
    A["Sentrina Platform Core"] --> M1["Module 1: Resident & Account Governance"]
    A --> M2["Module 2: Financial & Billing Management"]
    A --> M3["Module 3: Community Regulations & Violation Governance"]
    A --> M4["Module 4: Emergency Response, Analytics & Security Audit"]

    M1 --- M1A["Dual Username/Email Auth, Lockout & First-Login Security"]
    M1 --- M1B["Proof-Backed Verification Queue & Master Block/Lot Validator"]
    M1 --- M1C["Resident Directory, Clearance Guard & Vulnerability Census"]

    M2 --- M2A["Automated SOA Generation & Reminders"]
    M2 --- M2B["PayMongo Gateway & Webhook Reconciliation"]
    M2 --- M2C["Advance Credit Wallet & OTC Cash"]

    M3 --- M3A["Privacy-Shielded Violation Reporting"]
    M3 --- M3B["Dynamic Penalty Matrix & Hearing Summons"]
    M3 --- M3C["3-Day Appeals & Sanction Restrictions"]

    M4 --- M4A["One-Tap Emergency SOS & Socket Broadcast"]
    M4 --- M4B["BI Analytics & Financial Dashboards"]
    M4 --- M4C["Dual-Layer Immutable Audit Trail"]
```

---

### Official Calamba Sentrina Master Block & Lot Registry
Ang buong sistema ay mahigpit na nagpapatupad ng opisyal na **Block at Lot Master Map** sa frontend at backend validation (`subdivisionLots.js`):

| Block | Bilang ng Lots / Classification | Valid Lot Range |
| :--- | :--- | :--- |
| **Block 1** | 19 Residential Lots | Lots 1 – 19 |
| **Block 2** | 33 Residential Lots | Lots 1 – 33 |
| **Block 3** | 26 Residential Lots | Lots 1 – 26 |
| **Block 4** | 28 Residential Lots | Lots 1 – 28 |
| **Block 5** | **Amenities Area (Non-Residential)** | *Naka-lock sa resident registration* |
| **Block 6** | 12 Residential Lots | Lots 1 – 12 |
| **Block 7** | 14 Residential Lots | Lots 1 – 14 |
| **Block 8** | 14 Residential Lots | Lots 1 – 14 |
| **Block 9** | 14 Residential Lots | Lots 1 – 14 |
| **Block 10** | 20 Residential Lots | Lots 1 – 20 |
| **Block 11** | 20 Residential Lots | Lots 1 – 20 |
| **Block 12** | 16 Residential Lots | Lots 1 – 16 |
| **Block 13** | 16 Residential Lots | Lots 1 – 16 |
| **Block 14** | 59 Residential Lots | Lots 1 – 59 |
| **Block 15** | 11 Residential Lots | Lots 1 – 11 |
| **Block 16** | 5 Residential Lots | Lots 1 – 5 |
| **KABUUAN** | **307 Residential Lots + 1 Amenities Block** | **15 Residential Blocks** |

---

### MODULE 1: Resident & Account Governance Module
*Pamamahala sa pagkakakilanlan ng user, pag-verify ng ari-arian, seguridad ng account, at opisyal na sensus ng komunidad.*

#### 1.1 Account Lifecycle, Verification & Security
- **Master Block & Lot Dependent Sign-Up:** Pagpaparehistro ng bagong residente gamit ang dependent Block (1–16, kung saan naka-disable ang Block 5 Amenities) at Lot dropdowns na may real-time availability check (`GET /api/check-block-lot`).
- **Proof of Residency & Ownership Classification:** Pagpili ng Residency Type (*Homeowner*, *Tenant*, *Family Member*, o *Caretaker*) at pag-upload ng **Proof of Residency** (ID, Lease Contract, o SOA image/PDF) sa `signed_accounts` na maaaring i-preview o i-download ng Admin/Staff sa `ViewSignedAccountModal.jsx`.
- **Interactive Registration Cards & Status Filter Pills (`AccountsCards.jsx`):**
  - May one-click status filter pills (`All`, `Pending`, `Approved`, `Rejected`) na may live counts sa `SignedAccountsCardGrid`.
  - Nagpapakita ng **Applied On** date, color-coded **Residency Badge**, at malinaw na pulang **Rejection Reason Callout Box** kapag na-reject ang aplikasyon.
- **Administrative Approval & Rejection Workflow:**
  - **Approval (`POST /api/signed-accounts/:id/approve`):** Awtomatikong gumagawa ng active `homeowners` record na may collision-safe username (hal. `juandelacruz_b1l12` kung may kapangalan), nagpapadala ng login credentials sa email via Nodemailer, at nagtatakda ng `must_change_password = TRUE`.
  - **Rejection with Reason (`POST /api/signed-accounts/:id/reject`):** Nagbibigay-daan sa Admin/Staff na maglagay ng opisyal na dahilan ng pag-reject (`rejection_reason`) na awtomatikong ipinapadala sa email ng nag-apply.
- **Dual Identifier Login (Username OR Email) & Status Feedback:**
  - Maaaring mag-login ang Admin, Staff, at Homeowner gamit ang kanilang **Username o Email Address** (`POST /api/login`).
  - Kapag sinubukang mag-login ng aplikanteng **Pending**, **Rejected** (kasama ang dahilan), o **Inactive** ang account, nagbibigay ang sistema ng eksaktong status feedback sa halip na generic error.
- **First-Login Mandatory Password Change:** Awtomatikong binubuksan ang Change Password modal sa unang pagpasok ng bagong homeowner sa `Profile.jsx` hanggang mapalitan ang pansamantalang password.
- **Brute-Force Lockout & RBAC Protection:** Awtomatikong 15-minutong lockout pagkatapos ng 5 maling login attempts (kasama ang `Failed Login` audit log) at mahigpit na `requireAdmin` / `requireAdminOrStaff` middleware guards sa lahat ng account management routes.

#### 1.2 Resident Registry, House Profile & Household Census
- **Subdivision Occupancy & Vulnerability KPI Banner:** Real-time summary strip sa Admin at Staff `Accounts.jsx` na nagpapakita ng:
  1. **Subdivision Lot Occupancy:** `X / 307 Lots` (`% Occupied`)
  2. **Registered Population:** Kabuuang bilang ng mga nakatira sa lahat ng active households
  3. **Senior Citizens (60+):** Kabuuang bilang ng seniors para sa priority assistance
  4. **PWD Occupants:** Kabuuang bilang ng Persons with Disability para sa emergency evacuation registry
- **Vulnerability, Priority & Residency Filters:** Mabilisang pag-filter ng resident directory ayon sa **Ownership Type** (*Homeowner*, *Tenant*, *Family Member*, *Caretaker*) at **Census & Priority** (*With Senior Citizens 60+*, *With PWD Occupants*, *Missing Emergency Contact*, *Active Residents Only*, *Moved Out / Inactive*).
- **Minimalist Census & Emergency Status Pills on Homeowner Cards (`AccountsCards.jsx`):** Bawat Homeowner Card ay may malinis na pills para sa bilang ng occupants (`X Occupants`), priority badges (`X Senior`, `X PWD`), at indicator kung may naka-record na emergency contact (`Emergency Contact` vs `No Emergency Info`), kasama ang totoong profile photo avatar at color-coded ownership pill.
- **Compact Resident Details Modal & Admin/Staff Direct Governance (`ViewHomeownersDetailsModal.jsx`):**
  - **Compact 800px Layout:** May slim segmented tab bar (`Overview & Census`, `Bills & Ledger`, `Violations`), 3-column census strip, 2-column key-value property & emergency cards, `Prev / Next` resident navigation sa header, at filter pills sa loob ng Bills at Violations tabs.
  - **Admin/Staff Direct Edit of House & Census (`PUT /api/profile/house/:id`):** Maaaring i-update nang direkta ng Admin o Staff ang Ownership Type, Emergency Contact, at Household Census counts (`Total Occupants`, `Senior Citizens`, `PWD Occupants`) ng residente.
  - **Move-Out / Account Status Toggle (`PUT /api/homeowners/:id/status`):** Maaaring markahan bilang **Moved Out / Inactive** o **Reactivate Account** (may confirmation dialog, unpaid bills warning, at active lot occupancy check bago i-reactivate).
- **Locked Property Assignment:** Tanging Admin at Staff lamang ang maaaring magbago ng nakatalagang Block at Lot ng isang homeowner (`profiles.js`), upang maiwasan ang hindi awtorisadong paglipat ng unit.
- **Preserved Household Census & Named Members:** Sine-save ang `total_members`, `senior_count`, at `pwd_count` nang direkta sa `homeowners` table nang hindi binubura ang mga pinangalanang miyembro sa `household_members`.
- **Financial & Violation Clearance Guard on Deletion:** Bago payagang mabura ang isang homeowner account (`DELETE /api/homeowners/:id`), awtomatikong chine-check ng sistema kung may natitirang **unpaid/overdue bills** o **unresolved violations** ang nasabing lote.

---

### MODULE 2: Financial & Billing Management Module
*Ang sentro ng pananalapi ng subdivision mula sa paglikha ng singilin, pagbabayad online o cash, hanggang sa reconciliation ng resibo.*

#### 2.1 Automated Billing Engine & Statement of Account (SOA)
- **Triple-Sweep Month-End Generation:** Araw-araw na cron job (11:59 PM) na awtomatikong gumagawa ng ₱1,000.00 standard monthly dues para sa papasok na buwan na may takdang due date tuwing ika-25.
- **Overdue Penalty Auto-Calculation:** Awtomatikong pagpataw ng ₱100.00 fixed late penalty kapag lumampas sa due date nang hindi pa bayad (`grandTotal = amount + penalty_amount`).
- **Staggered Multi-Stage Reminders:** Awtomatikong pagpapadala ng in-app at push notices 15, 7, 3, at 0 araw bago sumapit ang due date.

#### 2.2 Payment Gateway Integration & Multi-Channel Settlement
- **PayMongo Online Payment Gateway:** Seamless online checkout para sa GCash, Maya, QRPh, at credit/debit cards gamit ang Checkout API (`POST /api/payments/multi`).
- **Server-Side Security Validation:** Pagtiyak na ang babayarang halaga ay kinukwenta mula sa database at hindi maaaring manipulahin sa frontend.
- **Real-Time Webhook Reconciliation:** Server-to-server webhook ingestion (`checkout_session.payment.paid`) na awtomatikong nagmamarka sa bill bilang `paid` kahit isara ng residente ang kanyang browser pagkatapos magbayad.
- **Advance Credit Wallet Subsystem:** Pasilidad kung saan maaaring mag-top up ng cash advance ang residente na awtomatikong ibinabawas sa kanyang susunod na buwanang dues.
- **Over-The-Counter (OTC) Cash Recording:** Module para sa Staff upang tanggapin at itala ang pisikal na cash kasama ang cash tendered at sukli.

---

### MODULE 3: Community Regulations & Violation Governance Module
*Nangangasiwa sa kaayusan, alituntunin, legal na pagdinig, at pagpapatupad ng disiplina sa loob ng komunidad.*

#### 3.1 Incident Reporting & Privacy-Shield Architecture
- **Community-Driven Reporting:** Pagpasa ng reklamo o paglabag ng mga residente na may kasamang petsa ng insidente, paglalarawan, at photo proof (`violation_reports`).
- **Anti-Abuse Restrictions:** Awtomatikong pagharang kung susubukang i-report ng residente ang kanyang sariling Block at Lot (Self-Reporting Restriction).
- **Reporter Privacy Shield:** Pananatiling lihim ng pagkakakilanlan ng nag-report upang maiwasan ang alitan ng magkakapitbahay.

#### 3.2 Dynamic Penalty Matrix & Formal Hearing Summons
- **Tiered Escalation Matrix:**
  - *Minor Offenses (Noise after hours, Pet violations, Illegal parking, Trash disposal):*
    - 1st Offense: **₱0.00** (Official Warning Notice)
    - 2nd Offense: **₱500.00** Fine
    - 3rd+ Offense: **₱1,000.00** Fine + Awtomatikong **Hearing Summon** sa HOA Board
  - *Major Offenses (Property damage, Unauthorized construction, Harassment/Fight):*
    - 1st+ Offense: Agarang **₱5,000.00** Fine + Awtomatikong **Major Offense Summon**
- **30-Day Delinquency Escalation:** Araw-araw na midnight scan na awtomatikong naglalabas ng `FINAL_SUMMON` at warning email kapag ang citation ay hindi binayaran sa loob ng 30 araw.

#### 3.3 Due Process, Appeals & Sanction Restrictions
- **3-Day Right of Appeal Window:** Karapatan ng residente na maghain ng opisyal na apela sa loob ng 3 araw bago maging pinal ang multa.
- **Alternative Dispute Resolution:** Pagpapalit ng multa sa oras ng Community Service o paghahain ng Promissory Note upang pansamantalang ma-extend ang deadline.
- **Sanction Lock Enforcement (`checkSanctions`):** Awtomatikong pag-lock sa pag-book ng clubhouse/amenities at pag-issue ng vehicle sticker kung may aktibong summon o overdue ticket ang residente.

---

### MODULE 4: Emergency Response, Analytics & Security Audit Module
*Tumatayong monitoring, operasyon, kaligtasan, at transparency hub ng buong administrasyon.*

#### 4.1 Real-Time Emergency SOS & Security Dispatch
- **One-Tap Emergency Alert:** Mabilisang pag-trigger ng residente ng emergency alert (Medical, Sunog, Krimen/Seguridad) kasama ang kanyang lokasyon at priority level (`low`, `medium`, `high`, `critical`).
- **Instant Socket.IO Broadcast:** Agarang tunog at visual banner sa mga dashboard ng naka-duty na Admin at Staff.
- **Incident Lifecycle Handling:** Malinaw na workflow mula `pending` ➔ `acknowledged` (may pangalan ng staff at timestamp) ➔ `resolved`.

#### 4.2 Executive Analytics & Business Intelligence
- **Interactive KPI Cards:** Real-time visibility sa kabuuang nakolektang pondo, porsyento ng collection efficiency, kabuuang delinquency, at bukas na emergency alerts.
- **Visual Statistical Charts:** Recharts graphing para sa *Top Violations by Type*, *Hotspot Blocks*, at *Payment Status Distribution* para sa paggawa ng polisiya ng Board of Directors.

#### 4.3 Dual-Layer Immutable Audit Trail & Transparency
- **General Audit Trail (`audit_logs`):** Non-blocking logging ng lahat ng karaniwang transaksyon (logins, failed login attempts, logouts, approvals, rejections, homeowner creation/deletion, profile edits, at IP addresses).
- **Governance Audit Trail (`system_audit_logs`):** Masusing pagtatala na may `JSONB` data structure ng mga maselang desisyon (pag-apruba ng violations, desisyon sa appeal, OTC adjustments, at fine modifications) para sa accounting at legal auditing.
