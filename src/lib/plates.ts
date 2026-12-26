/**
 * Draws the plate each finish is printed from, in a worker (textures.ts asks for them). A plate is
 * one drawing for the whole card, composed round what is written on it, and gives two pictures:
 *   print    the lines as they show on a still card: grooves with a dark wall towards the lamp and
 *            a bright one away from it, in plain paint that reads on any card colour.
 *   holes    the card's surface with the same lines let through it, so light moving underneath
 *            shines from them and from nowhere else.
 */
import type { Finish } from '../cards/card-theme';

export type PlateName = Finish | 'prism';

/** A place where something is written, and how far the lines step back behind it. */
export interface Quiet {
  x: number;
  y: number;
  /** Half its width and half its height. */
  a: number;
  b: number;
  share?: number;
}

/** The surface to draw for, in CSS pixels. */
export interface Box {
  w: number;
  h: number;
  /** The white edge, which nothing is printed on, and the card's corner. */
  edge: number;
  corner: number;
  /** What the drawing is composed round, and the size of its parts. */
  cx: number;
  cy: number;
  s: number;
  /** Half the width of the clearing in the middle of a rosette. */
  eye: number;
  quiet: Quiet[];
  /** What a window covers, where drawing would be wasted: left, top, width and height. */
  hidden?: [number, number, number, number];
}

export type Job = { part: 'print' | 'holes'; finish: PlateName; box: Box; dots: number } | { part: 'grain' } | { part: 'wedges' };
export interface Drawn {
  key: string;
  /** Not there when the picture could not be drawn. */
  blob?: Blob;
}

type Point = [number, number];
interface Mark {
  d: Path2D;
  /** Line width. A mark without one is a filled facet. */
  w?: number;
  /** Which way it faces, 0 to 2, so how much of the light it catches. */
  g: number;
  /** -1 is dark, 1 is light. */
  tone: number;
  /** Shows only in the light. */
  lit?: boolean;
}

const TAU = Math.PI * 2;
/** The way to the lamp: up, and a little to the left. */
const LAMP: Point = [-0.5, -0.87];

const makeRng = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

const path = (points: Point[], close = false) => {
  const p = new Path2D();
  points.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y)));
  if (close) p.closePath();
  return p;
};
const facet = (...points: Point[]) => path(points, true);
const dot = (x: number, y: number, r: number) => {
  const p = new Path2D();
  p.arc(x, y, r, 0, TAU);
  return p;
};
const reach = ({ w, h, cx, cy }: Box) => Math.hypot(Math.max(cx, w - cx), Math.max(cy, h - cy));
/** Whether a place is seen, give or take a stroke: it is on the card and not under its window. */
const inSight = ({ w, h, s, hidden: [left, top, wide, tall] = [0, 0, 0, 0] }: Box) => {
  const m = 8 * s;
  return (x: number, y: number) =>
    x > -m && y > -m && x < w + m && y < h + m && (x < left + m || y < top + m || x > left + wide - m || y > top + tall - m);
};

