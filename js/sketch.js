// The canopy image, the leaf boxes in TREE_CONFIG, and this camera all use
// the same pixels: artboard top-left is (0, 0), x right, y down.
// One transition drives every leaf. Rapid clicks are ignored until it finishes.

const CONFIG = TREE_CONFIG;
const showGuides = new URLSearchParams(window.location.search).has("guides");

const REST_FILTER = "grayscale(1) contrast(1.45) sepia(1) hue-rotate(88deg) saturate(7) brightness(0.58)";
const REST_SCALE = 0.58;
const HOVER_SCALE = 1.22;

const SPRIGS = [
  { id: "sprig-a", x: 640, y: 110, w: 170, h: 55, shape: 0, turn: 0 },
  { id: "sprig-b", x: 1500, y: 80, w: 148, h: 75, shape: 1, turn: -15 * Math.PI / 180 },
  { id: "sprig-c", x: 320, y: 360, w: 138, h: 80, shape: 2, turn: 12 * Math.PI / 180 },
  { id: "sprig-d", x: 180, y: 420, w: 160, h: 56, shape: 3, turn: -8 * Math.PI / 180 },
  { id: "sprig-e", x: 1040, y: 400, w: 164, h: 64, shape: 4, turn: 0 },
  { id: "sprig-f", x: 1540, y: 640, w: 150, h: 75, shape: 5, turn: 15 * Math.PI / 180 },
  { id: "sprig-g", x: 1600, y: 220, w: 170, h: 55, shape: 0, turn: -12 * Math.PI / 180 },
  { id: "sprig-h", x: 250, y: 520, w: 148, h: 75, shape: 1, turn: 8 * Math.PI / 180 },
  { id: "sprig-i", x: 900, y: 640, w: 138, h: 80, shape: 2, turn: 15 * Math.PI / 180 },
  { id: "sprig-j", x: 1700, y: 340, w: 160, h: 56, shape: 3, turn: -15 * Math.PI / 180 },
  { id: "sprig-k", x: 220, y: 640, w: 164, h: 64, shape: 4, turn: 0 },
  { id: "sprig-l", x: 680, y: 700, w: 150, h: 75, shape: 5, turn: -15 * Math.PI / 180 },
];

const SPRIG_TINTS = [
  [186, 214, 108],
  [48, 132, 82],
  [104, 176, 156],
  [198, 204, 86],
  [34, 98, 66],
  [132, 184, 92],
  [78, 156, 122],
  [170, 198, 74],
  [46, 128, 98],
  [214, 216, 142],
  [88, 164, 70],
  [124, 158, 140],
];

const SKY = {
  core: "#eef2f4",
  light: "#d5dee5",
  mid: "#c0ccd4",
  shade: "#a8b6c0",
  deep: "#8f9eaa",
};

const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

let cam = { x: 0, y: 0, zoomX: 1, zoomY: 1 };
let progress = 0;
let animating = false;
let animFrom = 0;
let animTo = 0;
let animStart = 0;
let animDuration = 1;
let activeMemory = null;
let hoverId = null;
let pointerX = 0.5;
let pointerY = 0.5;
let pointerKnown = false;
let gazeX = 0;
let gazeY = 0;
let gust = 0;
let lastGazeTick = 0;
const heldArrows = new Set();
const hoverMix = {};
const windMix = {};
let lastInputWasKeyboard = false;
let frameViews = new Map();
let lastPhotoRect = null;

let canopyImg = null;
let assetsReady = false;
const photoImages = {};
const leafImages = {};
const composites = {};
const sprigStamps = [];
const sprigMetrics = [];
const hotspotButtons = {};

let leavesEl;
let topbarEl;
let hintEl;
let captionEl;
let backButton;
let muteButton;
let statusEl;
let stageEl;

let soundtrack = null;
let audioFailed = false;
let muted = false;
let playToken = 0;
let audioShown = 0;
let audioGoal = 0;
let lastAudioTick = 0;
let audioPumping = false;

function setup() {
  stageEl = document.getElementById("stage");
  const view = viewSize();
  pixelDensity(Math.min(window.devicePixelRatio || 1, 2));
  const canvas = createCanvas(view.w, view.h);
  canvas.parent("canvas-host");
  fitStage();

  leavesEl = document.getElementById("leaves");
  topbarEl = document.getElementById("topbar");
  hintEl = document.getElementById("hint");
  captionEl = document.getElementById("caption");
  backButton = document.getElementById("back");
  muteButton = document.getElementById("mute");
  statusEl = document.getElementById("status");

  attachNotes();
  buildHotspots();
  bindControls();
  primeAudio();
  loadArtwork();

  motionQuery.addEventListener("change", () => {
    loop();
  });

  if (showGuides) {
    window.TREE_GUIDES = {
      get muted() { return muted; },
      get audioFailed() { return audioFailed; },
      get progress() { return progress; },
      get animating() { return animating; },
      get active() { return activeMemory ? activeMemory.id : null; },
      soundtrack: () => soundtrack,
      photo: () => lastPhotoRect,
    };
  }
}

function windowResized() {
  const view = viewSize();
  resizeCanvas(view.w, view.h);
  fitStage();
  redraw();
}

function draw() {
  frameViews.clear();
  updateGaze(performance.now());
  tickAnimation(performance.now());
  cam = cameraAt(activeMemory, progress);

  drawSky();
  drawCanopy();
  drawSprigs(1 - smoothstep(0.04, 0.55, progress));

  CONFIG.memories.forEach((memory) => {
    if (activeMemory && memory.id === activeMemory.id) return;
    drawLeaf(memory, 1 - smoothstep(0.05, 0.72, progress));
  });

  drawVignette();
  drawVeil(progress);

  if (activeMemory && activeMemory.kind === "note") {
    const index = SPRIGS.findIndex((item) => item.id === activeMemory.id);
    drawSprig(activeMemory, index, 1);
    drawNoteText(activeMemory, progress);
  } else if (activeMemory) {
    drawLeaf(activeMemory, fragmentAlpha(progress));
    drawFullPhoto(activeMemory, progress);
  }

  if (showGuides) drawGuides();

  updateHotspots();
  syncChrome();
  syncAudio();
  settleLoop();
}

