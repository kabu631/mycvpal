# 🚀 myCVpal Production Deployment Checklist

Follow these systematic steps to deploy the application to Vercel and go live.

---

## 1. Environment Variables Config (Vercel Dashboard)
Verify that all the following variables are declared under the Vercel project settings:

| Variable Name | Description | Verified |
|---|---|:---:|
| `NEXT_PUBLIC_SUPABASE_URL` | Live Supabase projects endpoint | [ ] |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Public Supabase anon client key | [ ] |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase service role key (kept secret) | [ ] |
| `DEEPSEEK_API_KEY` | DeepSeek LLM endpoint token | [ ] |
| `STRIPE_SECRET_KEY` | Stripe secret key (`sk_live_...`; `sk_test_...` while testing) | [ ] |
| `STRIPE_WEBHOOK_SECRET` | Stripe webhook signing secret (`whsec_...`) | [ ] |
| `STRIPE_PRICE_PRO_MONTHLY` | Price ID of the recurring monthly Pro price (`price_...`). Without it the Upgrade buttons show "Payments opening soon" | [ ] |
| `STRIPE_PRICE_PRO_ANNUAL` | Optional. Price ID of the recurring yearly Pro price. Without it only monthly is offered | [ ] |
| `KHALTI_SECRET_KEY` | Khalti merchant **live secret key** (enables "Pay with Khalti") | [ ] |
| `ESEWA_PRODUCT_CODE` + `ESEWA_SECRET_KEY` | eSewa merchant code and secret key (enables "Pay with eSewa") | [ ] |
| `PRO_PASS_PRICES_NPR` | Optional. NPR prices as `months:rupees`, default `1:499,3:1299,12:3999` | [ ] |
| `LOCAL_PAYMENTS_ENV` | Optional. `sandbox` to use the Khalti/eSewa test servers while testing | [ ] |
| `NEXT_PUBLIC_APP_URL` | Canonical production URL (e.g. `https://mycvfriend.com`) | [ ] |
| `RESEND_API_KEY` | Email transmitter key (optional for now) | [ ] |
| `NEXT_PUBLIC_SENTRY_DSN` | Telemetry error collector URL | [ ] |

### CV Builder & AI writer

| Variable Name | Description | Verified |
|---|---|:---:|
| `DATABASE_URL` | MySQL connection string used by Prisma | [ ] |
| `AUTH_SECRET` | Auth.js session secret | [ ] |
| `OPENROUTER_API_KEY` | AI writer via OpenRouter (or use the two below) | [ ] |
| `AI_API_KEY` + `AI_BASE_URL` | Any OpenAI-compatible provider (OpenAI, Groq, DeepSeek…). Takes priority over OpenRouter | [ ] |
| `AI_MODEL` | Optional model id. CV quality depends heavily on the model; use the strongest one you can afford | [ ] |
| `NVIDIA_API_KEY` | Used by the ATS scanner / interview prep (and as an AI-writer fallback) | [ ] |
| `ADMIN_EMAILS` | Optional comma-separated list of admin emails (get Pro features for free) | [ ] |

After deploying this version, create the new `CvDocument` table once:

```bash
npx prisma db push        # or run prisma/migrations-manual/2026-12-21_add_cv_documents.sql
```

Without it the builder still works and saves in the browser; only "Save to account" is unavailable.

If you change the example CVs or templates, regenerate the preview images and free Word files:

```bash
npm run cv:assets          # needs pdftoppm (poppler-utils)
```

---

## 2. Supabase Settings & Security (RLS)
- [ ] Run migration file `supabase/migrations/001_initial.sql` on the live database.
- [ ] Enable **Row-Level Security (RLS)** on all tables (`profiles`, `resumes`, `job_applications`, `scan_results`, `generated_resumes`, `cover_letters`).
- [ ] Verify that all select/insert/update/delete policies are strictly tied to `auth.uid() = user_id`.
- [ ] Verify that the `profiles` insert trigger fires correctly upon email signup, allocating the initial 10 monthly scans.

---

## 3. Stripe Payments
The prices shown on the site are read from Stripe, so you only set them in one place.

