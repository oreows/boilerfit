import net from 'node:net';
import type { ScitePaper } from '../src/types/fitness.ts';

export const DEFAULT_SCITE_ENDPOINT =
  process.env.SCITE_API_URL || 'https://api.scite.ai/api_partner/search';

function isPrivateOrLoopbackHost(hostname: string): boolean {
  const lower = hostname.toLowerCase();
  if (
    lower === 'localhost' ||
    lower === '127.0.0.1' ||
    lower === '::1' ||
    lower === '0.0.0.0' ||
    lower.endsWith('.local') ||
    lower.endsWith('.internal')
  ) {
    return true;
  }

  if (net.isIPv4(lower)) {
    const parts = lower.split('.').map(Number);
    const [a, b] = parts;
    if (a === 10) return true;
    if (a === 127) return true;
    if (a === 0) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
  }

  if (net.isIPv6(lower)) {
    if (lower === '::1' || lower.startsWith('fe80:') || lower.startsWith('fc') || lower.startsWith('fd')) {
      return true;
    }
  }

  return false;
}

export function validateSciteEndpoint(rawUrl?: string): { valid: true; url: URL } | { valid: false; reason: string } {
  const candidate = (rawUrl || DEFAULT_SCITE_ENDPOINT).trim();
  let parsed: URL;
  try {
    parsed = new URL(candidate);
  } catch {
    return { valid: false, reason: 'Invalid Scite endpoint URL format.' };
  }

  if (parsed.protocol !== 'https:') {
    return { valid: false, reason: 'Scite endpoint URL must use https://.' };
  }

  if (isPrivateOrLoopbackHost(parsed.hostname)) {
    return { valid: false, reason: 'Scite endpoint host cannot point to a private or local network address.' };
  }

  return { valid: true, url: parsed };
}

function extractAuthors(rawAuthors: unknown): string[] {
  if (!Array.isArray(rawAuthors)) return [];
  return rawAuthors
    .slice(0, 6)
    .map((a) => {
      if (typeof a === 'string') return a;
      if (a && typeof a === 'object') {
        const obj = a as Record<string, unknown>;
        if (typeof obj.name === 'string') return obj.name;
        const given = typeof obj.given === 'string' ? obj.given : '';
        const family = typeof obj.family === 'string' ? obj.family : '';
        return `${given} ${family}`.trim();
      }
      return '';
    })
    .filter(Boolean);
}

function toNumber(val: unknown): number {
  const n = Number(val);
  return Number.isFinite(n) && n >= 0 ? n : 0;
}

export function normalizeScitePapers(payload: unknown, limit = 5): ScitePaper[] {
  if (!payload || typeof payload !== 'object') return [];
  const obj = payload as Record<string, unknown>;
  const rawList =
    (Array.isArray(obj.results) && obj.results) ||
    (Array.isArray(obj.hits) && obj.hits) ||
    (Array.isArray(obj.data) && obj.data) ||
    (Array.isArray(obj.papers) && obj.papers) ||
    (Array.isArray(payload) ? payload : []);

  return rawList.slice(0, limit).map((item, idx) => {
    const rec = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
    const tally =
      (rec.tally as Record<string, unknown>) ||
      (rec.tallies as Record<string, unknown>) ||
      (rec.citations as Record<string, unknown>) ||
      rec;

    const doi = typeof rec.doi === 'string' ? rec.doi : undefined;
    const rawUrl =
      typeof rec.url === 'string'
        ? rec.url
        : doi
          ? `https://scite.ai/reports/${encodeURIComponent(doi)}`
          : undefined;

    const safeUrl =
      rawUrl && (rawUrl.startsWith('https://') || rawUrl.startsWith('http://'))
        ? rawUrl
        : undefined;

    return {
      id: String(rec.id || doi || `scite_${idx}`),
      title: String(rec.title || 'Untitled Research Paper'),
      authors: extractAuthors(rec.authors),
      year: rec.year ? Number(rec.year) || null : null,
      journal: typeof rec.journal === 'string' ? rec.journal : typeof rec.venue === 'string' ? rec.venue : undefined,
      doi,
      url: safeUrl,
      supporting: toNumber(tally.supporting ?? tally.supportingCount ?? rec.supporting),
      mentioning: toNumber(tally.mentioning ?? tally.mentioningCount ?? rec.mentioning),
      contrasting: toNumber(tally.contrasting ?? tally.contrastingCount ?? rec.contrasting ?? tally.contradicting),
      snippet: typeof rec.abstract === 'string'
        ? rec.abstract.slice(0, 280)
        : typeof rec.snippet === 'string'
          ? rec.snippet.slice(0, 280)
          : undefined,
    };
  });
}

export interface SciteProxyResult {
  connected: boolean;
  configured: boolean;
  httpStatus: number;
  endpointUsed: string;
  preview: string;
  error?: string;
  papers: ScitePaper[];
}

export async function querySciteLiterature(params: {
  query: string;
  limit?: number;
  apiKeyOverride?: string;
  endpointOverride?: string;
}): Promise<SciteProxyResult> {
  const apiKey = (params.apiKeyOverride || process.env.SCITE_API_KEY || '').trim();
  const validated = validateSciteEndpoint(params.endpointOverride);

  if (!validated.valid) {
    return {
      connected: false,
      configured: Boolean(apiKey),
      httpStatus: 400,
      endpointUsed: params.endpointOverride || DEFAULT_SCITE_ENDPOINT,
      preview: validated.reason,
      error: validated.reason,
      papers: [],
    };
  }

  if (!apiKey) {
    return {
      connected: false,
      configured: false,
      httpStatus: 0,
      endpointUsed: validated.url.toString(),
      preview: 'No SCITE_API_KEY configured on the server or in Settings.',
      error: 'Scite API key is not configured.',
      papers: [],
    };
  }

  const limit = Math.max(1, Math.min(10, params.limit || 5));
  const targetUrl = new URL(validated.url.toString());
  if (!targetUrl.searchParams.has('term') && !targetUrl.searchParams.has('q')) {
    targetUrl.searchParams.set('term', params.query);
  }
  if (!targetUrl.searchParams.has('limit')) {
    targetUrl.searchParams.set('limit', String(limit));
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 9000);

  try {
    const upstream = await fetch(targetUrl.toString(), {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        Accept: 'application/json',
      },
      signal: controller.signal,
    });

    const rawText = await upstream.text();
    const preview = rawText.slice(0, 500);

    if (!upstream.ok) {
      return {
        connected: false,
        configured: true,
        httpStatus: upstream.status,
        endpointUsed: targetUrl.origin + targetUrl.pathname,
        preview: preview || upstream.statusText,
        error: `Scite returned HTTP ${upstream.status}`,
        papers: [],
      };
    }

    let parsed: unknown = null;
    try {
      parsed = JSON.parse(rawText);
    } catch {
      return {
        connected: false,
        configured: true,
        httpStatus: upstream.status,
        endpointUsed: targetUrl.origin + targetUrl.pathname,
        preview,
        error: 'Scite returned non-JSON response.',
        papers: [],
      };
    }

    const papers = normalizeScitePapers(parsed, limit);
    return {
      connected: true,
      configured: true,
      httpStatus: upstream.status,
      endpointUsed: targetUrl.origin + targetUrl.pathname,
      preview,
      papers,
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Network error calling Scite';
    return {
      connected: false,
      configured: true,
      httpStatus: 502,
      endpointUsed: targetUrl.origin + targetUrl.pathname,
      preview: message,
      error: message,
      papers: [],
    };
  } finally {
    clearTimeout(timeout);
  }
}
