import type {
  GenerateRequest,
  GithubRepoAnalysis,
  ProviderHealth,
  RefineAction,
  ViralOutput,
} from '../shared/schema';

async function postJson<T>(url: string, body: unknown): Promise<T> {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) {
    throw new Error(data.error || `Request failed with HTTP ${res.status}.`);
  }
  return data;
}

export async function fetchProviderHealth(): Promise<ProviderHealth> {
  const res = await fetch('/api/health');
  if (!res.ok) {
    throw new Error('Could not check AI provider status.');
  }
  return (await res.json()) as ProviderHealth;
}

export async function generateViralPost(req: GenerateRequest): Promise<ViralOutput> {
  return postJson<ViralOutput>('/api/generate', req);
}

export async function refineViralPost(params: {
  post: string;
  action: RefineAction;
  topic?: string;
  outputLanguage?: 'en' | 'te' | 'hi';
}): Promise<{
  post: string;
  alternativeHooks?: string[];
  note: string;
  provider: string;
  isFallback: boolean;
}> {
  return postJson('/api/refine', params);
}

export async function analyzeGithubUrl(url: string): Promise<GithubRepoAnalysis> {
  return postJson<GithubRepoAnalysis>('/api/github', { url });
}
