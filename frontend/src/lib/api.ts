/**
 * Talking to the Python server. All addresses start with /api/ on the website's own address:
 * on Vercel, vercel.json passes them on to the server (Render); locally, vite.config.ts passes
 * them on to `python manage.py runserver`. Same address = login cookies just work.
 */

/** Error codes from the server ({"errors": {"phone": "phone_taken"}}) plus our own. */
export type ApiErrors = Record<string, string>;

export type ApiResult<T> = { ok: true; data: T } | { ok: false; status: number; errors: ApiErrors };

const DEFAULT_TIMEOUT_MS = 20000;

/** Django puts the CSRF token in a cookie; forms (POST) must send it back in a header. */
function csrfToken(): string {
  const match = document.cookie.match(/(?:^|;\s*)csrftoken=([^;]+)/);
  return match ? decodeURIComponent(match[1]) : '';
}

export async function apiFetch<T>(
  path: string,
  {
    method = 'GET',
    body,
    timeoutMs = DEFAULT_TIMEOUT_MS,
  }: { method?: string; body?: unknown; timeoutMs?: number } = {},
): Promise<ApiResult<T>> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(path, {
      method,
      credentials: 'same-origin',
      signal: controller.signal,
      headers: {
        Accept: 'application/json',
        ...(body !== undefined && { 'Content-Type': 'application/json' }),
        ...(method !== 'GET' && { 'X-CSRFToken': csrfToken() }),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
    // 502–504: the server is asleep (free plan) or restarting.
    if (response.status >= 502 && response.status <= 504) {
      return { ok: false, status: response.status, errors: { form: 'server_unavailable' } };
    }
    const data: unknown = await response.json().catch(() => null);
    if (response.ok) return { ok: true, data: data as T };
    const errors =
      data && typeof data === 'object' && 'errors' in data
        ? ((data as { errors: ApiErrors }).errors ?? {})
        : {};
    return {
      ok: false,
      status: response.status,
      errors: Object.keys(errors).length ? errors : { form: 'unknown' },
    };
  } catch {
    // No connection, or it took too long.
    return { ok: false, status: 0, errors: { form: 'server_unavailable' } };
  } finally {
    window.clearTimeout(timer);
  }
}