function viewSize() {
  return { w: window.innerWidth, h: window.innerHeight };
}

function fitStage() {
  const view = viewSize();
  stageEl.style.width = view.w + "px";
  stageEl.style.height = view.h + "px";
}

function requestFrame() {
  if (typeof isLooping === "function" && isLooping()) return;
  redraw();
}

function prefersReducedMotion() {
  return motionQuery.matches;
}

function canopyCamera() {
  const board = CONFIG.artboard;
  const fitX = width / board.width;
  const fitY = height / board.height;
  const maxStretch = 1.18;
  let zoomX = fitX;
  let zoomY = fitY;
  if (fitY > fitX * maxStretch) {
    zoomX = fitY / maxStretch;
    zoomY = fitY;
  } else if (fitX > fitY * maxStretch) {
    zoomX = fitX;
    zoomY = fitX / maxStretch;
  }
  return {
    x: board.width / 2,
    y: board.height - height / (2 * zoomY),
    zoomX,
    zoomY,
  };
}

function memoryCamera(memory) {
  const reach = Math.max(memory.w, memory.h);
  const zoom = (Math.min(width, height) * 0.84) / reach;
  return {
    x: memory.x + memory.w / 2,
    y: memory.y + memory.h / 2,
    zoomX: zoom,
    zoomY: zoom,
  };
}

function noteCamera(memory) {
  const zoomW = (width * 0.84) / memory.w;
  const zoomH = (height * 0.58) / memory.h;
  const zoom = Math.min(zoomW, zoomH);
  return {
    x: memory.x + memory.w / 2,
    y: memory.y + memory.h / 2,
    zoomX: zoom,
    zoomY: zoom,
  };
}

function cameraAt(memory, amount) {
  const home = canopyCamera();
  const travel = memory && amount > 0 && (!prefersReducedMotion() || memory.kind === "note");
  if (!travel) return home;
  const close = memory.kind === "note" ? noteCamera(memory) : memoryCamera(memory);
  return {
    x: lerp(home.x, close.x, amount),
    y: lerp(home.y, close.y, amount),
    zoomX: Math.exp(lerp(Math.log(home.zoomX), Math.log(close.zoomX), amount)),
    zoomY: Math.exp(lerp(Math.log(home.zoomY), Math.log(close.zoomY), amount)),
  };
}

function worldToScreen(wx, wy) {
  return {
    x: width / 2 + (wx - cam.x) * cam.zoomX,
    y: height / 2 + (wy - cam.y) * cam.zoomY,
  };
}

function leafView(memory) {
  const cached = frameViews.get(memory.id);
  if (cached) return cached;

  const phase = phaseFor(memory);
  const time = millis();
  const reduced = prefersReducedMotion();
  const settle = activeMemory && activeMemory.id === memory.id
    ? 1 - progress
    : 1 - progress * 0.4;
  const amp = reduced ? 0 : 7 * Math.max(0, settle);
  const breeze = reduced ? 0 : Math.max(0, settle);
  const along = ((memory.x / CONFIG.artboard.width) - 0.5) * gazeX
    + ((memory.y / CONFIG.artboard.height) - 0.5) * gazeY;
  const travel = 0.82 + 0.18 * Math.sin(time * 0.0014 - along * 3 + phase);
  const flutter = Math.sin(time * 0.0022 + phase);
  let dx = Math.sin(time * 0.00055 + phase) * amp
    + Math.sin(time * 0.00031 + phase * 1.7) * amp * 0.35
    + (gazeX * 46 + gust * gazeX * 18) * breeze * travel
    + flutter * gust * 10 * breeze;
  let dy = Math.cos(time * 0.00042 + phase) * amp * 0.65
    + gazeY * 36 * breeze * travel;
  const center = worldToScreen(memory.x + memory.w / 2, memory.y + memory.h / 2);
  const wind = localWind(memory.id, center.x, center.y);
  const gustle = Math.sin(time * 0.0021 + phase);
  const sway = Math.sin(time * 0.00135 + phase * 1.4);
  dx += wind * (gustle * 7 + sway * 12);
  dy += wind * Math.cos(time * 0.0017 + phase) * 5;
  const rot = reduced ? 0 : Math.sin(time * 0.00048 + phase) * 0.028 * breeze
    + gazeX * 0.09 * breeze
    + flutter * gust * 0.05 * breeze
    + wind * sway * 0.22;
  const isMemory = CONFIG.memories.some((item) => item.id === memory.id);
  const note = memory.kind === "note";
  const hover = (isMemory || note) ? hoverReveal(memory) : 0;
  const opening = activeMemory && activeMemory.id === memory.id ? progress : 0;
  const grown = lerp(HOVER_SCALE, 1.02, opening);
  const scale = isMemory
    ? lerp(REST_SCALE, grown, Math.max(hover, opening))
    : lerp(1, 1.12, hover);
  const view = {
    cx: center.x + dx,
    cy: center.y + dy,
    w: memory.w * cam.zoomX * scale,
    h: memory.h * cam.zoomY * scale,
    rot,
    hover,
    opening,
  };
  frameViews.set(memory.id, view);
  return view;
}

function localWind(id, cx, cy) {
  let target = 0;
  if (pointerKnown && !prefersReducedMotion()) {
    const dx = pointerX * width - cx;
    const dy = pointerY * height - cy;
    const dist = Math.hypot(dx, dy);
    const reach = Math.min(width, height) * 0.32;
    if (dist < reach) target = (1 - dist / reach) ** 1.35;
  }
  const previous = windMix[id] || 0;
  const next = prefersReducedMotion() ? target : previous + (target - previous) * 0.1;
  windMix[id] = Math.abs(next - target) < 0.008 ? target : next;
  return windMix[id];
}

function phaseFor(memory) {
  const index = CONFIG.memories.findIndex((item) => item.id === memory.id);
  return (index < 0 ? memory.x * 0.01 : index) * 1.31 + 0.4;
}

