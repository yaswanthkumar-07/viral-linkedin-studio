import type { IncomingMessage, ServerResponse } from 'node:http';
import {
  GenerateRequestSchema,
  GithubAnalyzeRequestSchema,
  RefineRequestSchema,
} from '../shared/schema.js';
import { analyzeGithubRepository } from './github.js';
import { generatePost, getProviderHealth, refinePost } from './providers.js';
import { ConcurrencyGuard, SlidingWindowRateLimiter } from './rateLimit.js';

const MAX_BODY_BYTES = 256 * 1024; // 256 KB strict JSON cap
const limiter = new SlidingWindowRateLimiter();
const concurrency = new ConcurrencyGuard(Number(process.env.MAX_CONCURRENT_REQUESTS || 4));

function applySecurityHeaders(res: ServerResponse): void {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Cache-Control', 'no-store');
}

function sendJson(res: ServerResponse, status: number, payload: unknown): void {
  applySecurityHeaders(res);
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(payload));
}

function clientKey(req: IncomingMessage): string {
  const fwd = req.headers['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd.trim()) {
    return fwd.split(',')[0].trim();
  }
  return req.socket.remoteAddress ?? 'local';
}

async function readJsonBody(req: IncomingMessage): Promise<unknown> {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks: Buffer[] = [];
    req.on('data', (chunk: Buffer) => {
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        reject(new Error('PAYLOAD_TOO_LARGE'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      try {
        const raw = Buffer.concat(chunks).toString('utf8');
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        reject(new Error('INVALID_JSON'));
      }
    });
    req.on('error', reject);
  });
}

export async function handleApiRequest(
  req: IncomingMessage,
  res: ServerResponse
): Promise<boolean> {
  const urlPath = (req.url ?? '').split('?')[0];
  if (!urlPath.startsWith('/api/')) return false;

  if (req.method === 'GET' && urlPath === '/api/health') {
    sendJson(res, 200, getProviderHealth());
    return true;
  }

  if (req.method !== 'POST') {
    sendJson(res, 405, { error: 'Method not allowed.' });
    return true;
  }

  const maxPerMin = Number(process.env.RATE_LIMIT_MAX_PER_MIN || 12);
  const maxPerHour = Number(process.env.RATE_LIMIT_MAX_PER_HOUR || 60);
  const rate = limiter.check(clientKey(req), maxPerMin, maxPerHour);
  if (!rate.allowed) {
    res.setHeader('Retry-After', String(rate.retryAfterSec));
    sendJson(res, 429, {
      error: `Rate limit reached. Please wait ${rate.retryAfterSec}s before trying again.`,
    });
    return true;
  }

  if (!concurrency.tryAcquire()) {
    sendJson(res, 503, { error: 'Server is busy processing another request. Try again in a moment.' });
    return true;
  }

  try {
    let body: unknown;
    try {
      body = await readJsonBody(req);
    } catch (e) {
      if (e instanceof Error && e.message === 'PAYLOAD_TOO_LARGE') {
        sendJson(res, 413, { error: 'Request payload exceeds the 256 KB limit.' });
        return true;
      }
      sendJson(res, 400, { error: 'Invalid JSON request body.' });
      return true;
    }

    if (urlPath === '/api/generate') {
      const parsed = GenerateRequestSchema.safeParse(body);
      if (!parsed.success) {
        sendJson(res, 400, {
          error: parsed.error.issues[0]?.message ?? 'Invalid generation request.',
          issues: parsed.error.issues.slice(0, 5),
        });
        return true;
      }
      const output = await generatePost(parsed.data);
      sendJson(res, 200, output);
      return true;
    }

    if (urlPath === '/api/refine') {
      const parsed = RefineRequestSchema.safeParse(body);
      if (!parsed.success) {
        sendJson(res, 400, {
          error: parsed.error.issues[0]?.message ?? 'Invalid refinement request.',
        });
        return true;
      }
      const output = await refinePost(parsed.data);
      sendJson(res, 200, output);
      return true;
    }

    if (urlPath === '/api/github') {
      const parsed = GithubAnalyzeRequestSchema.safeParse(body);
      if (!parsed.success) {
        sendJson(res, 400, { error: 'Please provide a valid public GitHub repository URL.' });
        return true;
      }
      try {
        const analysis = await analyzeGithubRepository(parsed.data.url);
        sendJson(res, 200, analysis);
      } catch (err) {
        sendJson(res, 400, {
          error: err instanceof Error ? err.message : 'Unable to analyze GitHub repository.',
        });
      }
      return true;
    }

    sendJson(res, 404, { error: 'API route not found.' });
    return true;
  } finally {
    concurrency.release();
  }
}
