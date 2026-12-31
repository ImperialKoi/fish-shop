# Progress

**Now:** the website is built and runs on this machine as a preview. It shows real prices and stock from your shop. Checkout is switched off until you launch.

**To open it:** in a terminal, `cd web`, then `npm run build && npm start`, then go to http://127.0.0.1:4310. Details in [web/README.md](web/README.md).

![The landing page, six moments from top to bottom](web/pictures/landing-desktop.jpg)

## What exists

| Part | State |
|---|---|
| Landing page | Built. No controls: everything happens by scrolling |
| Shop, 14 categories, search, 315 products | Built, with live prices and stock |
| Cart | Built. Your shop prices it, this site only shows the answer |
| Checkout | Built and tested against a stand-in shop. Off in the preview |
| Manual | Five machines you can turn, take apart and ask "what's wrong?" |
| Contact, order tracking, help pages | Built. The contact form is off in the preview |
| Languages and currencies | English, French, Spanish, Russian. Six currencies |
| 3D models | Five machines, and a fuller reef than before. See [models/README.md](models/README.md) |

## What has been checked

- **Old addresses.** All 337 pages of the live shop answer in all four languages, 1,348 in total. So do product photos, the Google Merchant feeds, `llms.txt` and the language sitemaps.
- **Buying.** Adding from the landing page, a list and a product page, changing the cart, switching currency, and paying. The order that reaches the stand-in shop has exactly the shape your current shop sends.
- **The preview cannot order.** Every order address was tried and refused.
- **Smoothness.** 60 frames a second from top to bottom on this Mac, with no slow frame, at laptop and phone size.
- **Access.** Keyboard, screen-reader labels and colour contrast pass an automatic checker (axe), day and night.
- **Without 3D, or with "reduce motion" on,** visitors get still pictures and the same prices.
- `npm test` in `web/` runs all 23 of these checks. `npm test` in `models/` still passes too.

## What has not

- **No real phone.** The phone results come from a simulated screen on a fast Mac. A mid-range Android phone is the real test.
- **Safari and Firefox.**
- **No real order, PayPal payment or contact message.** I never sent one to your live shop.
- **Order tracking for a real order.** I have not seen what your shop answers, so that page may need adjusting.
- **Translations.** I wrote the interface texts in French, Spanish and Russian. No native speaker has read them.
- **No part was measured by hand.** The models show what a part looks like. They do not prove that it fits.
- Six pieces of repair advice in the manual are partly my reasoning. Have someone who repairs these machines read them.

## Decisions

- **In front of the old shop, not instead of it.** Your shop keeps prices, stock, orders and payment. That needs no source code or database, and going back is one setting.
- **No controls on the landing page.** You asked for this. Sliders and sidebars live on the shop and manual pages.
- **Plain three.js** instead of React Three Fiber and GSAP. Merging the scene into a few pieces mattered more than the library: 30 draw calls instead of 276.
- **Short product names.** All 315 have one, in four languages. The seller's full title stays on each product page.
- **"Names", not "fits".** The label finder lists what a listing mentions. It makes no promise about fit.
- **Left out on purpose:** the sentences that say HW-302, 303 and 304 rotors both do and do not fit A and B versions, promises of next-day dispatch that contradict your shipping page, and the personal email address on the contact page.

## Log

**30 December 2026**

- Reviewed the live site (WEBSITE_REVIEW.md) and saved a snapshot of its 315 products and 337 addresses.
- Built the toolkit, the drawing style, five machines, the reef scene and the review page. Had them reviewed and fixed the findings.
- Rebuilt the reef for the landing page: craggier rock, twelve more corals, two more fish, light that comes from the corals themselves.
- Split the ceramic shaft from its rubber bushes, because the shop sells the shaft without them.
- Built the website and its tests. The tests caught broken photo addresses, a contact form that failed if sent too early, and menus without labels. All fixed.
- Found product feeds that no page links to. They now pass through, or shopping ads could have stopped at launch.