const ART: Record<PlateName, (box: Box, rnd: () => number) => Mark[]> = {
  /** Navigation: a guilloche rosette, as on a banknote, each ring woven of waves that cross. */
  rainbow(box) {
    const { cx, cy, s, eye } = box;
    const marks: Mark[] = [];
    const seen = inSight(box);
    // The petals of the first ring point inwards to three depths, so the lace thins out towards the name.
    const rings = [{ r: 47.5, wave: 0, lobes: 13, weave: 9, petals: [37, 20, 28] }];
    for (let r = 62; r * s < (reach(box) + 20 * s) * 1.12; r += 27.5) {
      rings.push({ r, wave: 12.5, lobes: Math.round((TAU * (r + eye * 0.45)) / 33), weave: 7, petals: [] });
    }
    rings.forEach(({ r, wave, lobes, weave, petals }, ring) => {
      for (let j = 0; j < weave; j++) {
        const d = new Path2D();
        // Nine tenths of a wide ring are off the card or under its window. The pen is lifted there.
        let down = false;
        for (let i = 0, n = lobes * 24; i <= n; i++) {
          const t = (i / n) * TAU;
          const a = lobes * t + (j / weave) * TAU;
          const at = petals.length ? r - petals[j % 3] * (1 - Math.abs(Math.sin(a / 2))) : r + wave * Math.sin(a);
          const x = cx + (at * 1.02 + eye) * s * Math.cos(t);
          const y = cy + at * 0.9 * s * Math.sin(t);
          const drawn = seen(x, y);
          if (drawn && down) d.lineTo(x, y);
          else if (drawn) d.moveTo(x, y);
          down = drawn;
        }
        marks.push({ d, w: 0.75, g: (ring + (j % 2)) % 3, tone: 1 });
      }
    });
    return marks;
  },

  /** Motion: a tray of cut studs, each with four bevels and some with a flat table. */
  diamond({ w, h, cx, cy, s }, rnd) {
    const marks: Mark[] = [];
    const a = w / Math.max(3, Math.round(w / (15.2 * s))) / 2;
    const q = a * 0.4;
    const mid = Math.round(cy / a);
    for (let j = -2; j < Math.ceil(h / a) + 2; j++) {
      const y = cy + (j - mid) * a;
      for (let i = Math.floor(-cx / (2 * a)) - 1; i <= Math.ceil((w - cx) / (2 * a)) + 1; i++) {
        const x = cx + i * 2 * a + ((j - mid) & 1 ? a : 0);
        const turn = rnd() < 0.16 ? 1 + Math.floor(rnd() * 2) : 0;
        const bevel = (dx: number, dy: number, g: number, tone: number) =>
          marks.push({ d: facet([x, y + dy * a], [x + dx * a, y], [x + dx * q, y], [x, y + dy * q]), g: (g + turn) % 3, tone: tone * (0.75 + rnd() * 0.5) });
        bevel(-1, -1, 0, 0.95);
        bevel(1, -1, 1, 0.28);
        bevel(-1, 1, 1, -0.34);
        bevel(1, 1, 2, -0.92);
        if (rnd() < 0.3) marks.push({ d: facet([x, y - q], [x + q, y], [x, y + q], [x - q, y]), g: 0, tone: 0.5 });
      }
    }
    return marks;
  },

  /** Feedback: a star chart. Two sets of orbits cross, with stars at three depths and a few constellations. */
  cosmos({ w, h, cx, cy, s, quiet }, rnd) {
    const marks: Mark[] = [];
    const orbits = (ox: number, oy: number, from: number, gap: number, g: number, soft: number) => {
      const far = Math.hypot(Math.max(Math.abs(ox), Math.abs(w - ox)), Math.max(Math.abs(oy), Math.abs(h - oy)));
      for (let r = from * s, k = 0; r < far; r += gap * s, k++) {
        if (k % 3 !== 2) {
          marks.push({ d: dot(ox, oy, r), w: 0.7, g, tone: (k % 3 ? 0.4 : 0.62) * soft });
          continue;
        }
        const beads = new Path2D();
        for (let i = 0, n = Math.round((TAU * r) / (4.4 * s)); i < n; i++) {
          const x = ox + r * Math.cos((i / n) * TAU);
          const y = oy + r * Math.sin((i / n) * TAU);
          if (x < -4 || y < -4 || x > w + 4 || y > h + 4) continue;
          beads.moveTo(x + 0.62 * s, y);
          beads.arc(x, y, 0.62 * s, 0, TAU);
        }
        marks.push({ d: beads, g, tone: 0.5 * soft });
      }
    };
    orbits(cx - 0.56 * w, cy + 30 * s, 24, 15, 0, 1);
    orbits(cx + 0.7 * w, cy - 40 * s, 30, 30, 2, 0.6);

    const stars: { x: number; y: number; k: number; g: number }[] = [];
    for (let tries = 0; tries < 5200 && stars.length < (w * h) / (190 * s * s); tries++) {
      const x = rnd() * w;
      const y = rnd() * h;
      if (quiet.some((q) => Math.abs(x - q.x) < q.a * 0.93 && Math.abs(y - q.y) < q.b * 0.76)) continue;
      if (stars.every((o) => Math.hypot(o.x - x, o.y - y) > 12.5 * s)) stars.push({ x, y, k: rnd(), g: Math.floor(rnd() * 3) });
    }
    const big = stars.filter((o) => o.k > 0.5);
    let ties = 0;
    for (const o of big) {
      const far = (p: (typeof big)[0]) => Math.hypot(p.x - o.x, p.y - o.y);
      const near = big.filter((p) => p.x > o.x && far(p) < 40 * s).sort((p, q) => far(p) - far(q))[0];
      if (!near || ties++ % 3 === 2) continue;
      const dx = ((near.x - o.x) / far(near)) * 5 * s;
      const dy = ((near.y - o.y) / far(near)) * 5 * s;
      marks.push({ d: path([[o.x + dx, o.y + dy], [near.x - dx, near.y - dy]]), w: 0.7, g: o.g, tone: 0.8 });
    }
    for (const { x, y, k, g } of stars) {
      if (k > 0.74) {
        const arm = (4.2 + (k - 0.74) * 15) * s;
        const tip = (dx: number, dy: number): Point => [x + dx * arm, y + dy * arm];
        const star = new Path2D();
        star.moveTo(...tip(0, -1));
        star.quadraticCurveTo(...tip(0.1, -0.1), ...tip(0.8, 0));
        star.quadraticCurveTo(...tip(0.1, 0.1), ...tip(0, 1));
        star.quadraticCurveTo(...tip(-0.1, 0.1), ...tip(-0.8, 0));
        star.quadraticCurveTo(...tip(-0.1, -0.1), ...tip(0, -1));
        marks.push({ d: star, g, tone: 1.9 });
        if (k > 0.86) {
          marks.push({ d: path([tip(0, -2.3), tip(0, 2.3)]), w: 0.6, g, tone: 0.9, lit: true });
          marks.push({ d: path([tip(-1.9, 0), tip(1.9, 0)]), w: 0.6, g, tone: 0.9, lit: true });
        }
      } else if (k > 0.5) {
        marks.push({ d: dot(x, y, 1.2 * s), g, tone: 1.7 }, { d: dot(x, y, 3 * s), w: 0.6, g, tone: 0.8 });
      } else marks.push({ d: dot(x, y, (0.6 + k) * s), g, tone: 1.3 });
    }
    return marks;
  },

  /** Controls: a sunray dial, as on a watch. Pleats run out from the name and split as they spread. */
  beam(box) {
    const { cx, cy, s } = box;
    const marks: Mark[] = [];
    const far = reach(box) + 4;
    // A dial is flat at its hub, where pleats run to a point would only blur.
    const rims = [10, 58, 118, 238, 480, 960].map((r) => r * s);
    // Neighbours split at different distances: all at one, the splits would draw a circle.
    const split = (z: number, i: number) => Math.min(far, rims[z + 1] * (1 + 0.22 * [-1, 0.4, 1, -0.4][i & 3]));
    const at = (r: number, a: number): Point => [cx + r * Math.cos(a), cy + r * Math.sin(a)];
    for (let z = 0, n = 60; z < rims.length - 1 && rims[z] * 0.78 < far; z++, n *= 2) {
      for (let i = 0; i < n; i++) {
        const r0 = z ? split(z - 1, i >> 1) : rims[0];
        const r1 = split(z, i);
        if (r0 >= far) continue;
        const [a0, am, a1] = [i, i + 0.5, i + 1].map((k) => (k / n) * TAU);
        const facing = -Math.sin(am) * LAMP[0] + Math.cos(am) * LAMP[1];
        marks.push({ d: facet(at(r0, a0), at(r1, a0), at(r1, am), at(r0, am)), g: 0, tone: -facing });
        marks.push({ d: facet(at(r0, am), at(r1, am), at(r1, a1), at(r0, a1)), g: 1, tone: facing });
        marks.push({ d: path([at(r0, am), at(r1, am)]), w: 0.6, g: 2, tone: 0.75 });
      }
    }
    return marks;
  },

  /** Actions: watered silk. Fine threads run together in the folds and apart between them. */
  silk({ w, h, cx, cy, s }) {
    const marks: Mark[] = [];
    const lean = (-64 * Math.PI) / 180;
    const [dx, dy] = [Math.cos(lean), Math.sin(lean)];
    const long = Math.hypot(w, h);
    const count = Math.ceil(long / (3.5 * s));
    for (let k = -count; k <= count; k++) {
      const fold = k * 0.3;
      const points: Point[] = [];
      for (let t = -long; t <= long; t += 5 * s) {
        const off = (k * 3.5 + 6.2 * Math.sin(fold) + 8 * Math.sin(t / (47 * s) + k * 0.05) + 3.6 * Math.sin(t / (19 * s) - k * 0.09 + 1.3)) * s;
        points.push([cx + dx * t - dy * off, cy + dy * t + dx * off]);
      }
      if (!points.some(([x, y]) => x > -5 && y > -5 && x < w + 5 && y < h + 5)) continue;
      const near = 0.5 - 0.5 * Math.cos(fold);
      marks.push({ d: path(points), w: 0.65 + 0.35 * near, g: ((Math.floor((fold / TAU) * 3) % 3) + 3) % 3, tone: 0.55 + 0.6 * near });
    }
    return marks;
  },

  /** Forms: cracked ice. Every splinter has its own slope and its own hatching. */
  shards({ w, h, cx, cy, s }, rnd) {
    const marks: Mark[] = [];
    const step = 27 * s;
    const cols = Math.ceil(w / step) + 4;
    const rows = Math.ceil(h / step) + 3;
    const x0 = cx - (Math.ceil(cx / step) + 1.5) * step;
    const y0 = cy - (rows - 2.5) * step;
    const near = () => (rnd() - 0.5) * 0.74;
    const grid = Array.from({ length: rows + 2 }, (_, j) =>
      Array.from({ length: cols + 2 }, (_, i): Point => [x0 + (i + (j & 1 ? 0.5 : 0) + near()) * step, y0 + (j + near()) * step]),
    );
    const splinter = (...corners: [Point, Point, Point]) => {
      const slope = rnd() * TAU;
      const [ux, uy] = [Math.cos(slope), Math.sin(slope)];
      const g = Math.floor(rnd() * 3);
      marks.push({ d: facet(...corners), g, tone: (ux * LAMP[0] + uy * LAMP[1]) * 0.8 });
      if (rnd() < 0.62) {
        const mx = (corners[0][0] + corners[1][0] + corners[2][0]) / 3;
        const my = (corners[0][1] + corners[1][1] + corners[2][1]) / 3;
        const inner = corners.map(([x, y]): Point => [mx + (x - mx) * 0.84, my + (y - my) * 0.84]);
        const hatch = new Path2D();
        for (let k = -12; k <= 12; k++) {
          // Where a line across the slope meets the splinter's sides.
          const [ox, oy] = [mx + ux * k * 3.1 * s, my + uy * k * 3.1 * s];
          const hits: number[] = [];
          inner.forEach(([px, py], e) => {
            const [qx, qy] = inner[(e + 1) % 3];
            const den = -uy * (qy - py) - ux * (qx - px);
            if (Math.abs(den) < 1e-6) return;
            const along = ((px - ox) * ux + (py - oy) * uy) / den;
            if (along >= 0 && along <= 1) hits.push(((px - ox) * (qy - py) - (py - oy) * (qx - px)) / den);
          });
          const from = Math.min(...hits);
          const to = Math.max(...hits);
          if (hits.length < 2 || to - from < 1.5 * s) continue;
          hatch.moveTo(ox - uy * from, oy + ux * from);
          hatch.lineTo(ox - uy * to, oy + ux * to);
        }
        marks.push({ d: hatch, w: 0.6, g: (g + 1) % 3, tone: 0.62 });
      }
      marks.push({ d: facet(...corners), w: 0.8, g: (g + 2) % 3, tone: 0.9 });
    };
    for (let j = 0; j <= rows; j++) {
      for (let i = 0; i <= cols; i++) {
        const [tl, tr, bl, br] = [grid[j][i], grid[j][i + 1], grid[j + 1][i], grid[j + 1][i + 1]];
        if (j & 1) {
          splinter(tl, tr, br);
          splinter(tl, br, bl);
        } else {
          splinter(tl, tr, bl);
          splinter(tr, br, bl);
        }
      }
    }
    return marks;
  },

  /** The skill card: nested prisms, each of their three sides facing its own way. */
  prism({ w, h, cx, cy, s }) {
    const marks: Mark[] = [];
    const side = 30 * s;
    const tall = side * 0.866;
    for (let j = Math.floor(-cy / tall) - 1; j <= Math.ceil((h - cy) / tall) + 1; j++) {
      for (let i = -Math.ceil(w / side) - 1; i <= Math.ceil(w / side) + 1; i++) {
        for (const up of [1, -1]) {
          const x = cx + (i + (j & 1 ? 0.5 : 0) + (up > 0 ? 0 : 0.5)) * side;
          const y = cy + (j + 0.5) * tall;
          const my = y + (up * tall) / 6;
          const corners: Point[] = [[x, y - (up * tall) / 2], [x + (up * side) / 2, y + (up * tall) / 2], [x - (up * side) / 2, y + (up * tall) / 2]];
          for (const q of [0.9, 0.62, 0.34]) {
            const inner = corners.map(([px, py]): Point => [x + (px - x) * q, my + (py - my) * q]);
            inner.forEach((p, g) => marks.push({ d: path([p, inner[(g + 1) % 3]]), w: 0.8, g, tone: q > 0.8 ? 0.9 : 0.65 }));
          }
        }
      }
    }
    return marks;
  },
};

