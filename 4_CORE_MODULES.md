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
    M1 --- M1B["Proof-Backed Verification Cards, Status Pills & Master Block/Lot Validator"]
    M1 --- M1C["Resident Directory, Priority Filters, Direct Census Edit & Move-Out Toggle"]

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
- **Batch & Individual Billing Engine (`CreateBillModal.jsx` & `bills.js`):**
  - **Batch Monthly Dues Generation (`POST /api/bills/generate-dues`):** Pwedeng mag-generate para sa **All Residential Blocks** o partikular na **Target Block (1–16)** na may live preview ng *New Bills to Issue*, *Already Billed (Skip)*, at *Auto-Settle (Credit)*.
  - **Individual Assessment (`POST /api/bills`):** Direktang paggawa ng single bill (`Monthly Dues`, `Association Fee`, `Security Fee`, `Maintenance Fee`) para sa partikular na Block at Lot na may duplicate check (`GET /api/bills/check-duplicate`).
- **Auto-Offset ng Advance Credit Wallet sa Batch Generation:** Habang nagba-batch generate ng Monthly Dues, kung ang active homeowner ay may sapat na `credit_balance >= dueAmount`, awtomatikong ibinabawas ang halaga sa kanyang **Advance Credit Wallet**, minamarkahan agad ang bill bilang `paid` (`payment_method = 'Advance Credit'`), gumagawa ng ledger record sa `payments`, at nagpapadala ng real-time notification.
- **Database-Wide Financial KPI Strip & Master Block/Lot Filtering (`BillingPage.jsx`):**
  - Real-time 4-card financial summary strip na kinukwenta mula sa buong filtered dataset sa backend (`GET /api/bills`): **Total Collected**, **Outstanding Collectible**, **Overdue Accounts (incl. penalties)**, at **Collection Efficiency %**.
  - Dynamic Block (1–16) at Lot (hanggang Lot 59 sa Block 14) filters mula sa `subdivisionLots.js`, Unified Status filter (`All Statements`, `Unpaid`, `Overdue`, `Paid`), at **Export CSV** report generator.
- **Overdue Penalty Auto-Calculation & Admin Waive Penalty:**
  - Awtomatikong pagpataw ng late penalty kapag lumampas sa due date (`POST /api/bills/run-overdue`, `grandTotal = amount + penalty_amount`) na malinaw na naka-display sa `OperationsCards.jsx` (`BillsCardGrid`) at `BillingTable.jsx`.
  - **Admin Waive Penalty (`POST /api/bills/:id/waive-penalty`):** May kakayahan ang Admin na i-waive ang late penalty sa `PayBillModal.jsx` na may kalakip na immutable record sa `audit_logs`.
- **Printable Statement of Account (SOA) & Broadcast Reminders:**
  - Malinis at printable na **Statement of Account (SOA)** o **Official Payment Receipt** sa `ViewBillsModal.jsx` na may kumpletong breakdown ng Base Assessment, Late Penalty, at Grand Total Due.
  - Staggered reminders at one-click **Notify All Unpaid** broadcast (`POST /api/bills/notify-all-unpaid`).

#### 2.2 Payment Gateway Integration & Multi-Channel Settlement
- **PayMongo Single & Multi-Bill Batch Checkout (`Bills.jsx` & `payments.js`):**
  - Maaaring bayaran ng homeowner ang paisa-isang bill o gamitin ang **"Pay All Unpaid"** button upang bayaran nang minsanan ang lahat ng unpaid/overdue statements sa iisang PayMongo Checkout session (`POST /api/payments/multi` via GCash, Maya, QRPh, o Card).
- **Server-Side Security & Real-Time Webhook Reconciliation:**
  - Server-side validation ng halaga at awtomatikong reconciliation via PayMongo webhook (`checkout_session.payment.paid`) kahit isara ng residente ang browser pagkatapos magbayad.
