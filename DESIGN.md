# Reef Field Manual: design

**The idea in one line:** a service manual for a living reef. It opens on the reef, then takes you down to the last part.

## What I kept from your brief, and what I changed

Kept: the field-manual theme, paper and navy linework, coral for anything you can press, parts that slide apart along straight axes, and all five signature moments.

| Change | Why |
|---|---|
| **Added a cover illustration:** a whole reef tank, cut open, with every machine in its real place | The review found no reef on the home page and a shop that reads like a parts list. The cutaway brings the reef in and doubles as the menu, because every category has a place in the tank |
| **Paper is cool drafting film, not cream** | Cream, serif and orange together is a very common look now. A cool sheet also lets the white pump head stand out |
| **Lights-out is a waterline, not a fade** | It copies the view through a refractometer, which every reef keeper owns: blue above, white below, one crisp line between |
| **Corals are drawn as natural-history plates** | Machine plates and specimen plates belong in the same book, so the reef and the parts share one style |

## The home page is a descent

Three plates, each smaller than the last. Every plate has the same layout: a headline, and one object under it.

| Plate | Headline | Object |
|---|---|---|
| 1 | Keep the reef running. | The whole reef tank |
| 2 | Down to the last part. | The filter from the cabinet under it |
| 3 | Even this one. | The ceramic shaft from inside that filter |

**There are no controls.** No sliders, tabs, sidebars or knobs. The scroll bar is the only one, and it moves the drawing, never the page.

1. **A pen draws the empty tank** the moment the page opens. The reef is then inked in from the sand up, colour runs down it, and the fish start to swim. The visitor never sees a picture of the tank being swapped for the real one.
2. **The lamp comes down and the light goes blue**, behind a waterline that slides down the screen. The view moves in until the glowing reef fills it.
3. **Down into the cabinet.** Paper returns from below the tank, and the cabinet is drawn as you reach it.
4. **The filter comes apart in your hand.** Each part lifts off the machine and then travels up with the page, at exactly the speed you scroll. Its name and live price travel with it.
5. **The last part.** The rotor turns, the shaft slides out of it, and the rotor fades to line. One button: add the shaft.
6. **What does the label say?** One large field for a model number. It says which listings name that model, and claims nothing more.
7. **The contents page:** fourteen categories, set like a book.

People in a hurry skip all of it: Shop, Search and Cart are in the header from the first moment, and the first button jumps to the label field.

Visitors who ask their device for less motion, or cannot run 3D, get the same story as still pictures with the same prices.

## Look

### Colour

| Token | Paper | Lights out | Use |
|---|---|---|---|
| Ground | `#EDF1EF` | `#061B3F` | Page |
| Ink | `#10233F` | `#DCEBFF` text, `#8FC4FF` lines | Text and linework |
| Soft ink | `#4F6379` | `#8FC4FF` | Secondary text (5.4:1 on paper) |
| **Coral** | `#FF5B35` | `#FF7A52` | Fills for things you can press or buy, and nothing else |
| Coral text | `#BF3410` | `#FF7A52` | Coral words and links. Bright coral is only 2.7:1 on paper, too faint for text |

- Buttons are coral with **navy** text (5.1:1), never white text (2.7:1).
- Coral is a promise: if it is coral, it can be pressed. No model, coral or fish may use it. The one exception proves the rule: a part turns coral while the page is pointing at it, because then you can buy it.

### Type

| Role | Typeface | Notes |
|---|---|---|
| Headlines, plate captions | **Old Standard TT**, regular and italic | Modelled on 19th-century scientific books. Its hairlines match the ink lines |
| Model numbers, prices, specs, labels | **Martian Mono**, 75% width | Slashed zero, so `HW-302` is never misread. The current site's old-style digits made model numbers hard to read |
| Everything you read | **Golos Text** | Clear at small sizes |

All three support Russian, which your store needs. **Russian headlines use STIX Two Text instead of Old Standard**, whose "ф" has an ornate old form, and that letter stands in the very word for reef (риф).

**A model number is never set in the serif.**

### Linework

- Outline 1.55 px, edges 1.25 px, detail 0.75 px, the same at every zoom.
- On dark plastic the lines turn pale, the way a printer knocks them out of black.
- Detail lines fade before they clog when a model is small.
- Section hatching marks cut surfaces. Leader lines are straight with one bend at most and end in a numbered circle.

## 3D style

True shapes, true size, true colours, no realism. Each model is one file with three finishes:

| Finish | What you see | When |
|---|---|---|
| **Drawn** | Navy lines on paper, hidden lines removed | Scenery, parts that do not match, loading |
| **Moulded** | Real plastic colours, cool-to-warm shading | Parts you can buy or have selected |
| **Actinic** | Deep blue bodies, glowing lines, fluorescent plastics | Above the waterline when the lights are out |

