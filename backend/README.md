# Premier Blog · API

HTTP API served by **Hono** on **Cloudflare Workers**, backed by **D1** (SQLite at the edge). Routes live under **`/api/*`**. The contract matches the SPA’s expectations: JSON shapes, auth via **JWT** (`Authorization: Bearer …`), and PBKDF2 password hashes with **Web Crypto**.

---

### What’s inside

- **Auth** — Register, login, session-style vs “remember me” token lifetime, forgot/reset password (reset tokens are logged in dev; wire email in production).
- **Posts** — Public and private visibility, tags, HTML body, cover image URL, share links, and per-user limits enforced from settings.
- **Admin** — Moderation, activity logs, and platform settings (e.g. max posts per user).

Policy helpers keep **who can read a post** consistent between list, detail, and admin flows.

---

### Prerequisites

- **Node.js 18+** and npm  
- A **Cloudflare** account if you use remote D1 or deploy the Worker  

Wrangler is a dev dependency of this package.

---

### Local development

1. **JWT secret** — Copy **`.dev.vars.example`** to **`.dev.vars`**, set a long random **`JWT_SECRET`** (32+ characters). Never commit `.dev.vars`.

2. **D1 database** — Create a database once and put its `database_id` in **`wrangler.toml`** under the D1 binding.

3. **Migrations & seed (local)**

   ```bash
   npm run db:migrate:local
   npm run db:seed:local   # optional
   ```

4. **Run the Worker**

   ```bash
   npm run dev
   ```

   Default: **http://127.0.0.1:8787**

Seed accounts (if you used the sample seed) use password **`password123`** for the demo emails.

---

### Deploy & remote D1

```bash
npm run db:migrate:remote
# optional:
npm run db:seed:remote
npx wrangler secret put JWT_SECRET
npm run deploy
```

Set **`FRONTEND_URL`** and **`CORS_ORIGIN`** for your deployed site. **`CORS_ORIGIN`** must include the exact browser origin of your SPA (e.g. `https://your-app.pages.dev`). You can pass **comma-separated** origins to allow both production and local dev:

```text
https://your-app.pages.dev,http://localhost:5173
```

Without a matching origin, browsers block responses even when the Worker returns **200**.

Redeploy the Worker after changing variables in the dashboard.

---

### Environment & bindings

| Name | Role |
|------|------|
| **`DB`** | D1 binding — SQL data |
| **`JWT_SECRET`** | Secret (via `wrangler secret` or `.dev.vars`) — HMAC key for JWTs |
| **`FRONTEND_URL`** | Base URL for share links; comma-separated if you use multiple bases |
| **`CORS_ORIGIN`** | Allowed `Origin` values for CORS; comma-separated list supported |

---

### Forgot password in production

`POST /api/auth/forgot-password` stores a hashed token and returns `{ ok: true }`. In development, Wrangler logs a recoverable token for testing. In production, send email (Resend, Mailchannels, etc.) with a link to your SPA’s reset route.

---

### Data model (overview)

Users, posts (with visibility and admin moderation flags), activity logs, password reset tokens, share links, and app settings (e.g. **max posts per user**) live in D1. Schema changes go through versioned SQL migrations.

---

<p align="center">
  <sub>Edge JWT · D1 at the edge · CORS-aware by design</sub>
</p>