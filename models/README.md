# Models

Blender sources for every 3D part on the site, and the bench that shows them exactly as the site will.
Style rules live in [../DESIGN.md](../DESIGN.md). This file is about making and changing models.

## Commands (run from `models/`)

| Do this | Command |
|---|---|
| **After changing anything** | `tools/build.sh canister-hw303b`, or `tools/build.sh all`. Rebuilds the machine, the reef scene, the web files and the review page, then runs the checks |
| Export one machine only | `tools/blender.sh assemblies/canister_hw303b.py -- export` |
| Quick grey pictures for judging shape | `tools/blender.sh assemblies/<file>.py -- check` (add `1` after `check` for the pulled-apart state) |
| Work on one part only | `RFM_ONLY=rotor,shaft tools/blender.sh ... -- check` |
| Pack for the web | `node tools/pack.mjs <id>` |
| Pack the home page's scenes | `node tools/pack-stage.mjs` (add `-v` for sizes per part) |
| Look at the home page's 3D alone | `node bench/shot.mjs out.png "page=bench/stage.html&s=1000&night=1" 1440x900`. Options are listed at the top of `bench/src/stage-bench.js` |
| Check that data, links and limits still hold | `npm run check` |
| Rebuild the double-click review page | `npm run gallery` |
| Look at one raw model live | `npm run bench`, then open `http://127.0.0.1:5178/?m=<id>` |
| Take a picture in the site's style | `node bench/shot.mjs out.png "m=<id>&turn=32&tilt=20&x=1" 700x900 [more triples]` |

`tools/blender.sh` and `bench/shot.mjs` queue themselves, two at a time, so parallel work never floods an 8 GB laptop. Always go through them.

Bench query: `m` model, `raw=1` unpacked file, `x` 0–1 pulled apart, `fill` 0 drawn to 1 solid, `night=1`, `turn`/`tilt` degrees, `zoom`, `cx/cy/cz` metres, `only=a,b`, `hot=a` highlight, `dim=0.8` fade the rest, `drawn=a,b`, `dpr`.

## Files

- `lib/rfm.py` toolkit. `lib/reef.py` corals, fish, rock.
- `assemblies/*.py` one file per machine. `scenes/reef_cutaway.py` the whole tank. `scenes/landing_extras.py` the fish and the lamp on their own, because the home page moves them.
- `bench/src/ink.js` draws one machine part by part. `bench/src/stage.js` draws the home page: every scene merged into a few meshes, about 30 draw calls instead of 276.
- `data/dims/<id>.json` every dimension, with where it came from. **Change sizes here, not in code.**
- `data/parts/<id>.json` which shop products sell each part, and which symptoms point to it.
- `reef-models.html` every model in one file that opens without a server. `stills/` pictures of each.
- `out/stage-reef.glb` and `out/stage-filter.glb` for the home page. `out/<id>.glb` for the manual, `<id>.raw.glb` straight from Blender, `<id>.blend` to open and look around, `<id>.json` part list with sizes and triangle counts.

## Rules every model follows

1. **Millimetres, true size.** Z up, X right, −Y toward the viewer. The machine stands on z = 0.
2. **Truth over polish.** Customers use these to recognise *their* part. Blade counts, slot counts, lug positions and colours must match the photo. Never invent a dimension: put it in the dims file with `basis` = `published`, `product-photo-annotation`, `third-party-measurement`, `scaled-from-photo`, `derived` (worked out from published sizes), `guess`, or `measured` once someone has held the part and a ruler.
3. **One part = one thing a customer could hold or buy.** Ids are kebab-case and permanent, because the site links to them. Repeated parts use `like=` so they are stored once.
4. **Straight-line explode only.** Use `A.stack(...)`, which works out the spacing. Use `A.slide(...)` for parts that leave sideways. Nothing rotates or curves out.
5. **Ink is drawn on purpose.** Builders add lines on real corners. Add `fine=True` lines for texture (slots, ribs, foam, print). If a line would not appear in a parts manual, leave it out.
6. **No textures, no logos.** Colour comes from `MATERIALS`. Add a material only if a real part needs it. Printed model numbers and button labels are fine as raised `text`, brand logos are not.
7. **Coral orange `#FF5B35` never appears on a model.** On the site it means "you can press this". The site itself tints a part coral only while pointing at it.
8. **Budget per machine:** under 110k triangles stored, under 21k ink segments, under 1.2 MB packed. Spend triangles on silhouettes, not on hidden faces.

## Toolkit in one screen

A `Shape` holds faces, a material per face and ink lines. Shapes add with `+` and chain: `.move(x,y,z)`, `.rot('Z', deg, pivot)`, `.scale()`, `.mirror('X')`, `.paint(mat)`, `.noline()`, `.finelines()`.

- **Outlines** (2D loops): `circle(r,n)`, `ellipse`, `superellipse(w,d,p)`, `rounded_rect(w,d,r)`, `stadium(w,d)`, `polygon(pts)`, `offset(loop,d)`, `flat(loop,z)` lifts one to a height.
- **`lathe([(r,z),...], mat, r=fillet, n=48, closed=False)`** round parts. Walk the profile upward along the outside. `closed=True` for rings and hollow walls. `r` can be a list, one radius per point. `dome(r,z)` gives round ends.
- **`wrap(outline, [(inset,z),...], mat, r, cap0, cap1, closed)`** the same idea around any outline: trays, housings, boxes.
- **`plate(outline, holes, z0, z1, mat, bevel)`** flat parts with any number of holes. Prefer this to booleans.
- **`loft(rings, mat)`** skins a stack of 3D loops, for housings that change shape along their length. **`slot_strip(surf, ...)`** draws a slot on a curved surface.
- **`box(w,d,h,mat,r)`**, **`tube(path,r,mat,m)`** with `smooth_path(pts)` for hoses and cables, **`torus(R,r,mat)`** or `torus(0,r,mat,outline=loop)` for seals, **`text(body,size,mat,depth)`**, **`polar(shape,n)`**.
- **`boolean(a,b,'DIFFERENCE')`** when nothing simpler works. Both shapes must be closed.
- **`sdf_mesh(fn, lo, hi, voxel, mat, keep, clip)`** soft moulded forms with blended corners. `smin`/`smax` blend; `on_surface(fn, pts)` drops a drawn line onto it. See `pump_head()` in `canister_hw303b.py`.
- **`A.part(id, builder, label, at, like, turn, extent, depth)`** Pass the function itself, not its result, so `RFM_ONLY` works. `extent=(z0,z1)` ignores a trailing cable when spacing. `anchor=(x,y,z)` says where a label should point. `option=True` hides an optional extra until the machine is apart. `depth='open'` turns off baked shading for bare rods and rings, whose few points would otherwise pick up false shadow.

The export prints `INSIDE OUT` if a closed piece faces the wrong way. Fix that before looking further.

Gotchas learned the hard way: long thin parts whose ends sit inside another part need `depth='open'`. Clear parts must use a `kind='clear'` material. Loops can come back with fewer points when `RFM_LOD` < 1, so use `flat()` and `len()`, never a fixed count. A `lathe` or `wrap` profile walked downward turns the part inside out, which shows up as a solid ink-blue shape.
