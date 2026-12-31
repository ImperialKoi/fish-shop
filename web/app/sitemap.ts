import type { MetadataRoute } from 'next';
import { ALL, MACHINES } from '@/lib/catalogue';
import { alternates } from '@/lib/seo';
import { CATS } from '@/lib/words';
export default function sitemap(): MetadataRoute.Sitemap {
  const paths = ['/', '/shop', '/manual', ...Object.keys(MACHINES).map(m => `/manual/${m}`), ...Object.keys(CATS).map(c => `/c/${c}`), ...ALL.map(p => `/products/${p.slug}`), '/about', '/shipping', '/returns', '/faq', '/contact', '/privacy', '/terms'];
  return paths.flatMap(p => (['en', 'fr', 'es', 'ru'] as const).map(l => { const a = alternates(l, p); return { url: a.canonical, alternates: { languages: a.languages } }; }));
}