- **Advance Credit Wallet Subsystem (Admin & Homeowner Self-Service):**
  - Maaaring mag-top up ng cash advance ang residente sa HOA office (`AdvancePaymentModal.jsx`, `POST /api/bills/advance-credit`).
  - Maaaring gamitin ng Admin/Staff (`PayBillModal.jsx`) o ng mismong Homeowner (`Bills.jsx`) ang **"Use Advance Credit Wallet"** button (`POST /api/bills/:id/pay-advance`) upang agad ma-settle ang bill.
- **Over-The-Counter (OTC) Cash Calculator & Sukli Recording (`PayBillModal.jsx`):**
  - May **Cash Received (₱)** input, automatic **Change Due (Sukli)** calculator, quick cash amount pills (`Exact`, `₱1,000`, `₱1,500`, `₱2,000`), at physical cash verification checkbox na nagre-record ng `cash_tendered` at `change_amount` sa `payments` table.
- **Role-Aware Official Receipt & Scoped Transaction History (`ViewPaymentModal.jsx` & `PaymentTransaction.jsx`):**
  - Naka-lock sa `p.homeowner_id = authUser.id` ang query ng homeowner (`GET /api/payments`) para sa data privacy, may filter para sa `PayMongo / GCash / QR`, `Cash`, at `Advance Credit`, at ipinapakita ang buong **Total Amount Paid (Gross)** sa resibo ng Homeowner habang nakalaan sa Admin/Staff view ang PayMongo gateway fee at Net Deposited breakdown.

---

### MODULE 3: Community Regulations & Violation Governance Module
*Nangangasiwa sa kaayusan, alituntunin, legal na pagdinig, at pagpapatupad ng disiplina sa loob ng komunidad.*

#### 3.1 Incident Reporting & Privacy-Shield Architecture
- **Community-Driven Reporting (`CreateReportViolationModal.jsx` & `violationsGovernance.js`):**
  - Pagpasa ng reklamo o paglabag ng mga residente na may kasamang petsa ng insidente, paglalarawan, at obligadong photo proof (`image` under 5MB).
  - Naka-integrate sa master Calamba Sentrina registry (`RESIDENTIAL_BLOCKS` Blocks 1–16, Block 5 = Amenities Area) na may dynamic Lot selector (`getLotsForBlock`).
- **Anti-Abuse & Conflict Prevention (Self-Reporting Restriction):**
  - Mahigpit na pinipigilan ng client-side at server-side validation (`POST /api/violations/report`) ang homeowner na i-report ang kanyang sariling Block at Lot upang maiwasan ang maling data at false claims.
- **Reporter Privacy Shield:**
  - Pananatiling lihim ng pagkakakilanlan ng nag-report sa publiko at sa inirereklamong residente (`violation_reports.reporter_id` ay nakatago at accessible lamang sa Board of Directors / Security Patrol).

#### 3.2 Dynamic Penalty Matrix & Formal Hearing Summons
- **Tiered Escalation Matrix (`violations.js` & `violationsGovernance.js`):**
  - Parehong sinusunod sa direct admin creation (`POST /api/violations`) at sa patrol review approval (`POST /api/violations/reports/:id/approve`):
    - *Minor Offenses (Noise after hours, Pet violations, Illegal parking, Trash disposal):*
      - 1st Offense: **₱0.00** (Official Warning Notice)
      - 2nd Offense: **₱500.00** Fine
      - 3rd+ Offense: **₱1,000.00** Fine + Awtomatikong **Hearing Summon** sa HOA Board (7-day schedule sa Administration Office)
    - *Major Offenses (Property damage, Unauthorized construction, Harassment/Fight):*
      - 1st+ Offense: Agarang **₱5,000.00** Fine + Awtomatikong **Major Offense Summon** (`SUMMON-MJR`)
