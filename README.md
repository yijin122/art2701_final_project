# The Tree I Grew Here

A full-screen canopy. Six leaves hold photographs. The canopy stays in place. Pressing the arrow keys stirs the leaves as if a breeze is passing through. Choosing a leaf moves the view to that leaf, opens the picture in color, and fades in that leaf’s guitar track.

The canopy drawing and the clickable leaves are separate files. Replacing the exports does not require changing the animation.

## Run locally

From this folder:

```bash
python3 -m http.server 4173
```

Open [http://localhost:4173](http://localhost:4173).

Add `?guides=1` to draw each leaf box and its `x`, `y`, `w`, `h` values while you align an Illustrator export: [http://localhost:4173/?guides=1](http://localhost:4173/?guides=1).

Use the local server rather than opening `index.html` from the desktop. Browsers block some image and audio loading from a `file://` page.

## Replace the artwork

Keep these names, or change the paths in `js/config.js`.

| File | What it is |
| --- | --- |
| `assets/canopy/canopy.png` | The whole canopy, without the six clickable leaves |
| `assets/leaves/leaf-01.png` … `leaf-06.png` | One transparent leaf each |
| `assets/photos/memory-01.png` … `memory-06.png` | The photograph each leaf opens |
| `assets/audio/guitar-01.wav` … `guitar-06.wav` | The guitar track for each leaf |

Export PNGs at 1×. Leaf files need a transparent background. Opaque pixels are the leaf shape, and the photograph is clipped to that shape. Transparent gaps, such as a cut-out vein, stay open. `leafTint` in `js/config.js` controls how much of the leaf export’s own color tints the photo. `0` shows the clipped photograph only.

The current files are placeholders. Each photograph is labeled `PLACEHOLDER` and `Memory 1` through `Memory 6`, and the canopy image is labeled `PLACEHOLDER CANOPY`.

Each leaf’s postcard is set in `js/config.js`. `title` is the line above the message, and `caption` is the writing beside or under the photograph. A vertical photograph puts the picture on the left and the words on the right. A horizontal photograph keeps the picture on top. `label` is the accessible name of the leaf.

The sky around the canopy is drawn by the page. Its colors are the `SKY` values at the top of `js/sketch.js`. A canopy export with a transparent background lets that sky show through. An opaque export fills the artboard rectangle instead.

Each leaf has its own `audio` path in `js/config.js`. The tracks can be WAV or MP3. Opening a leaf fades in that leaf’s guitar piece, and going back to the tree fades it out. A click during a transition does not start a second piece. If a file is missing or playback fails, the photograph still opens. Mute keeps its setting while moving between memories.

## Edit leaf positions

The canopy, the leaves, and the camera share one grid. The top-left pixel of the canopy export is `(0, 0)`. `x` increases to the right and `y` increases downward. In `js/config.js`, `x` and `y` are the top-left of a leaf’s bounding box, and `w` and `h` are its width and height, in the same pixels as the export.

`artboard.width` and `artboard.height` must match the canopy PNG’s pixel size. If you export a different size, change those two numbers and scale the leaf boxes with them.

To copy a box from Illustrator:

1. Set the document units to pixels, and set the artboard to the same size as `artboard` in `js/config.js`.
2. Export at 1×. In the Transform panel, select the top-left reference point.
3. Illustrator’s origin is the bottom-left of the artboard, and its Y values grow upward. Convert with:

```text
x = X
y = artboard height − Y
w = W
h = H
```

Worked example, using the current canopy. The artboard is 1080 pixels tall. Illustrator shows `X = 848`, `Y = 995`, `W = 385`, `H = 124`. Then `y = 1080 − 995 = 85`, so the entry is `x: 848, y: 85, w: 385, h: 124`.

Refresh with `?guides=1` and nudge the numbers until the outline sits on your drawing.

## Edit the transition

In `js/config.js`:

- `timing.transitionMs` is the camera move from the canopy to a leaf. It starts at `1600`.
- `timing.reducedMotionMs` is the shorter fade used when the visitor has Reduce Motion turned on. The camera does not travel in that case.

Each leaf fades its own guitar track in with the photograph and fades it out on the way back. Only one track plays at a time.

## Publish on GitHub Pages

Paths in this project are relative, so the site can live in a project subfolder.

1. Commit the files and push the branch you want to publish.
2. In the repository on GitHub, open Settings → Pages.
3. Under Build and deployment, choose Deploy from a branch.
4. Choose the `main` branch and the `/ (root)` folder, then save.

GitHub serves the site at `https://<user>.github.io/art2701_final_project/`. A `.nojekyll` file is included so Pages serves the folder as a static site. After it finishes deploying, open that URL and try all six leaves, Back to the tree, Escape, and mute.