/** How strongly each finish is printed: its lines, their dark walls, and its facets. */
const PRINT: Record<PlateName, { line: number; wall: number; face?: number }> = {
  rainbow: { line: 0.25, wall: 0.17 },
  diamond: { line: 0.3, wall: 0.2, face: 0.15 },
  cosmos: { line: 0.4, wall: 0.26, face: 0.4 },
  beam: { line: 0.2, wall: 0.14, face: 0.13 },
  silk: { line: 0.3, wall: 0.22 },
  shards: { line: 0.24, wall: 0.18, face: 0.1 },
  prism: { line: 0.36, wall: 0 },
};

/** How much light comes through: a facet, the bare surface between the lines, and each way of facing. */
const SHINE: Record<PlateName, { face: number; veil: number; ways: [number, number, number] }> = {
  rainbow: { face: 0, veil: 0.2, ways: [1, 0.8, 0.6] },
  diamond: { face: 0.8, veil: 0.12, ways: [1, 0.42, 0.1] },
  cosmos: { face: 1, veil: 0.24, ways: [1, 1, 1] },
  beam: { face: 0.5, veil: 0.16, ways: [1, 0.3, 1] },
  silk: { face: 0, veil: 0.2, ways: [1, 0.75, 0.5] },
  shards: { face: 0.5, veil: 0.14, ways: [1, 0.45, 0.12] },
  prism: { face: 0, veil: 0.24, ways: [1, 0.7, 0.45] },
};

