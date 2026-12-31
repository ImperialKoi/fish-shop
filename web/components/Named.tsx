import { Fragment } from 'react';
/** A name with its model numbers set in mono and kept on one line: HW-302 must never be misread or broken in two. */
export function Named({ s }: { s: string }) { return <>{s.split(/((?:[A-Z]{1,4}-)?[A-Z]{0,4}-?\d+[A-Z0-9]*(?:-[A-Z0-9]+)*\b)/).map((x, i) => (i % 2 && /[A-Z]-?\d/.test(x) ? <span key={i} className="mn">{x}</span> : x))}</>; }
/** Model numbers in a row, each kept whole. */
export function Models({ list }: { list: string[] }) { return <>{list.map((m, i) => <Fragment key={m}>{i > 0 && ' '}<span className="nb">{m}</span></Fragment>)}</>; }
