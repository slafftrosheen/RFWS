#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
# Public assets come from this checkout, including the matching prebuilt bundles.
# Never publish site/ directly. It also contains PHP and non-public application data.
mkdir -p public
for file in site/assets/lumisign-control/{Compact,R10,Exploded,Boards,M1B,R2}.webp site/assets/{js/lumisign-control.min.js,css/lumisign-control.min.css}; do
    test -s "$file" || { echo "Missing $file" >&2; exit 1; }
done
cp site/favicon.ico public/
cd site
find assets uploads -type f ! -path '*/.*' \( -name '*.css' -o -name '*.js' -o -name '*.json' -o -name '*.glb' -o -name '*.woff2' -o -name '*.webp' -o -name '*.png' -o -name '*.jpg' -o -name '*.jpeg' -o -name '*.svg' -o -name '*.ico' \) -print0 |
    tar -cf - --null -T - | tar -xf - -C ../public
