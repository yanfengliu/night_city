# Nami Court at 23:41

[Follow a resident in 3D](../Follow.html) to walk from an apartment to work and back with Mei, Ren or Nao. The [walkthrough and rebuild guide](../follow/README.md) covers the 3D viewer, the clock shared with this map and four recordings for the Simu inspector.

[Open the offline viewer](../Supper.html) from a local checkout. Use the arrow keys for the five stills, choose **Day map** to watch the court, or pick any resident and click a stop in their itinerary. The map starts four minutes before the posted 23:45 ferry. Its clock runs from 07:00 to 01:20 the following day.

[![Mei reads in the laundry beside the last two running washes](../renders/supper/31.webp)](../Supper.html)

Follow Mei from coffee to the station bookshop, then to the laundry. Follow Ren from Onpa Records to washer 06 and out for supper. At 23:41, Tao has order 07, Ren is waiting and the washers have 19 and 30 minutes left. At 23:41:15 Tao leaves the counter. Ren takes a second to step up for order 08. Jump to **Shift change** to see why Haru has to wait, or **A call to Hana** to find out when Jun ordered the flowers.

## Where the rules live

| Project | Responsibility |
| --- | --- |
| [Simu](https://github.com/yanfengliu/Simu) | Walking grid, service lines, shared facilities, time, journeys and portable samples. Kasumi uses revision `7838228fe9567a67cd139bb6a6c97119af7f9190`. |
| [Airport](https://github.com/yanfengliu/airport) | Original behaviour rules, full terminal operations and whole-day regression tests. Its existing callers remain unchanged. |
| [Kasumi scenario](court.mjs) | Walkable floor and clearances in metres, appointments, shift edges, shop stock, machine assignments, queue positions and personal choices. |
| [Blender](../src/supper.py) and [viewer](view.js) | Character geometry and cameras for a fixed instant, plus an offline map and clock for the day. Both read generated files. |

Airport separates reusable rules from the locations and people that call them. Kasumi uses the same approach. Staff must reach their posts before the line can call a customer. A washer remains occupied while the customer leaves the room. The counter uses arrival order, and service runs until the customer has spent the required time at the till. Activity intervals include their start and exclude their end. Times continue increasing past midnight in seconds.

This is one authored day for 16 people in and around the court. The map shows the local area. Employment and travel outside it use stops at the district boundaries. A resident can be away for part of the day. The floor models static clearances, and tests check the scheduled paths at quarter-second intervals. The project does not simulate every pedestrian or the interiors of remote workplaces.

## Reproduce the day

The viewer works with the committed `day.js`, `view.js` and five WebP files over a local file URL. If the full-size PNGs are present it also offers **Open 5K**. The viewer needs no installed packages, account or server. Run `node --test sim/offline.test.mjs` with Node 24 to verify the portable files alone.

For regeneration use Node 24 and a sibling checkout of the private Simu repository at the revision above. Run these commands in the city root.

```powershell
node sim/court.mjs
node --test sim/court.test.mjs sim/offline.test.mjs
```

The generator writes [snapshot.json](snapshot.json) for Blender and [day.js](day.js) for the map. Both use the same journeys. Walking positions in the browser are sampled every second and rounded to millimetres. The tests check both files against a fresh run, timing across midnight, paths, separation, staffing, reservations, ticket order and stock.

## Rebuild the stills

The packed project is `Kasumi-Nami.blend`. The timeline selects cameras. Frames 29–33 cover Kome, the delivery handoff, the laundry, Hana Flowers and the lane. Geometry and gestures are authored for the ten people present at 23:41. Moving the day map does not animate Blender.

The large Blender projects and 5120 × 2560 PNG masters stay local. Rebuilding the geometry requires the original 28-camera `Kasumi-Canal.blend`, the existing Kasumi Python scene helpers and art in the full local workspace, Blender 5.3.1 and the Windows Yu Gothic Bold and Arial Bold font files. The public viewer checkout alone is sufficient for playback. Use a fresh output name for each build.

```powershell
$flags = @('--background','--factory-startup','--disable-autoexec','--python-exit-code','2')
blender @flags -P src/supper.py -- --save Kasumi-Nami-v2.blend --shot 29 --width 1600 --samples 32
blender @flags -P src/district_plan.py -- --check --after Kasumi-Nami-v2.blend
blender @flags -P src/check_supper.py -- --scene Kasumi-Nami-v2.blend
```

The proof goes to `.cache/supper-29.png`. After inspection, the following commands replace the five named supper PNGs and their WebP previews.

```powershell
blender @flags -P src/build.py -- --load Kasumi-Nami-v2.blend --shot 29 30 31 32 33 --width 5120 --samples 64 --final
blender @flags -P src/check_supper.py -- --scene Kasumi-Nami-v2.blend --previews
```

## Try a different standing character

The default cast is original Blender geometry. To try a Tripo model or a converted MetaHuman export, prepare a single posed GLB 2.0 scene with embedded textures, no animation clips and no floor or backdrop. Bake procedural materials to textures first. Match the action and include any hand-held props. Face local +Y after import into Blender, or correct the heading with `--turn` in degrees.

```powershell
blender @flags -P src/supper_cast.py -- --resident Riku --model .cache/Riku.glb --save Kasumi-Riku.blend
blender @flags -P src/check_supper.py -- --scene Kasumi-Riku.blend
blender @flags -P src/build.py -- --load Kasumi-Riku.blend --shot 29 --width 1600 --samples 32 --tag riku-
```

The importer evaluates the pose, merges the visible mesh parts, scales to the original height and aligns the soles to the resident's location. It keeps the object identity and schedule. It accepts standing poses only. Seated characters require individually fitted hips and footrests. Check the hands, sight lines and clothing against the furniture in a proof render. This is a local mesh import. No provider account is accessed and no live rig is retained.
