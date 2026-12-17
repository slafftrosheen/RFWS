# LumiGrid product studio

The controller and handset use the [packed Blender assembly](https://github.com/slafftrosheen/lumigrid/blob/d868f637e76836740840f57b8f72f714c054168f/hardware/enclosures/LumiGrid.blend). The interactive models are display assets. Use the mechanical STEP files for dimensions and print files for prototypes.

## Rebuild

Run the following from source/studio with Node 20+, Python 3.11, bpy 4.5.3, Pillow and numpy available.

    npm ci
    python export.py path/to/LumiGrid.blend
    python motion.py
    npm run build

The exporter uses the original millimetre coordinates and Z-up orientation. It bakes the Blender modifiers, joins parts by mechanical layer and retains the layer nodes for motion. Mesh compression and quantized attributes are decoded by the viewer. Keep the two GLBs, five lg_*.json files and lg-studio.min.js with the site. No browser-side CDN is required.

After editing site.js, lumigrid.js or CSS, run node source/tools/build.mjs from the repository root. The studio bundle has a separate build so the other pages do not load Three.js. The hosted release uses the same public assets alongside its production PHP package.

## Check

Run python source/tools/lumigrid_studio.py from the repository root with Playwright and Chromium installed. RF_BASE can point to the local site or a hosted deployment. The checks use real WebGL draws, touch events, mouse drags, keyboard controls, motion pause, full-screen dialogs, layer spacing and fallback conditions. The wider site checks live in source/tools/lumigrid25.py.

Drag a product or focus it and use the arrow keys. Double-click to magnify, use plus or minus to zoom and Home to reset. See inside separates the layers. Use the slider to vary their spacing. Escape closes the full-screen view.

## R10 sign simulator

Open /lumigrid/#try-r10. A1–A5 address the letters of LIGHT in order. The five PWM outputs illuminate separate bars. Drag from the centre of either knob horizontally or vertically, turn its rim in a circle, or scroll over it. Drag the enclosure to orbit. The controls are inactive while the case is open.

The left dial adjusts level by two points per step. Press it to mute or restore, or hold it for one second to recall that channel’s initial settings. On a PWM output the right dial trims the level, with a press switching between 0.1 and 1 percentage point. On a pixel output the demo cycles through effects, hue and saturation modes with each right press. Choosing a solid colour is explicit. The scene picker is a browser demonstration of the proposed workflow. It uses the web port of the firmware effects, has no radio connection and does not model power limits or calibrated light output.

Use the buttons and sliders beside the sign with a keyboard or without WebGL. The page motion setting also pauses the sign. Run python source/tools/lumigrid_remote.py to test the projected model, channel state, visible light changes and fallback. To refresh just the remote model, pass --only R10 to export.py. Preserve Control-0 through Control-9 and Control-Left and Control-Right with their local pivots.

## Mini engineering previews

The /lumigrid/#mini section uses M1B.webp from the single-board M1 Rev B housing study and R2.webp from the [R2 case project](https://github.com/slafftrosheen/lumigrid/tree/main/hardware/mini/cases). The original M1 and P40 dimensions do not apply to Rev B. Keep 20 A clearly identified as a design target until physical qualification. The 29.6 × 141 × 21.5 mm housing dimensions exclude terminals, wiring and antenna hardware. The volume form accepts mini, m1 and r2. Both M1 options identify Rev B in the inquiry.

## Sign examples

The three workshop photos in #signs illustrate possible uses. The links load sample lettering, colour, motion and brightness into the existing R10 and Compact simulator. The channel descriptions are suggested installation layouts. The simulator shows the look on its sample letters and bars and sends no commands to hardware. Edit the descriptions in the LumiGrid admin under Применение в вывесках. Keep all six translations in sync.