/** No yellow: pink, violet, blue, cyan, mint and back. */
const SPECTRUM = ['#ffb3dc', '#dcc2ff', '#b8ceff', '#a9ecff', '#b4ffe4', '#a9ecff', '#b8ceff', '#dcc2ff', '#ffb3dc'];
/** The same on black, where a pale colour would be a grey. */
const VIVID = ['#ff3d92', '#b356ff', '#478cff', '#14d8ff', '#0aff9d', '#14d8ff', '#478cff', '#b356ff', '#ff3d92'];

type Surface = OffscreenCanvasRenderingContext2D;

function surface(w: number, h: number, dots: number): Surface {
  const canvas = new OffscreenCanvas(Math.round(w * dots), Math.round(h * dots));
  const g = canvas.getContext('2d', { willReadFrequently: true })!;
  g.scale(canvas.width / w, canvas.height / h);
  g.lineJoin = g.lineCap = 'round';
  return g;
}

/** Keeps the pen off the white edge, and out from under a window that hides what is behind it. */
function fence(g: Surface, { w, h, edge, corner, hidden }: Box): void {
  const inside = new Path2D();
  inside.roundRect(edge, edge, w - edge * 2, h - edge * 2, corner - edge);
  if (hidden) inside.rect(...hidden);
  g.clip(inside, 'evenodd');
}

