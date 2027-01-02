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
- `play/` and `tools/build-play.sh`: what "Play as Cassie" needs besides, see below.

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

## Play as Cassie

Whoever clicks the button on the home page walks about with the cat (`assets/js/scene/home/play/`): through the house, over
its roofs, about the yard behind it and one stretch of the street before it. For that there is a second set of files in
`assets/models/home/play/`, which is only fetched when somebody goes for that button:

- `house.json` and the files that go with it: the same house from all sides. The page's own only has the faces one can see from
  the street, and this one takes its place while somebody plays. `play/loosen.py` turns the page's scripts into it: doors open
  onto the terraces, cups and jars stand loose, and wires and leaves say that nobody meets them. `play/finish.py` adds the
  stairs to the roofs, the balcony behind and the inside of the front walls, `play/mango.py` the tree in the yard.
- `city.json` and its files: what stands round it. `play/city.py` lists the scripts, one for each house across the road, for the
  store, the tea stall, the yard and so on, and `play/indoors.py` for the few things in the rooms that only a player finds. `play/place.py` says where every single thing stands and how much room, how many
  triangles and how much light it may take. `play/pieces.py` has what several of them share: wheels, pots, doors, shutters,
  pipes. Beyond the houses nobody reaches it is plain on purpose (`faraway.py`, `known_places.py`). Which house stands where
  out there is in `play/far_blocks.json`, one to a line; `tools/far_blocks.py` has laid them out, and with `-- --check` it says
  how well the known places are seen from the roofs, for instance after a house was moved by hand.
- `probes.json`: how much light arrives at the places where she can be, well over a thousand of them.
- `lamps.json`: every lamp, where it is, how strong, and where it points (`play/lamps.py`). The light sheets only know how bright a place is and
  not who lights it, and she throws her shadow away from one lamp, the one that lights the ground at her feet most.
- `trails.json`: the holes of the mouse at the foot of the walls, and the trails between them on which it runs.
- `rounds.json`: the ways of the four other cats, over floors, stairs and roofs, between the places where they have something to do.

```
HOUSE_WORK=<a folder outside the repository> BLENDER=<path to blender> HOUSE_GPU=1 \
  sh assets/models/_source/home/tools/build-play.sh
```

makes all of it in about a quarter of an hour on a graphics card; `... build-play.sh lay` only the shapes, in a minute or two
without one. Its line "dots to the metre" has to say at least 50 for both sets, or the light on small things gets coarse.
After a change of the shapes these two have to say that nothing was found, with `MODELS=<that folder>/shapes` before them:

- `node assets/models/_source/home/tools/ways.mjs`: whether she can get into a place and not out of it.
- `node assets/models/_source/home/tools/escapes.mjs`: whether there is a way out of it all. What keeps her in is the height of
  the houses and nothing one cannot see, so a wall that gets lower or a crate that stands nearer can open one. `--quick` takes
  two minutes and is enough for a first look.

Then `node assets/models/_source/home/tools/trails.mjs` works the mouse's trails out again, in seven seconds: they follow the
shapes near the floor. A hole wants a flat piece of wall, 20 cm wide, that stands on the floor; the list of them is at the
top of that file. And `node assets/models/_source/home/tools/rounds.mjs` does the same for the ways of the other cats, in twenty
seconds, and then has each of them walk every one of its ways. `npm test` plays Cassie as well, hunts the mouse, lets the other
cats live for some minutes, and says when a hole, a trail or a way no longer fits.

To add a thing: give it a seat in `place.py` (where, and how much room), draw it round its own foot in a script with a
`build()`, inside `with seat('its name'):` and a `with part('aNameUsedOnce', moves=False):`, and put the script's name into the
list in `city.py`. What stands beyond the middle of the road gets a part name that begins with `across`, because it is only drawn
once the camera has passed it.

- A change of the page's house has to be made for the game too: run both builds. `loosen.py` stops and names the line when it
  does not find what it wants to change. Parts that move or are painted keep their names in both, because the game takes their
  places and pictures from the page.
- The page shows everything from the street only. Whoever plays walks round it and looks into it from above, so a lamp needs its
  inside there, a box its walls and a cup its bottom: `loosen.py`, "What the page never shows". `npm test` looks under
  everything that can fall over, and at nothing else of this kind.
- In the first second and a half of a game the page's own house still stands where the game's house comes up, and thins out
  dot by dot (`goingPage` in `whole.js`). Nothing has to be measured after a bake for that, but whatever stands elsewhere in
  one of the two is seen double for so long.