- The shading is Gooch shading, invented for technical illustration. No image textures and no environment images, so files stay small.
- **Living things are stippled**, like an old natural-history engraving. The dots sit on the surface and split as you come closer, so they stay the same size on screen.
- **At night, light comes only from what glows.** Each coral lights the rock around it in its own colour. Machines go quiet and dark.
- Caustics, light beams and swaying polyps belong to water. Nothing outside the tank uses them.
- Glass is drawn, not simulated: an inked outline, a breath of tint, two reflections.
- Colours come from your own product photos: yellow rotor for the HW-303, blue for the 302 and 304.
- **Truth over polish.** Customers use these models to recognise their part, so blade counts, slot counts and lugs must match the real thing.

### The models

| Model | Why this one | Sold as |
|---|---|---|
| **SUNSUN HW-303B canister filter** (hero) | Almost every part of it is in your catalogue | Pump head, rotor, shaft, gaskets, trays, pads, valves, buckles, lamp, quartz tube |
| **Marine Sources RDC-250 skimmer** | The most striking shape, and among your highest prices | Skimmer, needle wheel, venturi |
| **Marine Color MCD-3 dosing station** | Your own brand | Pump, coloured heads, tubing, holder, reservoir |
| **SUNSUN JVP-102 wavemaker** | A common first pump with a cheap wearing rotor | Pump, rotor, magnet base |
| **JEBO UV-H36 clarifier** | UV is your second-largest category, led by lamps | Clarifier, quartz sleeve, lamps |
| **The reef cutaway** | The cover, and the way into every category | Everything |

I chose by catalogue coverage because I do not have your sales figures. If your bestsellers differ, tell me.

![The canister filter pulled apart, half in daylight and half under blue reef light](models/stills/canister-waterline.png)

## Signature moments

- **Teardown.** On the home page, scrolling lifts the parts off one by one. In the manual, one button takes the machine apart. Every part carries its own straight direction and distance, worked out so nothing overlaps.
- **Blueprint to real.** A model starts drawn. The selected part fills with colour while the rest stays in line.
- **What's wrong?** Choose *rattling*, *leaking* or *no flow*. Likely parts light up in coral and the rest fade. The links live in `models/data/parts/`, each with its reason and source.
- **Label matcher.** Type `HW302` and see every listing that names it. It never says "fits", because only the listing and the owner can.
- **Lights-out.** The last link in the footer. A waterline slides down the page and the lights go out behind it. The choice is remembered.

## Big screens

Text and gaps grow together. Every gap on the home page is tied to the size of the text or the height of the screen, never to a fixed number of pixels.

- **Wide screens use the sides.** The headline stands alone on top, the drawing fills the middle, and the small text and its button sit in the empty space on the left. Nothing is stacked between headline and drawing.
- **Headlines always fit one line** from tablet size up, in every language: the size is worked out from the number of letters.
- **Labels keep their distance.** On the home page the small pump parts sit further apart than in the manual, so each name has its own room.
- The home page uses more width than the working pages. Header, small text, label finder and contents list share one left edge.

`npm test opening` in `web/` measures all of this on twenty combinations of screen and language.

## Lists, not cards

The shop is a parts list: small photo, plain name, model numbers in mono, price, one button. The photos come from many sources and do not match, so they stay small there and large only on the product page.

- **Short names.** "UV-C lamp, 9 W, G23" instead of the seller's long title. The full title stays on the product page.
- **Filters sit in a sidebar** and are kept in the address, so a filtered list can be shared.
- **Model numbers never break across lines** and are never set in the serif, even inside a headline.

## Motion

- One movement everywhere: straight along an axis, ease-out, 600 ms for a tap, or tied to scroll.
- The page itself is never moved, slowed or locked. Text scrolls the way the device scrolls.
- Nothing spins to show off. The rotor may turn, because rotors do.
- With "reduce motion" on, parts jump to position and the page never moves the camera.

## Phones and slow connections

- **The tank is never shown as a picture while it loads.** The pen lines are part of the page itself (1.3 KB), so they start at once. The live drawing takes over on exactly the same lines. On a slow connection the visitor watches an empty tank with a few rising bubbles, never a loading bar.
- 3D loads after the text and the first picture. No 3D on product lists, product pages, search, cart or checkout.
- On a phone the drawing is cropped, not shrunk: the view swims along the reef instead of fitting all of it in.
- If a device falls behind, the drawing gets a little softer. It never gets slower on purpose.
- Every fact on a model also exists as ordinary text and links, for screen readers, search engines and phones that cannot run it.
- Test on a mid-range Android phone before calling any 3D page done.

## Words

Plain, specific and calm, like a good workshop. "The rotor spins on a ceramic shaft, held by two rubber bushes. When a filter rattles, look here first." No hype, no exclamation marks. A button says what it does: "Add rotor, $9.99".

## Never

- Coral on anything that cannot be pressed.
- A fit claim the catalogue does not support.
- Brand logos on models. Printed model numbers are fine.
- Curved or spinning explosions, bouncing, confetti.
- 3D between a hurried customer and the search box.

## Directions not taken

- **Night Reef** (all dark, cinematic): beautiful but common. It lives on as lights-out mode.
- **The Workbench** (pick up and rotate parts): playful, but fiddly on phones and slower to buy from.
- **Low poly or cosy:** charming, but customers could not recognise their part.
