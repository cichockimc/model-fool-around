# bmw-e39 / fable: technical notes

Implementation of [../BRIEF.md](../BRIEF.md) by Claude Fable 5.2. One file, `index.html`, about 0.7 MB. It makes no network requests and runs from `file://`.

## What is in the file

| Part | Size | Notes |
|---|---|---|
| three.js r160 | about 670 kB | `build/three.min.js` from the npm package `three@0.160.0`, pasted into the first `<script>`. One change: the leading `console.warn` about the deprecated build file is removed. MIT licence header kept. |
| Model and page code | about 40 kB | Second `<script>`, hand-written, not minified. |

## How the car is built

Nothing is loaded or imported; all geometry and textures are generated when the page opens.

- **Body.** A loft along the car's length: about 165 cross-sections, each resampled to 121 points. The sections come from guide curves for half-width, deck height, shoulder height and underside height. Nose and tail are closed by superellipse caps.
- **Wheel arches.** Vertices inside the arch circle are snapped to its edge and the triangles inside are dropped. A dark liner sits behind each opening.
- **Greenhouse.** A second loft from the belt line to the roof. The screens are swept in plan view, so their sides sit further from the ends than their centres.
- **Detail.** Four canvases painted at load, one per projection (side, top, front, rear): shut lines, rubbing strips, door handles, lamps, grille, plates. Each has a second canvas carrying clearcoat, roughness and metalness. Every triangle takes the projection its normal faces.
- **Glass.** Window openings are transparent areas in the side and top canvases (`alphaTest`). A slightly smaller copy of the greenhouse, in a tinted transparent material, shows through them.
- **Interior.** Boxes: floor, dashboard, seats, parcel shelf, plus a steering wheel. Left-hand drive.
- **Wheels.** Lathe tyre, extruded ten-spoke face, brake disc and caliper.
- **Lighting.** A procedural studio written into a half-float equirect map (overhead softbox, side strips), prefiltered with `PMREMGenerator`. One shadow-casting directional light.

Dimensions used: length 4.775 m, width 1.80 m, height 1.435 m, wheelbase 2.83 m, tyres 225/55 R16.

## Controls

Drag to rotate, wheel or pinch to zoom. The car turns by itself until touched and again after 9 s idle. `?view=az,el,dist` (degrees, degrees, metres) opens a fixed view and renders one frame, for example `?view=35,12,8.4`.

## Known limits

- Proportions and details follow the E39 from memory and published dimensions, not from blueprints or a scan. No measurement of the result against the real car was done.
- No BMW roundel or model badges. The plates read "E39 · 1999".
- Lamps, grille, handles and shut lines are painted on the surface, not modelled. Close up they are flat.
- Hood shut lines can shimmer at shallow angles (thin lines in a stretched projection).
- The interior is schematic.
- No wipers, aerial or fuel flap.

## Verification

| Check | Result |
|---|---|
| Headless Chrome (SwiftShader), 1400×800 | Loads, renders, no page errors, no network requests |
| Headless Chrome, emulated phone 360×800, DPR 2 | Loads, renders, layout fits |
| Views checked by screenshot | Front, rear, both three-quarter views, side, top |
| Real GPU, real phone | Not tested |
| Frame rate | Not measured |
| Firefox, Safari | Not tested |
