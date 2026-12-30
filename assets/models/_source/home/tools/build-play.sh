#!/bin/sh
# ABOUTME: From the Blender scripts to what the home page loads when somebody plays Cassie: the house from all sides, what stands round it (called the city: street, yard, neighbours, roofs, far city), and the light on her anywhere in both. Run it from the repository's root.
# ABOUTME: Usage: HOUSE_WORK=<folder outside the repository> sh assets/models/_source/home/tools/build-play.sh [lay|house|city|probes ...]          without a name it makes house, city and probes
#
# BLENDER, PYTHON and HOUSE_GPU are those of build.sh, and MODELS is where the files go. SHEET: how many dots a light's picture has along its side (3072). RAYS: samples, 128 for both and 160 for the light on her unless they are given.
# lay: only the shapes of both, without light and without a graphics card, in $HOUSE_WORK/shapes: enough for ways.mjs, which says whether she could get into a place and not out of it, and for escapes.mjs, which tries to get her out of the place altogether. Its line "dots to the metre" has to say at least 50 for both. The light takes a quarter of an hour on a graphics card.
set -e
: "${HOUSE_WORK:?has to name a folder outside the repository to work in}"
here=assets/models/_source/home models="${MODELS:-assets/models/home/play}" python="${PYTHON:-python}" work="$HOUSE_WORK"
export PYTHONDONTWRITEBYTECODE=1 HOUSE_ALL=1
# The page's scripts with everything in them that only a player sees: doors that open, things that stand loose, and the scripts of play/ beside them.
"$python" $here/play/loosen.py $here/blender "$work/blender"
# A crash has to end the run with an error. Blender would open a window instead and wait for a click on it.
in_blender() { HOUSE_SET=$1 HOUSE_WORK=$2 "${BLENDER:-blender}" --background --factory-startup --disable-crash-handler --python-exit-code 1 --python "$work/blender/build.py" -- "$3" "$4" "$5" "$6" "$7"; }
lit() { "$python" -I $here/tools/light.py "$1" "$1/there" 84; }

[ $# -gt 0 ] || set -- house city probes
for what in "$@"; do
  mine="$work/$what"; mkdir -p "$mine/out" "$mine/there"
  case $what in
    lay)
      mkdir -p "$work/shapes" "$mine/city"
      in_blender house "$mine/out" lay "$mine/out"; in_blender city "$mine/city" lay "$mine/city"
      cp "$mine/out/house.json" "$mine/out/house.bin.gz" "$work/shapes/"; cp "$mine/city/house.json" "$work/shapes/city.json"; cp "$mine/city/house.bin.gz" "$work/shapes/city.bin.gz" ;;
    house)
      in_blender house "$mine" bake "${SHEET:-3072}" "${RAYS:-128}" lamps,sky,sun,screens "$mine/out"
      cp "$mine/out/house.json" "$mine/out/house.bin.gz" "$mine/there/"; lit "$mine"
      cp "$mine/out/house-leaves.bin.gz" "$mine/there"/house.json "$mine/there"/house.bin.gz "$mine/there"/light-*.webp "$models/" ;;
    city)
      # Nothing out there is lit by a screen, so that light is dark and is not written.
      in_blender city "$mine" bake "${SHEET:-3072}" "${RAYS:-128}" lamps,sky,sun "$mine/out"
      "$python" -c "import numpy as np, sys; np.save(sys.argv[1], np.zeros((8, 8), 'f4'))" "$mine/light-screens.npy"
      cp "$mine/out/house.json" "$mine/out/house.bin.gz" "$mine/there/"; lit "$mine"
      cp "$mine/there/house.json" "$models/city.json"; cp "$mine/there/house.bin.gz" "$models/city.bin.gz"
      for light in lamps sky sun; do cp "$mine/there/light-$light.webp" "$models/city-$light.webp"; done ;;
    probes)
      # Where she can get to at all, well over a thousand of those places, and what light arrives there.
      PLACES="$mine/places.json" node $here/tools/ways.mjs
      node $here/tools/probes.mjs "$mine/places.json" "$mine/steps.json"
      in_blender house "$mine" probes "$mine/steps.json" "$mine/got.npz" "${RAYS:-160}"
      "$python" -I $here/tools/probes.py "$mine/steps.json" "$mine/got.npz" "$models/probes.json"; cp "$mine/lamps.json" "$models/" ;;
    *) echo "There is nothing called $what to make: lay, house, city or probes." >&2; exit 2 ;;
  esac
  echo "$what: done"
done
