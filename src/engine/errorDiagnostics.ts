export type DiagnosticCategory = 'webgl' | 'runtime' | 'sync' | 'checkout' | 'audio';

export interface DiagnosticEvent {
  id: string;
  category: DiagnosticCategory;
  source: string;
  message: string;
  code?: string;
  status?: number;
  timestampIso: string;
}

export interface ClientDiagnosticInput {
  category: DiagnosticCategory;
  source: string;
  message: string;
  code?: string;
  status?: number;
  timestampIso?: string;
}

export const MAX_DIAGNOSTIC_EVENTS = 25;
const ALLOWED_CATEGORIES: ReadonlySet<DiagnosticCategory> = new Set([
  'webgl',
  'runtime',
  'sync',
  'checkout',
  'audio',
]);

const recentDiagnosticsBuffer: DiagnosticEvent[] = [];
const recentSendTimestamps = new Map<string, number>();
const DIAGNOSTIC_THROTTLE_MS = 10_000;

export function redactSensitiveDiagnosticText(raw: string, maxLength = 220): string {
  const input = typeof raw === 'string' ? raw : String(raw ?? '');
  if (!input.trim()) return 'Unknown client issue';

  const firstLine = input
    .replace(/\r\n?/g, '\n')
    .split('\n')[0]
    .trim();

  const redacted = firstLine
    // Strip bearer tokens and JWTs
    .replace(/\bBearer\s+[A-Za-z0-9\-._~+/]+=*/gi, 'Bearer [redacted-token]')
    .replace(/\beyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}(?:\.[A-Za-z0-9_-]{8,})?/g, '[redacted-jwt]')
    // Strip key=value secrets, passwords, tokens, TXIDs
    .replace(
      /\b(password|passcode|secret|api[_-]?key|token|txid|signature)\s*[:=]\s*[^\s,;]+/gi,
      '$1=[redacted]'
    )
    // Strip email addresses
    .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, '[redacted-email]')
    // Strip 64-hex TRON TXIDs or private keys
    .replace(/\b[a-f0-9]{64}\b/gi, '[redacted-txid]')
    // Strip query params from URLs
    .replace(/https?:\/\/([^\s/?#]+)(\/[^\s?#]*)?\?[^\s]+/gi, 'https://$1$2?[redacted-query]')
    // Strip local filesystem stack paths
    .replace(/(?:\/[A-Za-z0-9._-]+){3,}/g, '[path]')
    .replace(/[A-Za-z]:\\(?:[^\\\s]+\\)+[^\\\s]+/g, '[path]')
    .replace(/\s+/g, ' ')
    .trim();

  if (!redacted) return 'Unknown client issue';
  return redacted.length > maxLength ? `${redacted.slice(0, maxLength - 3)}...` : redacted;
}

export function sanitizeDiagnosticPayload(raw: unknown): Omit<DiagnosticEvent, 'id'> | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const obj = raw as Partial<ClientDiagnosticInput>;
  const category: DiagnosticCategory = ALLOWED_CATEGORIES.has(obj.category as DiagnosticCategory)
    ? (obj.category as DiagnosticCategory)
    : 'runtime';
  const rawSource = typeof obj.source === 'string' ? obj.source.trim() : 'app';
  const source =
    redactSensitiveDiagnosticText(rawSource || 'app', 48).replace(/[^a-zA-Z0-9._:/ -]/g, '') ||
    'app';
  const rawMessage = typeof obj.message === 'string' ? obj.message : '';
  if (!rawMessage.trim()) return null;
  const message = redactSensitiveDiagnosticText(rawMessage, 220);

  const code =
    typeof obj.code === 'string' && obj.code.trim()
      ? obj.code
          .trim()
          .slice(0, 40)
          .replace(/[^a-zA-Z0-9._-]/g, '')
      : undefined;
  const status =
    typeof obj.status === 'number' && Number.isFinite(obj.status) && obj.status >= 100 && obj.status <= 599
      ? Math.round(obj.status)
      : undefined;
  const timestampIso =
    typeof obj.timestampIso === 'string' && !Number.isNaN(Date.parse(obj.timestampIso))
      ? new Date(Date.parse(obj.timestampIso)).toISOString()
      : new Date().toISOString();

  return {
    category,
    source,
    message,
    ...(code ? { code } : {}),
    ...(status !== undefined ? { status } : {}),
    timestampIso,
  };
}

export function recordClientDiagnostic(input: ClientDiagnosticInput): DiagnosticEvent | null {
  const clean = sanitizeDiagnosticPayload(input);
  if (!clean) return null;

  const event: DiagnosticEvent = {
    id: `diag-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    ...clean,
  };

  recentDiagnosticsBuffer.push(event);
  if (recentDiagnosticsBuffer.length > MAX_DIAGNOSTIC_EVENTS) {
    recentDiagnosticsBuffer.splice(0, recentDiagnosticsBuffer.length - MAX_DIAGNOSTIC_EVENTS);
  }
  return event;
}

export function getClientDiagnosticsSnapshot(): DiagnosticEvent[] {
  return [...recentDiagnosticsBuffer];
}

export function clearClientDiagnosticsSnapshot(): void {
  recentDiagnosticsBuffer.length = 0;
  recentSendTimestamps.clear();
}

export function reportClientDiagnostic(input: ClientDiagnosticInput): DiagnosticEvent | null {
  const event = recordClientDiagnostic(input);
  if (!event) return null;

  if (typeof window === 'undefined' || typeof fetch !== 'function') {
    return event;
  }

  const dedupeKey = `${event.category}:${event.source}:${event.code ?? ''}:${event.status ?? ''}`;
  const now = Date.now();
  const lastSent = recentSendTimestamps.get(dedupeKey) ?? 0;
  if (now - lastSent < DIAGNOSTIC_THROTTLE_MS) {
    return event;
  }
  recentSendTimestamps.set(dedupeKey, now);

  try {
    void fetch('/api/diagnostics/client-error', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Requested-With': 'CatenglishApp',
      },
      body: JSON.stringify({
        category: event.category,
        source: event.source,
        message: event.message,
        code: event.code,
        status: event.status,
        timestampIso: event.timestampIso,
      }),
    }).catch(() => {});
  } catch {
    // Diagnostics are strictly non-blocking
  }

  return event;
}
