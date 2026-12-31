# reefshops.com rebuild

New website for an aquarium parts shop (brand: Marine Color, domain: reefshops.com). It replaces a live store with 315 products in four languages. 3D models come first, then the site.

Read before working: [DESIGN.md](DESIGN.md) (look, motion, 3D style), [TASKS.md](TASKS.md) (what is next), [PROGRESS.md](PROGRESS.md) (what is done and what is unverified). [models/README.md](models/README.md) before touching a model. [WEBSITE_REVIEW.md](WEBSITE_REVIEW.md) lists what the new site must fix.

## Layout

- `web/` the website (Next.js 16). Read [web/README.md](web/README.md) before working there
- `models/` Blender sources, toolkit, model bench, web-ready files in `models/out/`. Double-click `models/reef-models.html` to see every model
- `data/catalogue-2026-12-30.json` snapshot of all products. For matching and tests only
- `data/live-urls-2026-12-30.txt` every public page of the live shop. `data/live-files-2026-12-30.txt` feeds and files no page links to

## Hard rules

1. **Keep every live URL**, including `/ru`, `/fr`, `/es`, `/media/…`, `/feed.xml` and `llms.txt`. Same path or a 301. `npm test addresses` in `web/` checks all of them.
2. **Prices and stock come from the live database**, never from a model file, the snapshot or a hard-coded value.
3. **Never claim a fit the owner has not confirmed.** The live HW302/303/304 rotor pages contradict themselves on A and B versions. Do not copy that error or guess the answer.
4. **Never invent a dimension.** Every number in `models/data/dims/` carries a `basis`. Only a tape measure turns it into `measured`.
5. **Coral `#FF5B35` means "you can press this".** Nothing else may use it.
6. Search, product pages, cart and checkout must work fully without 3D or WebGL.
7. Mains-powered and UV products need care: UV-C harms eyes and skin. Keep safety text next to lamps.
8. Never put the owner's personal details in code, docs or requests to outside services. The live shop shows a personal email address: contact goes through the form instead.
9. **The landing page has no controls.** No sliders, tabs, sidebars or panels. Everything on it happens by scrolling. Other pages may have them. No loading bars or spinners either, and **the tank is never shown as a picture while it loads**: a pen draws it (the owner asked for this).
10. **A preview must not be able to order.** Order addresses are connected only with `CHECKOUT=on`. Test payment against `web/scripts/mock-shop.mjs`, never the live shop.

## Stack

Next.js 16, React 19, plain three.js, hand-written CSS. No React Three Fiber, GSAP or scroll library: the scene is one drawing driven by one number, and plain code kept it at about 30 draw calls and 60 frames a second.

- `models/bench/src/stage.js` draws the landing page: whole scenes merged into a few meshes. Files made by `models/tools/pack-stage.mjs`
- `models/bench/src/ink.js` draws one machine, part by part, for the manual and the review page
- Both are copied into `web/gen/` by `npm run sync`. Edit them in `models/` only

## What we know about the live shop (seen from outside only)

- Python app (uvicorn) behind Caddy. Source, database and hosting access: not yet provided
- PayPal checkout: `POST /api/orders` with `{product_id, qty, variant_id}`, then `POST /api/orders/{id}/capture`
- Cart is in the browser, `localStorage` key `reefshops_cart_v1`, as `[{product_id, variant_id, qty}]`
- Six currencies through `/currency?code=`. Languages: English at `/`, others under `/ru`, `/fr`, `/es`
- Google Merchant feeds at `/feed.xml` and `/{ru,fr,es}/feed.xml`
- Never place a test order on the live shop

## Commands

From `web/`: `npm run dev`, `npm test`, `npm run smooth`, `npm run look`. All are explained in web/README.md.

From `models/`:

- `tools/build.sh <id>` or `tools/build.sh all` after changing a model or a size. Rebuilds, packs and checks. Then `npm run stills` in `web/`
- `npm test` before calling anything done. Data checks, then 17 checks that drive the review page in Chrome
- `npm run gallery` after changing only the review page or `ink.js`

## Working on this machine

8 GB M1. Run Blender only through `models/tools/blender.sh` and pictures only through `models/bench/shot.mjs`; both queue themselves two at a time. Split slow work into independent parts, run them together, and keep each script to about a minute.

Check the landing page while it is still loading, not only afterwards, and on big screens as well as phones. Both were missed once.

Judge models and pages by looking at them, not by triangle counts or a clean exit. Compare models against the product photo every time. `npm run look` photographs any page at any size.

Restart `next dev` after adding a new page folder: it can miss new routes.
