# Premier Blog · Frontend

The web client for Premier Blog: a **Vite** + **React 19** + **TypeScript** app with **Tailwind CSS**, **TanStack Query**, and **React Router**. Forms use **React Hook Form** and **Zod**; UI primitives follow **shadcn** patterns. Content is rendered safely with **DOMPurify** for HTML previews.

---

### Getting started

From the repository root (workspaces):

```bash
npm install
npm run dev:frontend
```

Or from this directory:

```bash
npm install
npm run dev
```

Copy **`.env.example`** to **`.env`** and adjust values. For day-to-day development against a local Worker, keep the default API base so Vite can proxy requests.

---

### Environment

| Variable | Purpose |
|----------|---------|
| `VITE_API_URL` | API base URL. Use `/api` locally so Vite proxies to the Worker (see `vite.config.ts`). For **Cloudflare Pages** or any static host, set this to your Worker’s public URL, including `/api` if that’s how you route (e.g. `https://your-worker.workers.dev/api`). |
| `VITE_ENABLE_MSW` | Set to `false` to use the real API instead of the Mock Service Worker in the browser. |

> **Tip:** If the browser reports CORS errors in production, the Worker’s allowed origins must include your Pages URL—see the backend README.

---

### Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start Vite with HMR |
| `npm run build` | Typecheck + production bundle |
| `npm run preview` | Serve the production build locally |
| `npm run lint` | Run ESLint |

---

### Production build

```bash
npm run build
```

Output is written to **`dist/`**. Point your host (e.g. Cloudflare Pages) at that folder. Set **`VITE_API_URL`** at **build time** to the deployed Worker URL so the client calls the correct API.

---

<p align="center">
  <sub>Dark-first UI · Accessible components · Edge-ready static assets</sub>
</p>
