# myCVpal — system design and data structures

*Your Career. Your Story.*

This document explains how myCVpal is built: the moving parts, how a request
flows through them, the data model, and the rules the code relies on. Read it
before changing the CV engine, plans/billing, or anything admin-related.

---

## 1. What the product does

| Area | What the user gets | Main code |
|---|---|---|
| CV builder | Structured editor with live A4 preview, 11 templates, PDF/Word/LaTeX/text export, CV score, AI writer (Pro) | `components/cv-builder/*`, `lib/cv/*`, `app/api/cv/*` |
| ATS checker | Upload a CV (PDF/DOCX/TXT), compare with a job advert, keyword gaps and rewrites | `components/ats-scanner.tsx`, `app/api/scan`, `lib/parser.ts` |
| Job tracker | Kanban of applications, interview details, notes | `components/job-tracker.tsx`, `app/api/jobs/*` |
| AI tools | Cover letters, interview prep, salary negotiation, resume optimiser (Pro) | `app/api/cover-letter`, `interview-prep`, `salary-negotiator`, `optimize-resume` |
| Chrome extension | Save a job from LinkedIn/Indeed/Glassdoor into the tracker | `chrome-extension/*`, `app/api/extension/save-job` |
| Billing | Stripe subscription (USD) or a one-off Pro pass in NPR via Khalti/eSewa | `lib/billing.ts`, `lib/nepal-payments.ts`, `app/api/stripe/*`, `app/api/payments/*` |
| Admin | Users, plans, payments, blog and legal pages | `app/admin`, `components/admin-panel-client.tsx`, `app/api/admin/*` |

---

## 2. Architecture

One Next.js 14 (App Router) application. Pages and API routes run in the
same deployment; there are no separate services.

```mermaid
flowchart LR
  subgraph Client
    B[Browser<br/>React pages]
    X[Chrome extension]
  end

  subgraph "Next.js app (Vercel / Node)"
    MW[middleware.ts<br/>route guard]
    P[Server components<br/>marketing, dashboard, admin]
    API[API routes /app/api/*]
    CV[CV engine<br/>lib/cv]
    ENT[Entitlements<br/>lib/entitlements.ts]
  end

  DB[(MySQL<br/>via Prisma)]
  AI[LLM provider<br/>OpenAI-compatible]
  ST[Stripe]
  NP[Khalti / eSewa]
  RS[Resend email]

  B --> MW --> P
  B --> API
  X -->|Bearer session JWT| API
  P --> ENT
  API --> ENT --> DB
  API --> CV
  API --> DB
  API --> AI
  API --> ST
  ST -->|webhook| API
  API --> NP
  NP -->|redirect callback| API
  API --> RS
```

**Stack**

| Layer | Choice | Why |
|---|---|---|
| Framework | Next.js 14 App Router, React 18, TypeScript | Pages + API in one deploy |
| Styling | Tailwind CSS with brand tokens (`tailwind.config.ts`) | `brand-*` = logo blue, `ink-*` = logo navy |
| Auth | Auth.js (next-auth v5), JWT sessions; Google + email/password | No session table needed |
| Database | MySQL, Prisma ORM 5 | `prisma/schema.prisma` |
| CV rendering | `@react-pdf/renderer` (PDF), `docx` (Word), own LaTeX and text writers | Same data → every format |
| Preview | react-pdf in the browser + pdf.js painting to `<canvas>` | Identical to the download, works on phones |
| AI | Any OpenAI-compatible API (`lib/ai.ts`): custom, OpenRouter or NVIDIA | Provider chosen by env vars |
| Payments | Stripe (subscriptions), Khalti and eSewa (NPR passes) | Local payment for Nepal |
| Email | Resend (password reset) | |
| Monitoring | Sentry | `sentry.*.config.ts` |

---

## 3. Key request flows

### 3.1 Sign-in and authorisation

```mermaid
sequenceDiagram
  participant U as Browser
  participant A as Auth.js
  participant D as MySQL
  U->>A: credentials or Google
  A->>D: find / create User
  A-->>U: session JWT cookie (id, plan snapshot)
  U->>API: request with cookie
  API->>D: getEntitlements(): fresh User + active Payment
  API-->>U: allowed / 401 / 402 (upgrade) / 403
```

