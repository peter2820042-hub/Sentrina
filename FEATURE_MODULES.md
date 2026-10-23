# Sentrina Feature Modules

Tatlong pangunahing feature module ng Sentrina Homeowners Association Management System:

1. Account and Resident Management
2. Payments and Billing
3. Violation and Security

## Operational verification status

Sa disposable staging database, nasubukan ang migration set na umiiral sa naunang verification at na-smoke-test ang API role/ownership boundaries. Pumasa ang 7 local tests at production frontend build sa naunang run. Inalis na ang vehicle-management feature; hindi pa naia-apply ang bagong migration 048, na magtatanggal ng vehicle table at data sa susunod na migration run.

Hindi pa production-verified ang modules. Hindi pa nasubukan ang aktuwal na login/signup flows, real PayMongo test checkout/webhook, full billing settlement/reconciliation, o buong violation review/appeal workflow.

## 1. Account and Resident Management

### Layunin

Sentralisahin ang resident accounts at impormasyon ng bawat homeowner at household, pati ang account access ng admin at staff.

### Proseso ng module

#### A. Homeowner registration at account approval

1. **Pagsisimula ng registration:** pinupunan ng aplikante ang signup form gamit ang account credentials, pangalan, at impormasyon ng tirahan gaya ng block at lot.
2. **Pagpapadala ng request:** ipinapadala ng frontend ang registration sa backend. Iniimbak ang request bilang pending signup, hiwalay sa aktibong homeowner account.
3. **Pagsusuri:** binubuksan ng admin o staff ang signed-account queue at sinusuri ang detalye ng aplikante. Maaari ring gamitin ang block/lot checking upang maiwasan ang pagrehistro sa unit na hindi available.
4. **Pag-apruba o pagtanggi:** kapag inaprubahan, ginagawa o ina-activate ang homeowner account; kapag tinanggihan, itinatala ang rejection status at, kung mayroon, ang dahilan.
5. **Pag-login:** gumagamit ang homeowner ng credentials upang mag-login. Pagkatapos ng matagumpay na authentication, ibinabalik ng backend ang user identity/role at token; ipinapakita ng frontend ang homeowner portal batay sa role.

#### B. Account login at access sa portal

1. Ipinapadala ng user ang username/password sa login endpoint.
2. Sinusuri ng backend ang account at password hash; hindi dapat ituring na sapat na proteksyon ang pagtatago lamang ng page o button sa frontend.
3. Kapag matagumpay, iniimbak ng frontend ang kasalukuyang session data at JWT sa `sessionStorage`.
4. Niruruta ang admin, staff, at homeowner sa magkaibang portal at menu.
5. Sa API requests, bine-verify ng backend ang JWT at gumagamit ng role middleware para sa mga operasyon na nililimitahan sa admin, staff, o homeowner.
6. Kapag invalid o expired ang session, nagpapadala ang app ng unauthorized event, nililinis ang session, at ibinabalik ang user sa login.

#### C. Profile at household updates

1. Binubuksan ng homeowner ang profile at household page; iniloload ang sariling account at household data.
2. Ina-update ng user ang personal/contact fields o household-member records.
3. Ipinapadala ang pagbabago sa naaangkop na profile o household API endpoint at bine-validate bago i-save.
4. Kapag matagumpay, nire-refresh ang ipinakitang detalye; ginagamit ng staff/admin ang account-management screens para sa pinapahintulutang resident support at maintenance.
5. Ang account authentication, personal profile, at household-member data ay magkakaugnay ngunit magkakahiwalay na record types sa backend.

### Pangunahing features

- **Login at registration:** paglikha ng account request at pag-login sa portal.
- **Registration review:** pag-apruba o pagtanggi sa pending homeowner registrations.
- **Account administration:** pagtingin at pamamahala ng homeowner at staff accounts ayon sa role.
- **Resident directory:** paghahanap at pagtingin sa homeowner records at lokasyon ng unit (block/lot).
- **Profile management:** pag-update ng personal details, contact information, at profile photo.
- **Household records:** pagdaragdag/pag-update ng mga miyembro ng household at kaugnay na impormasyon.
- **Password support:** forgot-password at reset-password workflow.

