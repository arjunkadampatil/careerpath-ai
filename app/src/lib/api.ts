export interface RewriteResponse { rewrites: string[] }

// The optional Gemini rewrite runs in a serverless function; the button only shows when the server has a key.
export async function rewriteEnabled(): Promise<boolean> {
  try {
    const res = await fetch('/api/rewrite', { headers: { accept: 'application/json' } });
    if (!res.ok || !res.headers.get('content-type')?.includes('application/json')) return false;
    return (await res.json()).enabled === true;
  } catch {
    return false;
  }
}

export async function rewriteBullet(bullet: string, role?: string): Promise<string[]> {
  const res = await fetch('/api/rewrite', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ bullet, role }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error ?? `Request failed (${res.status})`);
  return (data as RewriteResponse).rewrites;
}
