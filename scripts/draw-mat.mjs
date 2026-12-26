/**
 * Draws the playmat in src/assets/mat: its knit cloth as a tile, and its rim of wound thread as a
 * border image for a wide screen and for a phone. Each starts as a height map and is lit by one
 * lamp, above and a little to the left. Run it after a change here: pnpm draw:mat
 */
import { mkdir } from 'node:fs/promises';
import sharp from 'sharp';

const OUT = 'src/assets/mat';
const SCALE = 2; // Pixels drawn for each CSS pixel.
const LAMP = [-0.329, -0.678, 0.699];
const THREAD = [38, 55, 51];
const TURNS = 4; // Turns of thread in one step of the rim.

const random = (seed) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const clamp = (v, low = 0, high = 1) => Math.min(high, Math.max(low, v));
const smooth = (a, b, v) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
/** How squarely a slope faces the lamp. */
const facing = (dx, dy) => (-dx * LAMP[0] - dy * LAMP[1] + LAMP[2]) / Math.hypot(dx, dy, 1);

async function save(name, pixels, size, options) {
  const { size: bytes } = await sharp(pixels, { raw: { width: size, height: size, channels: 4 } })
    .webp({ effort: 6, ...options })
    .toFile(`${OUT}/${name}.webp`);
  console.log(`${name}.webp ${size}x${size} ${(bytes / 1024).toFixed(1)} KB`);
}

/** A tight, even knit: columns of small Vs, as light and dark over the mat's own colour. */
async function cloth() {
  const size = 120;
  const rnd = random(97);
  const height = new Float32Array(size * size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const side = Math.abs((x % 6) / 6 - 0.5) * 2;
      const v = ((y + side * 3) % 5) / 5;
      const loop = 0.3 * Math.sin(v * Math.PI) * Math.sin(side * Math.PI);
      height[y * size + x] = 0.5 + loop - 0.16 * smooth(0.75, 1, side) + (rnd() - 0.5) * 0.16;
    }
  }
  const at = (x, y) => height[((y + size) % size) * size + ((x + size) % size)];
  const pixels = new Uint8Array(size * size * 4);
  for (let y = 0, p = 0; y < size; y++) {
    for (let x = 0; x < size; x++, p += 4) {
      const lit = facing((at(x + 1, y) - at(x - 1, y)) * 1.1, (at(x, y + 1) - at(x, y - 1)) * 1.1);
      const light = lit / LAMP[2] - 1 + (at(x, y) - 0.5) * 0.5;
      // In steps of 3 the file is a third smaller, and looks the same.
      const alpha = Math.round((clamp(Math.abs(light) * (light > 0 ? 0.13 : 0.24)) * 255) / 3) * 3;
      pixels.fill(light > 0 && alpha ? 255 : 0, p, p + 3);
      pixels[p + 3] = alpha;
    }
  }
  await save('cloth', pixels, size, { lossless: true });
}

/**
 * Thread wound over the mat's edge. `radius` and `band` are the mat's corner and how far in the
 * thread reaches, `reach` is the slice the CSS cuts, and `turn` and `run` are the steps in a
 * corner and in the part of a side that repeats.
 */
async function rim(name, { radius, band, reach, turn, run }) {
  const straight = reach - radius;
  const arc = ((radius - band) * Math.PI) / 2;
  const cornerStep = (arc + straight * 2) / turn;
  const size = Math.round((reach * 2 + cornerStep * run) * SCALE);
  const full = size / SCALE;
  const sideStep = (full - reach * 2) / run;
  const rnd = random(31);
  const uneven = Array.from({ length: Math.max(turn, run) * TURNS }, () => [rnd() - 0.5, rnd() - 0.5, rnd()]);

  // How far in from the edge a point is, and how many turns of thread along its corner or side.
  const place = (x, y) => {
    const right = x > full / 2;
    const low = y > full / 2;
    const qx = right ? full - x : x;
    const qy = low ? full - y : y;
    const corner = (depth, along) => [depth, (along / cornerStep) * TURNS, turn * TURNS];
    const side = (depth, along) => [depth, (along / sideStep) * TURNS, run * TURNS];
    if (qx < radius && qy < radius) {
      const a = Math.atan2(radius - qy, radius - qx) / (Math.PI / 2);
      return corner(radius - Math.hypot(radius - qx, radius - qy), straight + (right === low ? a : 1 - a) * arc);
    }
    // Clockwise, all the way round.
    const [depth, on] = qx < qy ? [qx, right ? y : full - y] : [qy, low ? full - x : x];
    if (on < reach) return corner(depth, straight + arc + on - radius);
    if (on > full - reach) return corner(depth, on - (full - reach));
    return side(depth, on - reach);
  };

  const count = size * size;
  const height = new Float32Array(count);
  const shade = new Float32Array(count);
  const wound = new Uint8Array(count);
  const outside = new Uint8Array(count);
  for (let py = 0, i = 0; py < size; py++) {
    for (let px = 0; px < size; px++, i++) {
      const [depth, along, turns] = place((px + 0.5) / SCALE, (py + 0.5) / SCALE);
      const lean = along + depth * 0.145;
      const nth = Math.floor(lean);
      const from = (lean - nth - 0.5) * 2;
      const [reachOut, lift, tone] = uneven[((nth % turns) + turns) % turns];
      const across = depth / (band + reachOut * 0.7);
      outside[i] = depth < -1 ? 1 : 0;
      if (across < 1) {
        wound[i] = 1;
        height[i] = 2.3 * Math.sqrt(clamp(1 - (across * 1.7 - 0.8) ** 2)) + 0.85 * Math.sqrt(clamp(1 - from * from)) + lift * 0.12;
        shade[i] = 0.86 + tone * 0.16;
      } else {
        // The cloth dips under the thread's inner side.
        height[i] = -1.1 * (1 - smooth(band, band + 5, depth));
        shade[i] = 1 - 0.5 * (1 - smooth(band, band + 3.5, depth));
      }
    }
  }

  const at = (x, y) => height[clamp(y, 0, size - 1) * size + clamp(x, 0, size - 1)];
  const pixels = new Uint8Array(count * 4);
  for (let y = 0, i = 0; y < size; y++) {
    for (let x = 0; x < size; x++, i++) {
      if (outside[i]) continue;
      const lit = facing(((at(x + 1, y) - at(x - 1, y)) * SCALE) / 2, ((at(x, y + 1) - at(x, y - 1)) * SCALE) / 2);
      const p = i * 4;
      if (wound[i]) {
        const shine = clamp(lit) ** 12 * 0.17;
        const tone = (0.3 + 0.86 * clamp(lit)) * shade[i];
        for (let k = 0; k < 3; k++) pixels[p + k] = clamp((THREAD[k] / 255) * tone + shine) * 255;
        pixels[p + 3] = 255;
      } else {
        const light = lit / LAMP[2];
        const dark = clamp(1 - Math.min(1, light) * shade[i]) * 0.66;
        const bright = clamp((light - 1) * 0.3);
        pixels.fill(bright > dark ? 255 : 0, p, p + 3);
        pixels[p + 3] = Math.max(dark, bright * 0.6) * 255;
      }
    }
  }
  await save(name, pixels, size, { quality: 82, alphaQuality: 80 });
}

await mkdir(OUT, { recursive: true });
await cloth();
await rim('rim', { radius: 24, band: 7.5, reach: 40, turn: 5, run: 8 });
await rim('rim-phone', { radius: 18, band: 5, reach: 40, turn: 6, run: 7 });