- `middleware.ts` only checks that a session exists for `/dashboard` and `/admin`.
  It is a convenience redirect, **not** the security boundary.
- Every API route checks the session itself, and filters every query by
  `userId` so a user can only read their own rows.
- `lib/entitlements.ts → getEntitlements()` is the single answer to "what may
  this user do?". It reads the plan from the database on every call (never
  from the JWT), so an upgrade or a refund applies immediately.
- **Admin** = `User.role === 'admin'`, *or* an email on the admin list
  (`ADMIN_EMAIL`, `ADMIN_EMAILS`) **that is verified**
  (`emailVerified` set, e.g. by Google sign-in). Use `isAdminUser(user)` /
  `isAdminUserId(id)`. Never use `isAdminEmail()` alone: sign-up does not
  verify emails, and the open sign-up form refuses admin-list addresses.
- `/api/admin/setup` creates or resets the admin from `ADMIN_EMAIL` /
  `ADMIN_PASSWORD`, and requires the header `x-setup-token: $ADMIN_SETUP_TOKEN`.

### 3.2 Building and exporting a CV

```mermaid
sequenceDiagram
  participant E as Editor (CvBuilder)
  participant L as localStorage
  participant P as PdfPreview (browser)
  participant S as /api/cv/*
  E->>L: autosave ResumeData
  E->>P: ResumeData (debounced)
  P->>P: react-pdf → PDF blob → pdf.js canvas
  E->>S: POST /api/cv/documents (cloud save)
  E->>S: POST /api/cv/export {format, data}
  S->>S: normalizeResume() → plan checks → render
  S-->>E: PDF / DOCX / TEX / TXT file
```

- The browser is the editor of record; cloud save is optional (free: 1 CV,
  Pro: 50).
- The server **never trusts** client data: every body goes through
  `normalizeResume()`, which clamps lengths and list sizes, validates colours
  and section keys, and only accepts a photo that is a small inline JPEG/PNG
  data URL.
- Plan rules live in one place, `lib/cv/plans.ts`, and are enforced by the
  export route (Pro templates, Word, LaTeX, free-plan PDF footer). The UI reads
  the same file so the two never disagree.

### 3.3 AI writing

`lib/cv/ai.ts` asks the model for **JSON only**, in the `ResumeData` shape,
then normalises it. The model never produces markup, so AI output always
renders. Numbers in the output that were not in the user's own text are
returned as `warnings` and shown for the user to check before accepting. The
photo is never sent to the model and is carried over unchanged.

### 3.4 Payments

| Route | Provider | Result |
|---|---|---|
| `POST /api/stripe/create-checkout` → Stripe Checkout → `POST /api/stripe/webhook` | Stripe | `User.plan = 'pro'` while the subscription is active |
| `POST /api/payments/initiate` → gateway → `/api/payments/{khalti,esewa}/callback` | Khalti / eSewa | `Payment` row with `status = 'paid'`, `startsAt`, `expiresAt` |

Pro is active if **either** `User.plan ∈ {pro, team}` **or** a paid `Payment`
has `expiresAt` in the future (`effectivePlan()`). Gateway callbacks are
verified server-to-server with the provider before a payment is marked paid.

---

## 4. Data model

### 4.1 Database (Prisma / MySQL)

```mermaid
erDiagram
  User ||--o{ CvDocument : owns
  User ||--o{ Resume : uploads
  User ||--o{ JobApplication : tracks
  User ||--o{ ScanResult : runs
  User ||--o{ CoverLetter : writes
  User ||--o{ InterviewPrep : prepares
  User ||--o{ Payment : pays
  Resume ||--o{ ScanResult : "scanned in"
  JobApplication ||--o{ ScanResult : "scored against"
  JobApplication ||--o{ CoverLetter : for
  JobApplication ||--o{ InterviewPrep : for

  User {
    string id PK
    string email UK
    datetime emailVerified
    string password "bcrypt, null for Google-only"
    string plan "free | pro | team"
    string role "null | admin"
    int scans_used
    int scans_limit
  }
  CvDocument {
    string id PK
    string userId FK
    string title
    string template
    json data "ResumeData"
  }
  Resume {
    string id PK
    string userId FK
    text content_text "extracted text for the ATS checker"
  }
  JobApplication {
    string id PK
    string userId FK
    string company
    string job_title
    text job_description
    string status "saved|applied|phone_screen|interview|offer|accepted|rejected"
    int match_score
  }
  ScanResult {
    string id PK
    string userId FK
    string resumeId FK
    string jobApplicationId FK
    int match_score
    json missing_keywords
    json formatting_issues
    json suggestions
  }
  Payment {
    string id PK
    string userId FK
    string provider "khalti | esewa"
    string status "initiated | paid | failed | refunded"
    int amount
    string currency
    int months
    datetime expiresAt
  }
```

