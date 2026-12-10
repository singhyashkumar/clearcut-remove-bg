/**
 * Cloudflare edge layer for AdSense-compatible CSP nonces.
 *
 * Staging runs on workers.dev and fetches the public site origin for inspection.
 * Production is attached only to the HTML page routes in wrangler.ads-production.jsonc.
 * Static assets never match those production routes.
 */
export interface AdsSecurityEnv {
  ORIGIN_BASE_URL?: string;
  CSP_REPORT_ONLY?: string;
}

interface HtmlElement {
  getAttribute(name: string): string | null;
  setAttribute(name: string, value: string): void;
  remove(): void;
}
interface HtmlRewriter {
  on(selector: string, handlers: { element(element: HtmlElement): void }): HtmlRewriter;
  transform(response: Response): Response;
}
declare const HTMLRewriter: { new(): HtmlRewriter };

const PUBLIC_HOSTS = new Set(['clearcutt.in', 'www.clearcutt.in']);

export function createCspNonce(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(18));
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}

export function buildAdSenseCsp(nonce: string): string {
  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(nonce)) {
    throw new TypeError('CSP nonce must be Base64.');
  }

  return [
    "default-src 'none'",
    `script-src 'nonce-${nonce}' 'unsafe-inline' 'unsafe-eval' 'wasm-unsafe-eval' 'strict-dynamic' https: http:`,
    "style-src 'self' 'unsafe-inline' https:",
    "img-src 'self' blob: data: https:",
    "font-src 'self' data: https:",
    "connect-src 'self' blob: https: wss:",
    "frame-src 'self' https:",
    "worker-src 'self' blob:",
    "media-src 'self' blob: https:",
    "manifest-src 'self'",
    "form-action 'self' https:",
    "frame-ancestors 'none'",
    "object-src 'none'",
    "base-uri 'none'",
  ].join('; ');
}

function originRequest(request: Request, env: AdsSecurityEnv): Request | Response {
  const incoming = new URL(request.url);

  // The staging worker is exposed on workers.dev. It proxies the public site
  // only for preview; production route requests use the original request host.
  if (incoming.hostname.endsWith('.workers.dev')) {
    if (!env.ORIGIN_BASE_URL) {
      return new Response('The staging origin is not configured.', {
        status: 503,
        headers: { 'cache-control': 'no-store' },
      });
    }
    const target = new URL(`${incoming.pathname}${incoming.search}`, env.ORIGIN_BASE_URL);
    return new Request(target, request);
  }

  if (PUBLIC_HOSTS.has(incoming.hostname)) return request;

  return new Response('Not found.', {
    status: 404,
    headers: { 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' },
  });
}

const worker = {
  async fetch(request: Request, env: AdsSecurityEnv): Promise<Response> {
    const incoming = new URL(request.url);
    if (incoming.pathname === '/__health') {
      return new Response(JSON.stringify({ ok: true, service: 'clearcutt-ads-security' }), {
        headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
      });
    }

    const upstreamRequest = originRequest(request, env);
    if (upstreamRequest instanceof Response) return upstreamRequest;

    let upstream: Response;
    try {
      upstream = await fetch(upstreamRequest);
    } catch {
      return new Response('The site origin could not be reached.', {
        status: 502,
        headers: { 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' },
      });
    }

    const contentType = upstream.headers.get('content-type') || '';
    if (
      request.method === 'HEAD'
      || !contentType.toLowerCase().includes('text/html')
      || !upstream.body
      || upstream.status < 200
      || upstream.status >= 300
    ) {
      return upstream;
    }

    const nonce = createCspNonce();
    const policy = buildAdSenseCsp(nonce);
    const headers = new Headers(upstream.headers);

    // The source pages contain older static CSP meta policies. Remove those
    // policies at the edge and replace them with one response-specific policy.
    headers.delete('content-security-policy');
    headers.delete('content-security-policy-report-only');
    headers.set(
      env.CSP_REPORT_ONLY === 'true'
        ? 'content-security-policy-report-only'
        : 'content-security-policy',
      policy,
    );

    // HTML contains a per-response nonce, so a cached copy must never be reused
    // with a different CSP header. Static assets are not changed or re-cached.
    headers.set('cache-control', 'private, no-store, max-age=0');
    headers.set('pragma', 'no-cache');
    headers.delete('content-length');
    headers.delete('content-encoding');
    headers.delete('etag');
    headers.delete('last-modified');
    headers.delete('expires');

    const rewritten = new HTMLRewriter()
      .on('script', {
        element(element) {
          element.setAttribute('nonce', nonce);
        },
      })
      .on('meta[http-equiv]', {
        element(element) {
          if (element.getAttribute('http-equiv')?.toLowerCase() === 'content-security-policy') {
            element.remove();
          }
        },
      })
      .transform(upstream);

    return new Response(rewritten.body, {
      status: upstream.status,
      statusText: upstream.statusText,
      headers,
    });
  },
};

export default worker;
