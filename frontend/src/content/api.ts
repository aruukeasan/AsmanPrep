import { buildContent, type Content, type ContentPayload } from './build';

/**
 * Address of the Python backend, e.g. http://localhost:8000. Set it in frontend/.env.local:
 *   VITE_API_URL=http://localhost:8000
 * Empty = the website uses its built-in demo data (as on Vercel until the server is online).
 */
export const API_URL = (import.meta.env.VITE_API_URL ?? '').replace(/\/+$/, '');

/** How long to wait for the server before showing the demo data instead. */
const TIMEOUT_MS = 5000;

function looksLikePayload(data: unknown): data is ContentPayload {
  if (typeof data !== 'object' || data === null) return false;
  const d = data as Record<string, unknown>;
  return ['questions', 'diagnosticQuestionIds', 'passages', 'tutors', 'groups', 'packages'].every(
    (key) => Array.isArray(d[key]),
  );
}

/** Load the catalog from the server. Returns null if it fails for any reason. */
export async function fetchContent(): Promise<Content | null> {
  if (!API_URL) return null;
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const response = await fetch(`${API_URL}/api/content/`, { signal: controller.signal });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const data: unknown = await response.json();
    if (!looksLikePayload(data)) throw new Error('unexpected answer');
    const content = buildContent(data, 'server');
    if (!content) throw new Error('no diagnostic questions or packages');
    return content;
  } catch (error) {
    console.warn('[content] Could not load from the server, using demo data:', error);
    return null;
  } finally {
    window.clearTimeout(timer);
  }
}
