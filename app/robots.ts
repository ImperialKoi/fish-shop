import type { MetadataRoute } from 'next';
import { CHECKOUT, SITE } from '@/lib/site';
// A preview must not turn up in search results next to the real shop.
export default function robots(): MetadataRoute.Robots { const off = ['/admin', '/api/', '/webhooks/', '/order/', '/live/', ...['', '/fr', '/es', '/ru'].flatMap(l => ['/search', '/cart', '/track'].map(p => l + p))]; return CHECKOUT ? { rules: { userAgent: '*', allow: '/', disallow: off }, sitemap: `${SITE}/sitemap.xml` } : { rules: { userAgent: '*', disallow: '/' } }; }
