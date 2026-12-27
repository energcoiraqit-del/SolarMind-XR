# Creating the database account (Supabase): simple steps for the project lead

Written 15/12/2026. The Arabic version (`00-create-database-account.ar.md`) is the reference; this is its twin. **No account has been created, and we will not create one for you.** You create the account, choose the passwords and keep them yourself.

Supabase facts (signup, free-plan limits, regions, MFA) were **checked on supabase.com on 15/12/2026**; sources at the end. Button names may change slightly; if a button is not found, look for the closest name.

Long technical details are in `02-database-and-hosting.ar.md` ("guide 02"). This guide does not repeat them.

---

## The golden rule

We only need two things from you, both public:

1. **Project URL**, e.g. `https://abcdefgh.supabase.co`.
2. **Public key (anon or publishable).**

**Never send the service_role or secret key, or the database password.**
(Arabic, verbatim: «لا ترسل أبدًا مفتاح service_role أو secret، ولا كلمة سر قاعدة البيانات»)

---

## Step 1: Create a free account

1. Open `https://supabase.com` and click **Start your project** or **Sign up**.
2. Use the company email, not a personal one. Sign up with email and password, or with GitHub.
   - With email: pick a new strong password and store it in a password manager (e.g. Bitwarden or KeePassXC).
3. Open the confirmation email and click the link.
4. Create an **Organization** when asked (e.g. `TAQAT ALIRAQ ALMUTAJADEDA COMPANY`), plan **Free**.

[Screenshot: Supabase sign-up page with "Continue with GitHub", then email and password fields and a "Sign up" button.]

### Free plan (pricing page, 15/12/2026)

| Item | Free limit |
|---|---|
| Active projects | 2 |
| Database size | 500 MB per project |
| Egress | 5 GB per month |
| Automatic backups | **Not included** |
| Pausing | **Paused after 1 week of inactivity.** Open the dashboard and click **Restore** before each class. |

Pro starts at USD 25/month (daily backups, no pausing). Free is enough for the first pilot; consider Pro before real classes (guide 02, section 2).

---

## Step 2: Turn on MFA immediately

1. Install an authenticator app on your phone (Google Authenticator, Microsoft Authenticator or Authy).
2. In Supabase open **Account → Security**.
3. Under **Multi-factor authentication**, add the app: scan the QR code, enter the 6-digit code.
4. Supabase shows **10 recovery codes once only**. Save them in the password manager at once.
5. Recommended: add a second app on another device (**Add MFA method**).

Enabling MFA signs out your other sessions.

[Screenshot: Account → Security page with the "Multi-factor authentication" section, then a dialog with a QR code and a 6-digit code field.]

---

## Step 3: Create the project

1. Click **New project**.
2. **Name:** `solarmind-lab`.
3. **Database password:** click **Generate a password**, save it **at once** in the password manager. It cannot be recovered, only reset. It is **yours only**; never send it.
4. **Region:** **Central EU (Frankfurt)**, code `eu-central-1` (guide 02, section 2: closest to Iraq, inside the EU/GDPR, matches project docs). Pick Frankfurt **by name**, not the general "Europe" option, which may place the project elsewhere in Europe. **The region cannot be changed later** (confirmed in Supabase docs).
5. Plan: **Free**.
6. Click **Create new project** and wait 2 to 3 minutes.

[Screenshot: "Create a new project" form with "Project name", "Database password" with "Generate a password", "Region" set to "Central EU (Frankfurt)", and "Create new project".]

---

## Step 4: Run the ten database files (migrations)

### Option A: paste them yourself

1. In the project open **SQL Editor → New query**.
2. Open the first file in `packages/impact-backend/supabase/migrations/` with Notepad.
3. `Ctrl+A`, `Ctrl+C`, paste in the editor, click **Run**.
4. Wait for a success message such as `Success. No rows returned`.
5. New query, repeat for files 2 to 10, in filename order (`20261128...` to `20261219000100...`).
6. On a red error: **stop**. Do not re-run the file. Send us a screenshot of the error only (it shows no keys).

Full ordered list and the check after each file: **guide 02, sections 3 and 3b**.

[Screenshot: SQL Editor with the query list on the left, a large text box, a green "Run" button and the message "Success. No rows returned".]

### Option B: give a trusted person access

1. The person creates **their own** Supabase account. Never share your email and password.
2. You open **Organization settings → Team** and **Invite** them by email (invite valid 24 hours).
3. Role **Developer**: can run the SQL Editor, cannot change project settings.
4. When the ten files are done and checked, **remove them from the team** if no longer needed.

Note: anyone with project access may be able to see the secret key on the keys page (to confirm). Choose someone you really trust.

---

## Step 5: Copy the only two allowed values

1. Open **Project Settings → API Keys**, or the **Connect** button at the top.
2. Copy the **Project URL** (nothing after `.supabase.co`).
3. Copy the **public key**: preferably **anon** (starts with `eyJ`, possibly under **Legacy API keys**), or **publishable** (`sb_publishable_`). Reason: guide 02, section 4.
4. Send only these two.

**Never send the service_role or secret key, or the database password.**

[Screenshot: API Keys page with "Project URL", the "anon public" or "publishable" key with "Copy", and a hidden "service_role" or "secret" key with "Reveal". Do not click Reveal.]

---

## What NOT to do

> - Never send the `service_role` or `secret` (`sb_secret_...`) key to anyone, including us.
> - Never send the database password, your account password or recovery codes.
> - Never put a secret key in a project file, GitHub, Cloudflare, a message or a screenshot.
> - Never let someone log in as you; invite them with their own account (Option B).
> - Never choose a region other than Frankfurt, or the general "Europe" option.
> - Never run a migration twice or out of order.
> - Never turn MFA off.
>
> If a secret key leaks: rotate it at once on the Supabase **API Keys** page, then tell us (guide 02, section 9).

---

## Final checklist

- [ ] Supabase account created with the company email; email confirmed.
- [ ] Account password saved in the password manager.
- [ ] MFA on; 10 recovery codes saved.
- [ ] Project `solarmind-lab` created on Free.
- [ ] Region **Central EU (Frankfurt)** `eu-central-1`.
- [ ] Database password generated and kept by me only.
- [ ] Ten migrations run in order (myself or via a trusted person); each check passed (guide 02, 3b).
- [ ] Any invited person removed afterwards.
- [ ] Sent **Project URL** and **public key** only.
- [ ] Did not send `service_role`, `secret` or the database password.

Next: `03-go-live-checklist.en.md`.

---

## Sources (checked 15/12/2026)

- Pricing and free-plan limits: https://supabase.com/pricing
- Regions; region cannot be changed: https://supabase.com/docs/guides/platform/regions
- API keys and where to find them: https://supabase.com/docs/guides/api/api-keys
- Account MFA: https://supabase.com/docs/guides/platform/multi-factor-authentication
- Team roles and invites: https://supabase.com/docs/guides/platform/access-control
- The exact signup screens (buttons, project form fields) are not on one official page; they come from general tutorials and may differ slightly on screen.