Notes
- All child rows cascade-delete with their `User`.
- `CvDocument.data` is a JSON document, not normalised tables. A CV is always
  read and written whole, rendered whole, and its shape changes with the
  product; a document column keeps that cheap and versionable (`version: 1`).
- Indexes: `CvDocument(userId)`, `Payment(userId, status)`, `Payment(providerRef)`.
  Add `(userId)` indexes on `JobApplication`, `Resume` and `ScanResult` if
  those tables grow large.

### 4.2 The CV document — `ResumeData` (`lib/cv/schema.ts`)

```ts
ResumeData {
  version: 1
  title: string
  basics: {
    name, headline, email, phone, location, linkedin, website, github, summary: string
    details: { id, label, value }[]          // "Date of Birth", "Nationality"…
    photo: string                            // '' or data:image/jpeg;base64,… (≤ 400 KB)
  }
  experience:     { id, title, company, location, startDate, endDate, current, bullets[] }[]
  education:      { id, degree, school, location, startDate, endDate, grade, bullets[] }[]
  skills:         { id, name, items[] }[]     // grouped: "Languages: TypeScript, Go"
  projects:       { id, name, role, url, tech, startDate, endDate, description, bullets[] }[]
  certifications: { id, name, issuer, date, url }[]
  awards:         { id, title, issuer, date, description }[]
  languages:      { id, name, level }[]
  references:     { id, name, title, organization, email, phone }[]
  customSections: { id, title, items: { id, heading, subheading, date, bullets[] }[] }[]
  declaration:    { text, place, date, signature }
  settings: {
    template: string                         // id in lib/cv/templates.ts
    accent: string                           // '' = template default, else #RRGGBB
    fontScale: number                        // 0.85–1.15
    paper: 'A4' | 'LETTER'
    sectionOrder: SectionKey[]               // built-in keys + 'custom:<id>'
    hiddenSections: SectionKey[]
    sectionTitles: Partial<Record<BuiltInSectionKey, string>>
    referencesOnRequest: boolean
    showPhoto: boolean
  }
}
```

Design rules
- **Single source of truth.** PDF (`lib/cv/pdf/CvDocument.tsx`), Word
  (`lib/cv/docx.ts`), LaTeX (`lib/cv/latex.ts`) and text (`lib/cv/text.ts`) all
  read this one object, so every format says the same thing.
- **Lenient in, strict out.** `normalizeResume()` accepts anything (old local
  data, API bodies, AI output, JSON-Resume-like keys) and always returns a
  valid `ResumeData`. Add a field by giving it a default in `emptyResume()`
  and a line in `normalizeResume()`; old saved CVs keep working.
- **Stable ids** on every list item keep React keys, drag-and-drop and AI
  "rewrite this role" targeting reliable.
- **Section order** is a list of keys; `visibleSections()` is the only place
  that decides what prints (order − hidden − empty).

### 4.3 Templates — `CvTemplate` (`lib/cv/templates.ts`)

A template is configuration, not code:

```ts
CvTemplate {
  id, name, tier: 'free' | 'pro', tagline, description, bestFor, badge?
  fonts: { body, heading, name }             // bundled OFL fonts, public/fonts/cv
  baseSize, lineHeight, margin: { x, y }
  header: 'left' | 'centered' | 'band' | 'split'
  sectionTitle: 'rule' | 'accent-rule' | 'bar' | 'line-after' | 'shaded' | 'double-rule'
  entry: 'title-company-inline' | 'company-first' | 'stacked'
  skills: 'table' | 'grouped' | 'inline' | 'chips'
  sidebar?: { side: 'left' | 'right', width, tone: 'dark' | 'tint', sections: string[] }
  photo?: 'circle' | 'rounded'               // photo slot; monogram when no photo
  defaultAccent, accentName, bullet, docxFonts, latexHeader, …
}
```

