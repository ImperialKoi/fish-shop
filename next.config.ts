import type { NextConfig } from 'next';
// The new site stands in front of the old shop. SHOP_ORIGIN is where the old shop answers; CHECKOUT=on lets orders through to it.
// Until CHECKOUT is on, nothing here can place an order: the order addresses are simply not connected.
const SHOP = (process.env.SHOP_ORIGIN || 'https://reefshops.com').replace(/\/$/, ''), live = process.env.CHECKOUT === 'on';
const PAGES = 'shop|c|products|search|cart|manual|track|contact|about|shipping|returns|faq|privacy|terms';

const config: NextConfig = {
  distDir: process.env.DIST || '.next', agentRules: false, experimental: { agentUpgrade: false }, poweredByHeader: false, reactStrictMode: true, allowedDevOrigins: ['127.0.0.1'],
  env: { NEXT_PUBLIC_CHECKOUT: live ? 'on' : 'off' },
  images: { localPatterns: [{ pathname: '/media/**' }], formats: ['image/avif', 'image/webp'], imageSizes: [64, 96, 160, 256, 384], deviceSizes: [640, 828, 1200, 1600], minimumCacheTTL: 60 * 60 * 24 * 30, qualities: [75, 82] },
  async redirects() {
    return [
      { source: '/', has: [{ type: 'query', key: 'page', value: '(?<n>\\d+)' }], destination: '/shop', permanent: true },
      { source: '/:lang(fr|es|ru)', has: [{ type: 'query', key: 'page', value: '(?<n>\\d+)' }], destination: '/:lang/shop', permanent: true },
      { source: '/en', destination: '/', permanent: true }, { source: '/en/:path*', destination: '/:path*', permanent: true },
      { source: '/products', destination: '/shop', permanent: true }, { source: '/:lang(fr|es|ru)/products', destination: '/:lang/shop', permanent: true },
    ];
  },
  async rewrites() {
    return {
      beforeFiles: [{ source: '/', destination: '/en' }, { source: `/:page(${PAGES})`, destination: '/en/:page' }, { source: `/:page(${PAGES})/:rest*`, destination: '/en/:page/:rest*' }],
      // Files the old shop publishes that no page links to: the Google Merchant feeds, llms.txt, the language sitemaps, site-ownership files.
      // Anything of this kind that is not in this project is asked for there, so nothing goes missing at the switch.
      afterFiles: [{ source: '/:file([\\w-]+\\.(?:xml|txt|html|json|ico))', destination: `${SHOP}/:file` }, { source: '/:lang(fr|es|ru)/:file([\\w-]+\\.(?:xml|txt))', destination: `${SHOP}/:lang/:file` }, { source: '/.well-known/:path*', destination: `${SHOP}/.well-known/:path*` }, { source: '/healthz', destination: `${SHOP}/healthz` }, ...(live ? ['api', 'order', 'webhooks', 'admin', 'static'].map(p => ({ source: `/${p}/:path*`, destination: `${SHOP}/${p}/:path*` })).concat([{ source: '/currency', destination: `${SHOP}/currency` }, ...['fr', 'es', 'ru'].map(l => ({ source: `/${l}/order/:path*`, destination: `${SHOP}/${l}/order/:path*` }))]) : [])],
      fallback: [],
    };
  },
  async headers() {
    return [
      { source: '/m/:file*', headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }] },
      { source: '/:path*', headers: [{ key: 'X-Content-Type-Options', value: 'nosniff' }, { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' }, { key: 'X-Frame-Options', value: 'SAMEORIGIN' }] },
    ];
  },
};
export default config;
