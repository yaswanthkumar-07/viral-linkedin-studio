/**
 * Portable runtime environment helper.
 * Works seamlessly on Cloudflare Workers (via explicit env binding passed per request)
 * and on Node.js / Vite dev middleware (via process.env).
 */

export type RuntimeEnvMap = Record<string, string | undefined>;

let activeBindings: RuntimeEnvMap | null = null;

export function setRuntimeEnv(env: RuntimeEnvMap | null): void {
  activeBindings = env;
}

export function getRuntimeEnv(name: string): string {
  const fromBinding = activeBindings?.[name];
  if (typeof fromBinding === 'string') {
    return fromBinding.trim();
  }
  const proc = (globalThis as unknown as { process?: { env?: Record<string, string | undefined> } }).process;
  return (proc?.env?.[name] ?? '').trim();
}
