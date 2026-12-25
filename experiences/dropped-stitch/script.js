/**
 * A knitted sweater that animates one stitch at a time. Snow falls and piles
 * up into "404", then the whole thing is marched off to the left by a parade,
 * and it starts again with a different one.
 *
 * Moving the pointer shakes more snow loose, and poking a marcher makes it
 * hop. The space bar does both.
 *
 * With reduced motion, the sweater is drawn once, with the 404 finished.
 */

import { createKnit } from './knit.js';
import { BITS, MOTIFS, PARADES, STAR, YARN } from './sprites.js';

const canvas = document.querySelector('canvas');
const label = document.querySelector('main');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

// Safari (and every browser on iOS) can run module scripts before the
// stylesheet applies. The layout below measures the label, so wait.
while (!getComputedStyle(document.documentElement).getPropertyValue('--label').trim()) {
  await new Promise(requestAnimationFrame);
}

/** Stitches change this often; in between, the fabric is still. */
const TICK_MS = 50;
const FILL_TICKS = 170;
const HOLD_TICKS = 90;
const REST_TICKS = 40;
/** Stitches the parade moves per tick. */
const MARCH_SPEED = 0.7;

const MIN_COLS = 58;
const MIN_SKY = 39;
const MAX_SKY = 48;
const GROUND = 9;

const DIGIT_W = 16;
const DIGIT_H = 20;
const WORD_W = DIGIT_W * 3 + 4;

/** "404" in ASCII, knitted into the snow on the ground. */
const BINARY = [...'404'].map((c) => c.charCodeAt(0).toString(2).padStart(8, '0')).join('');

const knit = createKnit(canvas);

let grid; // { cols, rows, cell, originX, originY }, sizes in device pixels
let sky; // { top, bottom }: first row of sky, first row of ground
let pixels; // RGBA per stitch
let backdrop; // the parts that never move, same format
let word; // { x, y, cells, waiting, order, filled }

let tick = 0;
let phase = 'fill';
let phaseTick = 0;
let march = 0; // how far everything has moved left
let parade = [];
let paradeIndex = 0;
let treeGlow = 1; // 1 is bright, 0 is faded behind the 404
let flakes = [];
let drifts = []; // snow lying on the ground: { x, until }

const random = (n) => Math.floor(Math.random() * n);

/* Knitting ---------------------------------------------------------------- */

function put(x, y, color, amount = 1) {
  if (x < 0 || y < 0 || x >= grid.cols || y >= grid.rows) return;
  const i = (y * grid.cols + x) * 4;
  for (let c = 0; c < 3; c++) pixels[i + c] += (color[c] - pixels[i + c]) * amount;
}

function fillRows(from, count, color) {
  for (let y = from; y < from + count; y++) {
    for (let x = 0; x < grid.cols; x++) put(x, y, color);
  }
}

function putArt(rows, left, top, color) {
  rows.forEach((line, y) => {
    for (let x = 0; x < line.length; x++) {
      if (line[x] !== '.') put(left + x, top + y, color ?? YARN[line[x]]);
    }
  });
}

/** Whether a stitch belongs to the digit, in digit coordinates. */
function inFour(x, y) {
  if (x >= 10 && x <= 13) return true;
  if (y >= 12 && y <= 15) return true;
  const edge = Math.round(9 - (y * 9) / 11);
  return y < 12 && x >= edge && x < edge + 5 && x < 10;
}

function inZero(x, y) {
  const ellipse = (rx, ry) => {
    const dx = Math.abs(x - (DIGIT_W - 1) / 2) / rx;
    const dy = Math.abs(y - (DIGIT_H - 1) / 2) / ry;
    return dx ** 2.4 + dy ** 2.4 <= 1;
  };
  return ellipse(8, 10.2) && !ellipse(3.8, 6);
}

/* Layout ------------------------------------------------------------------ */

