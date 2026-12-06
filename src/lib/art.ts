/**
 * Własne, generowane ilustracje SVG do galerii (bez zdjęć z zewnątrz).
 * Wszystko jest deterministyczne: ten sam seed daje ten sam obraz.
 */
export type ArtKind = 'rozeta' | 'dolina' | 'arkady' | 'promienie';
export type PaletteName = 'zloto' | 'zielen' | 'burgund' | 'blekit';

export const PALETTES: Record<PaletteName, string[]> = {
  zloto: ['#7a4e12', '#b8862b', '#e3b64f', '#f4dc9a', '#fbf1d3'],
  zielen: ['#173d2e', '#2b6a4e', '#5c9b6f', '#a9cfa3', '#eaf3dc'],
  burgund: ['#4a1423', '#7d2438', '#b24a55', '#e1a29b', '#f8e6dc'],
  blekit: ['#142a4a', '#2a4f84', '#5b86bd', '#a7c3e4', '#eaf1fa'],
};

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const n = (x: number) => Math.round(x * 100) / 100;

function rozeta(rand: () => number, p: string[]): string {
  const cx = 200;
  const cy = 150;
  const petals = 8 + Math.floor(rand() * 5);
  let out = `<rect width="400" height="300" fill="${p[0]}"/>`;
  const rings = [128, 104, 80, 56];
  rings.forEach((r, i) => {
    out += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${p[(i + 1) % 4 + 1]}" opacity="${n(0.55 + i * 0.1)}"/>`;
  });
  for (let k = 0; k < petals; k++) {
    const a = (360 / petals) * k;
    out += `<ellipse cx="${cx}" cy="${cy - 78}" rx="${n(13 + rand() * 7)}" ry="${n(34 + rand() * 12)}" fill="${p[(k % 3) + 2]}" stroke="${p[0]}" stroke-width="2" transform="rotate(${n(a)} ${cx} ${cy})"/>`;
  }
  for (let k = 0; k < petals; k++) {
    const a = (360 / petals) * (k + 0.5);
    out += `<circle cx="${cx}" cy="${cy - 118}" r="${n(5 + rand() * 3)}" fill="${p[4]}" transform="rotate(${n(a)} ${cx} ${cy})"/>`;
  }
  out += `<circle cx="${cx}" cy="${cy}" r="22" fill="${p[4]}" stroke="${p[0]}" stroke-width="3"/>`;
  out += `<path d="M200 134v32M184 150h32" stroke="${p[0]}" stroke-width="5" stroke-linecap="round"/>`;
  return out;
}

function dolina(rand: () => number, p: string[], id: string): string {
  let out = `<defs><linearGradient id="${id}-g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${p[3]}"/><stop offset="1" stop-color="${p[4]}"/></linearGradient></defs>`;
  out += `<rect width="400" height="300" fill="url(#${id}-g)"/>`;
  out += `<circle cx="${n(90 + rand() * 220)}" cy="${n(70 + rand() * 30)}" r="${n(26 + rand() * 10)}" fill="${p[4]}" stroke="${p[2]}" stroke-width="3"/>`;
  const layers = 5;
  for (let l = 0; l < layers; l++) {
    const base = 120 + l * 34;
    const amp = 28 - l * 3;
    const f1 = 0.008 + rand() * 0.01;
    const f2 = 0.02 + rand() * 0.02;
    const ph1 = rand() * 6.28;
    const ph2 = rand() * 6.28;
    let d = `M0 300 L0 ${n(base)}`;
    for (let x = 0; x <= 400; x += 10) {
      const y = base + Math.sin(x * f1 * 6.28 + ph1) * amp + Math.sin(x * f2 * 6.28 + ph2) * (amp / 3);
      d += ` L${x} ${n(y)}`;
    }
    d += ' L400 300 Z';
    out += `<path d="${d}" fill="${[p[2], p[2], p[1], p[1], p[0]][l]}" opacity="${n(0.7 + l * 0.07)}"/>`;
  }
  return out;
}

function arkady(rand: () => number, p: string[]): string {
  let out = `<rect width="400" height="300" fill="${p[4]}"/>`;
  const cols = 3;
  const w = 400 / cols;
  for (let c = 0; c < cols; c++) {
    const x0 = c * w;
    for (let k = 0; k < 5; k++) {
      const inset = 10 + k * 14;
      const left = x0 + inset;
      const right = x0 + w - inset;
      const r = (right - left) / 2;
      const top = 60 + k * 14 + rand() * 4;
      out += `<path d="M${n(left)} 300 V${n(top + r)} A${n(r)} ${n(r)} 0 0 1 ${n(right)} ${n(top + r)} V300 Z" fill="${p[(k + c) % 4]}" stroke="${p[0]}" stroke-width="1.5"/>`;
    }
    out += `<circle cx="${n(x0 + w / 2)}" cy="40" r="9" fill="${p[2]}" stroke="${p[0]}" stroke-width="2"/>`;
  }
  return out;
}

function promienie(rand: () => number, p: string[], id: string): string {
  const cx = 200;
  const cy = 300;
  let out = `<defs><radialGradient id="${id}-r" cx="0.5" cy="1" r="1"><stop offset="0" stop-color="${p[4]}"/><stop offset="1" stop-color="${p[1]}"/></radialGradient></defs><rect width="400" height="300" fill="url(#${id}-r)"/>`;
  const rays = 14 + Math.floor(rand() * 6);
  for (let k = 0; k < rays; k++) {
    const a0 = Math.PI + (Math.PI / rays) * k;
    const a1 = Math.PI + (Math.PI / rays) * (k + 0.5);
    const R = 460;
    out += `<path d="M${cx} ${cy} L${n(cx + R * Math.cos(a0))} ${n(cy + R * Math.sin(a0))} L${n(cx + R * Math.cos(a1))} ${n(cy + R * Math.sin(a1))} Z" fill="${p[(k % 2) + 2]}" opacity="0.5"/>`;
  }
  out += `<path d="M200 70v110M160 108h80" stroke="${p[0]}" stroke-width="12" stroke-linecap="round"/>`;
  out += `<circle cx="200" cy="108" r="46" fill="none" stroke="${p[0]}" stroke-width="3" opacity="0.5"/>`;
  return out;
}

export function generateArt(kind: ArtKind, seed: number, palette: PaletteName = 'zloto', idPrefix = 'art'): string {
  const rand = mulberry32(seed);
  const p = PALETTES[palette];
  const id = `${idPrefix}-${kind}-${seed}`;
  switch (kind) {
    case 'rozeta':
      return rozeta(rand, p);
    case 'dolina':
      return dolina(rand, p, id);
    case 'arkady':
      return arkady(rand, p);
    case 'promienie':
      return promienie(rand, p, id);
  }
}