### Mga gumagamit

- **Admin:** account oversight at pinakamalawak na account-management access.
- **Staff:** resident/account support at pagproseso ng registrations ayon sa pinapahintulutang workflow.
- **Homeowner:** pagtingin at pag-update ng sariling profile at household information.

### Pangunahing code references

- `src/auth/pages/` — login, signup, forgot password, reset password.
- `src/admin/pages/Accounts.jsx` — admin account-management screen.
- `src/staff/pages/Accounts.jsx` — staff account-management screen.
- `src/homeowner/pages/Profile.jsx` — homeowner profile.
- `server/routes/auth.js` — login, registration, at account endpoints.
- `server/routes/homeowners.js` — homeowner/resident records.
- `server/routes/profiles.js` — profile update endpoints.
- `server/routes/household.js` — household member endpoints.
- `server/migrations/048_remove_vehicle_feature.sql` — permanenteng nag-aalis ng vehicle table at feature data.

## 2. Payments and Billing

### Layunin

Pamahalaan ang association bills at dues, itala ang pagbabayad, at bigyan ang homeowners ng paraan para makita ang kanilang bills at payment receipts.

### Proseso ng module

#### A. Paglikha at pag-isyu ng bills

1. **Pagtukoy sa bill:** admin/staff pumipili ng bill type, homeowner o saklaw ng block, billing period, halaga, at due date.
2. **Paglikha:** ipinapadala ang bill details sa backend; sine-save ang record na may reference, homeowner association, amount, status, at dates.
3. **Pagbuo ng recurring dues:** maaaring mag-generate ng dues para sa itinakdang billing period/block. Sinusuri ng backend ang duplicate/generation keys upang hindi basta makalikha ng kaparehong bill.
4. **Pagpapakita sa homeowner:** kinukuha ng homeowner bills page ang bills na kaugnay ng resident account at ipinapakita ang due date, status, amount, at penalty/credit information kung mayroon.
5. **Pag-update ng status:** ang pagbabayad o overdue automation ay nagbabago sa status at kaugnay na payment fields; maaaring mag-refresh ang mga bukas na dashboard/page sa update event.

#### B. Cash / over-the-counter payment

1. Tinitingnan ng admin/staff ang bill at kinukumpirma ang resident at halagang dapat bayaran.
2. Itinatala ang cash tendered at change amount kung naaangkop.
3. Ipinapadala ang confirmation sa bill/payment API; sinusuri ng backend ang bill at nagtatala ng paid status at payment details.
4. Ipinapakita ng UI ang confirmation at ina-update ang bill/payment list at mga summary.

#### C. Homeowner online payment gamit ang PayMongo

1. Pinipili ng homeowner ang bill o mga babayarang item at sinisimulan ang online payment.
2. Gumagawa ang backend ng PayMongo checkout flow at nag-uugnay ng checkout/session reference sa internal payment record.
3. Nagbabayad ang homeowner sa payment provider at ibinabalik siya sa site.
4. Tumatanggap ang backend ng provider callback/webhook at saka lamang minamarkahang verified/paid ang payment kapag nakumpirma ito. Ang pagbalik lamang ng browser sa success URL ay hindi dapat ituring na sapat na patunay ng bayad.
5. Itinatala ang provider references, payment method, amount, fees/net amount kung naaangkop, at payment status.
6. Iniuugnay ng `payment_items` ang payment sa bill o violation items na binayaran; ipinapakita ang completed record at receipt sa payment history.

#### D. Advance credit

1. Admin/staff nagbubukas ng advance-payment modal at pumipili ng resident.
2. Inilalagay ang halagang natanggap at kinukumpirma na aktuwal na natanggap ang cash.
3. Ipinapadala ng frontend ang resident ID at amount sa advance-credit endpoint.
4. Kapag matagumpay, ina-update ng backend ang resident credit balance at pinapa-refresh ang resident/billing/payment views.
5. Maaaring gamitin ang available credit sa pag-settle ng bill; dapat tiyakin ng backend na sapat ang credit at tama ang bill amount bago mag-apply nito.

