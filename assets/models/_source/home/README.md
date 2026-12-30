# The house on the home page: sources

The scripts that build the house on the home page and bake its light. **No page loads anything from this folder.** The page
loads the finished files from `assets/models/home/` and draws them with `assets/js/scene/home/`. The folder `_source` starts
with an underscore on purpose: GitHub Pages does not publish such folders, so these files stay in the repository without being
served.

## What is here

- `blender/`: the house as Python scripts for Blender 4.5. `plan.py` has every measurement, `masonry.py` the arches, eaves and
  battlements, `things.py` the furniture, and each room, the courtyard, the roof and the street have a script of their own.
  `palette.json` names the colours. `build.py` is the entry point. The car in the garage is read from the model that the
  driving page loads, and that model is not changed.
- `tools/build.sh`: from the scripts to `house.json`, `house.bin.gz`, `house-leaves.bin.gz` and the four `light-*.webp`.
- `tools/cat-light.sh`: `cat-light.json`, how much of each lamp reaches the cat at every step of her way.

There are no `.blend` files. The scripts make everything.

## Changing something

Words are never here: they are in `index.html`, and the list on the fridge is read from `todo.html`.

A change to a room is a change to its script, and then:

```
npm run dev:site
HOUSE_WORK=<a folder outside the repository> BLENDER=<path to blender> CHROME_PATH=<a test browser> \
  sh assets/models/_source/home/tools/build.sh 2048 128
```

It lays out every face of the house, looks from all along the page's way for the ones a visitor can ever see, and bakes four
lights for those: lamps, sky, sun and screens. They are kept apart, so the page can turn each room's lamps up and down and make
it day in the light themes. With `HOUSE_GPU=1` it takes about three minutes on a graphics card, and a quarter of an hour without.
A smaller light picture than 2048 is quicker and good for a look at a shape, but narrow edges turn black in it.

These have to agree, and for the first two nothing but a look at the page says so when they do not:

- `blender/plan.py` and `assets/js/scene/home/plan.js`: where the rooms are.
- A part's name in a script, and the scripts of the page that move or paint the part of that name (`life.js`, `paint.js`).
- The cat's ways in `walk.js` and `cat-light.json`: her light is stored by how far along the line of all her ways she is. After a
  change of her ways, or of a lamp, run `tools/cat-light.sh`. `npm test` notices when the line has got longer or shorter.

## The cat

`cat.bin.gz` and `cat.json` are Cassie. Her body is "Fripouille" by guillaume.bolis
(https://sketchfab.com/3d-models/3d-modelling-my-cat-fripouille-0ab14bf98e754f8d90fe1bf1c84ca66c), licensed under CC BY 4.0
(https://creativecommons.org/licenses/by/4.0/), changed: another head, a plumper body, poses for sitting, lying, walking and
jumping, and a coat of separate hairs whose colours were read off photos of her. The photos and the scripts that used them are
not in this repository. The licence asks for the credit, so the line in the home page's footer has to stay as long as she does.

Her voice is somebody else's: see `assets/sounds/cassie/README.md`.

## The face made of dots

`assets/images/face-dots.webp` holds the photo `assets/images/meOG.png` at 160 dots across, one dot of the picture for each on
the page: red is how bright it is, green how near, blue whether there is one.
