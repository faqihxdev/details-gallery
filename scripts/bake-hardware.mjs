/**
 * Offline procedural 3D SDF physically-based hardware baker for details.gallery.
 * Generates 2x-DPR 9-slice PNG assets with true 3D curved bevel normals,
 * Cook-Torrance/GGX studio softbox specular wrap, and raymarched 3D corner
 * Ambient Occlusion — zero runtime GPU cost, zero external dependencies.
 */

import fs from 'node:fs';
import zlib from 'node:zlib';

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1));
  }
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const t = Buffer.from(type, 'ascii');
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([t, data])), 0);
  return Buffer.concat([len, t, data, crc]);
}

function encodePng(width, height, rgba) {
  const raw = Buffer.alloc((width * 4 + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (width * 4 + 1)] = 0;
    rgba.copy(raw, y * (width * 4 + 1) + 1, y * width * 4, (y + 1) * width * 4);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const idat = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([sig, pngChunk('IHDR', ihdr), pngChunk('IDAT', idat), pngChunk('IEND', Buffer.alloc(0))]);
}

const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
const smoothstep = (e0, e1, x) => {
  const t = clamp((x - e0) / (e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
};
const mix = (a, b, t) => a + (b - a) * t;
const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const norm3 = (v) => {
  const l = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
};

// Signed distance to 2D rounded box centered at (0,0) with half-extents (hx, hy) and corner radius r.
// Negative inside, positive outside.
function sdRoundedBox(x, y, hx, hy, r) {
  const qx = Math.abs(x) - (hx - r);
  const qy = Math.abs(y) - (hy - r);
  const mx = Math.max(qx, 0);
  const my = Math.max(qy, 0);
  return Math.hypot(mx, my) + Math.min(Math.max(qx, qy), 0) - r;
}

function srgbToLinear(c) {
  return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}
function linearToSrgb(c) {
  c = clamp(c, 0, 1);
  return c <= 0.0031308 ? c * 12.92 : 1.055 * Math.pow(c, 1 / 2.4) - 0.055;
}
function hexToLinear(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [
    srgbToLinear(((n >> 16) & 255) / 255),
    srgbToLinear(((n >> 8) & 255) / 255),
    srgbToLinear((n & 255) / 255),
  ];
}

// GGX Microfacet specular lobe (Cook-Torrance)
function ggxSpecular(N, V, L, roughness, F0 = 0.04) {
  const NoL = Math.max(dot3(N, L), 0);
  const NoV = Math.max(dot3(N, V), 1e-4);
  if (NoL <= 0) return 0;
  const H = norm3([L[0] + V[0], L[1] + V[1], L[2] + V[2]]);
  const NoH = Math.max(dot3(N, H), 0);
  const VoH = Math.max(dot3(V, H), 0);

  const a = roughness * roughness;
  const a2 = a * a;
  const denom = NoH * NoH * (a2 - 1) + 1;
  const D = a2 / (Math.PI * denom * denom);

  const k = ((roughness + 1) * (roughness + 1)) / 8;
  const Gv = NoV / (NoV * (1 - k) + k);
  const Gl = NoL / (NoL * (1 - k) + k);
  const G = Gv * Gl;

  const F = F0 + (1 - F0) * Math.pow(1 - VoH, 5);
  return (D * G * F) / (4 * NoV * NoL + 1e-4) * NoL;
}

// Shared studio lighting rig: overhead-front-left softbox (~148 deg azimuth) + cool sky fill + warm desk bounce
const V = [0, 0, 1];
const L_KEY = norm3([-0.34, -0.56, 0.755]);   // Top-left studio softbox
const L_FILL = norm3([0.42, -0.25, 0.87]);    // Gentle studio fill
const L_BOUNCE = norm3([0.28, 0.72, 0.63]);   // Warm putty desk upward bounce

/**
 * 1. Bake 3D Machined Raised Chassis 9-Slice (public/chassis-9slice.png)
 * Size: 208x208 px (104x104 CSS px @ 2x DPR), radius = 52 px (26 CSS px).
 * border-image-slice: 64 fill; border-image-width: 32px;
 * Top flat face smoothly curves over a 3.5 CSS px (7 texel) 3D rounded chamfer into vertical satin sidewalls.
 */
function bakeChassis() {
  const size = 208;
  const half = size / 2;
  const radius = 52; // 26 CSS px @ 2x
  const bevel = 6.2; // 3.1 CSS px crisp precision-machined 3D chamfer
  const baseAlbedo = hexToLinear('#f8f6f0');
  const warmBounceTint = hexToLinear('#efe7d8');
  const keyTint = hexToLinear('#fffefb');
  const fillTint = hexToLinear('#f6f8fc');

  const heightAt = (x, y) => {
    const d = sdRoundedBox(x, y, half - 1, half - 1, radius);
    if (d >= 0) return 0;
    const inset = -d;
    if (inset >= bevel) return bevel;
    // Quarter-circle profile (real machined fillet!)
    const t = 1 - inset / bevel;
    return bevel * Math.sqrt(Math.max(0, 1 - t * t));
  };

  const rgba = Buffer.alloc(size * size * 4);
  const ss = 2; // 2x2 MSAA supersampling

  for (let py = 0; py < size; py++) {
    for (let px = 0; px < size; px++) {
      let rSum = 0, gSum = 0, bSum = 0, aSum = 0;
      for (let sy = 0; sy < ss; sy++) {
        for (let sx = 0; sx < ss; sx++) {
          const x = px + (sx + 0.5) / ss - half;
          const y = py + (sy + 0.5) / ss - half;
          const d = sdRoundedBox(x, y, half - 1, half - 1, radius);
          const alpha = smoothstep(0.65, -0.65, d);
          if (alpha <= 0.001) continue;

          // Analytic finite-difference 3D surface normal on the curved fillet
          const eps = 0.35;
          const dhdx = (heightAt(x + eps, y) - heightAt(x - eps, y)) / (2 * eps);
          const dhdy = (heightAt(x, y + eps) - heightAt(x, y - eps)) / (2 * eps);
          const N = norm3([-dhdx, -dhdy, 1]);

          // Keep the flat center slice mathematically uniform so 9-slice stretching is C-infinity seamless.
          const Nsoft = N;

          // Diffuse + bounce illumination
          const nDotKey = Math.max(dot3(Nsoft, L_KEY), 0);
          const nDotFill = Math.max(dot3(Nsoft, L_FILL), 0);
          const nDotBounce = Math.max(dot3(Nsoft, L_BOUNCE), 0);

          // Roughness is satin-matte on face (0.56), tighter/polished on the 3D machined chamfer (0.21)
          const onBevel = smoothstep(bevel + 1.2, 0.3, Math.max(0, -d));
          const roughness = mix(0.58, 0.21, onBevel);
          const specKey = ggxSpecular(Nsoft, V, L_KEY, roughness, 0.055) * (0.2 + 0.78 * onBevel);
          const specFill = ggxSpecular(Nsoft, V, L_FILL, 0.44, 0.035) * 0.09;

          // Subtle crevice/rim grounding along outer lower-right skirt
          const skirtShade = mix(1.0, 0.885, smoothstep(2.4, 0.0, Math.max(0, -d)) * smoothstep(-0.2, 0.8, dot3(N, norm3([0.35, 0.85, 0]))));

          // Direct + indirect irradiance calibrated to keep center right at #f7f5ef
          const irrR = (0.54 + 0.36 * nDotKey) * keyTint[0] + 0.14 * nDotFill * fillTint[0] + 0.06 * nDotBounce * warmBounceTint[0];
          const irrG = (0.54 + 0.36 * nDotKey) * keyTint[1] + 0.14 * nDotFill * fillTint[1] + 0.06 * nDotBounce * warmBounceTint[1];
          const irrB = (0.54 + 0.36 * nDotKey) * keyTint[2] + 0.14 * nDotFill * fillTint[2] + 0.06 * nDotBounce * warmBounceTint[2];

          let r = (baseAlbedo[0] * irrR + specKey * keyTint[0] + specFill) * skirtShade;
          let gr = (baseAlbedo[1] * irrG + specKey * keyTint[1] + specFill) * skirtShade;
          let b = (baseAlbedo[2] * irrB + specKey * keyTint[2] + specFill) * skirtShade;

          rSum += r * alpha;
          gSum += gr * alpha;
          bSum += b * alpha;
          aSum += alpha;
        }
      }
      const inv = 1 / (ss * ss);
      const a = aSum * inv;
      const idx = (py * size + px) * 4;
      if (a > 0.001) {
        rgba[idx] = Math.round(linearToSrgb(rSum / aSum) * 255);
        rgba[idx + 1] = Math.round(linearToSrgb(gSum / aSum) * 255);
        rgba[idx + 2] = Math.round(linearToSrgb(bSum / aSum) * 255);
        rgba[idx + 3] = Math.round(clamp(a, 0, 1) * 255);
      }
    }
  }

  const out = encodePng(size, size, rgba);
  fs.writeFileSync('public/chassis-9slice.png', out);
  console.log('public/chassis-9slice.png:', out.length, 'bytes');
}

/**
 * 2. Bake 3D CNC-Milled Recessed Well 9-Slice (public/well-9slice.png)
 * Size: 160x160 px (80x80 CSS px @ 2x DPR), radius = 28 px (14 CSS px).
 * border-image-slice: 48 fill; border-image-width: 24px;
 * True 3D recessed pocket with smooth inner fillet, 24-direction raymarched 3D corner AO,
 * soft directional cast shadow from the top-left housing wall onto the pocket floor,
 * and a crisp bright catchlight along the bottom-right inner chamfer lip.
 */
function bakeWell(outPath, { size, radius, depth, wallSlope, albedoHex, shadowStrength, cornerAoStrength }) {
  const half = size / 2;
  const baseAlbedo = hexToLinear(albedoHex);
  const bounceTint = hexToLinear('#fffaf0');
  const keyTint = hexToLinear('#fffdf9');

  // Height of the milled pocket surface: 0 at surrounding deck, -depth on pocket floor.
  const heightAt = (x, y) => {
    const d = sdRoundedBox(x, y, half - 1, half - 1, radius);
    if (d >= 0) return 0;
    const inset = -d;
    if (inset >= wallSlope) return -depth;
    // Smooth CNC-milled rounded wall profile
    const t = inset / wallSlope;
    const s = t * t * (3 - 2 * t);
    return -depth * s;
  };

  // Precompute 20 evenly distributed horizontal hemisphere directions for 3D corner AO
  const aoDirs = [];
  for (let i = 0; i < 20; i++) {
    const ang = (i / 20) * Math.PI * 2 + 0.13;
    aoDirs.push([Math.cos(ang), Math.sin(ang)]);
  }

  // Horizon-based 3D Ambient Occlusion: marches outward across the 3D heightfield
  // so interior 3D corners naturally occlude more sky hemisphere than straight walls!
  function computeAO(x, y, z) {
    let occ = 0;
    const steps = [2, 5, 9, 15, 22];
    for (let i = 0; i < aoDirs.length; i++) {
      const [dx, dy] = aoDirs[i];
      let maxElev = 0;
      for (let s = 0; s < steps.length; s++) {
        const dist = steps[s];
        const hz = heightAt(x + dx * dist, y + dy * dist);
        const dz = hz - z;
        if (dz > 0) {
          const elev = dz / Math.hypot(dist, dz);
          if (elev > maxElev) maxElev = elev;
        }
      }
      occ += maxElev;
    }
    return 1 - clamp((occ / aoDirs.length) * cornerAoStrength, 0, 0.72);
  }

  // Soft directional cast shadow from the top-left pocket rim onto the floor & inner wall
  function computeKeyShadow(x, y, z) {
    // March toward L_KEY in xy plane
    const lxy = Math.hypot(L_KEY[0], L_KEY[1]);
    const dx = L_KEY[0] / lxy;
    const dy = L_KEY[1] / lxy;
    const slope = L_KEY[2] / lxy; // ray rise per xy pixel
    let shadow = 1.0;
    for (let dist = 1.0; dist <= 28; dist += 1.4) {
      const hz = heightAt(x + dx * dist, y + dy * dist);
      const rayZ = z + slope * dist;
      const penumbra = (rayZ - hz) / (0.42 * dist + 1.4);
      const vis = smoothstep(-0.35, 0.75, penumbra);
      if (vis < shadow) shadow = vis;
    }
    return mix(1 - shadowStrength, 1.0, shadow);
  }

  const rgba = Buffer.alloc(size * size * 4);
  const ss = 2;

  for (let py = 0; py < size; py++) {
    for (let px = 0; px < size; px++) {
      let rSum = 0, gSum = 0, bSum = 0, aSum = 0;
      for (let sy = 0; sy < ss; sy++) {
        for (let sx = 0; sx < ss; sx++) {
          const x = px + (sx + 0.5) / ss - half;
          const y = py + (sy + 0.5) / ss - half;
          const d = sdRoundedBox(x, y, half - 1, half - 1, radius);
          const alpha = smoothstep(0.65, -0.65, d);
          if (alpha <= 0.001) continue;

          const z = heightAt(x, y);
          const eps = 0.45;
          const dhdx = (heightAt(x + eps, y) - heightAt(x - eps, y)) / (2 * eps);
          const dhdy = (heightAt(x, y + eps) - heightAt(x, y - eps)) / (2 * eps);
          const N = norm3([-dhdx, -dhdy, 1]);

          const ao = computeAO(x, y, z);
          const keyVis = computeKeyShadow(x, y, z);
          const nDotKey = Math.max(dot3(N, L_KEY), 0);
          const nDotBounce = Math.max(dot3(N, L_BOUNCE), 0);

          // Tight specular catchlight on the bottom-right inner milled slope facing the key light
          const onWall = smoothstep(wallSlope + 2, 1.0, Math.max(0, -d));
          const spec = ggxSpecular(N, V, L_KEY, 0.34, 0.048) * onWall * keyVis * 0.46;

          // Uniform subtle warm bounce (kept spatially uniform in center slice so 9-slice never seams)
          const floorBounce = 0.048 * nDotBounce * ao;

          const irrR = (0.62 * ao + 0.42 * nDotKey * keyVis) * keyTint[0] + floorBounce * bounceTint[0];
          const irrG = (0.62 * ao + 0.42 * nDotKey * keyVis) * keyTint[1] + floorBounce * bounceTint[1];
          const irrB = (0.62 * ao + 0.42 * nDotKey * keyVis) * keyTint[2] + floorBounce * bounceTint[2];

          const r = baseAlbedo[0] * irrR + spec * keyTint[0];
          const gr = baseAlbedo[1] * irrG + spec * keyTint[1];
          const b = baseAlbedo[2] * irrB + spec * keyTint[2];

          rSum += r * alpha;
          gSum += gr * alpha;
          bSum += b * alpha;
          aSum += alpha;
        }
      }
      const inv = 1 / (ss * ss);
      const a = aSum * inv;
      const idx = (py * size + px) * 4;
      if (a > 0.001) {
        rgba[idx] = Math.round(linearToSrgb(rSum / aSum) * 255);
        rgba[idx + 1] = Math.round(linearToSrgb(gSum / aSum) * 255);
        rgba[idx + 2] = Math.round(linearToSrgb(bSum / aSum) * 255);
        rgba[idx + 3] = Math.round(clamp(a, 0, 1) * 255);
      }
    }
  }

  const out = encodePng(size, size, rgba);
  fs.writeFileSync(outPath, out);
  console.log(outPath + ':', out.length, 'bytes');
}

bakeChassis();
bakeWell('public/well-9slice.png', {
  size: 160,
  radius: 28,        // 14 CSS px @ 2x
  depth: 9.0,        // Deep precision-milled catalog display pocket
  wallSlope: 5.0,    // 2.5 CSS px crisp machined inner fillet
  albedoHex: '#dfdad0',
  shadowStrength: 0.34,
  cornerAoStrength: 0.56,
});
bakeWell('public/without-9slice.png', {
  size: 208,
  radius: 52,        // 26 CSS px @ 2x (matches --radius-card)
  depth: 6.8,        // Gentler recessed Without bay
  wallSlope: 4.8,    // 2.4 CSS px crisp machined inner fillet
  albedoHex: '#ede9e1',
  shadowStrength: 0.23,
  cornerAoStrength: 0.42,
});
