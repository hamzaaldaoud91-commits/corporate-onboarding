# Corporate Account Onboarding

A web application for Relationship Managers to open corporate accounts: a dashboard of applications and a six-step onboarding wizard, from the first contact and OTP checks to a submitted application with a reference number.

- **Frontend:** Angular 21 (standalone components, signals, zoneless), typed Reactive Forms with Zod schemas, Bootstrap 5, English and Arabic (RTL).
- **Backend:** ASP.NET Core 10 Web API with EF Core 10 on SQL Server. The external systems (SMS/email OTP, OCR, core-banking submission) are mocked inside the API.

The brief asked for React; the interviewer agreed to Angular. Its "mock backend" is a real API here, with the third-party services mocked, so the request and response contracts are the ones a production backend would have. [How the brief maps to the code](#how-the-brief-maps-to-the-code) shows where each item is.

## Run it

You need the **.NET 10 SDK**, **Node.js 20.19+ (or 22/24)** and **SQL Server**. LocalDB, which comes with Visual Studio, is the default.

```bash
# 1. The API: http://localhost:5210 (Swagger UI at /swagger)
cd backend
dotnet run --project CorporateOnboarding.Api

# 2. The web app: http://localhost:4300 (it proxies /api to the API)
cd frontend
npm install
npm start
```

On its first start the API creates the `CorporateOnboarding` database. It applies the EF Core migrations and loads the reference data and eight sample applications, so nothing has to be set up by hand.

**Not on Windows, or no LocalDB?** Point the API at any SQL Server, for example SQL Server in Docker:

```bash
docker run -e ACCEPT_EULA=Y -e MSSQL_SA_PASSWORD='Your_password123' -p 1433:1433 -d mcr.microsoft.com/mssql/server:2022-latest
export ConnectionStrings__DefaultConnection='Server=localhost,1433;Database=CorporateOnboarding;User Id=sa;Password=Your_password123;TrustServerCertificate=True'
dotnet run --project CorporateOnboarding.Api
```

## Try the scenarios

The API runs in Development, so the header has a **Demo tools** button. It shows the OTP code, has the forced-failure switch and the sample files, and resets the data. The sample files are also in `frontend/public/samples/`.

| Scenario | How |
|---|---|
| OTP | The code is always `123456`. It is valid for 60 s, a new one can be requested after 30 s, and 3 wrong entries lock it. The email code is offered only once the mobile is verified. |
| Wrong / expired / locked code | Enter any other code; wait 60 s; enter 3 wrong codes. |
| OCR | Upload `trade-licence.pdf`: the fields fill in and stay editable. `trade-licence-unreadable.pdf` fills nothing. |
| Expired licence | Upload `trade-licence-expired.pdf`, or set an expiry date in the past: Next is blocked. |
| Duplicate licence | `trade-licence-duplicate-submitted.pdf` (or number `CN-1000001`) shows a message and goes back to the dashboard. `trade-licence-duplicate-draft.pdf` (`CN-1000002`) offers to resume that draft. |
| Company category | The step 5 checklist follows the company type (Mainland / Free Zone / Foreign Branch). Changing the type later asks before removing documents that are not on the new list. |
| US stakeholder | Choose nationality *United States* (or country of incorporation for an entity): TIN/SSN and a US address become mandatory. |
| Ownership | The total is shown as you add stakeholders. Above 100% blocks the step. |
| Upload failure | Any file whose name contains `fail` (e.g. `upload-fail.pdf`) fails on purpose and can be retried. |
| Submission failure | Turn on *Make the next submission fail once* in Demo tools, submit, then **Retry**. The retry sends the same `Idempotency-Key`, so it can't submit twice. |
| Resume / refresh | The dashboard has drafts at steps 3, 4 and 5. **Resume**, or a page refresh, opens the last completed step. |
| Arabic | The language button in the header switches the whole app to Arabic and right-to-left. |

The mock OCR reads the same number every time from the same file. Uploading the same sample for a second application therefore finds the first one as a duplicate, which is the check working as intended. Use another file, or type another number before saving.

## Tests

```bash
cd backend && dotnet test                              # 45 xUnit tests: services, validators, the API end to end
cd frontend && npm test                                # 63 Vitest tests: schemas, hooks, form field, audit
cd frontend && npm run lint                            # ESLint, including no-explicit-any and template accessibility rules
cd frontend && npx playwright install chromium && npm run e2e   # Playwright: happy path, resume and refresh
```

`npm run e2e` starts its own API (port 5299, on a separate `CorporateOnboarding_E2E` database) and its own web server (port 4399), and stops them when it finishes. To use servers that are already running, set `E2E_BASE_URL=http://localhost:4300`. To use the installed Edge instead of downloading Chromium, set `PW_CHANNEL=msedge`.

## How the brief maps to the code

| Brief | Where |
|---|---|
| React 18 + TypeScript + Vite | Angular 21 + TypeScript (strict). The Angular CLI builds with esbuild and serves with Vite. |
| Mock backend API | `backend/` — a REST API with ProblemDetails errors. The mocks are `MockOtpSender`, `MockTradeLicenceOcrService`, and the forced failure in `SubmissionService`. |
| React Hook Form + Zod, schemas apart from the UI | Typed Reactive Forms; one Zod schema per step in `frontend/src/app/_validation/`. `zodValidator()` in `zod-form.ts` plays the part of `zodResolver`. The API validates again with FluentValidation, using the same messages. |
| Exact messages, e.g. "Please enter a valid Company Name" | `public/i18n/en.json` → `validation`, word for word as `ValidationMessages.cs` in the API |
| Reusable form-field component | `_shared/form-field/form-field.component.ts` (label, hint, error, `aria-*`) |
| Custom hooks: OTP timer, file upload | `_hooks/inject-otp-timer.ts`, `_hooks/inject-file-upload.ts`. In Angular a hook is an `inject…()` function returning signals. |
| No `any` | `strict` TypeScript and ESLint `@typescript-eslint/no-explicit-any: error` |
| Draft saved after each step | Every **Next** calls the step's endpoint (`PUT /api/applications/{id}/…`). The API records `LastCompletedStep`. |
| Refresh / Resume → last completed step | The URL carries the application (`/onboarding/:id/<step>`). The guards in `onboarding.guards.ts` reload it, and `resumeStep()` in `wizard-steps.ts` picks the step. |
| Next blocked until valid; data kept going back | Next is `aria-disabled` until the step is valid, and a click shows what is missing. The forms live in `OnboardingStore` (one per wizard visit), not in the step components. |
| Audit stub through one function | `AuditService.log()` masks contact details and drops secrets, then posts to `POST /api/audit`. The API stores the entry in `AuditEntries` and logs it with Serilog. |
| Status Draft / Submitted / Approved / Rejected | `ApplicationStatus`. Approval is out of scope, so Approved and Rejected come from the sample data. |
| Responsive, accessible | Bootstrap grid, and tables become cards on phones. Labels, `aria-describedby`/`aria-invalid`, live regions, focus moved to each step's heading, and CDK dialogs (focus trap, Escape). |
| Bonus: Arabic / RTL | ngx-translate (`en.json`, `ar.json`). The Bootstrap RTL build swaps in with the language, and the CSS uses logical properties. |
| Bonus: Playwright | `frontend/e2e/` |

## Architecture

```
backend/
  CorporateOnboarding.Api/
    Controllers/        thin: result.IsSuccess ? Ok(value) : result.ToProblem()
    Services/           business rules; every method returns Result / Result<T>
    Interfaces/         one per service; the mocks sit behind them (IOtpSender, ITradeLicenceOcrService, IFileStorage)
    Contracts/          per feature: Request + FluentValidation validator + Response
    Entities/ Enums/ Errors/ Settings/ Mapping/ Helpers/
    Persistence/        ApplicationDbContext, entity configurations, Seed/ (reference data, sample applications)
    Migrations/
  CorporateOnboarding.Api.Tests/   WebApplicationFactory with an in-memory database and a fake clock

frontend/src/app/
  _models/      the API contracts, field for field
  _services/    every HTTP call
  _validation/  Zod schemas, patterns, message keys, the Zod → Angular adapter
  _hooks/       injectOtpTimer, injectFileUpload
  _shared/      form-field, file-drop, upload-status, multi-select, confirm-dialog, status-badge, wizard-actions
  _utils/       file signature check, masking, dates
  core/         HTTP error handling, language and direction, toasts
  layout/       header, demo tools
  pages/        dashboard, onboarding (store, guards, routes, shell, six steps), submitted
```

| Endpoint | Purpose |
|---|---|
| `GET /api/reference-data` | Every dropdown and the document checklists |
| `GET /api/applications?status=&search=` · `GET /api/applications/{id}` | Dashboard; one application for resume and refresh |
| `POST /api/otp/send` · `POST /api/otp/verify` | OTP. Expiry, attempts and the resend wait are enforced by the API. |
| `POST /api/applications` · `PUT /api/applications/{id}/lead` | Step 1. The create call needs both verification tokens. |
| `POST /api/applications/{id}/trade-licence/file` · `PUT /api/applications/{id}/trade-licence` | Step 2: upload with OCR, then save (409 with the existing application on a duplicate) |
| `PUT /api/applications/{id}/company` | Step 3; the application becomes a Draft |
| `PUT /api/applications/{id}/stakeholders` | Step 4 |
| `PUT` / `DELETE /api/applications/{id}/documents/{type}` · `POST …/documents/complete` | Step 5 |
| `POST /api/applications/{id}/submit` (header `Idempotency-Key`) | Step 6; returns the reference |
| `POST /api/audit` · `GET /api/audit` | Audit entries |
| `/api/demo/…` | Development only: state, forced failure, reset |

## Decisions where the brief leaves room

1. **Resume and refresh open the last completed step**, as written. The RM sees what was saved last and continues with Next. To open the step after it instead, change one line in `resumeStep()`.
2. **No status before step 3.** The brief says saving step 3 sets the status to Draft, so steps 1–2 save an application that the dashboard doesn't list yet. A refresh still restores it through its URL.
3. **The company category is the step 3 "Company type".**
4. **The US rule also covers entities**, through their country of incorporation.
5. **"Business email"** refuses personal mailbox domains (Gmail, Hotmail, Yahoo, …).
6. **Full name** means letters only (any alphabet), and at least a first and a last name.
7. **OTP:** 6 digits, 60 s validity, 30 s before a new code, 3 wrong entries lock the code. A new code replaces the previous one, and each verification token can be used once.
8. **The licence number is locked once step 2 is saved**, because the duplicate check ran on it. A unique index also stops two RMs saving the same licence at the same moment.
9. **Duplicates:** an application still in progress can be resumed; a submitted, approved or rejected one sends the RM back to the dashboard.
10. **Documents** upload as soon as they are picked, are checked by extension, size and their first bytes on both sides, and stay optional. Next waits for uploads still running.
11. **References** (`CAO-2026-001001`) come from a SQL Server sequence when the application is created. The submission returns the reference.

## Before production

- Authentication and roles (out of scope here).
- Real SMS, email and OCR providers; blob storage for files; virus scanning.
- Encrypt TIN/SSN at rest, and have the server write its own audit of security events.
- Per-number rate limits on OTP sends, and paging on the dashboard.
