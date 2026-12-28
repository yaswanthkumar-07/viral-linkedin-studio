import {
  GenerateRequestSchema,
  GithubAnalyzeRequestSchema,
  RefineRequestSchema,
} from '../shared/schema.js';
import { analyzeGithubRepository } from './github.js';
import { generatePost, getProviderHealth, refinePost } from './providers.js';
import { ConcurrencyGuard, SlidingWindowRateLimiter } from './rateLimit.js';
import { setRuntimeEnv, type RuntimeEnvMap } from './runtimeEnv.js';

const MAX_BODY_BYTES = 256 * 1024; // 256 KB strict JSON cap

interface FetcherBinding {
  fetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response>;
}

export interface CloudflareEnv {
  ASSETS: FetcherBinding;
  GEMINI_API_KEY?: string;
  GEMINI_MODEL?: string;
  GROQ_API_KEY?: string;
  GROQ_MODEL?: string;
  LOVABLE_API_KEY?: string;
  LOVABLE_AI_GATEWAY_URL?: string;
  LOVABLE_MODEL?: string;
  AI_API_KEY?: string;
  AI_BASE_URL?: string;
  AI_MODEL?: string;
  GITHUB_TOKEN?: string;
  RATE_LIMIT_MAX_PER_MIN?: string;
  RATE_LIMIT_MAX_PER_HOUR?: string;
  MAX_CONCURRENT_REQUESTS?: string;
  REQUEST_TIMEOUT_MS?: string;
}

function toRuntimeEnv(env: CloudflareEnv): RuntimeEnvMap {
  return {
    GEMINI_API_KEY: env.GEMINI_API_KEY,
    GEMINI_MODEL: env.GEMINI_MODEL,
    GROQ_API_KEY: env.GROQ_API_KEY,
    GROQ_MODEL: env.GROQ_MODEL,
    LOVABLE_API_KEY: env.LOVABLE_API_KEY,
    LOVABLE_AI_GATEWAY_URL: env.LOVABLE_AI_GATEWAY_URL,
    LOVABLE_MODEL: env.LOVABLE_MODEL,
    AI_API_KEY: env.AI_API_KEY,
    AI_BASE_URL: env.AI_BASE_URL,
    AI_MODEL: env.AI_MODEL,
    GITHUB_TOKEN: env.GITHUB_TOKEN,
    RATE_LIMIT_MAX_PER_MIN: env.RATE_LIMIT_MAX_PER_MIN,
    RATE_LIMIT_MAX_PER_HOUR: env.RATE_LIMIT_MAX_PER_HOUR,
    MAX_CONCURRENT_REQUESTS: env.MAX_CONCURRENT_REQUESTS,
    REQUEST_TIMEOUT_MS: env.REQUEST_TIMEOUT_MS,
  };
}

// Note: In-memory rate limiting & concurrency guards are isolate-local on Cloudflare Workers.
// For strict global enforcement across PoPs, add Cloudflare WAF Rate Limiting Rules in Dashboard.
const limiter = new SlidingWindowRateLimiter();
let concurrency: ConcurrencyGuard | null = null;
let concurrencyCap = 4;

function getConcurrencyGuard(cap: number): ConcurrencyGuard {
  if (!concurrency || concurrencyCap !== cap) {
    concurrencyCap = cap;
    concurrency = new ConcurrencyGuard(cap);
  }
  return concurrency;
}

function securityHeaders(): Headers {
  const h = new Headers();
  h.set('X-Content-Type-Options', 'nosniff');
  h.set('X-Frame-Options', 'DENY');
  h.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  h.set('Cache-Control', 'no-store');
  h.set('Content-Type', 'application/json; charset=utf-8');
  return h;
}

function jsonResponse(payload: unknown, status = 200, extraHeaders?: Record<string, string>): Response {
  const headers = securityHeaders();
  if (extraHeaders) {
    for (const [k, v] of Object.entries(extraHeaders)) {
      headers.set(k, v);
    }
  }
  return new Response(JSON.stringify(payload), { status, headers });
}

