# Premier Blog

A full-stack blogging platform: a React single-page app paired with a **Cloudflare Workers** API and **D1** database. Auth, posts (public and private), search, profiles, sharing, exports, and admin tools—built for clarity and deployability on Cloudflare’s edge.

---

### Quick start

```bash
npm install
```

Run the API and the app in separate terminals (the dev server proxies API calls to the Worker):

```bash
npm run dev:backend
```

```bash
npm run dev:frontend
```

Open the URL Vite prints (typically **http://localhost:5173**). The Worker listens on **http://127.0.0.1:8787** by default.

For database setup, secrets, migrations, and deployment, see the backend guide. For frontend env vars, MSW, and production builds, see the frontend guide.

| Guide | Focus |
|--------|--------|
| [**Backend →**](backend/README.md) | D1, Wrangler, JWT, CORS, deploy |
| [**Frontend →**](frontend/README.md) | Vite, env, API URL, build |

---

### Requirements

**Node.js 18+** and npm. Wrangler is used via the backend workspace—no global install required.

---

### Root scripts

| Command | What it runs |
|---------|----------------|
| `npm run dev:frontend` | Vite dev server |
| `npm run dev:backend` | Worker with `wrangler dev` |
| `npm run build` | Production build of the frontend |
| `npm run lint` | ESLint in the frontend workspace |

---

<p align="center">
  <sub>Premier Studios · Premier Blog</sub>
</p>
