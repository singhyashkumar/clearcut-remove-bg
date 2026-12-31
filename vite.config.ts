import { defineConfig, loadEnv } from 'vite';
import { rmSync } from 'node:fs';
import { resolve } from 'node:path';
import { seoPlugin } from './scripts/seo.ts';

const runtimeBase = 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.31.0-dev.20260914-8d85527a0/dist/';
const artworkMasters = ['animals.png', 'cars.png', 'efficiency.png', 'feature.png', 'graphics.png', 'hero.png', 'inspiration.png', 'people.png', 'products.png', 'hero-demo.mp4'];

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const paymentApi = env.VITE_PAYMENT_API_BASE_URL || process.env.VITE_PAYMENT_API_BASE_URL || '';
  const apiBase = env.VITE_API_BASE_URL || process.env.VITE_API_BASE_URL || paymentApi;
  const securityApiBase = env.VITE_SECURITY_API_BASE_URL || process.env.VITE_SECURITY_API_BASE_URL || '';

  return {
    base: process.env.PUBLIC_BASE_PATH || '/',
    plugins: [
      {
        name: 'site-metadata',
        transformIndexHtml(html, context) {
          if (!context.server) html = html.replace(' http://127.0.0.1:5001', '');
          const origins = new Set<string>();
          // The admin surface talks only to its security API; it does not need
          // the payment Worker origin that the main application uses.
          const apiBases = /<title>Clearcutt Admin<\/title>/i.test(html)
            ? [securityApiBase].filter(Boolean)
            : [apiBase, securityApiBase].filter(Boolean);
          for (const base of apiBases) {
            try { origins.add(new URL(base).origin); }
            catch { throw new Error('The configured API base URL must be valid.'); }
          }
          if (origins.size) html = html.replace("connect-src 'self'", `connect-src 'self' ${[...origins].join(' ')}`);
          return html;
        }
      },
      seoPlugin(),
      {
        name: 'prune-artwork-masters',
        closeBundle() {
          const artwork = resolve(process.cwd(), 'dist', 'artwork');
          for (const file of artworkMasters) rmSync(resolve(artwork, file), { force: true });
        }
      },
      {
        name: 'external-runtime-assets',
        enforce: 'pre',
        transform(code, id) {
          if (!id.includes('onnxruntime-web')) return;
          return code.replace(/new URL\(["'](ort-wasm[^"']+\.wasm)["'],\s*import\.meta\.url\)/g, (_, file) => `new URL('${runtimeBase}${file}')`);
        }
      }
    ],
    build: {
      target: 'es2022',
      rollupOptions: {
        input: {
          main: resolve('index.html'),
          admin: resolve('admin/index.html'),
          'transparent-editor': resolve('src/transparent-editor.ts'),
          'subpage-ui': resolve('src/subpage-ui-entry.ts')
        }
      }
    },
    server: {
      headers: { 'X-Content-Type-Options': 'nosniff' },
      fs: { deny: ['.env', '.env.*', '*.{crt,pem}', '**/.git/**', '**/functions/**'] }
    },
    preview: { headers: { 'X-Content-Type-Options': 'nosniff' } }
  };
});