function clientKey(request: Request): string {
  const cfIp = request.headers.get('cf-connecting-ip');
  if (cfIp && cfIp.trim()) return cfIp.trim();
  const fwd = request.headers.get('x-forwarded-for');
  if (fwd && fwd.trim()) return fwd.split(',')[0].trim();
  return 'cf-client';
}

async function readBoundedJson(request: Request): Promise<unknown> {
  const declared = request.headers.get('content-length');
  if (declared && Number(declared) > MAX_BODY_BYTES) {
    throw new Error('PAYLOAD_TOO_LARGE');
  }
  const text = await request.text();
  const byteLen = new TextEncoder().encode(text).byteLength;
  if (byteLen > MAX_BODY_BYTES) {
    throw new Error('PAYLOAD_TOO_LARGE');
  }
  if (!text) return {};
  try {
    return JSON.parse(text);
  } catch {
    throw new Error('INVALID_JSON');
  }
}

async function handleApi(request: Request, env: CloudflareEnv): Promise<Response> {
  setRuntimeEnv(toRuntimeEnv(env));
  const url = new URL(request.url);
  const pathname = url.pathname;

  if (request.method === 'GET' && pathname === '/api/health') {
    return jsonResponse(getProviderHealth(), 200);
  }

  if (request.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed.' }, 405);
  }

  const maxPerMin = Number(env.RATE_LIMIT_MAX_PER_MIN || 12);
  const maxPerHour = Number(env.RATE_LIMIT_MAX_PER_HOUR || 60);
  const rate = limiter.check(clientKey(request), maxPerMin, maxPerHour);
  if (!rate.allowed) {
    return jsonResponse(
      { error: `Rate limit reached. Please wait ${rate.retryAfterSec}s before trying again.` },
      429,
      { 'Retry-After': String(rate.retryAfterSec) }
    );
  }

  const guard = getConcurrencyGuard(Number(env.MAX_CONCURRENT_REQUESTS || 4));
  if (!guard.tryAcquire()) {
    return jsonResponse(
      { error: 'Server is busy processing another request. Try again in a moment.' },
      503
    );
  }

  try {
    let body: unknown;
    try {
      body = await readBoundedJson(request);
    } catch (e) {
      if (e instanceof Error && e.message === 'PAYLOAD_TOO_LARGE') {
        return jsonResponse({ error: 'Request payload exceeds the 256 KB limit.' }, 413);
      }
      return jsonResponse({ error: 'Invalid JSON request body.' }, 400);
    }

    if (pathname === '/api/generate') {
      const parsed = GenerateRequestSchema.safeParse(body);
      if (!parsed.success) {
        return jsonResponse(
          {
            error: parsed.error.issues[0]?.message ?? 'Invalid generation request.',
            issues: parsed.error.issues.slice(0, 5),
          },
          400
        );
      }
      const output = await generatePost(parsed.data);
      return jsonResponse(output, 200);
    }

    if (pathname === '/api/refine') {
      const parsed = RefineRequestSchema.safeParse(body);
      if (!parsed.success) {
        return jsonResponse(
          { error: parsed.error.issues[0]?.message ?? 'Invalid refinement request.' },
          400
        );
      }
      const output = await refinePost(parsed.data);
      return jsonResponse(output, 200);
    }

    if (pathname === '/api/github') {
      const parsed = GithubAnalyzeRequestSchema.safeParse(body);
      if (!parsed.success) {
        return jsonResponse(
          { error: 'Please provide a valid public GitHub repository URL.' },
          400
        );
      }
      try {
        const analysis = await analyzeGithubRepository(parsed.data.url);
        return jsonResponse(analysis, 200);
      } catch (err) {
        return jsonResponse(
          { error: err instanceof Error ? err.message : 'Unable to analyze GitHub repository.' },
          400
        );
      }
    }

    // Never fall back to index.html for unknown /api/* routes
    return jsonResponse({ error: 'API route not found.' }, 404);
  } finally {
    guard.release();
    setRuntimeEnv(null);
  }
}

export default {
  async fetch(request: Request, env: CloudflareEnv): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname.startsWith('/api/')) {
      return handleApi(request, env);
    }
    return env.ASSETS.fetch(request);
  },
};
