import type { SiteContent } from '../content/types';

export class ApiError extends Error {
  status: number;
  code: string;
  field?: string;

  constructor(status: number, code: string, field?: string) {
    super(code);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.field = field;
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const headers: Record<string, string> = { ...((init?.headers as Record<string, string> | undefined) ?? {}) };
  if (init?.body) headers['Content-Type'] = 'application/json';
  const response = await fetch(path, { ...init, headers });
  let data: unknown = null;
  try {
    data = await response.json();
  } catch {}
  if (!response.ok) {
    let code = 'request_failed';
    let field: string | undefined;
    if (data && typeof data === 'object') {
      if ('error' in data && typeof (data as { error: unknown }).error === 'string') {
        code = (data as { error: string }).error;
      }
      if ('field' in data && typeof (data as { field: unknown }).field === 'string') {
        field = (data as { field: string }).field;
      }
    }
    throw new ApiError(response.status, code, field);
  }
  return data as T;
}

export function fetchContent(): Promise<SiteContent> {
  return request<SiteContent>('/api/content', { cache: 'no-store' });
}

export function adminSession(): Promise<{ authenticated: boolean }> {
  return request<{ authenticated: boolean }>('/api/admin/session', { cache: 'no-store' });
}

export function adminLogin(password: string): Promise<{ authenticated: boolean }> {
  return request<{ authenticated: boolean }>('/api/admin/login', {
    method: 'POST',
    body: JSON.stringify({ password }),
  });
}

export function adminLogout(): Promise<{ ok: boolean }> {
  return request<{ ok: boolean }>('/api/admin/logout', { method: 'POST', body: JSON.stringify({}) });
}

export function adminSaveContent(content: SiteContent): Promise<{ ok: boolean; updatedAt: number }> {
  return request<{ ok: boolean; updatedAt: number }>('/api/admin/content', {
    method: 'PUT',
    body: JSON.stringify(content),
  });
}