#### E. Overdue, search, at reconciliation

1. Awtomatikong sinusuri ng server ang bills na lumampas na sa due date at ina-update ang kanilang status ayon sa overdue rules.
2. Ang admin/staff payment page ay nagbibigay ng filters para sa method, status, block/lot, petsa/buwan, at search text.
3. Ipinapakita ng payment summary ang collection totals, cash/OTC totals, online/GCash totals, at kabuuang bilang ng records batay sa data na kinukuha ng page.
4. Maaaring i-export ng staff/admin ang kasalukuyang loaded payment records bilang CSV para sa pagsusuri o reconciliation.
5. Dapat ihambing ang financial totals sa authoritative backend/database report; kung page-limited ang API response, maaaring hindi katumbas ng all-time total ang sum ng kasalukuyang loaded page.

### Pangunahing features

- **Bill management:** paggawa, pagtingin, pag-update, at pamamahala ng resident bills.
- **Dues generation:** pag-generate ng recurring community dues.
- **Payment tracking:** pagtatala ng payment amount, method, status, petsa, at kaugnay na bill.
- **Cash/OTC payments:** pagproseso at pagtatala ng over-the-counter cash payment.
- **Online payments:** PayMongo checkout at payment verification workflow.
- **Advance credit:** pagdaragdag ng advance payment credit at paggamit nito sa pag-settle ng bill.
- **Overdue handling:** pagmamarka at pagsubaybay sa overdue bills at kaugnay na penalties.
- **Receipts at history:** pagtingin ng payment receipts at nakumpletong transactions.
- **Payment summaries:** kabuuang collections, cash/OTC totals, online/GCash totals, at transaction count sa admin/staff payment screens.
- **Search, filters, pagination, at CSV export:** paghahanap at pag-export ng payment records para sa admin/staff.

### Mga gumagamit

- **Admin at staff:** namamahala ng bills, tumatanggap/nagtatala ng cash payments, nagve-verify ng payments, at sumusubaybay sa collection summaries.
- **Homeowner:** tumitingin ng bills, nagbabayad sa available na paraan, at tumitingin ng payment history/receipt.

### Pangunahing code references

- `src/admin/pages/Billing.jsx` at `src/staff/pages/Billing.jsx` — staff/admin billing screens.
- `src/admin/pages/Payments.jsx` at `src/staff/pages/Payments.jsx` — staff/admin payment screens.
- `src/homeowner/pages/Bills.jsx` — homeowner bills at payment workflow.
- `src/homeowner/pages/PaymentTransaction.jsx` — homeowner receipts at payment history.
- `src/components/shared/BillingPage.jsx` — shared billing UI/workflow.
- `server/routes/bills.js` — bill, dues, advance credit, at overdue endpoints.
- `server/routes/payments.js` — payment records at PayMongo-related endpoints.
- `server/migrations/033_create_payment_items_table.sql` — payment-to-item relationship.

## 3. Violation and Security

### Layunin

Itala at pangasiwaan ang paglabag sa community rules, homeowner-submitted reports, review/appeal workflows, at kaugnay na security operations.

### Proseso ng module

#### A. Pagtatala at pagproseso ng violation

1. **Paglikha ng record:** admin/staff nagtatala ng violation type, paglalarawan, resident/homeowner, issue date, due date, penalty, at supporting details.
2. **Pag-save at pag-uugnay:** sine-save ng backend ang violation at iniuugnay ito sa homeowner account; nagkakaroon ito ng status at reference para masundan.
3. **Pagpapakita sa magkabilang portal:** nakikita ng admin/staff ang management list; nakikita naman ng homeowner ang violation na nauugnay sa sariling account.
4. **Pagsubaybay sa status:** sinusubaybayan ng system ang pending/unpaid/overdue at resolved/paid states ayon sa workflow. Ang status change ay maaaring mag-trigger ng update sa dashboard at notice.

#### B. Homeowner-submitted violation report

