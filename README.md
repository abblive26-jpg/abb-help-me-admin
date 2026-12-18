# ABB Help Me · Admin console

Web dashboard for ABB staff to run the ABB Help Me app: usage, anonymous wellbeing trends, moderation,
users, employee feedback, resources and an audit trail. React + Vite + TypeScript, deployed as a static site
(free on Vercel), talking directly to the app's Supabase project.

## Live Deployments

- **Admin Console (Vercel):** <https://abb-help-me-admin-xi.vercel.app>
- **Employee Web App (Vercel):** <https://abbhelpmewebapp.vercel.app>

## Two roles

| Role | Account (credentials kept locally in `supabase/seed_admin_users.sql`) | Can do |
| --- | --- | --- |
| **Admin** | `admin@abbhelpme.app` | See everything below. Edit, suspend and delete users. Delete posts and comments, clear reports. Edit resources and community leaders. |
| **Viewer** (sub-admin) | `viewer@abbhelpme.app` | See everything below. Cannot change anything. |

> Staff passwords are generated/provisioned privately in the git-ignored `supabase/seed_admin_users.sql` file and never stored in GitHub. Change initial passwords after first sign-in under **Account → Change password**.

The database enforces these roles: a viewer's request to delete something is refused by Supabase, whatever the browser sends.

## What staff can and cannot see

- **Wellbeing** is shown only as anonymous totals: weekly mood mix, tagged factors, low-day share by role and experience band.
  **Daily mood & roles** adds the day-by-day picture, a view for each role (interns, engineers, operations and so on) and a
  role-by-week heatmap.
  Any group of fewer than 5 people is withheld. **No one's individual check-ins can be opened.** The app promises employees
  this, and wellbeing data is special-category personal data under GDPR.
- **Posts and comments** are listed without their author. "Reveal author" shows who wrote one, asks for a reason, and records
  it in the audit log.
- **Private chats** are never shown. Staff see who was reported and how often, and can suspend or delete that account.
- **Feedback** is shown in full but is truly anonymous: the database stores no account with it.
- **Audit log:** every change and every reveal is recorded with who, when and why.

## Set it up

### 1. Database (once, in the app's Supabase project)
In Supabase → **SQL Editor**, run these two files from the app project (`ABBHELPME/supabase/`):
1. `setup.sql` again, all of it. It is safe to re-run, and its last section adds the admin functions.
2. `seed_admin_users.sql`. This creates the two staff accounts above (edit the passwords in the file first if you like).

**No sample data.** The dashboard shows only real activity. Groups of fewer than 5 people are hidden by design, so the mood charts
fill in as more colleagues use the app. People who have not signed in yet appear in **Users** with no name or role.

**Locked out?** An admin opens the person in **Users → Reset password**. The console generates a new starting password and shows it
once; the person is signed out everywhere and must choose their own at next sign-in.

### 2. Run it on your computer (optional)
```bash
cd abb-admin-dashboard
cp .env.example .env      # paste the same Project URL and anon key the app uses
npm install
npm run dev               # open the address it prints, then sign in
```

### 3. Put it online with Vercel (free)

**Option A: GitHub (recommended, redeploys on every push)**
1. Push this `abb-admin-dashboard` folder to its own GitHub repository (private is fine).
2. On vercel.com → **Add New… → Project** → import that repository. Vercel detects Vite automatically.
3. Before clicking Deploy, open **Environment Variables** and add:
   - `VITE_SUPABASE_URL` = your Supabase Project URL
   - `VITE_SUPABASE_ANON_KEY` = your Supabase anon public key
4. Click **Deploy**. Your console is at `https://<project-name>.vercel.app`.

If the folder sits inside a bigger repository, set **Root Directory** to `abb-admin-dashboard` in the import screen.

**Option B: from your computer, no GitHub**
```bash
npm install -g vercel
cd abb-admin-dashboard
vercel            # log in, accept the defaults
vercel env add VITE_SUPABASE_URL
vercel env add VITE_SUPABASE_ANON_KEY
vercel --prod     # builds with the variables and publishes
```

After changing environment variables on Vercel, redeploy: they are built into the site.

### 4. First sign-in
Sign in as the admin, open **Account → Change password**, and do the same for the viewer account.

## Look and feel
- Light is the default. The Light / Dark / Auto switch at the top right (and on the sign-in page) changes it; Auto follows the device's own setting. The choice is remembered in the browser.
- The menu button at the top left collapses the sidebar on a computer and opens it as a drawer on a phone.
- Pie charts show shares (mood mix, posts by type, members by role, feedback by category); each has a legend, hover details
  and a "View as table" fallback. Pies with many slices fold the smallest into "Other".

## Security notes
- Only the Supabase **anon** key is used. It grants nothing by itself: every screen calls a database function that checks the
  caller's staff role first. Never put the `service_role` key in this project or in Vercel.
- Sessions live in the browser tab (closing it signs you out) and end after 30 minutes without activity.
- `vercel.json` sets strict security headers: a content security policy limited to your Supabase project, no framing,
  no referrer and `noindex`.
- To give a real person staff access, or remove it, see the commented lines at the bottom of `seed_admin_users.sql`.
- The smallest group the dashboard will show is set by `wellbeing_k()` in `setup.sql` (5). Do not lower it for real use: with a
  group of one, an "average" is one person's private check-in.
- Suspending a user signs them out, blocks sign-in and cuts off all content immediately. Deleting a user removes their account
  and everything they created, and cannot be undone.

## Code map
- `src/lib/api.ts`: typed calls to the `admin_*` database functions (defined in the app's `supabase/setup.sql`, section "ADMIN CONSOLE").
- `src/lib/auth.tsx`: sign-in, role check, idle sign-out.
- `src/pages/*`: one file per screen. `src/components/charts/Charts.tsx`: the line, stacked-bar and bar-list charts, each
  with a legend, hover details and a "View as table" fallback.
- `src/styles.css`: design tokens with chosen light and dark themes.