/** The lines step back behind whatever is written on them, as a banknote's do behind its figures. */
function hush(g: Surface, quiet: Quiet[], much: number, [wide, tall, full]: [number, number, number]): void {
  for (const { x, y, a, b, share = 1 } of quiet) {
    const r = a * wide;
    g.save();
    g.globalCompositeOperation = 'destination-out';
    g.translate(x, y);
    g.scale(1, (b * tall) / r);
    const fade = g.createRadialGradient(0, 0, 0, 0, 0, r);
    fade.addColorStop(0, `rgba(0,0,0,${much * share})`);
    fade.addColorStop(full, `rgba(0,0,0,${much * share * 0.94})`);
    fade.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = fade;
    g.fillRect(-r, -r, r * 2, r * 2);
    g.restore();
  }
}

/** How far the lines step back round a name, and how sharply: a rosette opens wide, and the others run on behind it. */
const LACE: [number, number, number] = [1.1, 1.65, 0.45];

/** A groove is never thinner than one dot of the screen: thinner, it is only a tint. */
const penOf = (finish: PlateName, { s }: Box, dots: number) => ({
  wide: (m: Mark) => Math.max(m.w! * s, 1 / dots),
  /** How far a groove's bright wall is from its middle. */
  off: PRINT[finish].wall ? Math.max(0.42 * s, 0.5 / dots) : 0,
});

