import type { GithubRepoAnalysis } from '../shared/schema.js';
import {
  scanAndSanitizeUntrustedText,
  validateSafeGithubRepoUrl,
} from '../shared/security.js';
import { getRuntimeEnv } from './runtimeEnv.js';

const MAX_README_BYTES = 16_000;
const FETCH_TIMEOUT_MS = 10_000;

function decodeBase64Utf8(base64: string): string {
  const clean = base64.replace(/\s+/g, '');
  const binary = atob(clean);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder('utf-8', { fatal: false }).decode(bytes);
}

async function fetchGithubJson<T>(url: string): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  const headers: Record<string, string> = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'ViralLinkedInStudio/1.0',
  };
  const token = getRuntimeEnv('GITHUB_TOKEN');
  if (token) headers.Authorization = `Bearer ${token}`;

  try {
    const res = await fetch(url, {
      method: 'GET',
      headers,
      signal: controller.signal,
      redirect: 'error', // Block unexpected cross-host redirects
    });
    if (!res.ok) {
      throw new Error(
        res.status === 404
          ? 'Repository not found (or it is private).'
          : res.status === 403
          ? 'GitHub API rate limit reached. Try again later or paste project notes manually.'
          : `GitHub API returned HTTP ${res.status}.`
      );
    }
    return (await res.json()) as T;
  } finally {
    clearTimeout(timer);
  }
}

export async function analyzeGithubRepository(rawUrl: string): Promise<GithubRepoAnalysis> {
  const validated = validateSafeGithubRepoUrl(rawUrl);
  if (!validated.ok) {
    throw new Error(validated.error);
  }

  const { owner, repo, canonicalUrl } = validated.parsed;
  const apiBase = `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`;

  const repoData = await fetchGithubJson<{
    full_name: string;
    name: string;
    owner?: { login?: string };
    description: string | null;
    html_url: string;
    homepage: string | null;
    topics?: string[];
    stargazers_count: number;
    forks_count: number;
    license?: { spdx_id?: string } | null;
    updated_at: string;
    fork: boolean;
  }>(apiBase);

  let languages: string[] = [];
  try {
    const langObj = await fetchGithubJson<Record<string, number>>(`${apiBase}/languages`);
    languages = Object.keys(langObj).slice(0, 8);
  } catch {
    languages = [];
  }

  let readmeExcerpt = '';
  const warnings: string[] = [];
  if (repoData.fork) {
    warnings.push('This repository is a fork — confirm what you personally built or modified.');
  }

  try {
    const readmeJson = await fetchGithubJson<{ content?: string; encoding?: string }>(
      `${apiBase}/readme`
    );
    if (readmeJson.content && readmeJson.encoding === 'base64') {
      const decoded = decodeBase64Utf8(readmeJson.content).slice(0, MAX_README_BYTES);
      const scan = scanAndSanitizeUntrustedText(decoded);
      if (scan.flagged) {
        warnings.push(
          'README contained instruction-like text and was neutralized before analysis.'
        );
      }
      // Remove excessive markdown badges/images for concise grounding
      readmeExcerpt = scan.sanitized
        .replace(/!\[[^\]]*\]\([^)]+\)/g, '')
        .replace(/\[!\[[^\]]*\]\([^)]+\)\]\([^)]+\)/g, '')
        .replace(/\n{3,}/g, '\n\n')
        .trim()
        .slice(0, 1400);
    }
  } catch {
    readmeExcerpt = '';
  }

  warnings.push(
    'Public repository metadata does not prove solo authorship. Confirm your exact role before publishing.'
  );

  return {
    fullName: repoData.full_name,
    name: repoData.name,
    owner: repoData.owner?.login ?? owner,
    description: repoData.description ?? '',
    url: canonicalUrl,
    homepage: repoData.homepage ?? '',
    languages,
    topics: Array.isArray(repoData.topics) ? repoData.topics.slice(0, 10) : [],
    stars: repoData.stargazers_count ?? 0,
    forks: repoData.forks_count ?? 0,
    license: repoData.license?.spdx_id ?? 'None listed',
    updatedAt: repoData.updated_at,
    readmeExcerpt,
    isFork: Boolean(repoData.fork),
    warnings,
  };
}