/** Patterned stripes fill whatever the scene leaves over on tall screens. */
function knitStripes(from, to, direction) {
  let y = direction > 0 ? from : to - 1;
  const inside = () => y >= from && y < to;
  const line = (color) => {
    if (inside()) fillRows(y, 1, color);
    y += direction;
  };
  for (let n = 0; inside(); n++) {
    line(YARN.R);
    line(YARN.R);
    const light = n % 2 === 1;
    const top = direction > 0 ? y : y - 10;
    for (let i = 0; i < 11; i++) line(light ? YARN.L : YARN.V);
    const spacing = 15;
    const count = Math.ceil(grid.cols / spacing / 2) + 1;
    for (let i = -count; i <= count; i++) {
      const motif = MOTIFS[(((i + n * 2) % MOTIFS.length) + MOTIFS.length) % MOTIFS.length];
      const x = Math.round(grid.cols / 2 + i * spacing - motif[0].length / 2);
      putArt(motif, x, top + 2, light ? YARN.R : YARN.L);
    }
  }
}

function layout() {
  const dpr = Math.min(devicePixelRatio || 1, 2);
  const width = innerWidth;
  const height = innerHeight;
  canvas.width = Math.round(width * dpr);
  canvas.height = Math.round(height * dpr);

  // Stitches are as big as they can be with the scene and label both fitting.
  const labelSpace = label.offsetHeight + 24;
  const cell = Math.max(2, Math.min(width / MIN_COLS, (height - labelSpace) / (MIN_SKY + GROUND)));
  const cols = Math.ceil(width / cell);
  const rows = Math.ceil(height / cell);
  const below = Math.ceil(labelSpace / cell);
  const skyRows = Math.min(MAX_SKY, rows - GROUND - below);
  const spare = rows - GROUND - below - skyRows;
  const top = Math.floor(spare / 2);

  grid = { cols, rows, cell: cell * dpr, originX: ((width - cols * cell) / 2) * dpr, originY: 0 };
  sky = { top, bottom: top + skyRows };
  pixels = new Uint8Array(cols * rows * 4).fill(255);

  const labelRoom = height - (sky.bottom + GROUND) * cell;
  label.style.setProperty('--label-bottom', `${Math.max(8, (labelRoom - label.offsetHeight) / 2)}px`);

  fillRows(0, rows, YARN.V);
  knitStripes(0, sky.top, -1);
  fillRows(sky.bottom, GROUND, YARN.L);
  knitStripes(sky.bottom + GROUND, rows, 1);
  backdrop = pixels.slice();

  // The digits, and the order in which snow lands on them.
  const wordX = Math.floor((cols - WORD_W) / 2);
  const wordY = sky.bottom - DIGIT_H - 8; // right under the star on the tree
  const cells = [];
  [inFour, inZero, inFour].forEach((inside, digit) => {
    for (let y = 0; y < DIGIT_H; y++) {
      for (let x = 0; x < DIGIT_W; x++) {
        if (inside(x, y)) cells.push({ x: digit * (DIGIT_W + 2) + x, y });
      }
    }
  });
  word = { x: wordX, y: wordY, cells };
}

/* The show ---------------------------------------------------------------- */

function enter(next) {
  phase = next;
  phaseTick = 0;

  if (next === 'fill') {
    march = 0;
    parade = [];
    // Rows each column still needs, lowest first, and the order the columns
    // get their snow: roughly bottom to top, unevenly, like a real pile.
    word.waiting = Array.from({ length: WORD_W }, () => []);
    for (const { x, y } of word.cells) word.waiting[x].unshift(y);
    word.order = word.cells
      .map(({ x, y }) => ({ x, key: -y + Math.random() * 5 + Math.sin(x * 0.7) * 1.2 }))
      .sort((a, b) => a.key - b.key)
      .map(({ x }) => x);
    word.filled = [];
  }

  if (next === 'march') {
    let x = grid.cols;
    parade = PARADES[paradeIndex].map((marcher) => {
      x += marcher.gap;
      const entry = { ...marcher, x, width: marcher.body[0].length, lift: 0, speed: 0 };
      x += entry.width;
      return entry;
    });
    paradeIndex = (paradeIndex + 1) % PARADES.length;
  }
}

