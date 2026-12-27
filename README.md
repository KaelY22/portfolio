# Portfolio

Personal portfolio at [kaeliv.dpdns.org](https://kaeliv.dpdns.org): bilingual (ES/EN) editorial site + hidden `/admin` panel to edit every piece of content.

- **Frontend**: React 19 + TypeScript + Vite 8, self-hosted fonts (Instrument Serif / Instrument Sans), no UI framework.
- **Backend**: Cloudflare Worker (Hono) serving the built assets + a small JSON API, D1 for content and login rate limiting.
- **Deploy**: GitHub → Cloudflare Workers (static assets + worker), custom domain `kaeliv.dpdns.org`.

## Structure

```
src/
  pages/Home.tsx      public site
  pages/Admin.tsx     /admin content editor
  content/            default content JSON, types, UI strings
  styles/             global tokens, site, admin
  lib/                api client, language storage
worker/
  index.ts            routes: /api/content, /api/admin/*
  auth.ts             PBKDF2 password check + HMAC session tokens
  content.ts          payload sanitizer/validator
scripts/
  hash-password.mjs   generates ADMIN_PASSWORD_HASH
migrations/           D1 schema
public/               favicon, avatar, og image, project covers, fonts
```

## Commands

```sh
npm install
npm run typecheck
npm run dev          # Vite only (proxies /api to :8787)
npm run dev:api      # wrangler dev on :8787
npm run build
npm run deploy       # build + wrangler deploy
npm run db:migrate   # apply migrations to remote D1
node scripts/hash-password.mjs <password>
```

Local dev needs `.dev.vars` (gitignored) with `ADMIN_PASSWORD_HASH` and `SESSION_SECRET`, and `wrangler d1 migrations apply portfolio-db --local` once.

## Admin

`/admin` logs in with the password whose hash lives in the Worker secret `ADMIN_PASSWORD_HASH`. Sessions are HTTP-only cookies signed with `SESSION_SECRET` (30 days). Saving validates and sanitizes the whole document server-side; the public site reads it from `/api/content` and falls back to the bundled defaults.