- **30-Day Delinquency Escalation & Summon Integration:**
  - Araw-araw na midnight scan na awtomatikong naglalabas ng `FINAL_SUMMON` at warning notification kapag ang citation ay hindi binayaran sa loob ng 30 araw. Kapag na-settle ang ticket over-the-counter, awtomatikong minamarkahan bilang `RESOLVED` ang mga nakakabit na summon notices.

#### 3.3 Due Process, Appeals & Sanction Restrictions
- **3-Day Right of Appeal Window (`AppealModal.jsx` & `Violations.jsx`):**
  - May 3-araw na buffer ang residente mula sa petsa ng citation upang maghain ng formal appeal (`POST /api/violations/:id/appeal`).
  - Malinaw na ipinapakita sa homeowner card ang appeal countdown badge at kung kailan magsasara ang window. Kapag lumampas sa deadline, naka-disable ang "File Appeal" button upang igalang ang administrative deadline.
- **Admin/Staff In-Modal Due Process Hearing (`ViewViolationsModal.jsx`):**
  - **Review Resident Appeal:** Ipinapakita ang dahilan ng residente at may two-way actions: **Grant Appeal (Waive Fine to ₱0)** o **Deny Appeal** na may required justification notes (`POST /api/violations/:id/review-appeal`).
  - **Over-The-Counter (OTC) Cash Settlement:** May real-time sukli / change calculator para sa physical payment ng multa sa HOA office (`POST /api/violations/:id/pay-otc`).
  - **Alternative Dispute Resolution (Community Service & Promissory Note):**
    - **Convert to Community Service (`POST /api/violations/:id/convert-community-service`):** Pagpapalit ng multa sa rendering ng service hours (e.g. 8 hours clubhouse / garden cleanup).
    - **Promissory Note Extension (`POST /api/violations/:id/promissory-note`):** Pagpapalawig ng due date batay sa kasunduan ng board.
- **Sanction Lock Enforcement (`checkSanctions`):**
  - Awtomatikong pinipigilan ang pag-book ng clubhouse / amenities at pag-issue ng vehicle sticker kung may aktibong summon o overdue violation ticket ang nasabing unit.

#### 3.4 Executive Violation Analytics & Master Filtering (`Violation.jsx`)
- **4-Card Executive KPI Strip:** Real-time visibility sa:
  - **Pending Citizen Reports:** Bilang ng mga bagong submitted report na naghihintay ng patrol verification.
  - **Active Appeals & Summons:** Bilang ng mga tiket na kasalukuyang nasa 3-day board hearing o mediation.
  - **Citations & Warnings:** Aktibong bilang ng unpaid citations kasama ang warning counts.
  - **Fines Collected:** Kabuuang halaga (₱) ng mga nabayarang citation at OTC settlements.
- **Calamba Sentrina Master Block & Lot Filtering:**
  - Status filter dropdown (`All Statuses`, `Pending Citizen Reports`, `Under Appeal / Summons`, `Warnings Only`, `Unpaid Citations`, `Paid / Resolved`).
  - Block (1–16) at dynamic Lot selector na sumusunod sa subdivision registry, kasama ang Month/Year at search keyword filter.

---

### MODULE 4: Emergency Response, Analytics & Security Audit Module
*Tumatayong monitoring, operasyon, kaligtasan, at transparency hub ng buong administrasyon.*

#### 4.1 Real-Time Emergency SOS & Security Dispatch (`Homeowner/Emergency.jsx`, `Staff/Emergency.jsx` & `emergencies.js`)
- **One-Tap Quick SOS & Incident Presets:**
  - May 4 instant one-click presets para sa mga kritikal na sitwasyon: **Medical Emergency**, **Fire Alert**, **Security / Intruder**, at **Utility / Road Hazard**.
  - Awtomatikong nagse-set ng angkop na priority (`critical` o `high`) at incident classification upang makapagsumite agad ang residente nang walang pagkaantala habang may krisis.
