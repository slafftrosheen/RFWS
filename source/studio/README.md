# LumiSign Control product studio

The Compact and R10 share a packed Blender assembly. The R2 and M1B B2 use separate source scenes. The interactive models are display assets. Use the mechanical STEP files for dimensions and print files for prototypes.

## Rebuild

Run the following from source/studio with Node 20+, Python 3.11, bpy 4.5.3, Pillow and numpy available.

    npm ci
    python export.py path/to/LumiSign-Control.blend
    python export.py path/to/R2.blend --only R2
    python export.py path/to/M1B.blend --only M1B
    python motion.py
    npm run build

The exporter uses the original millimetre coordinates and Z-up orientation. It bakes the Blender modifiers, joins parts by mechanical layer and retains the layer nodes for motion. Mesh compression and quantized attributes are decoded by the viewer. Keep the four GLBs, five lg_*.json files and lg-studio.min.js with the site. No browser-side CDN is required.

After editing site.js, lumisign-control.js or CSS, run node source/tools/build.mjs from the repository root. The studio bundle has a separate build so the other pages do not load Three.js. The hosted release uses the same public assets alongside its production PHP package.

## Check

Run python source/tools/lumisign_control_studio.py from the repository root with Playwright and Chromium installed. RF_BASE can point to the local site or a hosted deployment. The checks use real WebGL draws, touch events, mouse drags, keyboard controls, motion pause, full-screen dialogs, layer spacing and fallback conditions. The wider site checks live in source/tools/lumisign_control25.py.

Drag a product or focus it and use the arrow keys. Double-click to magnify, use plus or minus to zoom and Home to reset. See inside separates the layers. Use the slider to vary their spacing. Escape closes the full-screen view.

## R10 sign simulator

Open /lumisign-control/#try-r10. Led Node starts with only the letter faces on. A1–A5 drive the left window, right window, perimeter, entrance and base strips. P1–P5 drive the letter faces, halo, round lightbox, left wall washer and right wall washer. Drag from the centre of either knob horizontally or vertically, turn its rim in a circle, or scroll over it. Drag the enclosure to orbit. The controls are inactive while the case is open.

The left dial adjusts level by two points per step. Press it to mute or restore, or hold it for one second to recall that channel’s initial settings. On a PWM output the right dial trims the level, with a press switching between 0.1 and 1 percentage point. On a pixel output the demo cycles through effects, hue and saturation modes with each right press. Choosing a solid colour is explicit. The scene picker is a browser demonstration of the proposed workflow. It uses the web port of the firmware effects, has no radio connection and does not model power limits or calibrated light output.

Use the buttons and sliders beside the sign with a keyboard or without WebGL. The page motion setting also pauses the sign. Run python source/tools/lumisign_control_remote.py to test the projected model, channel state, visible light changes and fallback. To refresh just the remote model, pass --only R10 to export.py. Preserve Control-0 through Control-9 and Control-Left and Control-Right with their local pivots.

## Mini engineering previews

The /lumisign-control/#mini section uses M1B.webp from the single-board M1B B2 housing study and R2.webp from the [R2 case project](https://github.com/slafftrosheen/lumisign-control/tree/main/hardware/mini/cases). The M1 B2 board measures 42 × 68 mm. R10 A2 measures 78 × 99 mm with 19 mm knobs and a new overlay. Keep 20 A clearly identified as a design target until physical qualification. The 45.6 × 81 × 21.5 mm housing dimensions exclude terminals, wiring and antenna hardware. The volume form accepts mini, m1 and r2. Both M1 options identify Rev B2 in the inquiry.

## Storefront display

The left window shows an independent piDisplay simulation. Test power, ad playback, manual advance and the three sample layouts. The channel map should identify each fixture without covering the name.

## Mini sign simulator

Select Led Node Mini + R2 at /lumisign-control/#lab. A1 controls the pixel border and P1 controls the white lettering. The browser starts with only P1 lit. Turning adjusts the selected level in two percentage point steps. Press the encoder to cycle four A1 colours or mute and restore P1. Touch both model keys together or use All off to clear both levels. The lettering is shared and each family retains its own settings.

The model inspection section at /lumisign-control/#mini also supports rotation, layer spacing and full screen. Keep the three layers of each Mini and the R2 nodes Control-0, Control-1 and Control-Left. Run python source/tools/lumisign_control_mini.py to check the sign and both models.
