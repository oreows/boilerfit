export async function parseJsonResponse<T = Record<string, unknown>>(res: Response): Promise<T> {
  const rawText = await res.text();
  const trimmed = rawText.trim();
  const contentType = (res.headers.get('content-type') || '').toLowerCase();

  const looksLikeHtml =
    /^<!doctype/i.test(trimmed) ||
    /^<html/i.test(trimmed) ||
    (contentType.includes('text/html') && trimmed.startsWith('<'));

  if (looksLikeHtml) {
    throw new Error(
      `The backend API returned an HTML page instead of JSON (HTTP ${res.status}). Ensure the BoilerFit server is running and handling /api requests.`
    );
  }

  if (!trimmed) {
    if (!res.ok) {
      throw new Error(`Request failed (HTTP ${res.status}).`);
    }
    throw new Error('Server returned an empty response instead of JSON.');
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(trimmed);
  } catch {
    throw new Error(`Server returned invalid JSON (HTTP ${res.status}).`);
  }

  if (!res.ok) {
    const errObj =
      parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : null;
    const msg =
      (errObj && typeof errObj.error === 'string' && errObj.error) ||
      (errObj && typeof errObj.message === 'string' && errObj.message) ||
      `Request failed (HTTP ${res.status}).`;
    throw new Error(msg);
  }

  return parsed as T;
}

export async function assertEventStreamResponse(res: Response): Promise<void> {
  if (!res.ok) {
    await parseJsonResponse(res);
    throw new Error(`Request failed (HTTP ${res.status}).`);
  }

  const contentType = (res.headers.get('content-type') || '').toLowerCase();
  if (contentType.includes('text/html')) {
    throw new Error(
      'The backend API returned an HTML page instead of an event stream. Ensure the BoilerFit server is running and handling /api requests.'
    );
  }
}

export function parseSseDataLine(dataLine: string): Record<string, unknown> | null {
  const trimmed = dataLine.trim();
  if (!trimmed) return null;
  try {
    const parsed = JSON.parse(trimmed);
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}