function hoverReveal(memory) {
  const want = hoverId === memory.id && progress < 0.12 ? 1 : 0;
  const previous = hoverMix[memory.id] || 0;
  const next = prefersReducedMotion()
    ? want
    : previous + (want - previous) * 0.18;
  hoverMix[memory.id] = Math.abs(next - want) < 0.01 ? want : next;
  return hoverMix[memory.id];
}

function drawSky() {
  const ctx = drawingContext;
  const gradient = ctx.createRadialGradient(
    width * 0.5,
    height * 0.4,
    Math.min(width, height) * 0.04,
    width * 0.5,
    height * 0.42,
    Math.max(width, height) * 0.75
  );
  gradient.addColorStop(0, SKY.core);
  gradient.addColorStop(0.2, SKY.light);
  gradient.addColorStop(0.48, SKY.mid);
  gradient.addColorStop(0.76, SKY.shade);
  gradient.addColorStop(1, SKY.deep);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, width, height);
}

function drawCanopy() {
  const ctx = drawingContext;
  const board = CONFIG.artboard;
  ctx.save();
  ctx.translate(width / 2, height / 2);
  ctx.scale(cam.zoomX, cam.zoomY);
  ctx.translate(-cam.x, -cam.y);
  const source = imageSource(canopyImg);
  if (source) {
    ctx.drawImage(source, 0, 0, board.width, board.height);
  }
  ctx.restore();
}

function drawLeaf(memory, alpha) {
  if (!assetsReady || alpha <= 0.01) return;
  const view = leafView(memory);
  const composite = composites[memory.id];
  const reveal = view.opening;
  if (reveal < 0.995) drawLeafLayer(view, composite, alpha * (1 - reveal), true);
  if (reveal > 0.005) drawLeafLayer(view, composite, alpha * reveal, false);
}

function drawLeafLayer(view, composite, alpha, filtered) {
  if (alpha <= 0.01) return;
  const ctx = drawingContext;
  ctx.save();
  ctx.translate(view.cx, view.cy);
  ctx.rotate(view.rot);
  ctx.globalAlpha = alpha;
  ctx.filter = filtered ? REST_FILTER : "none";
  ctx.shadowColor = filtered ? "rgba(8, 28, 16, 0.45)" : "rgba(255, 236, 196, 0.55)";
  ctx.shadowBlur = filtered ? 12 : 26;
  ctx.shadowOffsetY = filtered ? 6 : 0;
  if (composite) {
    ctx.drawImage(composite, -view.w / 2, -view.h / 2, view.w, view.h);
  } else {
    ctx.fillStyle = filtered ? "#1d4a32" : "#c8b89a";
    ctx.fillRect(-view.w / 2, -view.h / 2, view.w, view.h);
  }
  ctx.restore();
}

function drawSprigs(alpha) {
  if (!assetsReady || alpha <= 0.01 || !sprigStamps.length) return;
  SPRIGS.forEach((sprig, index) => {
    if (activeMemory && activeMemory.id === sprig.id) return;
    drawSprig(sprig, index, alpha * 0.95);
  });
}

function drawSprig(sprig, index, alpha) {
  const stamp = sprigStamps[index];
  if (!stamp || alpha <= 0.01) return;
  const view = leafView(sprig);
  const ctx = drawingContext;
  ctx.save();
  ctx.translate(view.cx, view.cy);
  ctx.rotate(view.rot + (sprig.turn || 0));
  ctx.globalAlpha = alpha;
  ctx.shadowColor = "rgba(4, 16, 8, 0.45)";
  ctx.shadowBlur = 10;
  ctx.shadowOffsetY = 5;
  ctx.drawImage(stamp, -view.w / 2, -view.h / 2, view.w, view.h);
  ctx.restore();
}

function noteInk(index) {
  const tint = SPRIG_TINTS[index] || [80, 140, 90];
  const lum = tint[0] * 0.25 + tint[1] * 0.6 + tint[2] * 0.15;
  if (lum > 145) {
    return { fill: "#1a3024", shadow: "rgba(255, 248, 230, 0.75)" };
  }
  return { fill: "#f6f1e4", shadow: "rgba(6, 22, 12, 0.9)" };
}

function drawNoteText(sprig, amount) {
  const reveal = photoReveal(amount);
  if (reveal <= 0.004) return;
  const title = sprig.title || "";
  const message = sprig.caption || "";
  if (!title && !message) return;
  const view = leafView(sprig);
  const index = SPRIGS.indexOf(sprig);
  const ink = noteInk(index);
  const metrics = sprigMetrics[index] || { ox: 0, oy: 0, angle: 0, axisW: sprig.w * 0.62, thick: sprig.h * 0.46 };
  const ctx = drawingContext;
  const scale = ((view.w / sprig.w) + (view.h / sprig.h)) / 2;
  const textWidth = Math.max(40, metrics.axisW * scale);
  const regionH = Math.max(28, metrics.thick * scale);
  let titleSize = Math.max(10, Math.min(regionH * 0.28, textWidth * 0.075));
  let bodySize = titleSize * 0.74;
  let titleLines = [];
  let lines = [];
  let lineHeight = bodySize * 1.28;
  let blockH = 0;
  for (let attempt = 0; attempt < 16; attempt += 1) {
    ctx.font = "500 " + titleSize + "px Iowan Old Style, Palatino, Georgia, serif";
    titleLines = title ? wrapLines(ctx, title, textWidth) : [];
    ctx.font = "italic " + bodySize + "px Iowan Old Style, Palatino, Georgia, serif";
    lines = message ? wrapLines(ctx, message, textWidth) : [];
    lineHeight = bodySize * 1.28;
    blockH = titleLines.length * titleSize * 1.15
      + (titleLines.length && lines.length ? bodySize * 0.4 : 0)
      + lines.length * lineHeight;
    if (blockH <= regionH || bodySize <= 9) break;
    titleSize *= 0.9;
    bodySize *= 0.9;
  }

  ctx.save();
  ctx.translate(view.cx, view.cy);
  ctx.rotate(view.rot + (sprig.turn || 0));
  ctx.translate(metrics.ox * view.w, metrics.oy * view.h);
  ctx.rotate(metrics.angle || 0);
  ctx.globalAlpha = reveal;
  ctx.shadowColor = ink.shadow;
  ctx.shadowBlur = Math.max(3, bodySize * 0.45);
  ctx.shadowOffsetY = 0;
  ctx.textAlign = "center";
  ctx.textBaseline = "top";
  ctx.fillStyle = ink.fill;
  let y = -blockH / 2;
  ctx.font = "500 " + titleSize + "px Iowan Old Style, Palatino, Georgia, serif";
  titleLines.forEach((line) => {
    ctx.fillText(line, 0, y);
    y += titleSize * 1.15;
  });
  if (titleLines.length && lines.length) y += bodySize * 0.35;
  ctx.font = "italic " + bodySize + "px Iowan Old Style, Palatino, Georgia, serif";
  lines.forEach((line) => {
    ctx.fillText(line, 0, y);
    y += lineHeight;
  });
  ctx.restore();
}

