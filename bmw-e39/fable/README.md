# bmw-e39 / fable: technical notes

Implementation of [../BRIEF.md](../BRIEF.md) by Claude Fable 5.2. One file, `index.html`, about 0.7 MB. It makes no network requests and runs from `file://`.

## What is in the file

| Part | Size | Notes |
|---|---|---|
| three.js r160 | about 670 kB | `build/three.min.js` from the npm package `three@0.160.0`, pasted into the first `<script>`. One change: the leading `console.warn` about the deprecated build file is removed. MIT licence header kept. |
| Model and page code | about 50 kB | Second `<script>`, hand-written, not minified. |

## How the car is built

Nothing is loaded or imported; all geometry and textures are generated when the page opens.

- **Body.** A loft along the car's length: about 165 cross-sections, each resampled to 161 points. The sections come from guide curves for half-width, deck height, shoulder height and underside height. Nose and tail are closed by superellipse caps. The side carries a shoulder crease below the belt; the bonnet has a raised centre section.
- **Wheel arches.** Vertices inside the arch circle are snapped to its edge and the triangles inside are dropped. The skin swells outward towards each opening. A dark liner sits behind it.
- **Greenhouse.** A second loft from the belt line to the roof. The screens are swept in plan view, so their sides sit further from the ends than their centres.
- **Surface detail.** Each projection (side, top, front, rear) has three canvases painted at load: colour, clearcoat/roughness/metalness, and height. The height canvas is converted to a normal map, so shut lines are grooves and strips, seals and lamp ribs stand proud. Every triangle takes the projection its normal faces.
- **Headlamps.** Openings in the nose with a scalloped lower edge. Behind each: a housing, two chrome reflector bowls with rings, a projector lens in the outer unit. A clear lens covers the opening.
- **Grille and intake.** The kidneys and the lower intake are openings; slats and bars are separate meshes set back from the surface.
- **Other modelled parts.** Door handles, wipers, high-level brake lamp, door mirrors, exhaust tips.
- **Still painted on the surface.** Tail lamps, indicators, fog lamps, number plates, rubbing strips.
- **Glass.** Window openings are transparent areas in the side and top canvases (`alphaTest`). A slightly smaller copy of the greenhouse, in a tinted transparent material, shows through them.
- **Interior.** Rounded boxes: floor, dashboard, seats, parcel shelf, plus a steering wheel. Left-hand drive.
- **Wheels.** Lathe tyre with four tread grooves, extruded ten-spoke face, brake disc and caliper.
- **Lighting.** A procedural studio written into a half-float equirect map (overhead softbox, side strips, dark walls), prefiltered with `PMREMGenerator`. One shadow-casting directional light.
- **Floor.** A mirrored copy of the car shows faintly through a 90 % opaque floor.

Dimensions used: length 4.775 m, width 1.80 m, height 1.435 m, wheelbase 2.83 m, tyres 225/55 R16.

## Controls

Drag to rotate, wheel or pinch to zoom. The car turns by itself until touched and again after 9 s idle. `?view=az,el,dist` (degrees, degrees, metres) opens a fixed view and renders one frame, for example `?view=35,12,8.4`.

## Known limits

- Proportions and details follow the E39 from memory and published dimensions, not from blueprints or a scan. No measurement of the result against the real car was done. The owner's verdict on the first version was that it did not look realistic; this version is a rebuild without references, so the silhouette is still approximate.
- No BMW roundel or model badges. The plates read "E39 · 1999".
- Tail lamps, indicators and fog lamps are flat, with ribs only in the normal map.
- Bumpers are part of the body loft, not separate shapes.
- The interior is schematic.
- The floor reflection is a mirrored copy, not a blurred or Fresnel-weighted reflection. Glass does not appear in it.
- No aerial or fuel flap.

## Verification

| Check | Result |
|---|---|
| Headless Chrome (SwiftShader), 1400×800 | Loads, renders, no page errors, no network requests |
| Headless Chrome, emulated phone 360×800, DPR 2 | Loads, renders, layout fits |
| Views checked by screenshot | Front, rear, both three-quarter views, side, top |
| Real GPU, real phone | Not tested |
| Frame rate | Not measured |
| Firefox, Safari | Not tested |
