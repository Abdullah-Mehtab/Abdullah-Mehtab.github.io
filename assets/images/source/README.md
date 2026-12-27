# Image sources

Full-resolution originals. **No page loads anything from this folder.**

They are kept because `assets/images/optimized/*.webp` — which the pages *do* load — is generated
from them, and nothing in this repository regenerates those automatically. Delete a file here and the
matching WebP can never be re-made or re-optimised.

`classic/assets/images/` holds its own byte-identical copies for the archived site. Those are
separate; do not treat either set as a backup of the other.

To produce a web-sized WebP from one of these, resize to roughly 620px wide at quality 82, which is
what the existing optimized files use.

Two of the optimized files have no original here, because they are pictures of the home page itself in the default
theme: `home-house.webp` is the whole house in a 1920x1080 window, without the words over it, and `share-home.jpg`, which
goes with a shared link, is the first screen in a 1200x630 window without any words, moved so that the face stands in the
middle. A chat shows only the square in the middle of that picture, often no larger than a thumbnail, and prints the title
beside it.
