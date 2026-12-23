# Setting up accounts, payments and competitions

The site works with no setup: games, progress on the device, the generator, printing and ebook codes. Everything below is optional, and each part switches on by itself once its settings are present.

| You set up | You get |
|---|---|
| Nothing | All games, device progress and badges, generator, printing, ebook codes (checked by signature) |
| **Supabase** | Accounts (email sign-in link), progress on every device, one-time ebook codes, question reports, web review queue, admin dashboard, live competitions, class quizzes |
| **Supabase + Stripe** | Online checkout for Premium, Ebook + Premium and Church |

All settings go in **Vercel → your project → Settings → Environment Variables**. Redeploy after changing them.

---

## 1. Supabase (about 15 minutes)

### Create the project
1. Go to supabase.com → **New project**. Pick a region near your players and save the database password somewhere safe.
2. When it's ready: **SQL Editor → New query**, paste all of `supabase/migrations/0001_init.sql`, and press **Run**. It should finish with "Success. No rows returned". Then do the same with each later file in that folder, in number order (`0002_refunds.sql`, ...).
   This creates the tables, turns on row level security for every table, and adds no public access rules. The browser can't read or change any table; everything goes through the site's own server code.

### Copy the keys into Vercel
**Project Settings → API Keys** (or **Settings → API** on older dashboards):

| Vercel variable | Where to find it |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Project URL, e.g. `https://abcd1234.supabase.co` |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | The **publishable** key (`sb_publishable_...`), or the legacy **anon** key (then name the variable `NEXT_PUBLIC_SUPABASE_ANON_KEY`) |
| `SUPABASE_SECRET_KEY` | The **secret** key (`sb_secret_...`), or the legacy **service_role** key (then name it `SUPABASE_SERVICE_ROLE_KEY`). **Never** put this one in a `NEXT_PUBLIC_` variable. |
| `ADMIN_EMAILS` | Your email (comma-separate several). These accounts get the admin dashboard. |
| `NEXT_PUBLIC_CONTACT_EMAIL` | The address shown on the Privacy and Terms pages |

### Sign-in emails
1. **Authentication → URL Configuration**:
   - **Site URL**: `https://bible-quiz-master.vercel.app` (or your own domain)
   - **Redirect URLs**: add `https://bible-quiz-master.vercel.app/auth/callback` (and `http://localhost:3000/auth/callback` for local work)