| Template | Tier | Layout |
|---|---|---|
| Classic, Simple ATS, Nova | Free | One column |
| Horizon | Pro | Dark left sidebar, photo |
| Aurora | Pro | Tinted right sidebar, photo |
| Executive, Modern, Prestige, Elegant, Tech Pro, Compact | Pro | One column |

Adding a template: add an entry to `CV_TEMPLATES`, run `npm run cv:assets` to
regenerate thumbnails, then run the ATS text check (section 6).

---

## 5. ATS guarantees (what the renderer must keep true)

1. Text is real text, never an image of text.
2. Section headings extract as whole words. Letter-spacing is capped at
   0.045 em (`track()` in `CvDocument.tsx`); wider tracking made extractors
   read "WO R K E X P E R I E N C E".
3. In sidebar layouts the main column is written first (`row-reverse` for a
   left sidebar), so name, summary and experience come before the sidebar.
4. No hyphenation (`Font.registerHyphenationCallback`).
5. Contact details are in the page body, not in PDF headers/footers.
6. Word and LaTeX exports are always single-column.
7. PDF metadata (title, author, keywords from skills) is filled in.

---

## 6. Verifying changes

| Check | Command |
|---|---|
| Types | `npm run typecheck` |
| Render every template × sample | `npx tsx scripts/dev-render-samples.tsx <outDir>` |
| ATS text check | for each PDF in `<outDir>`, `pdftotext file.pdf -` must contain no run of single letters separated by spaces (regex `(?:\b[A-Z]{1,3} ){3,}[A-Z]+`) |
| Thumbnails + free Word library | `npm run cv:assets` (needs `pdftoppm`) |

---

## 7. Security model

| Concern | Control |
|---|---|
| Who is admin | `isAdminUser()`: role, or verified admin-list email. Sign-up rejects admin-list emails. |
| Admin bootstrap | `/api/admin/setup` requires `x-setup-token` |
| Data isolation | Every query filters by the session's `userId` (including scan and interview-prep reads) |
| Untrusted input | `normalizeResume()` on every CV body; photo limited to inline JPEG/PNG ≤ 400 KB |
| Plan bypass | Plans read from DB per request; export route enforces template/format rules |
| Payments | Stripe webhook signature; Khalti/eSewa verified server-to-server |
| Analytics consent | Google Analytics loads only after the visitor allows it (`CookieConsent`) |

Known gaps (recommended next steps)
- **Extension token.** `/api/auth/token` hands the extension the raw session
  JWT. Replace it with a separate, revocable, scope-limited token
  (`ExtensionToken` table, `save-job` only).
- **Email verification** for password sign-ups (would also let the admin
  check rely on `emailVerified` alone).
- **Rate limiting** on auth and AI routes (e.g. Upstash or a MySQL counter).
- **Two AI clients.** Some routes still create their own NVIDIA client
  (`lib/deepseek.ts`, `interview-prep`, `optimize-resume`); move them onto
  `lib/ai.ts` so the provider is configured once.
- **Lint debt.** `next lint` reports ~150 issues (mostly `any`); builds skip
  lint (`ignoreDuringBuilds`).

---

## 8. Configuration

| Variable | Needed for |
|---|---|
| `DATABASE_URL` | Everything |
| `AUTH_SECRET` | Sessions, extension tokens |
| `NEXT_PUBLIC_APP_URL` | Canonical URLs, emails, payment callbacks |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Google sign-in |
| `AI_API_KEY` + `AI_BASE_URL` [+ `AI_MODEL`], or `OPENROUTER_API_KEY`, or `NVIDIA_API_KEY` | AI features |
| `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `STRIPE_PRICE_PRO_MONTHLY`, `STRIPE_PRICE_PRO_ANNUAL` | Card payments |
| `KHALTI_SECRET_KEY`, `ESEWA_PRODUCT_CODE`, `ESEWA_SECRET_KEY`, `PRO_PASS_PRICES_NPR` | NPR payments |
| `RESEND_API_KEY` | Password reset email |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_SETUP_TOKEN`, `ADMIN_EMAILS` | Admin |
| `NEXT_PUBLIC_GA_ID` | Analytics (after consent) |
| `NEXT_PUBLIC_SENTRY_DSN` | Error reporting |