/** Adds a flake. One above an unfinished digit falls into place there. */
function dropFlake(x, y) {
  const flake = { x, y, pace: 2 + random(2), offset: random(6), target: null };
  if (phase === 'fill') {
    const waiting = word.waiting[x - word.x];
    if (waiting?.length && word.y + waiting[0] > y) {
      flake.target = waiting.shift();
      flake.pace = 1 + random(2);
    }
  }
  flakes.push(flake);
}

function moveSnow() {
  const landed = new Set();
  for (const flake of flakes) {
    if ((tick + flake.offset) % flake.pace) continue;
    flake.y += 1;
    if (flake.target !== null) {
      if (flake.y >= word.y + flake.target) {
        word.filled.push({ x: flake.x - word.x, y: flake.target });
        landed.add(flake);
      }
      continue;
    }
    if (Math.random() < 0.12) flake.x += Math.random() < 0.5 ? -1 : 1;
    if (flake.y >= sky.bottom) {
      drifts.push({ x: flake.x, until: tick + 20 + random(50) });
      landed.add(flake);
    }
  }
  flakes = flakes.filter((flake) => !landed.has(flake));
  drifts = drifts.filter((drift) => drift.until > tick);

  if (Math.random() < grid.cols / 160) dropFlake(random(grid.cols), sky.top);

  if (phase === 'fill') {
    const due = Math.ceil((word.cells.length * (phaseTick + 1)) / FILL_TICKS);
    const started = word.cells.length - word.order.length;
    for (let i = started; i < due && word.order.length; i++) {
      const x = word.order.shift();
      // The pointer may have filled this one already.
      if (word.waiting[x].length) dropFlake(word.x + x, sky.top - random(3));
    }
  }
}

/** Where a marcher is now, in stitches. */
function place(marcher) {
  const left = Math.round(marcher.x - march);
  const legs = marcher.legs?.[Math.floor(tick / 4) % marcher.legs.length] ?? [];
  const height = marcher.body.length + legs.length;
  const top = marcher.bob
    ? sky.top + 10 + Math.round(Math.sin(tick / 12) * marcher.bob + marcher.lift)
    : sky.bottom - height - Math.round(marcher.lift);
  return { left, top, legs, height };
}

function advance() {
  tick += 1;
  phaseTick += 1;
  moveSnow();

  const glowing = phase === 'rest' || (phase === 'fill' && word.filled.length < word.cells.length * 0.12);
  treeGlow = Math.max(0, Math.min(1, treeGlow + (glowing ? 0.05 : -0.03)));

  if (phase === 'fill' && word.filled.length === word.cells.length) enter('hold');
  else if (phase === 'hold' && phaseTick > HOLD_TICKS) enter('march');
  else if (phase === 'march') {
    march += MARCH_SPEED;
    for (const marcher of parade) {
      if (!marcher.lift && !marcher.speed) continue;
      marcher.lift += marcher.speed;
      marcher.speed -= 0.35;
      if (marcher.lift <= 0) Object.assign(marcher, { lift: 0, speed: 0 });
    }
    const last = parade.at(-1);
    if (last.x + last.width + 4 < march) enter('rest');
  } else if (phase === 'rest' && phaseTick > REST_TICKS) enter('fill');
}

/* Drawing ----------------------------------------------------------------- */

const LIGHTS = [YARN.Y, YARN.R, YARN.b, YARN.O];
const scale = (color, by) => color.map((c) => c * by);