function attachNotes() {
  (CONFIG.notes || []).forEach((note) => {
    const sprig = SPRIGS.find((item) => item.id === note.sprig);
    if (!sprig) return;
    sprig.kind = "note";
    sprig.title = note.title;
    sprig.caption = note.caption;
    sprig.label = note.title;
  });
}

function measureSprig(data, w, h, destW, destH) {
  const points = [];
  let sx = 0;
  let sy = 0;
  const step = Math.max(1, Math.round(Math.min(w, h) / 80));
  for (let y = 0; y < h; y += step) {
    const row = y * w * 4;
    for (let x = 0; x < w; x += step) {
      if (data[row + x * 4 + 3] <= 40) continue;
      const px = (x + 0.5) * destW / w;
      const py = (y + 0.5) * destH / h;
      points.push(px, py);
      sx += px;
      sy += py;
    }
  }
  const count = points.length / 2;
  if (count < 8) {
    return { ox: 0, oy: 0, angle: 0, axisW: destW * 0.62, thick: destH * 0.46 };
  }
  const cx = sx / count;
  const cy = sy / count;
  let cxx = 0;
  let cyy = 0;
  let cxy = 0;
  for (let i = 0; i < points.length; i += 2) {
    const dx = points[i] - cx;
    const dy = points[i + 1] - cy;
    cxx += dx * dx;
    cyy += dy * dy;
    cxy += dx * dy;
  }
  const angle = 0.5 * Math.atan2(2 * cxy, cxx - cyy);
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const along = [];
  const across = [];
  for (let i = 0; i < points.length; i += 2) {
    const dx = points[i] - cx;
    const dy = points[i + 1] - cy;
    along.push(dx * cos + dy * sin);
    across.push(-dx * sin + dy * cos);
  }
  along.sort((a, b) => a - b);
  across.sort((a, b) => a - b);
  const at = (values, t) => values[Math.round((values.length - 1) * t)];
  return {
    ox: cx / destW - 0.5,
    oy: cy / destH - 0.5,
    angle,
    axisW: Math.max(12, at(along, 0.86) - at(along, 0.14)),
    thick: Math.max(8, at(across, 0.8) - at(across, 0.2)),
  };
}

function buildSprigStamps() {
  sprigStamps.length = 0;
  sprigMetrics.length = 0;
  SPRIGS.forEach((sprig, index) => {
    const memory = CONFIG.memories[sprig.shape % CONFIG.memories.length];
    const leaf = leafImages[memory.id];
    const size = pixelSize(leaf);
    if (!leaf || size.w < 2) {
      sprigStamps.push(null);
      sprigMetrics.push(null);
      return;
    }
    const canvas = document.createElement("canvas");
    canvas.width = size.w;
    canvas.height = size.h;
    const ctx = canvas.getContext("2d");
    ctx.drawImage(imageSource(leaf), 0, 0, size.w, size.h);
    const pixels = ctx.getImageData(0, 0, size.w, size.h);
    const data = pixels.data;
    const tint = SPRIG_TINTS[index % SPRIG_TINTS.length];
    for (let i = 0; i < data.length; i += 4) {
      const alpha = data[i + 3];
      if (alpha < 16) {
        data[i + 3] = 0;
        continue;
      }
      const lum = (data[i] * 0.25 + data[i + 1] * 0.6 + data[i + 2] * 0.15) / 255;
      const shade = 0.42 + lum * 0.9;
      data[i] = Math.max(0, Math.min(255, Math.round(tint[0] * shade)));
      data[i + 1] = Math.max(0, Math.min(255, Math.round(tint[1] * shade)));
      data[i + 2] = Math.max(0, Math.min(255, Math.round(tint[2] * shade)));
    }
    ctx.putImageData(pixels, 0, 0);
    sprigStamps.push(canvas);
    sprigMetrics.push(measureSprig(data, size.w, size.h, sprig.w, sprig.h));
  });
}

function drawVignette() {
  const ctx = drawingContext;
  const gradient = ctx.createRadialGradient(
    width / 2,
    height / 2,
    Math.min(width, height) * 0.38,
    width / 2,
    height / 2,
    Math.max(width, height) * 0.72
  );
  gradient.addColorStop(0, "rgba(0, 0, 0, 0)");
  gradient.addColorStop(1, "rgba(90, 150, 190, 0.05)");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, width, height);
}

function drawVeil(amount) {
  const alpha = amount * (prefersReducedMotion() ? 0.58 : 0.5);
  if (alpha <= 0) return;
  drawingContext.save();
  drawingContext.fillStyle = "rgba(18, 40, 58, " + alpha + ")";
  drawingContext.fillRect(0, 0, width, height);
  drawingContext.restore();
}

function fragmentAlpha(amount) {
  if (prefersReducedMotion()) return 1 - smoothstep(0.15, 0.85, amount);
  return 1 - smoothstep(0.48, 0.96, amount);
}

function photoReveal(amount) {
  if (prefersReducedMotion()) return smoothstep(0.08, 0.92, amount);
  return smoothstep(0.36, 0.92, amount);
}

