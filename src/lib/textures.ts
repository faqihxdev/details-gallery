/**
 * Generates deterministic procedural textures (woven neoprene felt + faceted
 * foil masks for diamond, cosmos, and cracked-ice shards) once per session and
 * binds them as CSS custom properties on the elements that draw them. Zero network requests.
 *
 * The properties live in a stylesheet adopted by the document, which outlasts a page change.
 * Setting them restyles those elements alone: the felt is not inherited (see mat.css), and
 * the foil layers are empty. The masks stay unregistered, because Chrome copies the whole
 * image into every element that sets a registered property, each time it is styled.
 */

let generated = false;

/** Every tile is drawn once and read straight back as an image. Drawn in memory, that
 *  read is immediate; drawn on the GPU, it waits for the GPU to hand the pixels back. */
const READ_BACK: CanvasRenderingContext2DSettings = { willReadFrequently: true };

/** What draws the felt, and what draws the foil masks. */
const FELT = '.pm-mat,.pm-card-grain';
const FOIL = '.pm-foil-tex';

/** Gives the properties to every page of this document, for as long as it lives. */
function publish(vars: Map<string, string>): void {
  const css = [...vars].map(([name, value]) => `${name === '--felt-tile' ? FELT : FOIL}{${name}:${value}}`).join('');
  if ('adoptedStyleSheets' in document && 'replaceSync' in CSSStyleSheet.prototype) {
    const sheet = new CSSStyleSheet();
    sheet.replaceSync(css);
    document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
    return;
  }
  // A browser can support non-inherited properties before it supports adopted stylesheets.
  const style = document.createElement('style');
  style.textContent = css;
  const apply = () => document.head.append(style);
  apply();
  document.addEventListener('astro:after-swap', apply);
}

function makeRng(initialSeed: number) {
  let seed = initialSeed;
  return () => (seed = (seed * 16807) % 2147483647) / 2147483647;
}

