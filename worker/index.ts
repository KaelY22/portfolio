import { Hono } from 'hono';
import type { Context } from 'hono';
import { deleteCookie, getCookie, setCookie } from 'hono/cookie';
import defaultContent from '../src/content/defaultContent.json';
import type { SiteContent } from '../src/content/types';
import {
  createSessionToken,
  hashIp,
  SESSION_COOKIE,
  SESSION_TTL_SECONDS,
  verifyPassword,
  verifySessionToken,
} from './auth';
import { ContentError, sanitizeContent } from './content';

type Env = {
  DB: D1Database;
  ASSETS: Fetcher;
  ADMIN_PASSWORD_HASH: string;
  SESSION_SECRET: string;
};

type AppContext = Context<{ Bindings: Env }>;

const DEFAULT_CONTENT = defaultContent as SiteContent;
const MAX_BODY_CHARS = 150000;
const MAX_LOGIN_ATTEMPTS = 5;
const LOGIN_LOCK_MS = 15 * 60 * 1000;

const app = new Hono<{ Bindings: Env }>();

function sameOrigin(c: AppContext): boolean {
  const origin = c.req.header('Origin');
  if (!origin) return true;
  try {
    return new URL(origin).host === new URL(c.req.url).host;
  } catch {
    return false;
  }
}

async function isAuthenticated(c: AppContext): Promise<boolean> {
  const token = getCookie(c, SESSION_COOKIE);
  if (!token) return false;
  return verifySessionToken(token, c.env.SESSION_SECRET);
}

async function readBody(c: AppContext): Promise<unknown> {
  const text = await c.req.text();
  if (text.length > MAX_BODY_CHARS) throw new ContentError('payload_too_large');
  try {
    return JSON.parse(text);
  } catch {
    throw new ContentError('invalid_json');
  }
}

app.get('/api/health', (c) => c.json({ ok: true, service: 'kael-portfolio', version: 1 }));

app.get('/api/content', async (c) => {
  const row = await c.env.DB.prepare('SELECT data FROM site_content WHERE id = 1').first<{ data: string }>();
  if (!row) return c.json(DEFAULT_CONTENT);
  try {
    return c.json(JSON.parse(row.data) as SiteContent);
  } catch {
    return c.json(DEFAULT_CONTENT);
  }
});

app.get('/api/admin/session', async (c) => {
  if (!(await isAuthenticated(c))) return c.json({ error: 'unauthorized' }, 401);
  return c.json({ authenticated: true });
});

app.post('/api/admin/login', async (c) => {
  if (!sameOrigin(c)) return c.json({ error: 'forbidden' }, 403);
  if (typeof c.env.ADMIN_PASSWORD_HASH !== 'string' || typeof c.env.SESSION_SECRET !== 'string') {
    return c.json({ error: 'server_not_configured' }, 500);
  }

  const ipHash = await hashIp(c.env.SESSION_SECRET, c.req.header('CF-Connecting-IP') ?? 'local');
  const now = Date.now();
  const attempt = await c.env.DB.prepare('SELECT attempts, reset_at FROM login_attempts WHERE ip_hash = ?')
    .bind(ipHash)
    .first<{ attempts: number; reset_at: number }>();

  if (attempt && attempt.reset_at > now && attempt.attempts >= MAX_LOGIN_ATTEMPTS) {
    c.header('Retry-After', String(Math.ceil((attempt.reset_at - now) / 1000)));
    return c.json({ error: 'too_many_attempts' }, 429);
  }

  let body: unknown;
  try {
    body = await readBody(c);
  } catch {
    return c.json({ error: 'invalid_request' }, 400);
  }

  const password =
    typeof body === 'object' &&
    body !== null &&
    typeof (body as Record<string, unknown>).password === 'string'
      ? ((body as Record<string, unknown>).password as string)
      : '';
  const valid =
    password.length > 0 &&
    password.length <= 200 &&
    (await verifyPassword(password, c.env.ADMIN_PASSWORD_HASH));

  if (!valid) {
    const active = attempt && attempt.reset_at > now;
    if (active) {
      await c.env.DB.prepare('UPDATE login_attempts SET attempts = attempts + 1 WHERE ip_hash = ?')
        .bind(ipHash)
        .run();
    } else {
      await c.env.DB.prepare(
        'INSERT INTO login_attempts (ip_hash, attempts, reset_at) VALUES (?, 1, ?) ON CONFLICT(ip_hash) DO UPDATE SET attempts = 1, reset_at = excluded.reset_at',
      )
        .bind(ipHash, now + LOGIN_LOCK_MS)
        .run();
    }
    return c.json({ error: 'invalid_credentials' }, 401);
  }

  await c.env.DB.prepare('DELETE FROM login_attempts WHERE ip_hash = ?').bind(ipHash).run();
  const token = await createSessionToken(c.env.SESSION_SECRET);
  setCookie(c, SESSION_COOKIE, token, {
    httpOnly: true,
    secure: true,
    sameSite: 'Strict',
    path: '/',
    maxAge: SESSION_TTL_SECONDS,
  });
  return c.json({ authenticated: true });
});

app.post('/api/admin/logout', (c) => {
  if (!sameOrigin(c)) return c.json({ error: 'forbidden' }, 403);
  deleteCookie(c, SESSION_COOKIE, { path: '/', secure: true, httpOnly: true, sameSite: 'Strict' });
  return c.json({ ok: true });
});

app.put('/api/admin/content', async (c) => {
  if (!(await isAuthenticated(c))) return c.json({ error: 'unauthorized' }, 401);
  if (!sameOrigin(c)) return c.json({ error: 'forbidden' }, 403);

  let body: unknown;
  try {
    body = await readBody(c);
  } catch (error) {
    if (error instanceof ContentError && error.message === 'payload_too_large') {
      return c.json({ error: 'payload_too_large' }, 413);
    }
    return c.json({ error: 'invalid_json' }, 400);
  }

  let content: SiteContent;
  try {
    content = sanitizeContent(body);
  } catch (error) {
    if (error instanceof ContentError) return c.json({ error: 'invalid_content', field: error.message }, 400);
    throw error;
  }

  const updatedAt = Date.now();
  await c.env.DB.prepare(
    'INSERT INTO site_content (id, data, updated_at) VALUES (1, ?, ?) ON CONFLICT(id) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at',
  )
    .bind(JSON.stringify(content), updatedAt)
    .run();
  return c.json({ ok: true, updatedAt });
});

app.notFound((c) => c.json({ error: 'not_found' }, 404));

app.onError((error, c) => {
  console.error(error instanceof Error ? error.message : 'unknown_error');
  return c.json({ error: 'internal_error' }, 500);
});

export default app;