const plates = new Map<string, Mark[]>();
/** A finish's lines on one card. Its print and its holes are both drawn from them, in two jobs. */
function linesOf(finish: PlateName, box: Box): Mark[] {
  const plate = finish + JSON.stringify(box);
  const marks = plates.get(plate) ?? ART[finish](box, makeRng(20261208));
  plates.set(plate, marks);
  return marks;
}

function drawPrint(finish: PlateName, box: Box, dots: number): OffscreenCanvas {
  const marks = linesOf(finish, box);
  const { w, h, quiet } = box;
  const { line, wall, face = 0.4 } = PRINT[finish];
  const { wide, off } = penOf(finish, box, dots);

  const print = surface(w, h, dots);
  fence(print, box);
  const hue = print.createLinearGradient(0, h * 0.18, w, h * 0.82);
  (finish === 'prism' ? VIVID : SPECTRUM).forEach((colour, i, all) => hue.addColorStop(i / (all.length - 1), colour));
  const printed = marks.filter((m) => !m.lit);
  for (const m of printed) {
    if (m.w) continue;
    if (finish === 'cosmos') {
      print.save();
      print.translate(-off, -off);
      print.globalAlpha = Math.min(1, m.tone * wall);
      print.fill(m.d);
      print.restore();
    }
    print.globalAlpha = Math.min(1, Math.abs(m.tone) * face);
    print.fillStyle = m.tone < 0 ? '#000' : hue;
    print.fill(m.d);
    print.fillStyle = '#000';
  }
  const lines = (ink: string | CanvasGradient, much: number, by: number) => {
    print.save();
    print.translate(by, by);
    print.strokeStyle = ink;
    for (const m of printed) {
      if (!m.w) continue;
      print.globalAlpha = Math.min(1, m.tone * much);
      print.lineWidth = wide(m);
      print.stroke(m.d);
    }
    print.restore();
  };
  if (wall) lines('#000', wall, -off);
  lines(hue, line, off);
  if (finish === 'rainbow') hush(print, quiet, 0.86, LACE);
  else hush(print, quiet, 0.66, [1, 1, 0.7]);
  return print.canvas;
}