export function initTextures(): void {
  if (generated || typeof document === 'undefined') return;
  generated = true;

  const vars = new Map<string, string>();
  const rnd = makeRng(20261208);

  // 1. Woven dark neoprene felt tile (192x192)
  const felt = document.createElement('canvas');
  felt.width = felt.height = 192;
  const fg = felt.getContext('2d', READ_BACK);
  if (fg) {
    const img = fg.createImageData(192, 192);
    for (let y = 0, p = 0; y < 192; y++) {
      for (let x = 0; x < 192; x++, p += 4) {
        const weave = ((x + y) % 4 === 0 ? 0.55 : 0) - ((x - y + 384) % 4 === 0 ? 0.55 : 0);
        const v = (rnd() - 0.5) * 1.1 + weave * 0.5 + (rnd() < 0.01 ? 0.9 : 0);
        const c = v > 0 ? 255 : 0;
        img.data[p] = c;
        img.data[p + 1] = c;
        img.data[p + 2] = c;
        img.data[p + 3] = Math.min(1, Math.abs(v)) * 30;
      }
    }
    fg.putImageData(img, 0, 0);
    vars.set('--felt-tile', `url(${felt.toDataURL()})`);
  }

  // 2. Diamond prism triangular facets tile (192x192)
  const diam = document.createElement('canvas');
  diam.width = diam.height = 192;
  const dg = diam.getContext('2d', READ_BACK);
  if (dg) {
    dg.fillStyle = '#000';
    dg.fillRect(0, 0, 192, 192);
    const shade = () => {
      const r = rnd();
      return r < 0.14 ? 200 + rnd() * 55 : r < 0.5 ? 50 + rnd() * 60 : rnd() * 26;
    };
    const tri = (ax: number, ay: number, bx: number, by: number, cx: number, cy: number) => {
      const v = shade() | 0;
      dg.fillStyle = `rgb(${v},${v},${v})`;
      dg.beginPath();
      dg.moveTo(ax, ay);
      dg.lineTo(bx, by);
      dg.lineTo(cx, cy);
      dg.closePath();
      dg.fill();
    };
    for (let y = 0; y < 192; y += 16) {
      for (let x = 0; x < 192; x += 16) {
        if (((x + y) / 16) % 2) {
          tri(x, y, x + 16, y, x, y + 16);
          tri(x + 16, y, x + 16, y + 16, x, y + 16);
        } else {
          tri(x, y, x + 16, y, x + 16, y + 16);
          tri(x, y, x + 16, y + 16, x, y + 16);
        }
      }
    }
    vars.set('--sparkle-diamond', `url(${diam.toDataURL()})`);
  }

  // 3. Cosmos / starlight twinkling dot & 4-point star tile (192x192)
  const cos = document.createElement('canvas');
  cos.width = cos.height = 192;
  const cg = cos.getContext('2d', READ_BACK);
  if (cg) {
    cg.fillStyle = '#000';
    cg.fillRect(0, 0, 192, 192);
    // Fine stardust bokeh circles
    for (let i = 0; i < 110; i++) {
      const x = rnd() * 192;
      const y = rnd() * 192;
      const r = 0.7 + rnd() * 2.4;
      const v = (110 + rnd() * 145) | 0;
      const grad = cg.createRadialGradient(x, y, 0, x, y, r * 1.9);
      grad.addColorStop(0, `rgb(${v},${v},${v})`);
      grad.addColorStop(0.5, `rgba(${v},${v},${v},0.45)`);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      cg.fillStyle = grad;
      cg.beginPath();
      cg.arc(x, y, r * 1.9, 0, Math.PI * 2);
      cg.fill();
    }
    // Crisp 4-point star sparkles
    for (let i = 0; i < 16; i++) {
      const x = 10 + rnd() * 172;
      const y = 10 + rnd() * 172;
      const arm = 4.5 + rnd() * 6.5;
      const v = (205 + rnd() * 50) | 0;
      cg.fillStyle = `rgb(${v},${v},${v})`;
      cg.beginPath();
      cg.moveTo(x, y - arm);
      cg.quadraticCurveTo(x, y, x + arm, y);
      cg.quadraticCurveTo(x, y, x, y + arm);
      cg.quadraticCurveTo(x, y, x - arm, y);
      cg.quadraticCurveTo(x, y, x, y - arm);
      cg.closePath();
      cg.fill();
    }
    vars.set('--sparkle-cosmos', `url(${cos.toDataURL()})`);
  }

  // 4. Cracked-ice crystal shards tile (192x192 jittered Voronoi-like polygon facets)
  const sh = document.createElement('canvas');
  sh.width = sh.height = 192;
  const sg = sh.getContext('2d', READ_BACK);
  if (sg) {
    sg.fillStyle = '#000';
    sg.fillRect(0, 0, 192, 192);
    const cols = 6;
    const step = 192 / cols;
    const pts: { x: number; y: number }[][] = [];
    for (let gy = 0; gy <= cols; gy++) {
      const row: { x: number; y: number }[] = [];
      for (let gx = 0; gx <= cols; gx++) {
        // Wrap seam points cleanly so the 192x192 tile is seamless
        const jx = gx === 0 || gx === cols ? 0 : (rnd() - 0.5) * step * 0.72;
        const jy = gy === 0 || gy === cols ? 0 : (rnd() - 0.5) * step * 0.72;
        row.push({ x: gx * step + jx, y: gy * step + jy });
      }
      pts.push(row);
    }
    const drawShard = (a: { x: number; y: number }, b: { x: number; y: number }, c: { x: number; y: number }) => {
      const r = rnd();
      const v = (r < 0.2 ? 195 + rnd() * 60 : r < 0.55 ? 65 + rnd() * 75 : 12 + rnd() * 34) | 0;
      sg.fillStyle = `rgb(${v},${v},${v})`;
      sg.beginPath();
      sg.moveTo(a.x, a.y);
      sg.lineTo(b.x, b.y);
      sg.lineTo(c.x, c.y);
      sg.closePath();
      sg.fill();
      sg.strokeStyle = 'rgba(255,255,255,0.22)';
      sg.lineWidth = 0.7;
      sg.stroke();
    };
    for (let gy = 0; gy < cols; gy++) {
      for (let gx = 0; gx < cols; gx++) {
        const tl = pts[gy][gx];
        const tr = pts[gy][gx + 1];
        const bl = pts[gy + 1][gx];
        const br = pts[gy + 1][gx + 1];
        if (rnd() > 0.5) {
          drawShard(tl, tr, br);
          drawShard(tl, br, bl);
        } else {
          drawShard(tl, tr, bl);
          drawShard(tr, br, bl);
        }
      }
    }
    vars.set('--sparkle-shards', `url(${sh.toDataURL()})`);
  }

  publish(vars);
}
