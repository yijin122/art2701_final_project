// The Tree I Grew Here
// All six memories live in this file. Artwork, leaf placement, and the
// camera share one pixel grid: the top-left of the canopy export is (0, 0),
// x grows right, and y grows down.
//
// To move a leaf, change x, y, w, and h. Those four numbers are the leaf's
// bounding box on the canopy image, in pixels. See the README for how to
// read that box out of Illustrator. Open the site with ?guides=1 to check it.

var TREE_CONFIG = {
  artboard: {
    width: 1920,
    height: 1080,
  },

  canopy: "assets/canopy/canopy.png",

  // 0 shows only the photograph, clipped to the leaf's opaque pixels.
  // Higher values tint that photograph with the colors in the leaf export.
  leafTint: 0.14,

  timing: {
    // Camera travel from the full canopy to a leaf.
    transitionMs: 1600,
    // Fade used when the visitor prefers reduced motion. The camera stays put.
    reducedMotionMs: 420,
  },

  memories: [
    {
      id: "memory-1",
      label: "Memory 1",
      caption: "",
      leaf: "assets/leaves/leaf-01.png",
      photo: "assets/photos/memory-01.png",
      audio: "assets/audio/audio-01.m4a",
      x: 848,
      y: 85,
      w: 385,
      h: 124,
    },
    {
      id: "memory-2",
      label: "Memory 2",
      caption: "",
      leaf: "assets/leaves/leaf-02.png",
      photo: "assets/photos/memory-02.png",
      audio: "assets/audio/audio-02.m4a",
      x: 776,
      y: 175,
      w: 295,
      h: 150,
    },
    {
      id: "memory-3",
      label: "Memory 3",
      caption: "",
      leaf: "assets/leaves/leaf-03.png",
      photo: "assets/photos/memory-03.png",
      audio: "assets/audio/audio-03.m4a",
      x: 1235,
      y: 158,
      w: 259,
      h: 150,
    },
    {
      id: "memory-4",
      label: "Memory 4",
      caption: "",
      leaf: "assets/leaves/leaf-04.png",
      photo: "assets/photos/memory-04.png",
      audio: "assets/audio/audio-04.m4a",
      x: 454,
      y: 263,
      w: 285,
      h: 100,
    },
    {
      id: "memory-5",
      label: "Memory 5",
      caption: "",
      leaf: "assets/leaves/leaf-05.png",
      photo: "assets/photos/memory-05.png",
      audio: "assets/audio/audio-05.m4a",
      x: 433,
      y: 490,
      w: 374,
      h: 146,
    },
    {
      id: "memory-6",
      label: "Memory 6",
      caption: "",
      leaf: "assets/leaves/leaf-06.png",
      photo: "assets/photos/memory-06.png",
      audio: "assets/audio/audio-06.m4a",
      x: 1189,
      y: 518,
      w: 310,
      h: 155,
    },
  ],
};
