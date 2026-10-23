# Sentrina Website — Buong Sistemang Pagsusuri

**Petsa ng pagsusuri:** 23 Oktubre 2026  
**Saklaw:** source code ng frontend, backend, database schema/migrations, at kasalukuyang project scripts.  
**Paalala:** Sinuri ang repository code at na-verify ang database migrations/API sa disposable local staging database. Hindi ito live penetration test o production deployment verification. Walang credential o secret value na inilagay sa dokumentong ito.

## 1. Buod

Ang Sentrina ay isang web application para sa pamamahala ng homeowners association. Pinagsasama nito ang resident accounts, household profiles, billing at payments, community violations at reports, notifications, dashboards, at administrative reports.

Ito ay full-stack application:

- **Frontend:** React 18 at Vite, na may role-based screens para sa admin, staff, at homeowner.
- **Backend:** Node.js at Express API, kasama ang Socket.IO para sa live update events.
- **Database:** PostgreSQL gamit ang `pg` connection pool at SQL migrations.
- **External service integrations:** PayMongo para sa online payments; email functionality sa pamamagitan ng Nodemailer.

May malinaw na workflow separation ayon sa role. Naayos na sa kasalukuyang working tree ang naunang JWT bypass ng dashboard endpoints at nilagyan ang mga dashboard data route ng admin/staff role checks. Inilapat at na-verify ang kasalukuyang migrations sa disposable staging database, at na-restart ang lokal na API para ma-load ang auth guards. Mayroon pa ring tracked na `.env` file sa Git repository, kahit nakalista ito sa `.gitignore`; tingnan ang [Mga panganib at rekomendasyon](#10-mga-panganib-at-rekomendasyon). Hindi pa nasubukan ang production database o aktuwal na PayMongo checkout.

## 2. Teknolohiya at pagpapatakbo

| Bahagi | Gamit |
|---|---|
| UI | React 18, React Router, Vite |
| Charts at animation | Recharts, Framer Motion |
| API | Express, Node.js |
| Database | PostgreSQL (`pg`) |
| Login/session | JWT (`jsonwebtoken`), bcrypt password hashing |
| Input validation | Zod |
| Real-time updates | Socket.IO |
| Payments | PayMongo |
| Email | Nodemailer |
| Scheduled work | `node-cron` at `setInterval` |

Mga script sa [package.json](package.json):

- `npm run dev` — Vite frontend development server.
- `npm run server` o `npm start` — Express backend.
- `npm run client` — isa pang alias para sa Vite.
- `npm run db:setup` — database setup script.
- `npm test` — nagpapatakbo ng Node.js built-in test runner (`node --test`); kasalukuyang suite ang sumusubok sa authorization helpers at vehicle input validation.

Ang [vite.config.js](vite.config.js) ay nagse-serve ng frontend sa port `5173` at nagpo-proxy ng `/api` at `/socket.io` sa backend port `3001`. Ipinapalagay ng [server/server.js](server/server.js) na may PostgreSQL configuration sa environment. Hindi isinama rito ang anumang configuration value.

## 3. Mga user role at screen

Ang [src/App.jsx](src/App.jsx) ang pumipili ng pangunahing interface batay sa kasalukuyang logged-in user. Ang admin, staff, at homeowner portals ay lazy-loaded para hindi kailangang i-load agad ang lahat ng role screens.

### Hindi naka-login na bisita

- Landing page: `/`
- Login: `/login`
- Signup: `/signup`
- Forgot password: `/forgot-password`
- Password reset: `/reset-password`
- Privacy policy: `/privacy`
- Terms of service: `/terms`
- Contact/support: `/contact`

Ang signup workflow ay gumagamit ng pending/signed-account record na maaaring suriin at aprubahan o tanggihan ng admin o staff.

### Admin

Mga pangunahing route sa [src/admin/Admin.jsx](src/admin/Admin.jsx):

- `/dashboard`
- `/accounts`
- `/billing`
- `/payments`
- `/violations`
- `/violation-reports`
- `/reports`
- `/audit-logs`
- `/profile`

May pinakamalawak na access sa account management, billing, payment verification, violation governance, reports, at audit logs.

### Staff

Mga pangunahing route sa [src/staff/Staff.jsx](src/staff/Staff.jsx):

- `/dashboard`
- `/accounts`
- `/billing`
- `/payments`
- `/violations`
- `/violation-reports`
- `/reports`
- `/profile`

May access ang staff sa mga operational workflow gaya ng resident account support, payment processing, billing, at violation/report handling. Hindi ipinapakita sa staff sidebar ang admin-only audit-log screen.

### Homeowner

Mga pangunahing route sa [src/homeowner/Homeowner.jsx](src/homeowner/Homeowner.jsx):

- `/dashboard`
- `/bills` at `/payment` — billing/payment entry
- `/payment-transaction`, `/payment-history`, `/history`, at `/paymenthistory` — payment history aliases
- `/violations`
- `/profile` at `/house`

Ang homeowner ay nakakakita ng sariling household/billing information at nagbabayad o nagrereport ayon sa available na workflow. Ang emergency page ay wala na sa aktibong feature set; lumang `/emergency` route sa mga role portal ay nire-redirect sa dashboard.

## 4. Pangunahing functionality

### Dashboard

Ang shared admin/staff dashboard ay binubuo sa [src/components/shared/Dashboard.jsx](src/components/shared/Dashboard.jsx). May homeowner-specific dashboard sa [src/homeowner/pages/Dashboard.jsx](src/homeowner/pages/Dashboard.jsx). Nagpapakita ang dashboards ng summaries, charts, at community/account activity.

### Accounts at registration

Ang account screens ay nagbibigay ng homeowner/staff account management at review ng mga bagong registration. Ang pending registrations ay nasa `signed_accounts` data model hanggang sa approval/rejection workflow.

### Household at profile

May homeowner household profile, household member records, at vehicle registration. Nakaayos ang API sa [server/routes/profiles.js](server/routes/profiles.js) at [server/routes/household.js](server/routes/household.js). Kabilang sa household member fields ang demographics at contact/relationship information; maaaring may sensitibong personal data ang mga record na ito.

### Billing at payments

- Gumagawa at namamahala ng bills ang admin/staff.
- May recurring dues generation, overdue marking, penalty handling, at advance-credit workflow.
- Naitatala ang cash/OTC payment at online payment records.
- PayMongo routes ang humahawak sa online checkout callbacks, webhook, payment verification, at reference IDs.
- Ang payment-item records ay nag-uugnay sa iisang payment sa mga bill o violation item na binayaran.
- May homeowner payment history at receipt view.
- May admin/staff payment summaries, filter, pagination, at CSV export; nagdagdag din kamakailan ng summary cards at action buttons sa staff payments screen.

Pangunahing files: [server/routes/bills.js](server/routes/bills.js), [server/routes/payments.js](server/routes/payments.js), [src/components/shared/BillingPage.jsx](src/components/shared/BillingPage.jsx), [src/admin/pages/Payments.jsx](src/admin/pages/Payments.jsx), [src/staff/pages/Payments.jsx](src/staff/pages/Payments.jsx), at [src/homeowner/pages/PaymentTransaction.jsx](src/homeowner/pages/PaymentTransaction.jsx).

### Violations at homeowner reports

- Admin/staff ang namamahala ng violation records at penalties.
- Maaaring magsumite ng violation report ang homeowner.
- May review/approval/rejection, appeal, OTC payment, community-service conversion, promissory-note, summons, at governance/analytics routes.
- May soft-delete fields para sa ilang bill at violation data; ibig sabihin, maaaring maitago muna ang record sa halip na pisikal na alisin.

Pangunahing files: [server/routes/violations.js](server/routes/violations.js), [server/routes/violationsGovernance.js](server/routes/violationsGovernance.js), at [src/components/shared/Violation.jsx](src/components/shared/Violation.jsx).

### Notifications at audit

May notification list, unread count, mark-as-read, delete, at admin/staff send-notice operations. May admin audit logs para sa pagsubaybay sa mga system activity. Ang Header ay tumatanggap ng Socket.IO events at nagpapasa ng `dashboard_update` browser event para mag-refresh ang ilang screens.

### Reports

Ang reports API ay may summary at per-domain data para sa bills, payments, residents, at violations. Ang reports UI ay available sa admin at staff.

### Emergency alerts

Wala nang aktibong emergency-alert UI/API route sa kasalukuyang source. May migration na nagtatanggal sa `public.emergency_alerts` table at sequence: [server/migrations/033_remove_emergency_alerts.sql](server/migrations/033_remove_emergency_alerts.sql). Ang aktuwal na database state ay hindi sinuri sa pagsusuring ito. Hiwalay dito, nananatili sa homeowner profile schema ang emergency-contact fields; hindi sila emergency-alert feature.

## 5. Backend API map

Ang pangunahing API mounting at middleware ay nasa [server/server.js](server/server.js). Karamihan ng API ay nasa ilalim ng `/api`.

| API group | Karaniwang gawain |
|---|---|
| `/api/login`, `/api/register`, `/api/logout` | Authentication at account registration |
| `/api/accounts`, `/api/signed-accounts` | Account at signup approval management |
| `/api/profile` | Personal at household profiles |
| `/api/homeowners` | Resident records |
| `/api/household-members` | Household member records |
| `/api/bills` | Bills, dues generation, advance credit, overdue, at reminders |
| `/api/payments` | Payment records, user history, verification, PayMongo webhook/callback |
| `/api/violations` | Violation records, reports, appeals, sanctions, summons, analytics |
| `/api/notifications` | Notifications at notices |
| `/api/dashboard` | Dashboard statistics at aggregated chart data |
| `/api/reports` | Financial/resident/violation reports |
| `/api/audit-logs` | Admin audit-log access |
| `/api/password-reset` | Forgot/reset password |

May Zod validation sa ilang request bodies. May JWT middleware sa API layer at role-specific middleware helpers gaya ng `requireAdmin`, `requireAdminOrStaff`, at `requireHomeowner` sa [server/middlewares/auth.js](server/middlewares/auth.js). Gayunman, kailangang tiyakin ang bawat route dahil hindi awtomatikong nangangahulugan ang frontend role-based screen na may backend role authorization ang katumbas na API.

## 6. Data model

Ang [server/database_complete_schema.sql](server/database_complete_schema.sql) ay naglilista ng mga pangunahing table. Kasama sa mga entity ang:

| Table | Layunin |
|---|---|
| `admins`, `staffs`, `homeowners` | Role-specific user/account records at password hashes |
| `signed_accounts` | Mga registration na pending o naghihintay ng review |
| `household_members` | Household roster ng homeowner |
| `bills` | Bill amount, due date, status, payment data, soft-delete metadata |
| `payments` | Payment amount/method/status, approval details, PayMongo references, fees |
| `payment_items` | Ugnayan ng payment sa binayarang bill o violation |
| `violations`, `violation_reports` | Issued violations at homeowner-submitted reports |
| `notifications` | User notification records at read status |
| `audit_logs` | Activity/audit entries |
| `password_reset_tokens` | Expiring password reset token records |
| `schema_migrations` | Applied migration filename at timestamp |

May foreign keys mula sa bill, payment, household, at violation records papunta sa homeowner; kasama sa ilang relation ang `ON DELETE CASCADE`. Inalis na ang vehicle-management feature at table sa migration 048. Ang migration folder ay may mahigit 40 SQL files, kabilang ang schema creation, normalization, indexes, governance changes, soft-delete support, at pagtanggal ng mga hindi na ginagamit na tables/columns.

Ang [server/config/migrate-runner.mjs](server/config/migrate-runner.mjs) ay nag-aayos ng migration files ayon sa filename, nagtatala ng mga nailapat na filename sa `schema_migrations`, at hindi inuulit ang naitalang migration. May magkakaparehong numeric prefix sa ilang filename; dahil buong filename ang ginagamit sa pag-sort at tracking, mahalagang panatilihing malinaw at natatangi ang migration filenames.

## 7. Background jobs at real-time

- Express server ay gumagamit ng Socket.IO. Mutation requests sa `/api` ay naglalabas ng `dashboard_update` event pagkatapos ng matagumpay na response.
- `billingReminderCron.js` at `violationOverdueCron.js` ang nag-iiskedyul ng reminder/overdue workflows.
- Sa startup ay may overdue check.
- May `setInterval` sa server na tumitingin kada 30 segundo sa pending-to-unpaid transitions.
- Gumagamit ang frontend ng browser `dashboard_update` event upang i-refresh ang ilang screens.

Ang eksaktong cron schedule at bawat job query ay dapat baguhin lamang kasabay ng pagsusuri sa epekto nito sa billing/violation statuses at notification behavior.

## 8. Local development at deployment model

1. I-install ang Node.js 18+ dependencies gamit ang npm.
2. Maghanda ng PostgreSQL database at kinakailangang environment configuration.
3. Patakbuhin ang `npm run db:setup` kung kailangan ang unang database setup.
4. Patakbuhin ang `npm run server` para sa API at `npm run dev` para sa Vite UI.
5. Sa development, inililipat ng Vite proxy ang `/api` at `/socket.io` requests sa backend.

Sa server startup, naghahanda ang app ng ilang table kung wala pa at nagpapatakbo ng SQL migration runner. Kapag nabigo ang migration, nire-rethrow na ito at hindi magpapatuloy ang server startup. Kailangan pa ring i-verify ang aktuwal na schema laban sa target database bago production rollout o destructive migration.

## 9. Kalidad at kasalukuyang limitasyon

- Ang [README.md](README.md) ay may template placeholder sa project description at hindi pa kumpletong setup/deployment guide.
- May automated test command na ang `npm test`; pitong local tests ang kasalukuyang pumapasa. Na-smoke-test din sa staging ang role/ownership API responses at vehicle CRUD, ngunit wala pang automated database-backed o end-to-end tests para sa buong module workflows.
- May production build command na maaaring patakbuhin bilang `npx vite build`; sa pinakahuling frontend validation sa session, pumasa ito ngunit nagbigay ng babala tungkol sa JavaScript chunk na lampas 500 KB.
- Naipatupad ang lahat ng 52 kasalukuyang migration files sa disposable local staging database; may isa pang legacy `schema_migrations` record na wala nang katumbas na file sa repository. Hindi ito katumbas ng production rollout verification. Hindi kasama sa pagsusuring ito ang browser-based end-to-end tests, load tests, o deployment pipeline verification.
- Maraming feature ang umaasa sa shared `dashboard_update` refresh event; ang pagbabago sa event dispatch/listener ay maaaring makaapekto sa ilang page nang sabay-sabay.

## 10. Mga panganib at rekomendasyon

### Naayos sa kasalukuyang working tree: protektahan ang dashboard API

Inalis na ang `/dashboard` sa global JWT middleware allowlist sa [server/server.js](server/server.js), at nilagyan na ng admin/staff guards ang dashboard data endpoints sa [server/routes/dashboard.js](server/routes/dashboard.js). Naayos din ang dashboard stats alias upang dumaan sa admin/staff authorization.

**Natitirang validation:** magdagdag ng automated route-level integration tests para sa unauthenticated, homeowner, staff, at admin access. Na-verify nang manu-mano ang mahahalagang role boundary responses sa disposable staging.

### Mataas na prayoridad: `.env` ay naka-track sa Git

Nakalista ang `.env` sa [`.gitignore`](.gitignore), ngunit ang file ay kasama pa rin sa Git index. Hindi inilalantad ng dokumentong ito ang laman nito.

**Rekomendasyon:** ituring ang anumang credential na nailagay o nailagay noon sa file bilang posibleng exposed; suriin ang repository history at access; i-rotate ang mga naaangkop na secrets; at alisin ang `.env` sa Git tracking habang iniiwan itong ignored sa local workspace. Gumamit ng secret manager o deployment environment variables sa production.

### Katamtamang prayoridad: palawakin ang testing at documentation

Generic pa ang project README. Magdagdag ng route/database integration tests para sa billing/payment calculations, PayMongo verification, migration behavior, at pangunahing homeowner workflows. I-update ang README ng aktuwal na purpose, setup, environment variable *names* (hindi values), database setup/migration process, at deployment instructions.

### Katamtamang prayoridad: migration review bago database rollout

Ang migration runner ay nagpapalitaw ng SQL files nang paisa-isa at nagtatala ng migration matapos mailapat ang statements. May magkakaparehong numeric prefixes at may destructive migrations sa kasaysayan ng schema. Hindi napatunayan sa pagsusuring ito kung nailapat na sa live DB ang lahat ng migration.

**Rekomendasyon:** mag-backup muna, suriin ang `schema_migrations`, ihambing sa kasalukuyang schema, subukan ang migration sa staging copy, at magtakda ng rollback/recovery procedure bago production deployment.

## 11. Mga pangunahing reference file

- Application routing/auth state: [src/App.jsx](src/App.jsx)
- Admin portal: [src/admin/Admin.jsx](src/admin/Admin.jsx)
- Staff portal: [src/staff/Staff.jsx](src/staff/Staff.jsx)
- Homeowner portal: [src/homeowner/Homeowner.jsx](src/homeowner/Homeowner.jsx)
- Backend bootstrap/middleware: [server/server.js](server/server.js)
- Authentication middleware: [server/middlewares/auth.js](server/middlewares/auth.js)
- Database pool: [server/config/db.js](server/config/db.js)
- Migration runner: [server/config/migrate-runner.mjs](server/config/migrate-runner.mjs)
- Database schema reference: [server/database_complete_schema.sql](server/database_complete_schema.sql)
- SQL migrations: [server/migrations/](server/migrations/)
- Development proxy/build configuration: [vite.config.js](vite.config.js)
