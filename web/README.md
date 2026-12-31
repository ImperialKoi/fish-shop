# The website

New reefshops.com. It stands **in front of** the current shop: this project draws every page, the old shop still owns prices, stock, orders and payment.

## Run it

```
cd web
npm install          first time only
npm run build && npm start
```

Open http://127.0.0.1:4310. This is a **preview**: prices and stock are real and current, but checkout, the contact form and search-engine listing are switched off. Nothing here can place an order.

`npm run dev` gives a version that updates while you edit.

## Commands

| Do this | Command |
|---|---|
| Test everything, against a stand-in shop | `npm test` |
| One part of the tests | `npm test addresses`, `shop`, `opening` or `preview` |
| Time every frame of the opening | `npm run smooth` (server must be running) |
| Pictures of any page | `npm run look out.jpg "/shop 390x844@2 0,900" "/ 1440x900 1.1h"` |
| After changing a model or the opening view | In `models/`: `node tools/pack-stage.mjs`. Then here: `npm run stills` |
| New or changed products in the shop | `npm run catalogue`, then read the lines it marks CHECK |

## Going live

1. Run the old shop on an address only the server can reach, for example `http://127.0.0.1:8000`.
2. Start this site with:

| Setting | Value |
|---|---|
| `SHOP_ORIGIN` | That inner address. **Never `https://reefshops.com` once this site answers there**, or it will keep asking itself |
| `CHECKOUT` | `on`. Set it for both `npm run build` and `npm start` |
| `SITE_URL` | `https://reefshops.com` |

3. Point reefshops.com at port 4310.
4. Place one real order and refund it.

To go back, point the domain at the old shop again. Carts survive in both directions, because both use the same storage key.

## How it fits together

- `lib/live.ts` is the only file that talks to the old shop. When the database can be reached, rewrite its functions and nothing else changes. It keeps the last good price list in `.cache/`, in case the shop hiccups.
- `next.config.ts` decides which addresses go through to the old shop. Orders do so only with `CHECKOUT=on`. Feeds, `llms.txt` and similar files always do.
- `components/landing/rig.ts` turns the scroll position into a camera, a waterline and a filter coming apart. `Show.tsx` holds the words, and the pen that draws the empty tank while the scene loads. The pen lines come from `models/tools/pack-stage.mjs`, seen from `OPENING` in `models/bench/src/stage.js`, so they always match the scene. The page works without any of this.
- `components/manual/` is the interactive machine page.
- `lib/words.ts` has every word of the interface in four languages. `content/manual.tsv` has the machine parts and faults.
- `content/products*.json` holds product text, options and photos, read from the shop's own pages. `names.txt` and `types.tsv` give the short names. **No prices or stock in any of them.**
- `gen/` and `public/m/` are copies made from `../models` by `npm run sync`. Do not edit them.
