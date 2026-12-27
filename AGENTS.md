# portfolio

Kael's personal portfolio — bilingual (ES default, EN toggle) single page plus a hidden `/admin` editor.
Live: https://kaeliv.dpdns.org (Worker `kael-portfolio`, custom domain on zone `kaeliv.dpdns.org`).

## Stack

- `src/`: React 19 + TS + Vite 8. No router library: `App.tsx` checks `location.pathname === '/admin'`.
- `worker/`: Hono on Cloudflare Workers, binding `DB` (D1 `portfolio-db`, id `79d64687-e34d-4326-96ca-e7ce4392c7b5`), `ASSETS` for the Vite build. `run_worker_first` only for `/api/*`, SPA fallback otherwise.
- `public/_headers`: CSP `default-src 'self'` — no inline script, no external CDN. Fonts are self-hosted woff2 in `public/fonts/`. `document.documentElement.classList.add('js')` in `main.tsx` gates reveal animations (they stay visible without JS).

## Content model

`src/content/defaultContent.json` is both the fallback content and the seed for admin defaults. Types in `src/content/types.ts`; UI copy (nav, labels, buttons) in `src/content/ui.ts` is not editable from admin.
Public page fetches `/api/content` on mount, updates `lang`, `title`, meta description, and supports ES/EN toggle stored in localStorage (`lang.ts`).

## Backend (do not change logic casually)

- `GET /api/content` → row id 1 from `site_content` or bundled defaults.
- `GET /api/admin/session` → 401/200.
- `POST /api/admin/login` → PBKDF2 check, rate limit 5 attempts / 15 min per IP hash in `login_attempts`, 30-day HMAC session cookie (`httpOnly, secure, sameSite=Strict`). Same-origin check via `Origin`.
- `POST /api/admin/logout`.
- `PUT /api/admin/content` → auth + `sanitizeContent` from `worker/content.ts`; validation errors return `{ error: 'invalid_content', field }`.
- Secrets: `ADMIN_PASSWORD_HASH` (generate with `node scripts/hash-password.mjs <pw>`) and `SESSION_SECRET`, set with `wrangler secret put` (values in `~/Proyectos/config/auth.md`). Local dev in `.dev.vars` (dummy password `test-pass-123`).
- Errors: `invalid_credentials`, `too_many_attempts`, `invalid_request`, `server_not_configured`, `unauthorized`, `forbidden`, `payload_too_large` (150k chars), `invalid_json`, `invalid_content`.

### Sanitizer limits (`worker/content.ts`)

- ids: `^[a-z0-9][a-z0-9-]{0,39}$`, unique within their list; localized fields non-empty trimmed (role ≤120, tagline ≤400, status ≤160, location ≤120, about ≤6000, project tagline ≤300, description ≤3000, seo title ≤120, seo description ≤300).
- `profile.email` must be a valid email; `avatarUrl` is `/...` or http(s).
- limits: socials ≤12 (icon in `github|mail|instagram|telegram|discord|link`), skillGroups ≤12 (≤30 items, 1–40 chars each), projects ≤30 (name ≤100, year ≤10, ≤20 tags ≤30 chars, order 0–999; image/repoUrl/demoUrl/releaseUrl optional local `/...` or http(s)).

## Frontend map

- `Home.tsx`: header (nav + ES/EN + mobile menu), hero with arch avatar, stack ticker, about (sticky facts + drop cap), projects (alternating editorial rows), stack ledger grid, contact panel (email + social rows; rows without URL copy the handle via clipboard with fallback + live region), footer. Sections reveal with IntersectionObserver on `[data-reveal]`.
- `Admin.tsx`: session gate → login card → panel. Tabs Perfil / Redes / Stack / Proyectos / SEO, sticky savebar with dirty tracking (JSON compare vs baseline), `beforeunload` guard, add/remove with confirm, immutable updates. `ListField` keeps local text state for comma lists (tags, skills) and joins/splits on comma. `ApiError.field` is surfaced under the savebar as a validation hint.
- `src/lib/api.ts`: fetch helpers with credentials, JSON error mapping.
- `src/components/Icons.tsx`: inline SVG icons (brands + stroke UI icons).

## Design

Palette: bg `#0b0812`, accent `#C58BF2`, text near-white. Display font Instrument Serif (normal + italic), body Instrument Sans var. Project covers `public/projects/*.webp` 1200×750; `og.png` 1200×630; `avatar.png` arch-cropped by CSS. Breakpoints: desktop editorial grid ≥900px, mobile stacked below; no horizontal overflow at 1366×625 and 390×844. Reduced motion disables reveals/transitions.

## Deploy

```sh
export CLOUDFLARE_API_TOKEN=...   # auth.md
export CLOUDFLARE_ACCOUNT_ID=b7ccd04fa7c5cd02effd43406b25e4a7
npm run deploy
```

Latest prod deploy 12-27 (version `dea31420-2c29-4a5a-a76a-6bd287729810`). Custom domain resolves to the worker; D1 remote has migration `0001_init.sql`.

## STATUS 12-27

- Complete redesign/rework delivered: full bilingual site, working `/admin`, og image, project covers, fonts, error states.
- Local dev: `wrangler dev --port 8787` serves old `dist/` unless `npm run dev` proxies Vite; verify changes with a fresh `npm run build`.
- Known: Cloudflare Web Analytics beacon is blocked by the strict CSP (`script-src 'self'`) — harmless console message; allow `https://static.cloudflareinsights.com` only if analytics is wanted.
- Pending: Kael changes production password if desired; optional: captions etc. none for this project.

- **Admin password (12-27)**: `Kael2212` (saved in `config/auth.md`). Regenerated 12-27: secret piped via `printf '%s'` because shell expansion corrupts the `$` in pbkdf2 hash. On password change: `node scripts/hash-password.mjs '<pw>'` then `printf '%s' "$HASH" | npx wrangler secret put ADMIN_PASSWORD_HASH`.
