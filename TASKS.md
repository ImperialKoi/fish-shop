# Tasks

## Needs you

1. **Look at the site and tell me what to change.** How to open it: [web/README.md](web/README.md).
2. **To go live: access to the server.** The new site can run in front of your current shop without its source code or database. Someone has to start it on the server and point the domain at it. The four steps are in [web/README.md](web/README.md).
3. **A or B?** Do the HW-302A and HW-302B take the same rotor? The same question for the 303 and 304. Your live pages say both yes and no. The new site leaves out both sentences until you decide.
4. **Which plug do your JEBO UV clarifiers ship with?** The UK regulator reported a JEBO UV-H18 with a two-pin plug as a [high risk of fire and electric shock](https://www.gov.uk/product-safety-alerts-reports-recalls/product-safety-report-jebo-pond-steriliser-2512-0235) (24 December 2025). The 36 W clarifier you sell looks like the UV-H36 from the same range, judging by the box in its photo, and you ship worldwide. Check before selling it to the UK.
5. **Which name goes at the top?** I used Marine Color, because your current shop does. ReefShops is the web address.
6. **Listings that do not match their photos:**
   - Needle-wheel pump SP1, $49.99: the photo shows a whole pump, the text says "One single needle wheel rotor... It does not include the pump housing". The new site calls it "Needle-wheel rotor pump" until you say which.
   - JVP-102A wavemaker: the text says "magnetic mount", the photo shows a suction cup.
   - RDC-250 skimmer: your text says rear-mounted, other shops say it hangs inside the tank.
   - Orange reservoir lid: listed as 7 cm, but the 2.5 litre photo scales to about 8 cm.
   - Dosing pump heads: listed for "MC-03-M". Is that the MCD-3-M?
7. **Are the two rubber bushes that hold the ceramic shaft sold anywhere?** No listing mentions them.
8. **Native readers for Russian, French and Spanish.** I wrote the interface in all three. Product texts come from your shop's own translations. For Russian, also check the headline typeface.
9. **Your real bestsellers.** I picked five machines by how many of their parts you list. Sales figures may say otherwise.
10. **Ten minutes with a ruler.** See *Measure these first* below.

### Measure these first

Change the number in `models/data/dims/`, set `basis` to `measured`, then run `models/tools/build.sh all`. It rebuilds the models and the review page, and checks them.

| Machine | Measure | Now | Why |
|---|---|---|---|
| HW-303B | Quartz tube, outside diameter | 32 mm | One distributor says 40 mm |
| HW-303B | Quartz tube, length | 150 mm | Guess |
| HW-303B | Height of three stacked trays | 218 mm | Guess |
| HW-303B | Ceramic shaft, length and diameter | 88.1 and 3.2 mm | Length is published, diameter is from a photo |
| UV-H36 | Lamp base: two pins or four? | Four (2G11) | Sources disagree |
| UV-H36 | Quartz sleeve length | 400 mm | Guess |
| JVP-102 | Rotor, overall length | 88 mm | Guess |
| RDC-250 | Needle wheel: pins in the outer ring | 22 | Counted from spacing, not directly |

## Before launch

- [ ] Try it on a mid-range Android phone and an iPhone
- [ ] Try it in Safari and Firefox
- [ ] Place one real order and refund it, with `CHECKOUT=on`
- [ ] Send one real message through the contact form
- [ ] Look up one real order on the tracking page. I have never seen what your shop answers there, so the layout may need work
- [ ] Check the Google Merchant feeds still load after the switch
- [ ] Submit the new sitemap, keep the old site as a backup

## Later

- [ ] HW-302 and HW-304 versions of the filter
- [ ] More machines in the manual, once bestsellers are known
- [ ] Inlet tube and spray bar as a plate of their own (both are sold)
- [ ] Better photos for the top 30 products
- [ ] Fresh product translations
- [ ] Real customer reviews
- [ ] Read prices straight from the database, if it becomes available (`web/lib/live.ts` is the only file to change)

## Done

- [x] Five machines and the reef, modelled and checked against photos
- [x] The website: home, shop, categories, search, products, cart, manual, contact, tracking and help pages, in four languages and six currencies
- [x] Every old address, photo, feed and hidden file still answers
- [x] Checkout, tested against a stand-in shop