- **Auto-Pinning ng Residente sa Emergency Incident:**
  - Awtomatikong naka-pin at naka-default ang rehistradong Block at Lot (`Block ${user.block} Lot ${user.lotNumber}`) ng tumatawag na homeowner sa `location` field upang maalis ang peligro ng maling responde ng security patrol o ambulansya.
- **Instant Socket.IO Siren & Live Broadcast:**
  - Real-time broadcast sa lahat ng naka-duty na Admin at Security Staff dashboards kasabay ng visual alert notification at audio siren banner.
- **Mean Time to Acknowledge (MTTA) & Resolve (MTTR) Lifecycle:**
  - May tumpak na timestamp tracking mula `alerted_at` (oras ng pagpindot ng SOS) patungong `acknowledged_at` (oras ng pagtanggap ng guard) at `resolved_at` (oras ng pagtapos ng operasyon kasama ang responding officer notes).

#### 4.2 Staff/Admin Operational Dispatch & Incident Slip (`Staff/Emergency.jsx` & `ViewEmergencyModal.jsx`)
- **4-Card Operational Emergency KPI Strip:**
  - **Active Critical Alerts** (Red): Mga kritikal na sitwasyon na nangangailangan ng agarang security deployment.
  - **Pending Response** (Amber): Mga papasok na tawag na naghihintay ng acknowledgement mula sa roving patrol.
  - **Under Response** (Blue): Mga insidenteng kasalukuyang nirerespondehan sa site ng mga naka-deploy na guwardiya.
  - **Incidents Resolved** (Green): Kabuuang bilang ng mga matagumpay na na-clear at na-verify na insidente.
- **Master Block & Lot Operational Filter:**
  - May drop-down filter para sa **Priority**, **Status**, **Block (1–16)**, at dynamic **Lot** mula sa `subdivisionLots.js` para sa maagap na pag-isolate ng mga insidente sa partikular na street o cluster.
- **Official Incident Dispatch Slip (`ViewEmergencyModal.jsx`):**
  - May **"Print Dispatch Slip"** action na naglilikha ng malinis at opisyal na report na naglalaman ng Incident Reference # (`EMG-XX`), exact Block & Lot, contact number, responding staff, dispatch timeline, at situational narrative para sa turnover sa PNP, BFP, o Barangay Peacekeeping Action Team (BPAT).

#### 4.3 Executive Analytics & Business Intelligence (`Dashboard.jsx` & `DashboardCharts.jsx`)
- **Interactive Financial & Operational KPI Cards:**
  - Real-time visibility sa kabuuang nakolektang pondo, collection efficiency rate, kabuuang delinquency, at bukas na emergency alerts.
- **Visual Statistical Charts & Security Hotspots:**
  - Recharts visual graphing para sa:
    - *Revenue Collection vs. Billed Assessment Trends*
    - *Top Violation Types by Frequency*
    - *Hotspot Blocks by Resident Count & Infractions*
    - *Payment Method Distribution (PayMongo Online vs. OTC Cash vs. Advance Credit)*

#### 4.4 Dual-Layer Immutable Audit Trail & Transparency (`AuditLogs.jsx` & `audit.js`)
- **Dual-Tier Audit Categorization (`Audit Tier Filter`):**
  - **High-Risk Governance Actions:** Masusing pag-filter sa mga maselang desisyon ng pamunuan tulad ng *Violation Fine Waivers*, *Appeal Grant/Denial*, *Promissory Note Extensions*, *Community Service Conversions*, *Over-the-Counter Cash Fine Payments*, at *Account Status Overrides / Deactivations*.
  - **Routine Operational Events:** Araw-araw na regular na transaksyon tulad ng *Logins*, *Failed Login Attempts*, *Session Checks*, *Bill Creation*, at *Profile Updates*.
- **RFC-Compliant CSV Export with Tamper-Evident Logging:**
  - Pag-export ng buong audit dataset na may complete timestamp, user role, action verb, affected module, IP address, at narrative details para sa regular na accounting at legal review ng Board of Directors.