2. **Authentication → Emails → Templates → Magic Link**: replace the body with the template below. With it, the link works even when it's opened in a different browser from the one that asked for it (common on phones, where links open in the mail app's browser), and the email includes a code people can type instead.

   ```html
   <h2>Sign in to Bible Quiz Master</h2>
   <p><a href="{{ .SiteURL }}/auth/callback?token_hash={{ .TokenHash }}&type=email&next=/account">Sign in</a></p>
   <p>Or enter this code on the sign-in page: <strong>{{ .Token }}</strong></p>
   <p>If you didn't ask for this, you can ignore this email.</p>
   ```
   Do the same for the **Confirm signup** template (it's what a brand-new player gets).
3. **Email sending limit.** Supabase's built-in email is for testing only and sends just a few emails an hour. Before launch, add your own sender under **Authentication → Emails → SMTP Settings** (Resend, Postmark, Amazon SES and others have free or cheap plans). Without it, a busy day will leave people waiting for sign-in emails.

### Check it works
Redeploy, open `/account`, sign in with an email listed in `ADMIN_EMAILS`, then open `/admin`.

### Ebook downloads (optional)
To deliver the PDF to buyers of **Ebook + Premium** or **Church**:
1. **Storage → New bucket** named `ebooks`, **private** (leave "Public bucket" off).
2. Build the edition you sell with `npm run pdf -- --verified-only --online --paper letter --url quiz.theabidingyear.com --publisher "The Abiding Year"` (only human-verified questions; without `--verified-only` every page says REVIEW COPY), then upload `dist/ebook/ultimate-bible-quiz-collection-letter.pdf`.
3. In Vercel set `EBOOK_FILE` to the uploaded file's exact name, e.g. `ultimate-bible-quiz-collection-letter.pdf` (and `EBOOK_BUCKET` if you named the bucket differently).
Buyers then see **Download the PDF** on their Account page. Each download link works for 5 minutes. Until `EBOOK_FILE` is set, the site doesn't sell Ebook + Premium and doesn't list the ebook in Church; refunded purchases can't download it.

---

## 2. Stripe (about 20 minutes)

Do this after Supabase: purchases are saved to accounts.

1. Create a Stripe account and stay in **Test mode** (toggle at the top) until everything works.
2. **Product catalog → Add product**, three times. For each, choose **One-off** pricing (not recurring) and your price:
   - **Premium (1 year)**
   - **Ebook + Premium (1 year)**
   - **Church (1 year)**
   Open each product and copy its **price ID** (`price_...`).
3. **Developers → API keys**: copy the **Secret key** (`sk_test_...`).
4. **Developers → Webhooks → Add endpoint**:
   - URL: `https://bible-quiz-master.vercel.app/api/stripe/webhook`
   - Events: `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `checkout.session.async_payment_failed`, `charge.refunded` and `charge.dispute.closed`
   - A full refund, or a dispute the buyer wins, removes the year that purchase added (partial refunds keep access). The admin page leaves refunded sales out of revenue.
   - Copy the **Signing secret** (`whsec_...`).
5. In Vercel:

| Variable | Value |
|---|---|
| `STRIPE_SECRET_KEY` | `sk_test_...` (later `sk_live_...`) |
| `STRIPE_WEBHOOK_SECRET` | `whsec_...` |
| `STRIPE_PRICE_PREMIUM` | price ID of Premium |
| `STRIPE_PRICE_BUNDLE` | price ID of Ebook + Premium |
| `STRIPE_PRICE_CHURCH` | price ID of Church |

6. Redeploy. `/pricing` now shows your prices (read from Stripe) and buy buttons.

### Managed Payments (recommended for selling worldwide)
With Managed Payments, Stripe is the merchant of record: it works out, collects and pays sales tax, VAT and GST in 80+ countries, and handles fraud, disputes and buyer support, for an extra fee per sale (3.5% at the time of writing; check Stripe's pricing page). Without it, you are the seller and you're responsible for sales tax and VAT yourself. EU and UK VAT applies to digital downloads from the first sale to a consumer there.
1. **Settings → Managed Payments**: apply and turn it on. Stripe reviews the account first.
2. For each of the three products: **⋯ → Edit product → Product category**, and pick a category labelled **Eligible for Managed Payments** (for example, digital books or online learning; choose the one that describes the product).
3. In Vercel set `STRIPE_MANAGED_PAYMENTS=true` and redeploy.
Leave the variable unset until Stripe approves the account: Stripe refuses Managed Payments checkouts on accounts that aren't approved. Prices on `/pricing` are before tax; tax is added on Stripe's checkout page.
7. Test with card `4242 4242 4242 4242`, any future date, any CVC. After paying you land on `/account`, which shows "Your purchase is active" within a few seconds.

**Going live:** switch Stripe to Live mode, create the same three products there, add the webhook again (live mode has its own), and replace all five Stripe variables with the live values.

How purchases are protected:
- Buyers pay on Stripe's own page; card details never touch this site.
- Access is granted only when Stripe's **signed** webhook arrives. Coming back from the checkout page grants nothing on its own.
- The webhook reads the checkout back from Stripe before acting, so a late, repeated or altered event can't grant access Stripe doesn't confirm.
- The webhook checks that the price paid matches the product, and records each checkout once, so a repeated webhook can't add a second year.

---

## 3. Running a church competition

Needs Supabase. Free plans can host up to 6 players, Premium 12, Church 200.

1. On the projector computer: **Compete → Host a game**, choose questions and timing, **Create game**.
2. Players open the site on their phones, tap **Compete**, and type the 6-letter code.
3. Press **Start**. Each question closes when everyone has answered or time runs out; the screen shows the answer, the verse and the leaderboard. Press **Next question**.

Tips: put the projector computer on mains power and stop it sleeping. The game keeps going if a phone drops out; players rejoin by opening the same page again. The host screen only works on the device that created the game.

---

## 4. Question review on the website

1. Ask the reviewer to sign in once at `/account`.
2. On `/admin`, enter their email under **Team** and choose **Reviewer**.
3. They review at `/review` (approve, or reject with a reason).
4. To publish their decisions to the live bank, on your computer with the Supabase settings in `.env.local`:
   ```bash
   npm run bank:pull-reviews   # copies web decisions into data/reviews.json (or: -- --file review-decisions.json, downloaded from Admin)
   npm run bank:build
   git commit -am "Question reviews" && git push
   ```
   Decisions go through git on purpose: every approval stays in the project history with the reviewer's name and date.

When enough questions are verified, set `QUIZ_MIN_STATUS=verified` so only reviewed questions are served.

---

## All settings

| Variable | Needed for | Notes |
|---|---|---|
| `ACCESS_CODE_SECRET` | Ebook codes | Long random text. Must match the one used with `npm run codes`. |
| `ACCESS_DAYS` | Ebook codes, purchases | Days of access per purchase or code. Default 365. |
| `QUIZ_MIN_STATUS` | Selling | `verified` to serve only reviewed questions. |
| `CODE_MAX_DEVICES` | Ebook codes (with Supabase) | Devices a code works on without an account. Default 3. |
| `NEXT_PUBLIC_SUPABASE_URL` | Accounts | |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Accounts | or `NEXT_PUBLIC_SUPABASE_ANON_KEY` |
| `SUPABASE_SECRET_KEY` | Accounts | or `SUPABASE_SERVICE_ROLE_KEY`. Server only. |
| `ADMIN_EMAILS` | Admin dashboard | Comma separated |
| `NEXT_PUBLIC_CONTACT_EMAIL` | Privacy, Terms | |
| `EBOOK_FILE`, `EBOOK_BUCKET` | Ebook download | Bucket defaults to `ebooks` |
| `STRIPE_SECRET_KEY` | Payments | |
| `STRIPE_WEBHOOK_SECRET` | Payments | |
| `STRIPE_PRICE_PREMIUM`, `STRIPE_PRICE_BUNDLE`, `STRIPE_PRICE_CHURCH` | Payments | One-off price IDs |
| `STRIPE_MANAGED_PAYMENTS` | Payments | `true` once Stripe approves Managed Payments |
