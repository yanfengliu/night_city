# Follow a resident in Kasumi

Open [Follow.html](../Follow.html) in a desktop browser with WebGL 2. It runs from a local file, without an account, downloads or a server. If reduced motion is enabled, press **Play**. Select **Light** in the picture settings for a smaller render on slower hardware.

[![Mei walks through the shopping arcade between Nami House and Tide Books](../renders/follow/passage.jpg)](../Follow.html)

Open [Milestones in the city gallery](../Gallery.html#milestones) or click the Kasumi mark in the viewer. Each entry includes the corresponding resident and time. Open a scene to explore it in 3D.

Choose the name in the upper left to begin another day. **Guided** keeps the walk continuous, shortens long stays and slows down at changes of activity. Choose **Real time** to watch the district clock second by second. The lower timeline measures progress through the guided walk. **Day plan** shows the actual times and route.

| Resident | Leave home and go to work | Return |
| --- | --- | --- |
| Mei in 503 | Start at 06:54, have tea, lock the door, take the lift and buy coffee. Follow the passage to Tide Books. | At 15:17 Yoshi takes the till. Walk home, read by the window and take a bag of laundry downstairs before bed. |
| Ren in 603 | Start at 13:36. Walk the arcade and turn north along Shio Canal to Onpa Records. Mako plays a guest set during the meal break. | Leave at 23:34. Wash the work shirts, collect supper and take the lift back up after midnight. |
| Nao in 403 | Start at 21:19. Take over the grill from Fumi. Watch the line move and serve the last customers at Kome. | Close the kitchen, wash the pans and head home at 01:15. |

For a shared moment, pick Nao, open **Day plan** and enter **23:41:00**. Click Tao to see his delivery, then click Ren and choose **Follow Ren now**. The clock stays at the same instant. Look through the laundry window for Mei and the sleeping cat. The [Supper map](../Supper.html) also links to the same district clock for these three residents while they are on its schedule.

| Control | Action |
| --- | --- |
| Space, left / right | Play or pause, step between activities |
| Shift + left / right, Home, End | Change chapter, go to the start or end |
| 1, 2, 3 | Directed follow, behind, overhead |
| Drag, wheel, R | Orbit, zoom, restore the camera |
| Click a person | Inspect their work and current action. Switch to another lead at the same time or open your current day plan. |
| P, F, H | Day plan, full screen, hide or restore controls |

For a bookmark, append `?person=Ren&at=23:35:25&camera=trail&paused=1` to the local page URL. The clock accepts either a time or seconds since midnight. Times after midnight belong to the end of the same shift. A time in the gap between shifts jumps to the nearest end of the timeline.

## How the day works

[Simu](https://github.com/yanfengliu/Simu) owns route finding, journeys, lines and resource occupancy. [Nami Court](../sim/court.mjs) supplies the shop appointments and machine reservations. [The 3D day generator](../sim/commute.mjs) extends that floor into apartments, an elevator, the station bookshop and the waterfront. [Neighbours](../sim/neighbours.mjs) arrive on their own schedules. The generator checks their paths for conflicts between frames and moves flexible trips to a different departure when needed.

This is one repeatable day. Three residents have full walks home and back. Another 35 can be inspected when present. Work beyond the district is represented by time away. Jumping to a time samples the same Simu paths and shared service state as continuous play. Guided time can pass quickly for people walking in the background. Natural gestures and street details such as streamers use playback time.

The walker runs entirely on the generated [day](day.js), [camera paths](cameras.js) and [model files](models). It uses original Kasumi characters with joint poses, hand props and foot placements driven by walking distance. [The camera planner](../sim/direct.mjs) checks lines of sight through the exported scene and moving doors. People can briefly pass in front of the camera. Overhead and manual views cut through nearby scenery to keep the person visible.

## Check or regenerate

From the city root with Node 24, these commands check the portable files and make a self-contained copy at `.cache/Kasumi-Follow.html`. The copy omits links to the separate gallery.

```powershell
node --test sim/follow.test.mjs sim/offline.test.mjs
node sim/check-follow.mjs
node sim/pack.mjs
```

The slower geometry check samples occupied paths every 4.5 cm, checks door transforms and casts a ray from the head to each tracked camera 30 times per guided second. To test the desktop controls with Chromium, run `node sim/check-browser.mjs` with Playwright installed or set `PLAYWRIGHT_MODULE` to the absolute path of an existing Playwright package. This check launches a headless browser offline and closes it on exit.

To rebuild journeys, use a sibling checkout of [Simu at fb7e256](https://github.com/yanfengliu/Simu/tree/fb7e256ffd7e5697a12eb8e6d87caf3a87eb7b45). This revision includes the inspector and preserves the original court rules. Regenerate cameras after changing timing, landmarks or poses.

```powershell
node sim/commute.mjs
node sim/direct.mjs
node --test sim/*.test.mjs
node sim/check-follow.mjs
node sim/trace.mjs
```

The last command writes four recordings to `.cache/kasumi-traces/`. Load them in Simu’s offline trace inspector to examine the morning commute, a book sale, the canal walk or the transition from order 07 to 08. The inspector looks down on the ground floor. Kasumi handles height, character posing, materials and cameras.

Re-exporting Blender geometry is optional. It requires the full local art workspace with `Kasumi-Nami.blend` and the original mesh, passage and florist builders. With Blender 5.3.1, run `blender --background --factory-startup --disable-autoexec --python-exit-code 2 -P src/follow_assets.py` from the city root. The exporter reads the master scene and writes compact browser assets to `follow/models/`. It never saves a Blender project.
