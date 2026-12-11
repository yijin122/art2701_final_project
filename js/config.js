// The Tree I Grew Here
// The six photographs and the seven written memories live in this file.
// Artwork, leaf placement, and the camera share one pixel grid: the
// top-left of the canopy export is (0, 0), x grows right, and y grows down.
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
      title: "Five Acts of Life",
      caption: "Five Acts of Life was my first time performing at Cornell. I remember feeling so much love from everyone around me, both onstage and off. I had no idea then that the people I met through that show would be such a big part of my next four years here.",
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
      title: "Walking on Cayuga Lake",
      caption: "I got to be the assistant director for Zebra, which gave me a chance to see what it’s like to work on a film set. One of my favorite memories from the shoot was walking out onto frozen Cayuga Lake in March. It felt a little surreal to look down and realize I was standing on the lake.",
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
      title: "A Corner of Rhodes Hall",
      caption: "This is just a little corner of Rhodes Hall, where I spend a lot of time for my major. I’ve walked past it more times than I can count, usually on my way somewhere else. I like having a photo of it because it reminds me of what a regular day at Cornell feels like.",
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
      title: "Ice Skating with ESW",
      caption: "I joined Engineers for a Sustainable World in the spring of my freshman year. I got to work on some really interesting projects and met a lot of friendly people along the way. My favorite thing we did together was go ice skating at Lynah Rink. It was fun to see everyone outside of our usual project meetings and just hang out.",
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
      title: "The Clock Tower After Studying",
      caption: "I remember walking out of the library after a long day of studying and looking up at the clock tower. I’d been thinking about everything I still had to do, and seeing it made me slow down for a second. It felt good to just be outside and take a breath.",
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
      title: "Autumn at Cornell",
      caption: "Fall is easily my favorite season at Cornell. I love seeing how different campus looks once the leaves start changing. Even when I’m rushing to class, I’ll sometimes stop for a second because a tree looks especially pretty. Whenever I picture Cornell, I usually picture it in the fall.",
      leaf: "assets/leaves/leaf-06.png",
      photo: "assets/photos/memory-06.png",
      audio: "assets/audio/audio-06.m4a",
      x: 1189,
      y: 518,
      w: 310,
      h: 155,
    },
  ],

  // Written memories sit on leaves that have no photograph. `sprig` names
  // one of those leaves. Opening it enlarges that leaf and lays these
  // lines on top, without changing its shape or color.
  notes: [
    {
      id: "note-1",
      sprig: "sprig-b",
      title: "How I met my best friend",
      caption: "I met my best friend in our freshman engineering seminar, and then we ended up in the same chem lab. I’m so glad we crossed paths twice. We’ve made so many good memories together since then.",
    },
    {
      id: "note-2",
      sprig: "sprig-d",
      title: "Three years on North",
      caption: "I lived on North Campus for three years. When I think about what it felt like to come home at the end of the day, I still picture North.",
    },
    {
      id: "note-3",
      sprig: "sprig-g",
      title: "Kind words from students",
      caption: "Teaching has been a big part of my time at Cornell. It always made my day when a student told me something I did helped them.",
    },
    {
      id: "note-4",
      sprig: "sprig-h",
      title: "Sliding down the Slope",
      caption: "Sliding down the Slope in the winter was freezing, and I’d do it again in a heartbeat.",
    },
    {
      id: "note-5",
      sprig: "sprig-e",
      title: "My first career fair",
      caption: "I felt so unprepared at my first career fair. It got a little easier every time I went, and eventually I felt more comfortable just walking up and starting a conversation.",
    },
    {
      id: "note-6",
      sprig: "sprig-f",
      title: "Research at 4 a.m.",
      caption: "I spent a few nights working on research until 4 a.m. I learned a lot, and I hope my next big breakthrough happens before midnight.",
    },
    {
      id: "note-7",
      sprig: "sprig-i",
      title: "My little dorm concert",
      caption: "I loved playing guitar in my dorm. Whenever my friends came by to listen, it felt like I was putting on my own little concert.",
    },
  ],
};
