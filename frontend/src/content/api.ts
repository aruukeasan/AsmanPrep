import { apiFetch } from '../lib/api';
import { buildContent, type Content, type ContentPayload } from './build';

/** How long to wait for the server before showing the demo data instead. */
const TIMEOUT_MS = 5000;

function looksLikePayload(data: unknown): data is ContentPayload {
  if (typeof data !== 'object' || data === null) return false;
  const d = data as Record<string, unknown>;
  return ['questions', 'diagnosticQuestionIds', 'passages', 'tutors', 'groups', 'packages'].every(
    (key) => Array.isArray(d[key]),
  );
}

/** Load the catalog from the server (/api/content/). Returns null if it fails for any reason. */
export async function fetchContent(): Promise<Content | null> {
  const result = await apiFetch<unknown>('/api/content/', { timeoutMs: TIMEOUT_MS });
  if (!result.ok) {
    console.warn('[content] Server did not answer, using demo data:', result.status, result.errors);
    return null;
  }
  const content = looksLikePayload(result.data) ? buildContent(result.data, 'server') : null;
  if (!content) console.warn('[content] Unexpected answer from the server, using demo data');
  return content;
}