function drawFullPhoto(memory, amount) {
  const img = photoImages[memory.id];
  const size = pixelSize(img);
  const reveal = photoReveal(amount);
  if (!img || size.w < 2 || reveal <= 0.004) {
    lastPhotoRect = null;
    return;
  }

  const portrait = size.h > size.w;
  const card = postcardLayout(portrait);
  const settle = prefersReducedMotion() ? 1 : lerp(0.94, 1, smoothstep(0.36, 1, amount));
  const drift = prefersReducedMotion() ? 0 : reveal;
  const time = millis() * 0.001;
  const phase = phaseFor(memory);
  const floatX = (Math.sin(time * 0.5 + phase) * 12 + Math.sin(time * 0.23) * 5) * drift;
  const floatY = (Math.cos(time * 0.37 + phase) * 9 + Math.sin(time * 0.19 + 1) * 4) * drift;
  const tilt = Math.sin(time * 0.33 + phase) * 0.012 * drift;
  const rect = {
    w: card.w * settle,
    h: card.h * settle,
    cx: card.cx + floatX,
    cy: card.cy + floatY,
    tilt,
  };
  rect.x = rect.cx - rect.w / 2;
  rect.y = rect.cy - rect.h / 2;
  lastPhotoRect = {
    x: rect.x,
    y: rect.y,
    w: rect.w,
    h: rect.h,
    naturalW: size.w,
    naturalH: size.h,
  };

  const ctx = drawingContext;
  ctx.save();
  ctx.globalAlpha = reveal;
  ctx.translate(rect.cx, rect.cy);
  ctx.rotate(rect.tilt);
  ctx.shadowColor = "rgba(20, 28, 32, 0.35)";
  ctx.shadowBlur = 28;
  ctx.shadowOffsetY = 10;
  drawPostcard(ctx, img, memory, rect.w, rect.h, portrait);
  ctx.restore();
}

function postcardLayout(portrait) {
  const top = 70;
  const bottom = 86;
  const availW = Math.max(220, width - 36);
  const availH = Math.max(280, height - top - bottom);
  const ratio = portrait ? 0.78 : 1.38;
  const cap = portrait ? 820 : 500;
  let cardW = Math.min(cap, availW);
  let cardH = cardW * ratio;
  if (cardH > availH) {
    cardH = availH;
    cardW = Math.min(availW, cardH / ratio);
  }
  const x = (width - cardW) / 2;
  const y = top + (availH - cardH) / 2;
  return { x, y, w: cardW, h: cardH, cx: x + cardW / 2, cy: y + cardH / 2 };
}

function drawPostcard(ctx, img, memory, cardW, cardH, portrait) {
  const pad = Math.min(cardW, cardH) * 0.055;
  roundRect(ctx, -cardW / 2, -cardH / 2, cardW, cardH, 8);
  ctx.fillStyle = "#f4efe4";
  ctx.fill();
  ctx.shadowColor = "transparent";
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;

  let photoX;
  let photoY;
  let photoW;
  let photoH;
  let textCenter;
  let textTop;
  let textBottom;
  let textWidth;
  if (portrait) {
    photoX = -cardW / 2 + pad;
    photoY = -cardH / 2 + pad;
    photoW = cardW * 0.46 - pad;
    photoH = cardH - pad * 2;
    textWidth = cardW - photoW - pad * 3.2;
    textCenter = photoX + photoW + pad * 0.85 + textWidth / 2;
    textTop = -cardH / 2 + pad;
    textBottom = cardH / 2 - pad;
  } else {
    photoX = -cardW / 2 + pad;
    photoY = -cardH / 2 + pad;
    photoW = cardW - pad * 2;
    photoH = cardH * 0.44 - pad;
    textWidth = cardW - pad * 2.4;
    textCenter = 0;
    textTop = photoY + photoH + pad * 0.85;
    textBottom = cardH / 2 - pad;
  }

  const source = imageSource(img);
  if (source && photoW > 2 && photoH > 2) {
    const size = pixelSize(img);
    const scale = Math.max(photoW / size.w, photoH / size.h);
    const sw = photoW / scale;
    const sh = photoH / scale;
    ctx.save();
    roundRect(ctx, photoX, photoY, photoW, photoH, 2);
    ctx.clip();
    ctx.drawImage(
      source,
      (size.w - sw) / 2,
      (size.h - sh) / 2,
      sw,
      sh,
      photoX,
      photoY,
      photoW,
      photoH
    );
    ctx.restore();
  }

  drawPostcardText(ctx, memory, textCenter, textTop, textBottom, textWidth, portrait);
}

function drawPostcardText(ctx, memory, centerX, top, bottom, textWidth, portrait) {
  const title = memory.title || "";
  const message = memory.caption || "";
  if (!title && !message) return;
  const regionH = Math.max(40, bottom - top);
  let titleSize = Math.max(15, textWidth * (portrait ? 0.085 : 0.048));
  let bodySize = Math.max(13, textWidth * (portrait ? 0.055 : 0.032));
  let titleLines = [];
  let lines = [];
  let lineHeight = bodySize * 1.35;
  let blockH = 0;
  for (let attempt = 0; attempt < 8; attempt += 1) {
    ctx.font = "500 " + titleSize + "px Iowan Old Style, Palatino, Georgia, serif";
    titleLines = title ? wrapLines(ctx, title, textWidth) : [];
    ctx.font = "italic " + bodySize + "px Iowan Old Style, Palatino, Georgia, serif";
    lines = message ? wrapLines(ctx, message, textWidth) : [];
    lineHeight = bodySize * 1.35;
    blockH = titleLines.length * titleSize * 1.2 + (titleLines.length && lines.length ? bodySize * 0.55 : 0) + lines.length * lineHeight;
    if (blockH <= regionH || bodySize <= 11) break;
    titleSize *= 0.92;
    bodySize *= 0.92;
  }
  ctx.textBaseline = "top";
  let y = top + Math.max(0, (regionH - blockH) / 2);
  ctx.textAlign = "center";
  ctx.font = "500 " + titleSize + "px Iowan Old Style, Palatino, Georgia, serif";
  ctx.fillStyle = "#2c3430";
  titleLines.forEach((line) => {
    ctx.fillText(line, centerX, y);
    y += titleSize * 1.2;
  });
  if (titleLines.length && lines.length) y += bodySize * 0.45;
  ctx.textAlign = "left";
  ctx.font = "italic " + bodySize + "px Iowan Old Style, Palatino, Georgia, serif";
  ctx.fillStyle = "#3d4a44";
  const textLeft = centerX - textWidth / 2;
  lines.forEach((line) => {
    ctx.fillText(line, textLeft, y);
    y += lineHeight;
  });
}

