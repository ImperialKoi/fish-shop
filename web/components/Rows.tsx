'use client';
import Image from 'next/image';
import { Models, Named } from '@/components/Named';
import Link from 'next/link';
import type { Row } from '@/lib/rows';
import { href, type Lang } from '@/lib/words';
import { AddButton } from './Add';
import { Price } from './Shop';

/** Photos are served from the same address as always; the site passes the request on to the shop. */
export const photo = (p: string) => p;
type W = Record<'from' | 'addShort' | 'added' | 'choose', string>;
/** The catalogue as a parts list: small picture, plain name, model numbers in mono, price, one button. */
export function Rows({ rows, lang, w, eager = 0 }: { rows: Row[]; lang: Lang; w: W; eager?: number }) {
  return (
    <ul className="rows">{rows.map((r, i) => {
      const to = href(lang, `/products/${r.slug}`);
      return (
        <li key={r.slug} className="row">
          <Link href={to} prefetch={false} className="go">
            <span className="pic">{r.img && <Image src={photo(r.img)} alt="" width={96} height={96} sizes="96px" loading={i < eager ? 'eager' : 'lazy'} />}</span>
            <span className="what"><span className="name"><Named s={r.name} /></span><span className="mono sub">{r.brand && <b>{r.brand}</b>} <Models list={r.models.slice(0, 7)} />{r.models.length > 7 && ` +${r.models.length - 7}`}{!r.brand && !r.models.length && <span className="cat">{r.catName}</span>}</span></span>
          </Link>
          <Price slug={r.slug} usd={r.price} from={r.from} w={w} />
          {r.opts ? <Link className="btn small ghost" href={to} prefetch={false} aria-label={`${w.choose}: ${r.name}`}>{w.choose}</Link> : <AddButton small id={r.id} variant={null} w={w} label={`${w.addShort}: ${r.name}`} disabled={!r.price}>{w.addShort}</AddButton>}
        </li>
      );
    })}</ul>
  );
}
