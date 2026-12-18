// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { buildPrompt, GET, MAX_BULLET_CHARS, POST, RATE_LIMIT, rateLimited, resetRateLimit } from './rewrite';

const post = (body: unknown, ip = '1.2.3.4') =>
  POST(new Request('http://x/api/rewrite', { method: 'POST', headers: { 'x-forwarded-for': ip }, body: typeof body === 'string' ? body : JSON.stringify(body) }));

const gemini = (text: string) => new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text }] } }] }), { status: 200 });

describe('/api/rewrite', () => {
  beforeEach(() => resetRateLimit());
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it('reports whether the feature is enabled', async () => {
    vi.stubEnv('GEMINI_API_KEY', '');
    expect(await (await GET()).json()).toEqual({ enabled: false });
    vi.stubEnv('GEMINI_API_KEY', 'test-key');
    expect(await (await GET()).json()).toEqual({ enabled: true });
  });

  it('returns 503 without a key', async () => {
    vi.stubEnv('GEMINI_API_KEY', '');
    expect((await post({ bullet: 'Worked on APIs' })).status).toBe(503);
  });

  it('validates input', async () => {
    vi.stubEnv('GEMINI_API_KEY', 'test-key');
    expect((await post('not json')).status).toBe(400);
    expect((await post({ bullet: '  ' })).status).toBe(400);
    expect((await post({ bullet: 'x'.repeat(MAX_BULLET_CHARS + 1) })).status).toBe(413);
  });

  it('calls Gemini with the key in a header and returns up to 3 rewrites', async () => {
    vi.stubEnv('GEMINI_API_KEY', 'test-key');
    const fetchMock = vi.fn().mockResolvedValue(gemini(JSON.stringify({ rewrites: ['Built A', 'Built B', 'Built C', 'Built D'] })));
    vi.stubGlobal('fetch', fetchMock);
    const res = await post({ bullet: 'Worked on APIs', role: 'Backend Developer' });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ rewrites: ['Built A', 'Built B', 'Built C'] });
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toContain('gemini-flash-latest:generateContent');
    expect(url).not.toContain('test-key');
    expect(init.headers['x-goog-api-key']).toBe('test-key');
    expect(JSON.parse(init.body).contents[0].parts[0].text).toContain('Worked on APIs');
  });

  it('returns 502 when Gemini fails or answers badly', async () => {
    vi.stubEnv('GEMINI_API_KEY', 'test-key');
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('quota', { status: 429 })));
    expect((await post({ bullet: 'Worked on APIs' })).status).toBe(502);
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(gemini('not json')));
    expect((await post({ bullet: 'Worked on APIs' }, '5.6.7.8')).status).toBe(502);
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')));
    expect((await post({ bullet: 'Worked on APIs' }, '9.9.9.9')).status).toBe(502);
  });

  it('rate-limits per IP', async () => {
    vi.stubEnv('GEMINI_API_KEY', 'test-key');
    vi.stubGlobal('fetch', vi.fn().mockImplementation(async () => gemini('{"rewrites":["Built A"]}')));
    for (let i = 0; i < RATE_LIMIT.requests; i++) expect((await post({ bullet: 'Worked on APIs' })).status).toBe(200);
    const blocked = await post({ bullet: 'Worked on APIs' });
    expect(blocked.status).toBe(429);
    expect(blocked.headers.get('retry-after')).toBe('600');
    expect((await post({ bullet: 'Worked on APIs' }, '10.0.0.1')).status).toBe(200);
  });

  it('forgets requests after the window', () => {
    for (let i = 0; i < RATE_LIMIT.requests; i++) rateLimited('ip', 0);
    expect(rateLimited('ip', 1)).toBe(true);
    expect(rateLimited('ip', RATE_LIMIT.windowMs + 1)).toBe(false);
  });

  it('asks for placeholders instead of invented numbers', () => {
    const p = buildPrompt('Helped with tests', 'QA');
    expect(p).toContain('never invent numbers');
    expect(p).toContain('for a QA application');
  });
});
