/** One line of the catalogue, as lists and search show it. */
export type Row = { slug: string; id: number; name: string; brand: string; models: string[]; cat: string; catName: string; img: string | null; price: string | null; from: boolean; n: number; rank: number; opts: number };
export type Entry = Row & { words: string };