/** Fairy lights along the top. */
function drawLights() {
  const middle = Math.floor(grid.cols / 2);
  for (let x = 0; x < grid.cols; x++) {
    const along = (((x - middle) % 14) + 14) % 14;
    const y = sky.top + 1 + Math.round(2.4 * Math.sin((along / 14) * Math.PI));
    put(x, y, YARN.r);
    if (along % 7 !== 3) continue;
    const n = Math.floor((x - middle) / 7) + 1000;
    const lit = (n + Math.floor(tick / 14)) % 3 !== 0;
    const color = lit ? LIGHTS[n % LIGHTS.length] : scale(LIGHTS[n % LIGHTS.length], 0.5);
    put(x, y + 1, color);
    put(x, y + 2, color);
  }
}

/** A Christmas tree that is also a binary tree. The star is its root. */
function drawTree() {
  const middle = Math.floor(grid.cols / 2);
  const top = sky.bottom - 36;
  const snow = 0.36 + 0.64 * treeGlow;

  // Three tiers of branches and a trunk.
  const tiers = [[7, 14, 2, 8], [15, 23, 4, 13], [24, 32, 7, 18]];
  for (const [from, to, narrow, wide] of tiers) {
    for (let y = from; y <= to; y++) {
      const half = Math.round(narrow + ((wide - narrow) * (y - from)) / (to - from));
      for (let dx = -half; dx <= half; dx++) {
        // Ragged tips where a tier overhangs the one below.
        if (y === to && Math.abs(dx) > half - 8 && Math.abs(dx) % 3 === 1) continue;
        put(middle + dx, top + y, YARN.L, snow);
      }
    }
  }
  for (let y = 33; y < 36; y++) {
    for (let dx = -2; dx <= 2; dx++) put(middle + dx, top + y, YARN.o, 0.5 + 0.5 * treeGlow);
  }

  // Links first, then nodes. A signal runs down the levels.
  const levels = [[0], [-5, 5], [-9, -3, 3, 9], [-14, -10, -6, -2, 2, 6, 10, 14]];
  const rows = [6, 12, 20, 29];
  const signal = Math.floor(tick / 10) % 6;
  for (let level = 1; level < levels.length; level++) {
    levels[level].forEach((dx, i) => {
      const parent = levels[level - 1][i >> 1];
      const steps = rows[level] - rows[level - 1];
      for (let s = 0; s <= steps; s++) {
        const x = Math.round(parent + ((dx - parent) * s) / steps);
        put(middle + x, top + rows[level - 1] + s, YARN.V, 0.85);
      }
    });
  }
  for (let level = 1; level < levels.length; level++) {
    levels[level].forEach((dx, i) => {
      const color = signal === level ? YARN.Y : [YARN.R, YARN.B][(i + level) % 2];
      for (const [ox, oy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
        put(middle + dx + ox - (dx > 0 ? 1 : 0), top + rows[level] + oy, color, 0.55 + 0.45 * treeGlow);
      }
    });
  }
  putArt(STAR, middle - 4, top - 1);
}

function drawGround() {
  const left = Math.floor((grid.cols - BINARY.length * 4) / 2);
  const count = Math.ceil(grid.cols / 4) + BINARY.length;
  for (let i = -count; i < count; i++) {
    const x = left + i * 4;
    if (x < -3 || x >= grid.cols) continue;
    const bit = BINARY[((i % BINARY.length) + BINARY.length) % BINARY.length];
    const wave = Math.sin(i * 0.45 - tick / 9) > 0.55 ? 1 : 0;
    putArt(BITS[bit], x, sky.bottom + 2 + (reducedMotion.matches ? 0 : wave), YARN.R);
  }
}

function drawSnow() {
  for (const { x } of drifts) put(x, sky.bottom - 1, YARN.L);
  for (const { x, y } of flakes) {
    if (x < 0 || x >= grid.cols || y < sky.top) continue;
    // White on white wouldn't show, so flakes turn blue there.
    const i = (y * grid.cols + x) * 4;
    put(x, y, pixels[i] > 180 && pixels[i + 2] > 180 ? YARN.w : YARN.W);
  }
}

function draw() {
  pixels.set(backdrop);
  drawGround();
  drawLights();
  drawTree();
  const shift = Math.round(march);
  for (const { x, y } of word.filled) put(word.x + x - shift, word.y + y, YARN.W);
  for (const marcher of parade) {
    const { left, top, legs } = place(marcher);
    if (left >= grid.cols || left + marcher.width < 0) continue;
    if (marcher.thread !== undefined) {
      for (let y = sky.top; y < top; y++) put(left + marcher.thread, y, YARN.L);
    }
    putArt(marcher.body, left, top);
    putArt(legs, left, top + marcher.body.length);
  }
  drawSnow();
  knit.draw(pixels, grid);
}

/* Running ----------------------------------------------------------------- */

let frame = 0;
let last = 0;

function loop(now) {
  frame = requestAnimationFrame(loop);
  if (now - last < TICK_MS) return;
  // Keep the beat, but don't race to catch up after a pause.
  last = now - last > TICK_MS * 4 ? now : last + TICK_MS;
  advance();
  draw();
}

function start() {
  cancelAnimationFrame(frame);
  layout();
  flakes = [];
  drifts = [];
  enter('fill');
  for (let i = 0; i < grid.cols * 0.7; i++) {
    flakes.push({
      x: random(grid.cols),
      y: sky.top + random(sky.bottom - sky.top),
      pace: 2 + random(2),
      offset: random(6),
      target: null,
    });
  }

  if (reducedMotion.matches) {
    word.filled = word.cells;
    treeGlow = 0;
    draw();
  } else {
    treeGlow = 1;
    frame = requestAnimationFrame(loop);
  }
}

/* Input ------------------------------------------------------------------- */

function stitchAt(event) {
  const dpr = canvas.width / innerWidth;
  return {
    x: Math.floor((event.clientX * dpr - grid.originX) / grid.cell),
    y: Math.floor((event.clientY * dpr - grid.originY) / grid.cell),
  };
}

function shakeLoose(x, y, count, spread) {
  for (let i = 0; i < count && flakes.length < 600; i++) {
    const fx = x + random(spread * 2 + 1) - spread;
    const fy = y + random(spread + 1) - (spread >> 1);
    if (fx >= 0 && fx < grid.cols && fy >= sky.top && fy < sky.bottom) dropFlake(fx, fy);
  }
}

function hop(marcher) {
  if (!marcher.lift && !marcher.speed) marcher.speed = 2.4;
}

function listen() {
  let previous = null;

  canvas.addEventListener('pointermove', (event) => {
    if (reducedMotion.matches) return;
    const at = stitchAt(event);
    if (previous && (previous.x !== at.x || previous.y !== at.y)) shakeLoose(at.x, at.y, 1, 2);
    previous = at;
  });

  canvas.addEventListener('pointerdown', (event) => {
    if (reducedMotion.matches) return;
    const { x, y } = stitchAt(event);
    const poked = parade.find((marcher) => {
      const { left, top, height } = place(marcher);
      return x >= left - 1 && x <= left + marcher.width && y >= top - 1 && y <= top + height;
    });
    if (poked) hop(poked);
    else shakeLoose(x, y, 14, 5);
  });

  addEventListener('keydown', (event) => {
    if (event.key !== ' ' || event.repeat || reducedMotion.matches) return;
    event.preventDefault();
    parade.forEach(hop);
    shakeLoose(grid.cols >> 1, sky.top + 6, 40, grid.cols >> 1);
  });

  let resizeTimer;
  addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(start, 150);
  });
  reducedMotion.addEventListener('change', start);
  canvas.addEventListener('knitrestored', draw);
}

if (knit) {
  listen();
  start();
} else {
  document.documentElement.classList.add('no-webgl');
}