- Some faces carry a number that says what they are to her: nobody meets them, nobody stands on them, claws hold on them. The
  list is in `loosen.py`: search it for `AIRY, SLICK`.
- What can be moved is a part of its own, and the beginning of its name says what it is: `loose` a small thing that falls,
  `stands` a larger one that carries her until she knocks it over (`loose()` and `stands()` in `loosen.py`), `hung` something
  that swings (`swings.js` knows each by its name), `lever` something a paw presses (`press.js`), `spill` what runs out of
  something and is hidden until then (`spills.js`). None of them throws a shadow into the light sheets, because that would
  stay behind when the thing goes. It is seen from below once it lies on its side, so it needs a bottom, and it needs room to
  fall, for what grows in it as well.
- What has facets smaller than a dot of light gets one light for all of them and looks flat. It can be lit like the faces of
  one colour in another part (`like`) and have its shades as colours: `sugar_heap` in `play/teastall.py`.
- What only colours something (a stain, a line on the road, a painted word) lies a few millimetres before it and is numbered
  `THIN`. It throws no shadow and is shown in the light of what is behind it. Without that number it gets a light of its own,
  and one sees its border.
- `play/sheet.py` decides how much light every face gets and from where. Its first lines say how. When something small is black
  or flat in the game, look there before changing its shape. A spot that is black although it lies open can also have something
  right before it that one does not see, because its back is not drawn: the hem of a cloth that stood out further than the cloth.
- Something small that shines although nothing near it does has the light of whatever lies beside it on the sheet. Pieces lie
  a dot or two apart, and whatever is copied outwards to their edges may only come from dots of the piece itself (`SHADES`).
- No two things may end in one and the same plane, the end of a shelf level with the side of its rack: the picture cannot tell
  which lies in front, and one shows through the other in ragged strips. `play/planes.py` finds such places whenever the shapes
  are made and puts the smaller of the two a millimetre and a half back. Nobody has to think of it, but a face may stand that
  much beside where it was drawn.
- A rope, a pipe or a board has one strip of light from end to end. The build stops with "a strip is laid out crossed" when a
  stretch of it would get none: it would be black, or not, depending on what lies beside it on the sheet.
- What is hollow looks open from inside. A ray that ends at the back of a face has come out of a pier or a wall, and says
  nothing about how much light gets to where it began.
- The Urdu words on the shop boards are outlines in `play/urdu.json`, because Blender does not join Arabic letters. A new word
  goes into `tools/words.mjs`, which shapes it with HarfBuzz and Noto Nastaliq Urdu (SIL Open Font License); neither is part of
  this repository. A word is only drawn when its key stands in `DRAWN` in `pieces.py`.

## The cat

`cat.bin.gz` and `cat.json` are Cassie. Her body is "Fripouille" by guillaume.bolis
(https://sketchfab.com/3d-models/3d-modelling-my-cat-fripouille-0ab14bf98e754f8d90fe1bf1c84ca66c), licensed under CC BY 4.0
(https://creativecommons.org/licenses/by/4.0/), changed: another head, a plumper body, poses for sitting, lying, walking and
jumping, and a coat of separate hairs whose colours were read off photos of her. One black mark between her forelegs is
lighter than in the photos, because in the game it would look like a hole. The photos and the scripts that used them are not in
this repository. The licence asks for the credit, so the line in the home page's footer has to stay as long as she does.

Her voice is somebody else's: see `assets/sounds/cassie/README.md`.

## The other cats

The ginger tom, the tabby and the two kittens of the game have no files of their own. Each is made from Cassie in the visitor's
browser while the game has begun already: `assets/js/scene/home/play/kin.js` says how large it is, where it is rounder or
slimmer, which colours it has and where on its body. So her licence and her credit are theirs as well, and a change of her shape
is a change of all five.

- Where they go and what each does there is the list in `play/haunts.js`. To add a place, copy a line, then run `rounds.mjs`.
- What they want, and what they do when Cassie comes, is in `play/minds.js`; how they do it (walk somewhere, lie down, tap at
  something) in `play/errands.js`. What the ginger tom taps at only ever wobbles.
- After a change of `kin.js` or of a pose, `WRITE=1 node assets/models/_source/home/tools/cuddles.mjs` works out again how close
  two of them can lie without one being in the other.
- Their voices are in `assets/sounds/cats/`, with where each comes from.

## The face made of dots

`assets/images/face-dots.webp` holds the photo `assets/images/meOG.png` at 160 dots across, one dot of the picture for each on
the page: red is how bright it is, green how near, blue whether there is one.
