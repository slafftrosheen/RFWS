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