function roundRect(ctx, x, y, w, h, radius) {
  const r = Math.min(radius, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function wrapLines(ctx, text, maxWidth) {
  const words = String(text).split(/\s+/).filter(Boolean);
  const lines = [];
  let line = "";
  words.forEach((word) => {
    const trial = line ? line + " " + word : word;
    if (line && ctx.measureText(trial).width > maxWidth) {
      lines.push(line);
      line = word;
    } else {
      line = trial;
    }
  });
  if (line) lines.push(line);
  return lines;
}

function drawGuides() {
  const ctx = drawingContext;
  const board = CONFIG.artboard;
  ctx.save();
  ctx.translate(width / 2, height / 2);
  const guideZoom = Math.min(cam.zoomX, cam.zoomY);
  ctx.scale(cam.zoomX, cam.zoomY);
  ctx.translate(-cam.x, -cam.y);
  ctx.strokeStyle = "rgba(255, 48, 168, 0.95)";
  ctx.fillStyle = "rgba(255, 48, 168, 0.95)";
  ctx.lineWidth = 2 / guideZoom;
  ctx.font = 15 / guideZoom + "px sans-serif";
  ctx.strokeRect(0, 0, board.width, board.height);
  CONFIG.memories.forEach((memory) => {
    ctx.strokeRect(memory.x, memory.y, memory.w, memory.h);
    ctx.fillText(
      memory.id + "  x:" + memory.x + " y:" + memory.y + "  " + memory.w + "×" + memory.h,
      memory.x,
      Math.max(16 / guideZoom, memory.y - 8 / guideZoom)
    );
  });
  ctx.strokeStyle = "rgba(255, 214, 80, 0.95)";
  ctx.fillStyle = "rgba(255, 214, 80, 0.95)";
  SPRIGS.forEach((sprig) => {
    if (sprig.kind !== "note") return;
    ctx.strokeRect(sprig.x, sprig.y, sprig.w, sprig.h);
    ctx.fillText(sprig.title || sprig.id, sprig.x, Math.max(16 / guideZoom, sprig.y - 8 / guideZoom));
  });
  ctx.restore();
}

function buildComposites() {
  const tint = Number.isFinite(CONFIG.leafTint) ? CONFIG.leafTint : 0.14;
  CONFIG.memories.forEach((memory) => {
    const w = Math.max(2, Math.round(memory.w * 2));
    const h = Math.max(2, Math.round(memory.h * 2));
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    const photo = photoImages[memory.id];
    const leaf = leafImages[memory.id];

    const photoSize = pixelSize(photo);
    if (photo && photoSize.w > 1) {
      drawCover(ctx, imageSource(photo), photoSize.w, photoSize.h, w, h);
    } else {
      ctx.fillStyle = "#b7a48a";
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = "#1c1914";
      ctx.font = Math.round(h * 0.16) + "px Georgia, serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(memory.label, w / 2, h / 2);
    }

    if (leaf && pixelSize(leaf).w > 1) {
      const leafSource = imageSource(leaf);
      ctx.globalCompositeOperation = "destination-in";
      ctx.drawImage(leafSource, 0, 0, w, h);
      if (tint > 0) {
        ctx.globalCompositeOperation = "source-atop";
        ctx.globalAlpha = tint;
        ctx.drawImage(leafSource, 0, 0, w, h);
      }
    }

    composites[memory.id] = canvas;
  });
}

function drawCover(ctx, source, sourceW, sourceH, w, h) {
  if (!source) return;
  const scale = Math.max(w / sourceW, h / sourceH);
  const dw = sourceW * scale;
  const dh = sourceH * scale;
  ctx.drawImage(source, (w - dw) / 2, (h - dh) / 2, dw, dh);
}

function pixelSize(img) {
  if (!img) return { w: 0, h: 0 };
  return {
    w: img.naturalWidth || img.width || 0,
    h: img.naturalHeight || img.height || 0,
  };
}

function imageSource(img) {
  if (pixelSize(img).w < 2) return null;
  return img.canvas || img.elt || img;
}

function loadBitmap(src) {
  return fetch(src, { cache: "no-cache" }).then((response) => {
    if (!response.ok) throw new Error(src);
    return response.blob();
  }).then((blob) => createImageBitmap(blob, { imageOrientation: "from-image" }))
    .then((bitmap) => downscaleBitmap(bitmap))
    .catch(() => loadImageElement(src));
}

function loadImageElement(src) {
  return new Promise((resolve) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => {
      console.warn("Could not load " + src);
      resolve(null);
    };
    image.src = src;
  });
}

function downscaleBitmap(bitmap) {
  const maxEdge = 2000;
  const longest = Math.max(bitmap.width, bitmap.height);
  if (longest <= maxEdge) return bitmap;
  const scale = maxEdge / longest;
  const width = Math.max(2, Math.round(bitmap.width * scale));
  const height = Math.max(2, Math.round(bitmap.height * scale));
  return createImageBitmap(bitmap, {
    resizeWidth: width,
    resizeHeight: height,
    resizeQuality: "high",
  }).then((smaller) => {
    bitmap.close();
    return smaller;
  });
}

function loadArtwork() {
  const jobs = [
    loadBitmap(CONFIG.canopy).then((image) => {
      canopyImg = image;
    }),
  ];
  CONFIG.memories.forEach((memory) => {
    jobs.push(loadBitmap(memory.photo).then((image) => {
      photoImages[memory.id] = image;
    }));
    jobs.push(loadBitmap(memory.leaf).then((image) => {
      leafImages[memory.id] = image;
    }));
  });
  Promise.all(jobs).then(() => {
    buildComposites();
    buildSprigStamps();
    warnIfExportsDiffer();
    assetsReady = true;
    redraw();
  });
}

function warnIfExportsDiffer() {
  const board = CONFIG.artboard;
  const canopySize = pixelSize(canopyImg);
  if (canopySize.w > 1 &&
      (canopySize.w !== board.width || canopySize.h !== board.height)) {
    console.warn(
      "Canopy image is " + canopySize.w + "×" + canopySize.h +
      ", but artboard is " + board.width + "×" + board.height +
      ". Set artboard in js/config.js to the exported pixel size."
    );
  }

  CONFIG.memories.forEach((memory) => {
    const leaf = leafImages[memory.id];
    const leafSize = pixelSize(leaf);
    if (leafSize.w < 2 || memory.h === 0) return;
    const imageAspect = leafSize.w / leafSize.h;
    const boxAspect = memory.w / memory.h;
    if (Math.abs(imageAspect - boxAspect) > 0.12) {
      console.warn(
        memory.id + ": leaf image is " + leafSize.w + "×" + leafSize.h +
        " and its box is " + memory.w + "×" + memory.h +
        ". The image is stretched to the box."
      );
    }
  });
}

function fullDuration() {
  return prefersReducedMotion() ? CONFIG.timing.reducedMotionMs : CONFIG.timing.transitionMs;
}

function openMemory(memory) {
  if (!assetsReady || !memory || animating || progress > 0.001) return;
  activeMemory = memory;
  startAnimation(1);
  leavesEl.hidden = true;
  backButton.hidden = false;
  loop();
  try {
    beginSoundtrack(true);
  } catch (error) {
    failAudio();
  }
  if (lastInputWasKeyboard) backButton.focus({ focusVisible: true });
}

function returnToTree() {
  if (animating && animTo === 0) return;
  if (progress <= 0.001) {
    if (!activeMemory) return;
    activeMemory = null;
    leavesEl.hidden = false;
    backButton.hidden = true;
    pauseSoundtrack();
    return;
  }
  pauseSoundtrack();
  startAnimation(0);
  loop();
}

function startAnimation(target) {
  if (animating && animTo === target) return;
  animFrom = progress;
  animTo = target;
  animStart = performance.now();
  const distance = Math.abs(target - progress);
  animDuration = Math.max(90, fullDuration() * (distance || 1));
  animating = distance > 0.001;
  if (!animating) progress = target;
}

function tickAnimation(now) {
  if (!animating) return;
  const u = Math.min(1, (now - animStart) / animDuration);
  progress = animFrom + (animTo - animFrom) * easeInOutCubic(u);
  if (u < 1) return;
  progress = animTo;
  animating = false;
  finishAnimation();
}

function finishAnimation() {
  if (progress <= 0.001) {
    const returning = activeMemory;
    activeMemory = null;
    progress = 0;
    leavesEl.hidden = false;
    announce("Returned to the tree");
    pauseSoundtrack();
    if (lastInputWasKeyboard && returning && hotspotButtons[returning.id]) {
      hotspotButtons[returning.id].focus({ focusVisible: true });
    } else if (document.activeElement === backButton) {
      backButton.blur();
    }
    backButton.hidden = true;
    return;
  }

  if (activeMemory) {
    const title = activeMemory.title ? activeMemory.title + ". " : "";
    const caption = activeMemory.caption || "";
    const lead = activeMemory.kind === "note" ? "" : (activeMemory.label ? activeMemory.label + ". " : "");
    announce(lead + title + caption);
    if (lastInputWasKeyboard) backButton.focus({ focusVisible: true });
  }
}

function announce(text) {
  statusEl.textContent = "";
  statusEl.textContent = text;
}

function buildHotspots() {
  CONFIG.memories.forEach((memory) => addHotspot(memory));
  SPRIGS.forEach((sprig) => {
    if (sprig.kind === "note") addHotspot(sprig);
  });
}

function addHotspot(memory) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "leaf-hit";
  button.dataset.id = memory.id;
  button.setAttribute("aria-label", memory.label || memory.title || memory.id);
  button.addEventListener("click", (event) => {
    lastInputWasKeyboard = event.detail === 0;
    openMemory(memory);
  });
  button.addEventListener("mouseenter", () => {
    hoverId = memory.id;
    requestFrame();
  });
  button.addEventListener("mouseleave", () => {
    if (hoverId === memory.id) hoverId = null;
    requestFrame();
  });
  button.addEventListener("focus", () => {
    hoverId = memory.id;
    requestFrame();
  });
  button.addEventListener("blur", () => {
    if (hoverId === memory.id) hoverId = null;
    requestFrame();
  });
  leavesEl.appendChild(button);
  hotspotButtons[memory.id] = button;
}