function drawHoles(finish: PlateName, box: Box, dots: number): OffscreenCanvas {
  const marks = linesOf(finish, box);
  const { w, h, quiet } = box;
  const { wide, off } = penOf(finish, box, dots);
  const { veil, ways, face: through } = SHINE[finish];
  const lines = surface(w, h, dots);
  lines.save();
  fence(lines, box);
  lines.save();
  lines.translate(off, off);
  for (const m of marks) {
    if (m.w) {
      lines.globalAlpha = Math.min(1, ways[m.g] * (finish === 'cosmos' ? m.tone * 0.8 : 0.5 + 0.5 * Math.abs(m.tone)));
      lines.lineWidth = wide(m) * 1.1;
      lines.stroke(m.d);
    } else {
      lines.globalAlpha = Math.min(1, ways[m.g] * through * (finish === 'cosmos' ? m.tone : 1));
      lines.fill(m.d);
    }
  }
  lines.restore();
  // Filled facets put more light behind a name than lines do, so they step back further.
  if (finish === 'rainbow') hush(lines, quiet, 0.9, LACE);
  else if (finish === 'shards') hush(lines, quiet, 0.97, [1.16, 1.4, 0.72]);
  else hush(lines, quiet, finish === 'diamond' ? 0.94 : 0.9, [1.06, 1.2, 0.7]);
  // The bare surface dims over a wider place and by less, or it would draw a patch round the name.
  const bare = surface(w, h, 1);
  bare.globalAlpha = veil;
  bare.fillRect(0, 0, w, h);
  hush(bare, quiet, 0.55, [1.5, 2.6, 0.1]);
  lines.globalCompositeOperation = 'destination-over';
  lines.drawImage(bare.canvas, 0, 0, w, h);
  lines.restore();

  const holes = surface(w, h, dots);
  holes.fillRect(0, 0, w, h);
  holes.globalCompositeOperation = 'destination-out';
  holes.drawImage(lines.canvas, 0, 0, w, h);
  return holes.canvas;
}

/** The woven grain of a Without card, as a tile of 64 CSS pixels. */
function drawGrain(): OffscreenCanvas {
  const rnd = makeRng(20261208);
  const canvas = new OffscreenCanvas(192, 192);
  const g = canvas.getContext('2d')!;
  const pixels = g.createImageData(192, 192);
  for (let y = 0, p = 0; y < 192; y++) {
    for (let x = 0; x < 192; x++, p += 4) {
      const weave = ((x + y) % 4 === 0 ? 0.55 : 0) - ((x - y + 384) % 4 === 0 ? 0.55 : 0);
      const v = (rnd() - 0.5) * 1.1 + weave * 0.5 + (rnd() < 0.01 ? 0.9 : 0);
      pixels.data.fill(v > 0 ? 255 : 0, p, p + 3);
      pixels.data[p + 3] = Math.min(1, Math.abs(v)) * 30;
    }
  }
  g.putImageData(pixels, 0, 0);
  return canvas;
}

/** The light on a sunray dial: two bright wedges across from each other, and dark between them. */
function drawWedges(): OffscreenCanvas {
  const g = surface(96, 96, 1);
  const round = g.createConicGradient(-TAU / 4, 48, 48);
  const [dark, bright] = ['rgb(0 0 0 / 0.3)', '#fff'];
  // A canvas mixes a colour with the colour of the clear stop beside it, so each side has its own.
  const wedge: [number, string][] = [
    [0, dark], [0.055, '#0000'], [0.055, '#fff0'], [0.122, bright], [0.172, '#fff0'], [0.222, '#0000'], [0.289, dark], [0.5, dark],
  ];
  for (const half of [0, 0.5]) for (const [at, colour] of wedge) round.addColorStop(half + at, colour);
  g.fillStyle = round;
  g.fillRect(0, 0, 96, 96);
  return g.canvas;
}

function draw(job: Job): OffscreenCanvas {
  if (job.part === 'grain') return drawGrain();
  if (job.part === 'wedges') return drawWedges();
  return (job.part === 'print' ? drawPrint : drawHoles)(job.finish, job.box, job.dots);
}

// One picture is sent before the next is begun, or the first print would wait for the last.
let sent = Promise.resolve();
addEventListener('message', ({ data: { key, job } }: MessageEvent<{ key: string; job: Job }>) => {
  const send = (blob?: Blob) => postMessage({ key, blob } satisfies Drawn);
  sent = sent
    .then(() => draw(job).convertToBlob())
    .then(send, (error) => {
      console.error(error);
      send();
    });
});
