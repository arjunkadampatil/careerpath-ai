/// <reference types="vitest/config" />
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { defaultClientConditions, defineConfig, type Connect, type Plugin } from 'vite';
import { GET, POST } from './api/rewrite.ts';
import vercel from './vercel.json' with { type: 'json' };

// `vite preview` sends the same security headers as production, so the e2e tests run under the real CSP.
const prodHeaders = Object.fromEntries(vercel.headers[0].headers.map((h) => [h.key, h.value]));

// Serves api/rewrite.ts in `vite dev` and `vite preview`, the way Vercel does in production.
function apiRoutes(): Plugin {
  const handle: Connect.NextHandleFunction = async (req: IncomingMessage, res: ServerResponse, next) => {
    if (!req.url?.startsWith('/api/rewrite')) return next();
    const chunks: Buffer[] = [];
    for await (const c of req) chunks.push(c as Buffer);
    const request = new Request(`http://localhost${req.url}`, {
      method: req.method,
      headers: req.headers as Record<string, string>,
      body: req.method === 'POST' ? Buffer.concat(chunks) : undefined,
    });
    const response = req.method === 'POST' ? await POST(request) : await GET();
    res.writeHead(response.status, Object.fromEntries(response.headers));
    res.end(await response.text());
  };
  return { name: 'api-routes', configureServer: (s) => void s.middlewares.use(handle), configurePreviewServer: (s) => void s.middlewares.use(handle) };
}

// Preloads the two Latin font files so text does not reflow when the web fonts arrive (layout shift).
function preloadFonts(): Plugin {
  return {
    name: 'preload-fonts',
    apply: 'build',
    transformIndexHtml(_html, ctx) {
      const files = Object.keys(ctx.bundle ?? {}).filter((f) => /(inter|plus-jakarta-sans)-latin-wght-normal-.*\.woff2$/.test(f));
      return files.map((f) => ({ tag: 'link', attrs: { rel: 'preload', href: `/${f}`, as: 'font', type: 'font/woff2', crossorigin: '' }, injectTo: 'head' }));
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), apiRoutes(), preloadFonts()],
  // Use onnxruntime-web's build that loads its WASM from wasmPaths (served from /ort) instead of bundling a 27 MB copy.
  resolve: { conditions: ['onnxruntime-web-use-extern-wasm', ...defaultClientConditions] },
  worker: { format: 'es' },
  preview: { headers: prodHeaders },
  build: { target: 'es2022', chunkSizeWarningLimit: 1200 },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    include: ['src/**/*.test.{ts,tsx}', 'api/**/*.test.ts'],
    coverage: { provider: 'v8', include: ['src/lib/**', 'api/**'], exclude: ['**/*.test.ts'] },
  },
});