function updateHotspots() {
  const show = assetsReady && !animating && progress <= 0.001 && !activeMemory;
  leavesEl.hidden = !show;
  if (!show) return;
  const place = (memory) => {
    const button = hotspotButtons[memory.id];
    if (!button) return;
    const view = leafView(memory);
    button.style.left = (view.cx - view.w / 2) + "px";
    button.style.top = (view.cy - view.h / 2) + "px";
    button.style.width = view.w + "px";
    button.style.height = view.h + "px";
    button.style.transform = "rotate(" + (view.rot + (memory.turn || 0)) + "rad)";
  };
  CONFIG.memories.forEach(place);
  SPRIGS.forEach((sprig) => {
    if (sprig.kind === "note") place(sprig);
  });
}

function toggleMute() {
  muted = !muted;
  muteButton.setAttribute("aria-pressed", String(muted));
  muteButton.setAttribute("aria-label", muted ? "Unmute soundtrack" : "Mute soundtrack");
  if (!muted && progress > 0.01) beginSoundtrack(false);
}

function bindControls() {
  backButton.addEventListener("click", (event) => {
    lastInputWasKeyboard = event.detail === 0;
    returnToTree();
  });

  muteButton.addEventListener("click", () => {
    toggleMute();
  });

  window.addEventListener("keydown", (event) => {
    if (event.key === "Tab") lastInputWasKeyboard = true;
    if (event.key === "Escape") {
      lastInputWasKeyboard = true;
      event.preventDefault();
      returnToTree();
    }
    if (arrowAxis(event.key)) {
      event.preventDefault();
      if (!heldArrows.has(event.key)) gust = Math.min(1, gust + 0.5);
      heldArrows.add(event.key);
      requestFrame();
    }
  });

  window.addEventListener("keyup", (event) => {
    heldArrows.delete(event.key);
  });

  window.addEventListener("pointermove", (event) => {
    const nx = event.clientX / Math.max(1, window.innerWidth);
    const ny = event.clientY / Math.max(1, window.innerHeight);
    pointerX = nx;
    pointerY = ny;
    pointerKnown = true;
    requestFrame();
  });

  window.addEventListener("pointerout", (event) => {
    if (!event.relatedTarget) pointerKnown = false;
  });

  window.addEventListener("blur", () => {
    heldArrows.clear();
    pointerKnown = false;
  });
}

