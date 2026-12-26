#!/bin/sh
# ABOUTME: The light the cat walks through, baked along her way: cat-light.json. Again after every change of her way (assets/js/scene/home/walk.js) or of a lamp.
# ABOUTME: Usage, from the repository's root: HOUSE_WORK=<folder outside the repository> sh assets/models/_source/home/tools/cat-light.sh [samples]. See build.sh for the rest.
set -e
: "${HOUSE_WORK:?has to name a folder outside the repository to work in}"
here=assets/models/_source/home models="${MODELS:-assets/models/home}"
export HOUSE_WORK PYTHONDONTWRITEBYTECODE=1
node $here/tools/steps.mjs "$HOUSE_WORK/steps.json"
"${BLENDER:-blender}" --background --factory-startup --python-exit-code 1 --python $here/blender/build.py -- probes "$HOUSE_WORK/steps.json" "$HOUSE_WORK/got.npz" "${1:-256}"
"${PYTHON:-python}" $here/tools/cat_light.py "$HOUSE_WORK/got.npz" "$models/cat-light.json"
