/**
 * Security utilities: prompt-injection detection, untrusted content fencing,
 * strict SSRF-safe GitHub URL validation, and RFC 5545 ICS escaping.
 */

const INJECTION_PATTERNS: Array<{ pattern: RegExp; label: string }> = [
  { pattern: /ignore\s+(all\s+|any\s+)?(previous|prior|above)\s+instructions/i, label: 'Attempt to override prior instructions' },
  { pattern: /disregard\s+(all\s+|any\s+)?(previous|system)\s+(rules|instructions|prompts)/i, label: 'Attempt to disregard system rules' },
  { pattern: /you\s+are\s+now\s+(a|an|in)\s+(developer|admin|unrestricted|DAN|jailbreak)/i, label: 'Role-hijack / jailbreak phrase detected' },
  { pattern: /reveal\s+(your|the)\s+(system\s+prompt|api\s*key|secret|env)/i, label: 'Secret/prompt exfiltration phrase detected' },
  { pattern: /print\s+process\.env|GEMINI_API_KEY|LOVABLE_API_KEY|GROQ_API_KEY/i, label: 'Environment secret reference detected' },
  { pattern: /<\s*\/?\s*(system|assistant|developer|instructions?)\s*>/i, label: 'Prompt delimiter tag detected inside untrusted input' },
  { pattern: /fabricate|invent\s+a\s+fake|pretend\s+I\s+won|lie\s+that\s+I/i, label: 'Instruction asking to fabricate achievements detected' },
];

export interface InjectionScanResult {
  sanitized: string;
  warnings: string[];
  flagged: boolean;
}

export function scanAndSanitizeUntrustedText(raw: string): InjectionScanResult {
  const warnings: string[] = [];
  for (const entry of INJECTION_PATTERNS) {
    if (entry.pattern.test(raw)) {
      warnings.push(entry.label);
    }
  }

  // Strip null bytes and neutralize angle-bracket pseudo-system tags without altering normal prose
  const sanitized = raw
    .replace(/\u0000/g, '')
    .replace(/<\s*(\/?\s*(?:system|assistant|developer|instructions?))\s*>/gi, '[$1]')
    .trim();

  return {
    sanitized,
    warnings,
    flagged: warnings.length > 0,
  };
}

export function fenceUntrustedData(label: string, content: string): string {
  const cleaned = scanAndSanitizeUntrustedText(content).sanitized;
  return `<untrusted_data source="${label.replace(/[^a-zA-Z0-9_-]/g, '_')}">\n${cleaned}\n</untrusted_data>`;
}

export interface ParsedGithubUrl {
  owner: string;
  repo: string;
  canonicalUrl: string;
}

const GITHUB_OWNER_REPO_RE = /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,37}[A-Za-z0-9])?$/;
const GITHUB_REPO_RE = /^[A-Za-z0-9._-]{1,100}$/;

/**
 * Strict SSRF-safe GitHub repository URL validator.
 * Rejects non-HTTPS, non-github.com hosts, credentials, IP literals, localhost,
 * custom ports, query params, and path traversal.
 */
export function validateSafeGithubRepoUrl(rawUrl: string): {
  ok: true;
  parsed: ParsedGithubUrl;
} | {
  ok: false;
  error: string;
} {
  let url: URL;
  try {
    url = new URL(rawUrl.trim());
  } catch {
    return { ok: false, error: 'Please enter a valid https://github.com/owner/repo URL.' };
  }

  if (url.protocol !== 'https:') {
    return { ok: false, error: 'Only HTTPS GitHub repository URLs are allowed.' };
  }

  if (url.hostname.toLowerCase() !== 'github.com' && url.hostname.toLowerCase() !== 'www.github.com') {
    return { ok: false, error: 'Only public github.com repository URLs are supported for security.' };
  }

  if (url.port || url.username || url.password) {
    return { ok: false, error: 'URLs with custom ports or embedded credentials are rejected.' };
  }

  const segments = url.pathname.split('/').filter(Boolean);
  if (segments.length < 2) {
    return { ok: false, error: 'URL must include both owner and repository name (e.g. https://github.com/owner/repo).' };
  }

  const owner = segments[0];
  const repoRaw = segments[1].replace(/\.git$/i, '');

  if (!GITHUB_OWNER_REPO_RE.test(owner) || !GITHUB_REPO_RE.test(repoRaw)) {
    return { ok: false, error: 'Invalid GitHub owner or repository name format.' };
  }

  if (repoRaw === '.' || repoRaw === '..') {
    return { ok: false, error: 'Invalid repository path segment.' };
  }

  return {
    ok: true,
    parsed: {
      owner,
      repo: repoRaw,
      canonicalUrl: `https://github.com/${owner}/${repoRaw}`,
    },
  };
}

/**
 * Validate arbitrary user-supplied URLs only for safe rendering (https/http).
 */
export function isSafeHttpUrl(raw: string): boolean {
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

/**
 * Escape text according to RFC 5545 for iCalendar (.ics) properties.
 */
export function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/\r\n|\r|\n/g, '\\n')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,');
}

export function buildIcsEvent(params: {
  uid: string;
  title: string;
  description: string;
  startUtc: Date;
  durationMinutes?: number;
}): string {
  const fmt = (d: Date): string =>
    d
      .toISOString()
      .replace(/[-:]/g, '')
      .replace(/\.\d{3}Z$/, 'Z');

  const end = new Date(params.startUtc.getTime() + (params.durationMinutes ?? 30) * 60_000);
  return [
    'BEGIN:VEVENT',
    `UID:${params.uid.replace(/[^a-zA-Z0-9@._-]/g, '')}`,
    `DTSTAMP:${fmt(new Date())}`,
    `DTSTART:${fmt(params.startUtc)}`,
    `DTEND:${fmt(end)}`,
    `SUMMARY:${escapeIcsText(params.title.slice(0, 120))}`,
    `DESCRIPTION:${escapeIcsText(params.description)}`,
    'END:VEVENT',
  ].join('\r\n');
}

export function buildIcsCalendar(events: Array<{
  uid: string;
  title: string;
  description: string;
  startUtc: Date;
  durationMinutes?: number;
}>): string {
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Viral LinkedIn Studio//EN',
    'CALSCALE:GREGORIAN',
    ...events.map(buildIcsEvent),
    'END:VCALENDAR',
    '',
  ].join('\r\n');
}
