#!/bin/sh
# ABOUTME: From the Blender scripts to the files of the house that the home page loads. Run it from the repository's root while the site is served, and with nobody looking at the home page.
# ABOUTME: Usage: HOUSE_WORK=<folder outside the repository> sh assets/models/_source/home/tools/build.sh [dots along a light's picture] [samples]
#
# BLENDER and PYTHON are the programs, if they go by other names. SITE_URL is where the site is served, CHROME_PATH the browser that looks at it.
# HOUSE_GPU=1 bakes on the graphics card. MODELS is where the files go: the folder the served site has them in.
set -e
: "${HOUSE_WORK:?has to name a folder outside the repository to work in}"
here=assets/models/_source/home models="${MODELS:-assets/models/home}" python="${PYTHON:-python}"
export HOUSE_WORK PYTHONDONTWRITEBYTECODE=1
in_blender() { "${BLENDER:-blender}" --background --factory-startup --python-exit-code 1 --python $here/blender/build.py -- "$@"; }

# Every face, laid out and shown on the page in place of the finished house for as long as it takes to find those a visitor can ever see.
rm -f "$HOUSE_WORK/seen.json"
in_blender lay "$HOUSE_WORK/all"
mkdir -p "$HOUSE_WORK/before" && cp "$models"/house* "$models/light.webp" "$HOUSE_WORK/before/"
"$python" $here/tools/put.py "$HOUSE_WORK/all" "$models"
found=0; node $here/tools/seen.mjs "$HOUSE_WORK/all" "$HOUSE_WORK/seen.json" || found=$?
cp "$HOUSE_WORK/before/"* "$models/"
[ $found = 0 ] || exit $found

# Four lights for those faces, and the house as the page reads it.
in_blender bake "${1:-2048}" "${2:-128}" lamps,sky,sun,screens "$HOUSE_WORK/out"
"$python" $here/tools/put.py "$HOUSE_WORK/out" "$models"
"$python" $here/tools/light.py "$HOUSE_WORK" "$models" 82