- [ ] In Stripe → **Product catalogue**, create a product "myCVpal Pro" with two **recurring** prices: monthly (e.g. $9) and yearly (e.g. $86.40). Copy each price ID into `STRIPE_PRICE_PRO_MONTHLY` / `STRIPE_PRICE_PRO_ANNUAL`.
- [ ] In Stripe → **Settings → Billing → Customer portal**, click **Activate** (lets users cancel, change card and download invoices from the "Manage subscription" button). Allow switching between the monthly and yearly prices if you want.
- [ ] In Stripe → **Developers → Webhooks**, add an endpoint:
  - URL: `https://[your-domain]/api/stripe/webhook`
  - Events: `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `customer.subscription.created`, `customer.subscription.updated`, `customer.subscription.deleted`
  - Copy the signing secret (`whsec_...`) into `STRIPE_WEBHOOK_SECRET`.
- [ ] Test end to end in **test mode** first (card `4242 4242 4242 4242`): Pricing → Upgrade → pay → you land on Billing with "Welcome to Pro!" → Manage subscription → cancel → plan returns to Free after the period ends.
- [ ] Optional: `stripe listen --forward-to localhost:3000/api/stripe/webhook` to test webhooks locally.

> Pro is activated twice for safety: on the redirect back from Stripe (the billing page verifies the Checkout Session) and by the webhook. Cancellations and failed renewals are only handled by the webhook, so it must be set up.

---

## 3b. Khalti & eSewa (payments in Nepal)
Stripe does not accept merchants registered in Nepal, so Pro can also be bought in rupees. Khalti and eSewa have no auto-renewing subscriptions, so a payment buys a **Pro pass** for 1, 3 or 12 months. Buying again extends it.

- [ ] Create the `Payment` table: `npx prisma db push`, or run `prisma/migrations-manual/2026-12-22_add_payments.sql`. Until it exists, the Khalti/eSewa buttons show "not set up yet" and everything else keeps working.
- [ ] **Khalti**: sign up as a merchant, then copy the **live secret key** into `KHALTI_SECRET_KEY`.
  - To test first, set `LOCAL_PAYMENTS_ENV=sandbox` and use a sandbox merchant's secret key. Khalti's documented test wallets are `9800000000`–`9800000005`, MPIN `1111`, OTP `987654`.
- [ ] **eSewa**: get your merchant code and secret key from eSewa, then set `ESEWA_PRODUCT_CODE` and `ESEWA_SECRET_KEY`.
  - To test first, use eSewa's public test merchant: product code `EPAYTEST` and secret key `8gBm/:&EnhH.1/q`. The code `EPAYTEST` switches to eSewa's test servers automatically.
- [ ] Optionally set your prices, e.g. `PRO_PASS_PRICES_NPR=1:499,3:1299,12:3999`. Prices must be at least Rs 10.
- [ ] Test end to end: Pricing → choose months → Pay with Khalti / eSewa → you land on Billing with "Payment received" and the end date.
- [ ] Remove `LOCAL_PAYMENTS_ENV=sandbox` and switch to live keys before launch.

> Each payment is confirmed server-to-server (Khalti lookup API / eSewa transaction status API) before Pro is given. Nothing in the redirect URL is trusted. If someone pays but closes the tab before returning, the payment is confirmed the next time they open the Billing page (within 24 hours).
>
> If either gateway moves its test servers, override them with `KHALTI_API_BASE`, `ESEWA_FORM_URL` or `ESEWA_STATUS_URL`.

**Admin → NPR Payments** shows every Khalti/eSewa payment and the rupee revenue for the last 30 days. From there you can:
- **Re-check** a payment with the gateway. Use it when a customer says "I paid but I'm not Pro". On a paid payment, it also notices a refund made in the Khalti/eSewa dashboard and removes that Pro time.
- **Mark refunded**. This removes the Pro time immediately. It does **not** send money back: refund it in the gateway's merchant dashboard as well.
- **Give Pro manually** for bank transfers, cash or goodwill, with an optional amount and note.

---

## 4. Domain & DNS Records
- [ ] Configure custom domain settings in Vercel (e.g. `mycvfriend.com`).
- [ ] Set DNS records in your domain registrar panel:
  - **A Record**: Point `@` to Vercel's IP address `76.76.21.21`.
  - **CNAME**: Point `www` to `cname.vercel-dns.com`.

---

## 5. SEO & Indexing Verification
- [ ] Register and verify the site ownership inside **Google Search Console**.
- [ ] Test that `/sitemap.xml` returns a valid XML tree listing public routes.
- [ ] Check `/robots.txt` is crawlable and successfully blocks search bots from crawling private directories like `/dashboard/` or `/api/`.
- [ ] Set up Google Analytics (GA4) inside `app/layout.tsx` (or layouts) using canonical analytics tags.
