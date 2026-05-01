# Rating Site

Static page where Muge / Eloise / Guy / CEO vote on the 15 quality-lab renders. Votes flow into a Google Sheet that anyone with the link can read.

```
┌────────────────────┐    POST   ┌────────────────────┐
│ rating-site (Vite) │ ────────▶ │ Google Apps Script │
│ on Vercel          │           │ → Google Sheet     │
└────────────────────┘           └────────────────────┘
```

No backend, no Firebase, no Firestore. Just a static page that POSTs to an Apps Script webhook.

## Setup (one-time, ~10 min)

### 1. Generate the dataset

In the Quality Lab (`apps/design_stream/quality-lab`), under the **Results** section click **Export rating dataset**. Replace `src/dataset.json` in this app with the downloaded file.

### 2. Create the Google Sheet + Apps Script

1. Create a new Google Sheet (name it whatever — "Mattoboard Quality Ratings").
2. **Extensions → Apps Script** → delete the boilerplate.
3. Paste the full contents of [`apps_script.gs`](./apps_script.gs).
4. Click **Save** (give the project a name).
5. Click **Deploy → New deployment**:
   - Click the gear icon → **Web app**
   - **Description**: anything
   - **Execute as**: Me
   - **Who has access**: Anyone
6. **Authorize** when prompted (Google will warn it's an unverified app — that's expected; click "Advanced → Go to <project> (unsafe)").
7. Copy the **Web app URL** (it ends with `/exec`).

### 3. Wire the URL into the site

Edit `src/config.ts` and replace `PASTE_GOOGLE_APPS_SCRIPT_URL_HERE` with the URL.

Or, if you'd rather keep it out of git, create `.env.local`:

```
VITE_WEBHOOK_URL=https://script.google.com/macros/s/.../exec
```

### 4. Local sanity check

```bash
pnpm install
pnpm run dev
```

Opens on http://localhost:5191. Enter a test email, vote on one card, click **Submit all**. A new row should appear in your Google Sheet.

### 5. Deploy to Vercel

```bash
# from this directory
npx vercel
# follow prompts: link to a personal Vercel account, accept defaults.
# Vercel auto-detects Vite — no config needed.
```

Vercel returns a URL like `https://rating-site-abc.vercel.app/`. Share that with the team.

For continuous deploys: push this folder to a personal GitHub repo and connect it on the Vercel dashboard. Each `git push` deploys.

## Sharing & dashboard

- **Voting URL** = the Vercel URL above.
- **Dashboard** = the Google Sheet itself. Sortable, filterable, exportable as CSV. Anyone you share the sheet with can see all votes.
- The site itself doesn't render results — by design. Read votes in the Sheet.

## Updating the dataset

Re-run the lab batch → click Export → replace `src/dataset.json` → `git push`. Vercel redeploys in ~30s. Voters can revisit the same URL and re-vote on the new dataset.

If you want a clean reset between sessions, change `DATASET_VERSION` in `src/config.ts` — the Sheet keeps a `dataset_version` column so you can filter old votes out.

## Privacy

- No auth. Anyone with the URL can vote.
- Email is collected but not validated. People can lie.
- Anyone with the Sheet URL can see all votes (this is intended).
- Apps Script web app is open ("Anyone") so the static site can POST without auth.

If this becomes a problem, add a shared secret in `src/config.ts` and check it in `apps_script.gs` (`if (body.secret !== "..." ) return error`).
