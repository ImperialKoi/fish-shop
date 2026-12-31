import { href, LANGS, type Lang } from './words';
import { SITE } from './site';
/** Tells search engines that the same page exists in four languages. */
export const alternates = (lang: Lang, path: string) => ({ canonical: SITE + href(lang, path), languages: { ...Object.fromEntries(LANGS.map(l => [l, SITE + href(l, path)])), 'x-default': SITE + path } });