1. Pinupunan ng homeowner ang report form gamit ang uri/paglalarawan ng insidente, petsa, at supporting image kung pinapahintulutan.
2. Ipinapadala ang report sa report endpoint kasama ang identity ng authenticated homeowner.
3. Sine-save ang report bilang pending at iniuugnay sa homeowner, block/lot, at resident information.
4. Sinusuri ng admin/staff ang report sa violation-reports screen at nagdaragdag ng review notes.
5. Inaaprubahan o tinatanggihan ng authorized reviewer ang report; itinatala ng system ang reviewer, oras ng review, at resulta.
6. Ipinapakita sa homeowner ang na-update na report status at kaugnay na review result.

#### C. Appeal at resolution

1. Kung pinapayagan ng estado ng violation, nagsusumite ang homeowner ng appeal para sa sariling violation.
2. Sinusuri ng admin/staff ang appeal at nagtatala ng desisyon/notes.
3. Kung mananatili ang penalty, maaari itong bayaran sa OTC o i-process sa iba pang supported resolution path gaya ng community service o promissory note.
4. Itinatala ng backend ang settlement/resolution data at ina-update ang status para hindi magmukhang bukas pa ang violation kapag kumpleto na.
5. Dapat panatilihin ang audit trail ng report, review, appeal, at settlement upang malinaw kung sino ang gumawa ng bawat desisyon.

#### D. Security contact information

1. Itinatala o ina-update ng homeowner ang emergency-contact details sa profile.
2. Ipinapakita ng contact/support page ang security dispatch contact information para sa pakikipag-ugnayan sa guardhouse.
3. Ang contact fields at contact page ay impormasyong pang-ugnayan lamang; hindi sila lumilikha ng in-app emergency alert o dispatch ticket.

### Pangunahing features

- **Violation records:** pagtatala at pamamahala ng mga community violations.
- **Violation reports:** pagsusumite ng report ng homeowner at pag-review nito ng admin/staff.
- **Review decisions:** pag-apruba o pagtanggi sa report at pagtatala ng review notes.
- **Appeals:** pagsusumite at pag-review ng appeal para sa violation.
- **Penalty tracking:** pagtatakda/pagsubaybay sa penalty at due status.
- **Settlement workflows:** pagtatala ng OTC settlement at iba pang pinapahintulutang resolution gaya ng community service o promissory note.
- **Summons at analytics:** pag-access sa summons records at violation-related analytics kung pinapahintulutan ng role.
- **Security contact information:** may emergency-contact details sa homeowner profiles at contact/support page information para sa security dispatch.

### Mga gumagamit

- **Homeowner:** tumitingin sa violations at nagsusumite ng report o appeal.
- **Admin at staff:** nagtatala/nagre-review ng violations at reports, namamahala ng penalties, at nagpoproseso ng kaugnay na resolution workflows.

### Mahalagang saklaw

Ang **emergency-alert feature ay inalis na** at hindi bahagi ng kasalukuyang aktibong module. Ang emergency-contact fields sa homeowner profile at security contact information ay hiwalay na impormasyon; hindi sila katumbas ng emergency-alert reporting/dispatch feature.

### Pangunahing code references

- `src/admin/pages/Violations.jsx` at `src/staff/pages/Violations.jsx` — admin/staff violation screens.
- `src/homeowner/pages/Violations.jsx` — homeowner violations/report screen.
- `src/components/shared/Violation.jsx` — shared violation report/review interface.
- `server/routes/violations.js` — violation records at basic operations.
- `server/routes/violationsGovernance.js` — reporting, appeals, review, settlement, summons, at analytics workflows.
- `server/migrations/031_create_violation_reports_table.sql` — violation report schema.
- `server/migrations/044_violation_governance_expansion.sql` — governance-related schema expansion.

## Role summary

| Module | Homeowner | Staff | Admin |
|---|---|---|---|
| Account and Resident Management | Sariling profile at household | Resident/account support | Account oversight at administration |
| Payments and Billing | Sariling bills, payments, receipts | Bill/payment processing at verification | Full billing/payment oversight |
| Violation and Security | Sariling violations, reports, appeals | Review at violation operations | Full violation governance at oversight |
