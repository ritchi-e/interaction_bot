# Phonwa static landing (Vercel)

Always-on marketing site for **https://24phonwa.online**. Same homepage, privacy, and terms as the main frontend — no GPU, Django, or voice stack.

Walkthrough / contact CTAs go to `/contact`. Submissions are emailed to **hellophonwa@gmail.com** via [Web3Forms](https://web3forms.com) (free).

1. Create an access key at https://web3forms.com (use `hellophonwa@gmail.com`)
2. Set `NEXT_PUBLIC_WEB3FORMS_ACCESS_KEY` in Vercel → Project → Settings → Environment Variables
3. Redeploy

Public contact address on the site is **hello@24phonwa.online**. Point domain MX / forwarding so that mailbox delivers to `hellophonwa@gmail.com`.

## Live now

Production URL (already deployed):

- https://landing-kappa-taupe-38.vercel.app

Vercel project: `landing` (team: Richard David's projects)

## Point 24phonwa.online at Vercel

Domain is already attached in Vercel. DNS is still on **GoDaddy** (`domaincontrol.com`), so update records there:

### Option A — A records (keep GoDaddy nameservers)

In GoDaddy DNS for `24phonwa.online`, remove parking/A records that point elsewhere, then add:

| Type | Name | Value        |
|------|------|--------------|
| A    | `@`  | `216.198.79.1` |
| A    | `@`  | `64.29.17.1` |

For `www` (optional):

| Type  | Name  | Value                         |
|-------|-------|-------------------------------|
| CNAME | `www` | `cname.vercel-dns.com`        |

### Option B — Vercel nameservers

At GoDaddy, set nameservers to:

- `ns1.vercel-dns.com`
- `ns2.vercel-dns.com`

Then wait for DNS (often 5–30 minutes, sometimes up to 48h). Check with:

```bash
cd landing
npx vercel domains verify 24phonwa.online
```

## Local

```bash
cd landing
npm run sync          # refresh copy from ../frontend
npm install
npm run build         # static files → out/
npx serve out
```

## Redeploy after homepage changes

```bash
cd landing
npm run sync
npx vercel --prod
```

If Vercel Root Directory is set to `landing` (for GitHub deploys from this monorepo), run production deploys from the **repo root** while linked to the `landing` project — not from inside `landing/` alone.

## Env

| Variable               | Value                   |
|------------------------|-------------------------|
| `NEXT_PUBLIC_APP_URL`  | `https://phonwa.online` |
