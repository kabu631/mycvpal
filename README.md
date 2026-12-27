# myCVpal

*Your Career. Your Story.*

myCVpal helps job seekers write a CV that reads well to people and parses
cleanly in applicant tracking systems (ATS), check it against a job advert,
and keep track of every application.

- **CV builder**: live A4 preview, 11 templates (3 free), photo option on
  Horizon and Aurora, PDF / Word / LaTeX / text export, CV score, AI writer
  and job tailoring (Pro).
- **ATS checker**: upload a CV and a job advert, see the match and missing keywords.
- **Job tracker**: a board of applications from saved to offer.
- **AI tools** (Pro): cover letters, interview prep, salary negotiation.
- **Chrome extension**: save jobs from LinkedIn, Indeed and Glassdoor.
- **Payments**: Stripe (USD) or a Pro pass in NPR via Khalti / eSewa.

How it is built (architecture, request flows, database and CV data
structures, security model): **[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)**.
Going live: [DEPLOY_CHECKLIST.md](DEPLOY_CHECKLIST.md).

## Run it locally

Needs Node.js 18+ and MySQL 8 (or MariaDB 10.5+).

```bash
npm install                 # also runs `prisma generate`
cp .env.example .env        # or create .env, see below
npx prisma db push          # create the tables
npm run dev                 # http://localhost:3000
```

Minimum `.env`:

```env
DATABASE_URL="mysql://root@localhost:3306/mycvfriend"
AUTH_SECRET="<random 32+ byte string>"
NEXT_PUBLIC_APP_URL="http://localhost:3000"
```

Everything else is optional and switches a feature on: AI
(`AI_API_KEY` + `AI_BASE_URL`, or `OPENROUTER_API_KEY`, or `NVIDIA_API_KEY`),
Google sign-in, Stripe, Khalti / eSewa, Resend email, admin, analytics and
Sentry. The full list is in [docs/ARCHITECTURE.md § 8](docs/ARCHITECTURE.md#8-configuration).

### Admin account

Set `ADMIN_EMAIL`, `ADMIN_PASSWORD` and `ADMIN_SETUP_TOKEN`, then:

```bash
curl -X POST http://localhost:3000/api/admin/setup -H "x-setup-token: $ADMIN_SETUP_TOKEN"
```

## Useful scripts

| Command | What it does |
|---|---|
| `npm run dev` | Development server |
| `npm run build && npm start` | Production build and server |
| `npm run typecheck` | TypeScript check |
| `npm run cv:assets` | Re-render template thumbnails and the free Word CV library (needs `pdftoppm`) |
| `npx tsx scripts/dev-render-samples.tsx out/` | Render every template with every sample CV for review |

## Chrome extension

1. Open `chrome://extensions/` and switch on **Developer mode**.
2. Click **Load unpacked** and choose the `chrome-extension` folder.
3. Sign in to myCVpal in the same browser, then open the extension popup to
   connect it and start saving jobs.