function arrowAxis(key) {
  if (key === "ArrowLeft") return { x: -1, y: 0 };
  if (key === "ArrowRight") return { x: 1, y: 0 };
  if (key === "ArrowUp") return { x: 0, y: -1 };
  if (key === "ArrowDown") return { x: 0, y: 1 };
  return null;
}

function heldArrowVector() {
  let x = 0;
  let y = 0;
  heldArrows.forEach((key) => {
    const axis = arrowAxis(key);
    if (!axis) return;
    x += axis.x;
    y += axis.y;
  });
  return { x: clamp(x, -1, 1), y: clamp(y, -1, 1) };
}

function updateGaze(now) {
  if (!lastGazeTick) lastGazeTick = now;
  const dt = Math.min(0.05, (now - lastGazeTick) / 1000);
  lastGazeTick = now;
  const keys = heldArrowVector();
  let targetX = keys.x * 0.9;
  let targetY = keys.y * 0.9;
  if (prefersReducedMotion()) {
    targetX = 0;
    targetY = 0;
  }
  targetX = clamp(targetX, -1, 1);
  targetY = clamp(targetY, -1, 1);
  const ease = 1 - Math.exp(-dt * 4.2);
  gazeX += (targetX - gazeX) * ease;
  gazeY += (targetY - gazeY) * ease;
  gust = Math.max(0, gust - dt * 0.7);
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function syncChrome() {
  hintEl.hidden = progress > 0.12;
  topbarEl.classList.toggle("is-quiet", progress > 0.45);
  document.body.classList.toggle("is-open", progress > 0.45);
  const showBack = animating || progress > 0.02;
  backButton.hidden = !showBack;

  captionEl.hidden = true;
  captionEl.textContent = "";
}

function settleLoop() {
  const restingInMemory = !animating && progress >= 0.999;
  const restingInCanopy = !animating && progress <= 0.001;
  const photoFloats = restingInMemory && !prefersReducedMotion();
  const shouldLoop = photoFloats || !(restingInMemory || (restingInCanopy && prefersReducedMotion()));
  if (shouldLoop && !isLooping()) loop();
  else if (!shouldLoop && isLooping()) noLoop();
}

function primeAudio() {
  soundtrack = document.createElement("audio");
  soundtrack.loop = true;
  soundtrack.preload = "auto";
  soundtrack.volume = 0;
  soundtrack.setAttribute("playsinline", "");
  soundtrack.addEventListener("error", () => {
    audioFailed = true;
  });
  document.body.appendChild(soundtrack);
}

function failAudio() {
  audioFailed = true;
}

function audioCurve(amount) {
  return smoothstep(0.02, 0.55, amount);
}

function ensureAudioPump() {
  if (audioPumping) return;
  audioPumping = true;
  lastAudioTick = 0;
  requestAnimationFrame(tickAudio);
}

function updateAudio(now) {
  if (!soundtrack) return;
  if (!lastAudioTick) lastAudioTick = now;
  const dt = Math.min(0.05, (now - lastAudioTick) / 1000);
  lastAudioTick = now;
  const duration = Math.max(0.09, fullDuration() / 1000);
  const rate = dt / duration;
  if (audioShown < audioGoal) audioShown = Math.min(audioGoal, audioShown + rate);
  else if (audioShown > audioGoal) audioShown = Math.max(audioGoal, audioShown - rate);

  const level = muted ? 0 : audioCurve(audioShown);
  try {
    soundtrack.volume = level;
  } catch (error) {
    // A few mobile browsers ignore element volume. Playback still starts.
  }
  soundtrack.muted = muted;
  if (audioGoal === 0 && audioShown <= 0.001 && !soundtrack.paused) soundtrack.pause();
}

function tickAudio(now) {
  updateAudio(now);
  if (audioShown > 0.001 || audioGoal > 0) requestAnimationFrame(tickAudio);
  else audioPumping = false;
}

function beginSoundtrack(restart) {
  const src = activeMemory && activeMemory.audio;
  if (!soundtrack || !src) return;
  const next = new URL(src, document.baseURI).href;
  if (soundtrack.src !== next) {
    soundtrack.pause();
    soundtrack.src = src;
    restart = true;
  }
  audioFailed = false;
  if (restart && soundtrack.readyState > 0) {
    try {
      soundtrack.currentTime = 0;
    } catch (error) {
      // Seeking before the file has metadata would cancel the load.
    }
  }
  if (restart) {
    audioShown = 0;
    lastAudioTick = 0;
  }
  audioGoal = 1;
  ensureAudioPump();
  if (!soundtrack.paused) return;
  const token = ++playToken;
  const pending = soundtrack.play();
  if (pending && pending.then) {
    pending.then(() => {
      audioFailed = false;
      if (token !== playToken && audioGoal === 0) soundtrack.pause();
    }).catch(() => {
      failAudio();
    });
  }
}

function pauseSoundtrack() {
  if (audioGoal === 0 && audioShown <= 0.001) {
    if (soundtrack && !soundtrack.paused) soundtrack.pause();
    return;
  }
  playToken += 1;
  audioGoal = 0;
  ensureAudioPump();
}

function syncAudio() {
  if (!soundtrack) return;
  if (progress <= 0.001 && !animating && audioGoal > 0) pauseSoundtrack();
  updateAudio(performance.now());
}

function easeInOutCubic(t) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function smoothstep(edge0, edge1, value) {
  const span = edge1 - edge0;
  const t = span === 0 ? 1 : Math.min(1, Math.max(0, (value - edge0) / span));
  return t * t * (3 - 2 * t);
}
