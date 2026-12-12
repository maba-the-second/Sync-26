import React, { useEffect, useRef } from 'react';
import { Renderer, Program, Mesh, Triangle, Geometry, RenderTarget, Texture } from 'ogl';

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

const CrystalizedIotVisualComponent: React.FC = () => {
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return undefined;

    const PROPS = {
      preset: 'plasma' as const,
      color: '#14e8f0',
      theme: 'dark' as const,
      size: 0.94,
      crackle: 0.92,
      fill: 0.48,
      interactive: true,
      hoverStrength: 1,
      strands: 6,
      flares: 0.72,
      glow: 1.05,
      sparks: 0.7,
      particleCount: 18000,
      motion: 'fall' as const,
      particleShape: 'square' as const,
      depth: 0.65,
      sway: 0.45,
      twinkle: 0.6,
      haze: 0.75,
      dustSpeed: 1,
      speed: 1,
      intro: true,
      paused: false,
    };

    const BALL_PRESETS = {
      plasma: {
        color: '#14e8f0',
        strands: 6,
        crackle: 0.92,
        flares: 0.72,
        glow: 1.05,
        sparks: 0.7,
        particleCount: 18000,
        fill: 0.48,
        motion: 'fall' as const,
        particleShape: 'square' as const,
        depth: 0.65,
        sway: 0.45,
        twinkle: 0.6,
        haze: 0.75,
        dustSpeed: 1,
      },
    };

    const MOTIONS: Record<string, number> = { rise: 0, fall: 1, drift: 2, orbit: 3 };
    const SHAPES: Record<string, number> = { square: 0, round: 1 };
    const MAX_STRANDS = 8;
    const MAX_ARCS = 4;
    const MAX_PARTICLES = 40000;
    const STATE_WIDTH = 256;
    const PIXEL_BUDGET = 4.5e6;
    const INTRO_SECONDS = 2.0;
    const SETTLE_SECONDS = 7;
    const WHITE = [1, 1, 1];
    const BLACK = [0, 0, 0];

    const smooth = (edge0: number, edge1: number, value: number) => {
      const t = clamp((value - edge0) / (edge1 - edge0), 0, 1);
      return t * t * (3 - 2 * t);
    };
    const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);
    const mixColor = (a: number[], b: number[], t: number) => a.map((v, i) => v + (b[i] - v) * t);
    const wrapAngle = (a: number) => a - Math.PI * 2 * Math.floor((a + Math.PI) / (Math.PI * 2));

    const parseHexOrCssColor = (value: string, fallback: number[]) => {
      try {
        const ctx = document.createElement('canvas').getContext('2d');
        if (!ctx) return fallback;
        ctx.fillStyle = '#000000';
        ctx.fillStyle = value;
        const resolved = ctx.fillStyle;
        if (resolved.startsWith('#')) {
          const n = parseInt(resolved.slice(1), 16);
          return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
        }
        const parts = resolved.match(/[\d.]+/g);
        if (!parts || parts.length < 3) return fallback;
        return [Number(parts[0]) / 255, Number(parts[1]) / 255, Number(parts[2]) / 255];
      } catch {
        return fallback;
      }
    };

    const toLinear = (c: number) => (c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
    const toGamma = (c: number) => (c <= 0.0031308 ? c * 12.92 : 1.055 * Math.pow(c, 1 / 2.4) - 0.055);

    const toOklab = (rgb: number[]) => {
      const [r, g, b] = rgb.map(toLinear);
      const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
      const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
      const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
      return [
        0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
        1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
        0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
      ];
    };

    const fromOklab = ([L, a, b]: number[]) => {
      const l = Math.pow(L + 0.3963377774 * a + 0.2158037573 * b, 3);
      const m = Math.pow(L - 0.1055613458 * a - 0.0638541728 * b, 3);
      const s = Math.pow(L - 0.0894841775 * a - 1.291485548 * b, 3);
      return [
        4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
        -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
        -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
      ].map((v) => clamp(toGamma(clamp(v, 0, 1)), 0, 1));
    };

    const blend = (a: number[], b: number[], t: number) => fromOklab(mixColor(toOklab(a), toOklab(b), t));

    const shift = (rgb: number[], hue: number, lightness: number, chroma: number) => {
      const [L, a, b] = toOklab(rgb);
      const c = Math.hypot(a, b) * chroma;
      const h = Math.atan2(b, a) + (hue * Math.PI) / 180;
      return fromOklab([clamp(L + lightness, 0, 1), c * Math.cos(h), c * Math.sin(h)]);
    };

    const withLightness = (rgb: number[], hue: number, lightness: number, chroma: number) => {
      const [, a, b] = toOklab(rgb);
      const c = Math.max(Math.hypot(a, b) * chroma, 0.02);
      const h = Math.atan2(b, a) + (hue * Math.PI) / 180;
      return fromOklab([clamp(lightness, 0, 1), c * Math.cos(h), c * Math.sin(h)]);
    };

    const buildPalette = (color: number[], light: boolean) => {
      if (light) {
        const ink = withLightness(color, 0, Math.min(toOklab(color)[0], 0.62), 1.15);
        return {
          rim: ink,
          rimHot: ink,
          rimMid: ink,
          rimDeep: withLightness(color, 0, 0.72, 0.8),
          spark: withLightness(color, 0, 0.6, 1.2),
          sparkGlow: withLightness(color, 0, 0.78, 0.8),
          haze: withLightness(color, 0, 0.8, 0.6),
          edge: withLightness(color, 0, 0.72, 0.8),
          tones: [
            withLightness(color, 0, 0.56, 1.1),
            withLightness(color, 16, 0.6, 1.05),
            withLightness(color, -16, 0.5, 1.1),
            withLightness(color, 0, 0.66, 0.9),
            withLightness(color, 0, 0.74, 0.7),
          ],
        };
      }
      return {
        rim: color,
        rimHot: mixColor(color, WHITE, 0.78),
        rimMid: mixColor(color, BLACK, 0.14),
        rimDeep: mixColor(color, BLACK, 0.48),
        spark: mixColor(color, WHITE, 0.55),
        sparkGlow: shift(color, -4, -0.15, 1.05),
        haze: mixColor(color, BLACK, 0.62),
        edge: shift(color, -6, -0.32, 0.95),
        tones: [
          shift(color, 0, -0.04, 1.05),
          shift(color, 12, -0.01, 1.05),
          shift(color, -12, -0.1, 1.08),
          shift(blend(color, WHITE, 0.28), 0, 0.05, 1),
          blend(color, WHITE, 0.76),
        ],
      };
    };

    const seeded = (start: number) => {
      let state = start >>> 0;
      return () => {
        state = (state + 0x6d2b79f5) >>> 0;
        let t = state;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
    };

    const buildStrands = () => {
      const random = seeded(99);
      const bands = [
        [6, 12, 0.6, 1.6],
        [18, 34, 1.5, 3.5],
        [40, 70, 3, 7],
        [80, 130, 6, 12],
      ];
      const data = {
        harmonics: [] as number[],
        rates: [] as number[],
        phases: [] as number[],
        flareHarmonics: [] as number[],
        flareRates: [] as number[],
        flarePhases: [] as number[],
      };
      for (let s = 0; s < MAX_STRANDS; s++) {
        bands.forEach(([low, high, slow, fast]) => {
          data.harmonics.push(Math.round(low + random() * (high - low)));
          data.rates.push((slow + random() * (fast - slow)) * (random() < 0.5 ? -1 : 1));
          data.phases.push(random() * Math.PI * 2);
        });
        for (let j = 0; j < 3; j++) {
          data.flareHarmonics.push(4 + Math.floor(random() * 6));
          data.flareRates.push((0.4 + random() * 0.8) * (random() < 0.5 ? -1 : 1));
          data.flarePhases.push(random() * Math.PI * 2);
        }
        const lead = s === 0;
        data.flareHarmonics.push(lead ? 0.75 : 0.95 + random() * 0.3);
        data.flareRates.push(lead ? 1.15 : 0.8 + random() * 0.2);
        data.flarePhases.push(lead ? 1 : 0.7 + random() * 0.25);
      }
      return data;
    };

    const sdBox = (px: number, py: number, bx: number, by: number) => {
      const dx = Math.abs(px) - bx;
      const dy = Math.abs(py) - by;
      return Math.hypot(Math.max(dx, 0), Math.max(dy, 0)) + Math.min(Math.max(dx, dy), 0);
    };

    const sdLetterI = (x: number, y: number) => sdBox(x + 1.07, y + 0.02, 0.19, 0.94);

    const sdLetterT = (x: number, y: number) => {
      const lx = x - 1.24;
      const dTop = sdBox(lx, y - 0.74, 0.5, 0.18);
      const dStem = sdBox(lx, y + 0.18, 0.18, 0.78);
      return Math.min(dTop, dStem);
    };

    const buildDust = (count: number) => {
      const random = seeded(1337);
      const rows = Math.max(1, Math.ceil(count / STATE_WIDTH));
      const home = new Float32Array(STATE_WIDTH * rows * 4);
      const seed = new Float32Array(STATE_WIDTH * rows * 4);
      let k = 0;
      let guard = 0;
      while (k < count && guard < count * 120) {
        guard++;
        let x: number;
        let y: number;
        let z: number;
        let tone: number;

        const isSideLetter = random() < 0.32;

        if (isSideLetter) {
          const isLeft = random() < 0.42;
          if (isLeft) {
            x = -1.07 + (random() * 2 - 1) * 0.2;
            y = -0.02 + (random() * 2 - 1) * 0.95;
          } else {
            x = 1.24 + (random() * 2 - 1) * 0.51;
            y = -0.02 + (random() * 2 - 1) * 0.95;
          }
          const dIT = Math.min(sdLetterI(x, y), sdLetterT(x, y));
          if (dIT > 0.01) continue;

          const rO = Math.hypot(x, y);
          if (rO < 0.94) continue;

          const edgeBias = smooth(-0.14, 0.0, dIT);
          const bowl = Math.pow(smooth(-0.5, 0.85, -y), 1.1);
          const weight = Math.max(edgeBias * 0.95, bowl * 0.75);
          if (random() > 0.1 + 0.9 * weight) continue;

          if (weight < 0.2) tone = 4;
          else {
            const q = random();
            tone = q < 0.3 ? 0 : q < 0.55 ? 1 : q < 0.82 ? 2 : 3;
          }
          z = -0.35 + (random() * 2 - 1) * 0.18;
        } else {
          if (random() < 0.28) {
            const angle = random() * Math.PI * 2;
            const radius = 0.87 + Math.sqrt(random()) * 0.105;
            x = Math.cos(angle) * radius;
            y = Math.sin(angle) * radius;
            if (random() > smooth(-0.6, 0.3, -y)) continue;
            const q = random();
            tone = q < 0.5 ? 3 : q < 0.8 ? 2 : 1;
          } else {
            x = random() * 2 - 1;
            y = random() * 2 - 1;
            const radius = Math.hypot(x, y);
            if (radius > 0.975) continue;
            const bowl = Math.pow(smooth(-0.22, 0.85, -y), 1.25);
            const band = smooth(0.66, 0.96, radius) * smooth(-0.7, 0.3, -y);
            const weight = Math.max(bowl, band * 0.92);
            if (random() > 0.015 + 0.985 * weight) continue;
            if (weight < 0.12) tone = 4;
            else {
              const q = random();
              tone = q < 0.32 ? 0 : q < 0.52 ? 1 : q < 0.8 ? 2 : 3;
            }
          }
          const chord = Math.sqrt(Math.max(0, 0.95 - x * x - y * y));
          z = (random() * 2 - 1) * chord;
        }

        home[k * 4] = x;
        home[k * 4 + 1] = y;
        home[k * 4 + 2] = z;
        home[k * 4 + 3] = tone;
        seed[k * 4] = tone === 4 ? 1.85 : random() < 0.24 ? 2.2 : 1.35;
        seed[k * 4 + 1] = random();
        seed[k * 4 + 2] = 2.5 + random() * 3.5;
        seed[k * 4 + 3] = 0.16 + random() * 0.26;
        k++;
      }
      return { home, seed, count: k, rows };
    };

    const passVertex = `#version 300 es
in vec2 position;
in vec2 uv;
out vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position, 0.0, 1.0);
}
`;

    const hashChunk = `
uint scramble(uint v) {
  v = v * 747796405u + 2891336453u;
  uint w = ((v >> ((v >> 28u) + 4u)) ^ v) * 277803737u;
  return (w >> 22u) ^ w;
}

float random(uint v) {
  return float(scramble(v)) * (1.0 / 4294967295.0);
}
`;

    const iotSdfChunk = `
float sdBox(vec2 p, vec2 b) {
  vec2 d = abs(p) - b;
  return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0);
}

float sdLetterI(vec2 q) {
  return sdBox(q - vec2(-1.07, -0.02), vec2(0.19, 0.94));
}

float sdLetterT(vec2 q) {
  vec2 lq = q - vec2(1.24, -0.02);
  float dTop = sdBox(lq - vec2(0.0, 0.76), vec2(0.50, 0.18));
  float dStem = sdBox(lq - vec2(0.0, -0.16), vec2(0.18, 0.78));
  return min(dTop, dStem);
}

float sdSideLetters(vec2 q) {
  return min(sdLetterI(q), sdLetterT(q));
}
`;

    const dustChunk = `
uniform float uDustTime;
uniform vec2 uTurn;
uniform float uMotion;
uniform float uFill;

vec3 settle(vec3 p, out float spread) {
  float bend = exp2((0.5 - uFill) * 1.8);
  float h = clamp((p.y + 1.0) * 0.5, 0.0, 1.0);
  float y = 2.0 * pow(h, bend) - 1.0;

  bool isSide = (abs(p.x) > 0.85 && p.z < -0.15);
  if (isSide) {
    spread = clamp(bend * pow(max(h, 1e-3), bend - 1.0), 0.35, 1.0);
    return vec3(p.x, y, p.z);
  }
  float from = sqrt(max(1.0 - p.y * p.y, 1e-4));
  float to = sqrt(max(1.0 - y * y, 0.0));
  spread = clamp(bend * pow(max(h, 1e-3), bend - 1.0) * to / from, 0.25, 1.0);
  return vec3(p.xz * (to / from), y).xzy;
}

vec3 drift(vec4 home, vec4 seed, uint id, out float life, out float spread) {
  vec3 p = settle(home.xyz, spread);
  float t = uDustTime;
  float u = fract(t / seed.z + seed.y);
  life = sin(3.14159265 * u);
  float travel = seed.w * 0.75;
  if (uMotion < 0.5) {
    p.y += travel * (u - 0.5);
  } else if (uMotion < 1.5) {
    p.y -= travel * (u - 0.5);
  } else if (uMotion < 2.5) {
    p += 0.045 * vec3(
      sin(t * 0.37 + seed.y * 17.0) + 0.5 * sin(t * 0.83 + seed.z * 5.0),
      sin(t * 0.29 + seed.z * 11.0) + 0.5 * sin(t * 0.61 + seed.w * 7.0),
      sin(t * 0.33 + seed.w * 23.0)
    );
  } else {
    float loop = t * (0.6 + 0.9 * random(id * 7u + 3u)) * (random(id * 7u + 10u) < 0.5 ? -1.0 : 1.0) + seed.y * 6.2831853;
    p.xy += (0.025 + 0.05 * random(id * 7u + 16u)) * vec2(cos(loop), sin(loop));
  }
  float wobble = 0.002 + 0.006 * random(id * 7u + 1u);
  float w1 = 0.8 + 2.4 * random(id * 7u + 2u);
  float w2 = 0.8 + 2.4 * random(id * 7u + 4u);
  p += wobble * vec3(sin(t * w1 + seed.y * 40.0), cos(t * w2 + seed.z * 30.0), sin(t * (w1 + w2) * 0.5 + seed.w * 20.0));

  bool isSide = (abs(home.x) > 0.85 && home.z < -0.15);
  if (!isSide) {
    float cy = cos(uTurn.x);
    float sy = sin(uTurn.x);
    p.xz = mat2(cy, -sy, sy, cy) * p.xz;
    float cx = cos(uTurn.y);
    float sx = sin(uTurn.y);
    p.yz = mat2(cx, -sx, sx, cx) * p.yz;
  } else {
    p.x += uTurn.x * 0.05;
    p.y -= uTurn.y * 0.05;
  }
  return p;
}
`;

    const fieldFragment = `#version 300 es
precision highp float;

uniform vec2 uCenter;
uniform float uRadius;
uniform float uDpr;
uniform float uLine;
uniform float uTime;
uniform float uFrame;
uniform float uBins;
uniform float uStrands;
uniform float uCrackle;
uniform float uFlares;
uniform float uGlow;
uniform float uHaze;
uniform float uFill;
uniform float uPresence;
uniform float uUnfold;
uniform float uBloom;
uniform float uInside;
uniform float uEncode;
uniform vec3 uRim;
uniform vec3 uRimHot;
uniform vec3 uRimMid;
uniform vec3 uRimDeep;
uniform vec3 uSpark;
uniform vec3 uSparkGlow;
uniform vec3 uHazeColor;
uniform vec3 uEdgeColor;
uniform vec4 uHeat;
uniform vec4 uHarmonics[8];
uniform vec4 uRates[8];
uniform vec4 uPhases[8];
uniform vec4 uFlareHarmonics[8];
uniform vec4 uFlareRates[8];
uniform vec4 uFlarePhases[8];
uniform vec4 uArcs[4];

out vec4 fragColor;
${hashChunk}
${iotSdfChunk}

const float PI = 3.14159265;
const float TAU = 6.28318531;
const vec4 AMPS = vec4(0.35, 0.3, 0.22, 0.13);

float bell(float d, float w) {
  float x = d / w;
  return exp(-x * x);
}

float pool(vec2 q) {
  float t = length(q - vec2(0.0, mix(-1.0, -0.66, uFill))) / mix(0.8, 1.35, uFill);
  return t < 0.6 ? mix(0.5, 0.22, t / 0.6) : mix(0.22, 0.0, clamp((t - 0.6) / 0.4, 0.0, 1.0));
}

void main() {
  vec2 p = gl_FragCoord.xy / uDpr - uCenter;
  float R = uRadius;
  vec2 q = p / R;
  float r = length(p);
  float theta = atan(p.y, p.x);
  float lift = p.y / max(r, 1e-3);
  float topDim = 1.0 - 0.32 * pow(max(lift, 0.0), 1.5);

  vec3 colO = vec3(0.0);
  float hotO = 0.0;
  vec3 colIT = vec3(0.0);
  float hotIT = 0.0;
  uint frame = uint(uFrame);

  float delta = mod(theta - uHeat.x + PI, TAU) - PI;
  float heat = uHeat.z * uHeat.y * exp(-delta * delta / 0.3);
  float crackle = uCrackle + heat * 0.9;
  float amp = R * 0.017 * (0.3 + 1.4 * crackle) * uUnfold;
  float jitterAmp = R * 0.005 * (0.3 + 1.4 * uCrackle) * uUnfold * (1.0 + heat * 0.3);
  float flareAmp = R * 0.068 * (0.4 + 1.2 * crackle) * uFlares * 1.6 * uUnfold;

  float dIT_norm = sdSideLetters(q);
  float dIT = dIT_norm * R;

  if (dIT < 0.0) {
    float localY = clamp(q.y / 0.94, -1.0, 1.0);
    float poolIT = mix(0.45, 0.1, smoothstep(-0.9, 0.6, localY));
    colIT += uHazeColor * poolIT * uHaze * uInside * 0.85;
    float edgeIT = 0.50 * pow(smoothstep(-0.16, 0.0, dIT_norm), 1.4);
    colIT += uEdgeColor * edgeIT * uInside * (0.5 + 0.5 * uHaze);
  }

  float itTopDim = 1.0 - 0.22 * pow(max(clamp(q.y / 0.94, 0.0, 1.0), 0.0), 1.5);
  float haloIT = 1.0 - smoothstep(R * 0.04, R * 0.095, abs(dIT - R * 0.018));
  colIT += uRimDeep * 0.16 * haloIT * itTopDim * uGlow * uBloom;
  colIT += uRim * 0.11 * bell(dIT + R * 0.032, R * 0.028) * uGlow * uBloom;
  colIT += uRim * 0.30 * bell(dIT, max(R * 0.010, uLine)) * uPresence * uUnfold;

  if (abs(dIT) < amp * 2.0 + flareAmp + R * 0.24) {
    float perimTheta = atan(q.y, q.x * 0.65) + (q.x + q.y) * 1.8;
    float step = TAU / uBins;
    float binPos = (perimTheta + PI) / step;
    float bin0 = floor(binPos);
    float binF = binPos - bin0;
    float th0 = bin0 * step - PI;
    float th1 = th0 + step;
    uint b0 = uint(mod(bin0, uBins));
    uint b1 = uint(mod(bin0 + 1.0, uBins));
    float gain = min(1.0, 2.4 / max(uStrands, 1.0));

    float ampIT = amp * 0.74;
    float jitterIT = jitterAmp * 0.75;
    float flareAmpIT = flareAmp * 0.70;

    for (int k = 0; k < 8; k++) {
      if (float(k) >= uStrands) break;
      vec4 m = uHarmonics[k];
      vec4 lead = uRates[k] * uTime + uPhases[k] + float(k) * 1.1;
      float wave0 = dot(AMPS, sin(m * th0 + lead));
      float wave1 = dot(AMPS, sin(m * th1 + lead));
      uint salt = uint(k) * 1301u + frame * 7919u + 313u;
      vec4 shape = uFlareHarmonics[k];
      vec4 look = uFlareRates[k];
      vec4 tone = uFlarePhases[k];
      float a = ampIT * shape.w;
      float off0 = a * wave0 + jitterIT * (random(b0 + salt) - 0.5);
      float off1 = a * wave1 + jitterIT * (random(b1 + salt) - 0.5);
      float dc = dIT - mix(off0, off1, binF);
      float d = abs(dc);
      float swell = 0.8 + 0.4 * (0.5 + 0.5 * sin(3.0 * perimTheta + uTime * 0.7 + tone.x * 1.7));
      float width = uLine * 0.9 * look.w * swell * (1.0 + heat * 0.25);
      float core = exp(-d * d / (width * width));
      float sheath = exp(-d * d / (width * width * 3.0));
      float bright = tone.w * (1.0 + heat * 0.45) * uPresence * 0.94;
      colIT += (uRimHot * core * 0.78 + uRim * sheath * 0.32) * bright;
      hotIT += core * bright;

      vec3 fargs = shape.xyz * perimTheta + look.xyz * uTime + tone.xyz;
      float flare = max(0.0, (sin(fargs.x) + sin(fargs.y) + sin(fargs.z)) / 3.0);
      flare = (flare * flare + heat * 0.35) * flareAmpIT;
      float dw = abs(dIT - mix(off0, off1, binF) - flare);
      float dm = abs(dIT - mix(off0, off1, binF) - flare * 0.6);
      float dn = abs(dIT - mix(off0, off1, binF) - flare * 0.25);
      vec3 glow = uRimDeep * (0.06 * bell(dw, R * 0.075) + 0.14 * bell(dw, R * 0.042));
      glow += uRimMid * 0.24 * bell(dm, R * 0.024) + uRim * 0.32 * bell(dn, R * 0.012);
      colIT += glow * gain * itTopDim * uGlow * uBloom * (1.0 + heat * 1.4);
    }
  }

  if (r < R) {
    float chord = sqrt(max(1.0 - dot(q, q), 0.0));
    float haze = pool(q) * (0.55 + 0.45 * chord);
    colO += uHazeColor * haze * uHaze * uInside;
    float e = length(q - vec2(0.0, 0.2)) / 1.2;
    float edge = 0.5 * pow(smoothstep(0.62, 1.0, e), 1.4);
    colO += uEdgeColor * edge * uInside * (0.5 + 0.5 * uHaze);
  }

  float dr = r - R;
  float halo = 1.0 - smoothstep(R * 0.05, R * 0.105, abs(dr - R * 0.0213));
  colO += uRimDeep * 0.18 * halo * topDim * uGlow * uBloom;
  colO += uRim * 0.12 * bell(dr + R * 0.0383, R * 0.032) * uGlow * uBloom;
  colO += uRim * 0.34 * bell(dr, max(R * 0.0117, uLine)) * uPresence * uUnfold;

  if (abs(dr) < amp * 2.0 + flareAmp + R * 0.3) {
    float step = TAU / uBins;
    float binPos = (theta + PI) / step;
    float bin0 = floor(binPos);
    float binF = binPos - bin0;
    float th0 = bin0 * step - PI;
    float th1 = th0 + step;
    uint b0 = uint(mod(bin0, uBins));
    uint b1 = uint(mod(bin0 + 1.0, uBins));
    float gain = min(1.0, 2.4 / max(uStrands, 1.0));
    for (int k = 0; k < 8; k++) {
      if (float(k) >= uStrands) break;
      vec4 m = uHarmonics[k];
      vec4 lead = uRates[k] * uTime + uPhases[k];
      float wave0 = dot(AMPS, sin(m * th0 + lead));
      float wave1 = dot(AMPS, sin(m * th1 + lead));
      uint salt = uint(k) * 1013u + frame * 7919u;
      vec4 shape = uFlareHarmonics[k];
      vec4 look = uFlareRates[k];
      vec4 tone = uFlarePhases[k];
      float a = amp * shape.w;
      float off0 = a * wave0 + jitterAmp * (random(b0 + salt) - 0.5);
      float off1 = a * wave1 + jitterAmp * (random(b1 + salt) - 0.5);
      float rc = R + mix(off0, off1, binF);
      float grade = (off1 - off0) / (step * max(r, 1.0));
      float d = abs(r - rc) * inversesqrt(1.0 + grade * grade);
      float swell = 0.8 + 0.4 * (0.5 + 0.5 * sin(3.0 * theta + uTime * 0.7 + tone.x * 1.7));
      float width = uLine * look.w * swell * (1.0 + heat * 0.25);
      float core = exp(-d * d / (width * width));
      float sheath = exp(-d * d / (width * width * 3.0));
      float bright = tone.w * (1.0 + heat * 0.45) * uPresence;
      colO += (uRimHot * core * 0.82 + uRim * sheath * 0.34) * bright;
      hotO += core * bright;
      vec3 fargs = shape.xyz * theta + look.xyz * uTime + tone.xyz;
      float flare = max(0.0, (sin(fargs.x) + sin(fargs.y) + sin(fargs.z)) / 3.0);
      flare = (flare * flare + heat * 0.35) * flareAmp;
      float dw = abs(r - rc - flare);
      float dm = abs(r - rc - flare * 0.6);
      float dn = abs(r - rc - flare * 0.25);
      vec3 glow = uRimDeep * (0.07 * bell(dw, R * 0.09) + 0.16 * bell(dw, R * 0.05));
      glow += uRimMid * 0.28 * bell(dm, R * 0.027) + uRim * 0.38 * bell(dn, R * 0.013);
      colO += glow * gain * topDim * uGlow * uBloom * (1.0 + heat * 1.4);
    }
  }

  for (int i = 0; i < 4; i++) {
    vec4 arc = uArcs[i];
    if (arc.w <= 0.002) continue;
    float mid = arc.x + arc.y * 0.5;
    vec2 center = R * 0.93 * vec2(cos(mid), sin(mid));
    if (distance(p, center) > R * (abs(arc.y) * 0.6 + 0.1) + 12.0) continue;
    float ar = R * 0.955;
    vec2 a0 = ar * vec2(cos(arc.x), sin(arc.x));
    vec2 a2 = ar * vec2(cos(arc.x + arc.y), sin(arc.x + arc.y));
    vec2 a1 = R * (0.955 - arc.z) * vec2(cos(mid), sin(mid));
    float dmin = 1e5;
    float along = 0.0;
    vec2 prev = a0;
    for (int s = 1; s <= 10; s++) {
      float u = float(s) / 10.0;
      vec2 b = mix(mix(a0, a1, u), mix(a1, a2, u), u);
      vec2 pa = p - prev;
      vec2 ba = b - prev;
      float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-5), 0.0, 1.0);
      float dist = length(pa - ba * h);
      if (dist < dmin) {
        dmin = dist;
        along = (float(s) - 1.0 + h) / 10.0;
      }
      prev = b;
    }
    float taper = sqrt(max(sin(PI * along), 0.0));
    float arcWidth = uLine * (0.55 + 0.6 * taper);
    float arcCore = exp(-dmin * dmin / (arcWidth * arcWidth));
    float arcGlow = exp(-dmin * dmin / (arcWidth * arcWidth * 12.0));
    colO += (uSpark * 0.95 * arcCore + uSparkGlow * 0.4 * arcGlow) * arc.w * taper;
    hotO += arcCore * arc.w * taper * 0.6;
  }

  float crystalRefraction = 0.14 + 0.22 * smoothstep(0.75, 0.99, r / R);
  float behindMask = smoothstep(R * 0.985, R * 1.015, r);
  float itVisibility = mix(crystalRefraction, 1.0, behindMask);

  vec3 col = colO + colIT * itVisibility;
  float hot = hotO + hotIT * itVisibility;

  fragColor = vec4(col, hot) * uEncode;
}
`;

    const dustVertex = `#version 300 es
precision highp float;

in float aIndex;

uniform sampler2D tHome;
uniform sampler2D tSeed;
uniform sampler2D tOffset;
uniform float uStirred;
uniform vec2 uCenter;
uniform vec2 uViewport;
uniform float uRadius;
uniform float uDpr;
uniform float uDepth;
uniform float uTwinkle;
uniform float uPointScale;
uniform float uReveal;
uniform float uEncode;
uniform float uItBlur;
uniform vec3 uTones[5];
uniform vec3 uRimTone;

out vec3 vColor;
out float vSize;
out vec2 vBlurDir;
out float vBlurAmt;
${hashChunk}
${iotSdfChunk}
${dustChunk}

void main() {
  ivec2 cell = ivec2(int(mod(aIndex, ${STATE_WIDTH}.0)), int(floor(aIndex / ${STATE_WIDTH}.0)));
  uint id = uint(aIndex);
  vec4 home = texelFetch(tHome, cell, 0);
  vec4 seed = texelFetch(tSeed, cell, 0);
  float life;
  float spread;
  vec3 p = drift(home, seed, id, life, spread);
  if (uStirred > 0.5) p += texelFetch(tOffset, cell, 0).xyz;

  bool isSide = (abs(home.x) > 0.85 && home.z < -0.15);
  float inside = 1.0;
  float depthOcclusion = 1.0;

  if (isSide) {
    float dIT = sdSideLetters(p.xy);
    inside = 1.0 - smoothstep(-0.02, 0.025, dIT);
    float behindO = smoothstep(0.95, 1.02, length(p.xy));
    depthOcclusion = mix(0.22, 1.0, behindO);
  } else {
    float len = length(p);
    inside = 1.0 - smoothstep(0.955, 0.985, length(p.xy));
    if (len > 0.975) p *= 0.975 / len;
  }

  float front = p.z * 0.5 + 0.5;
  float depthSize = mix(1.0, 0.7 + 0.6 * front, uDepth);
  float depthLight = mix(1.0, 0.35 + 0.8 * front, uDepth);
  float blink = sin(uDustTime * (2.0 + 6.0 * random(id * 7u + 5u)) + random(id * 7u + 6u) * 6.2831853);
  float twinkle = mix(1.0, smoothstep(-0.9, -0.6, blink), uTwinkle);
  float fade = smoothstep(0.04, 0.12, life);
  float order = (home.y + 1.0) * 0.5 * 0.55 + random(id * 7u + 8u) * 0.25;
  float reveal = smoothstep(order, order + 0.2, uReveal * 1.0);
  float alpha = random(id * 7u + 9u) < 0.5 || home.w > 3.5 ? 1.0 : 0.6;

  float pulse = isSide ? uItBlur : 0.0;
  vec2 radDir = length(p.xy) > 1e-3 ? normalize(p.xy) : vec2(1.0, 0.0);
  vBlurDir = vec2(radDir.x, -radDir.y);
  vBlurAmt = pulse;

  float size = seed.x * uPointScale * (0.35 + 0.95 * life) * depthSize * mix(0.5, 1.0, reveal);
  vec2 screen = uCenter + p.xy * uRadius;
  gl_Position = vec4(screen / uViewport * 2.0 - 1.0, 0.0, 1.0);
  float px = size * uDpr;
  float streakPad = pulse * 18.0 * uDpr;
  gl_PointSize = px + 2.0 + streakPad;
  vSize = px;

  int tone = int(home.w + 0.5);
  float rimLit = isSide
    ? smoothstep(-0.14, 0.0, sdSideLetters(p.xy))
    : smoothstep(0.8, 0.97, length(p.xy));
  vec3 color = uTones[tone] + uRimTone * rimLit * rimLit * 0.12;
  float pulseGain = 1.0 + pulse * 0.45;
  vColor = color * alpha * fade * twinkle * depthLight * reveal * inside * depthOcclusion * sqrt(spread) * pulseGain * uEncode;
}
`;

    const dustFragment = `#version 300 es
precision highp float;

uniform float uShape;
uniform float uDpr;

in vec3 vColor;
in float vSize;
in vec2 vBlurDir;
in float vBlurAmt;

out vec4 fragColor;

void main() {
  float streakPad = vBlurAmt * 18.0 * uDpr;
  vec2 q = (gl_PointCoord - 0.5) * (vSize + 2.0 + streakPad);
  float half_ = max(vSize * 0.5, 0.5);

  if (vBlurAmt > 0.01) {
    float along = dot(q, vBlurDir);
    float perp = length(q - vBlurDir * along);
    float streakHalf = half_ + vBlurAmt * 8.5 * uDpr;
    float coverPerp = clamp(half_ * 1.15 - perp + 0.5, 0.0, 1.0);
    float coverAlong = exp(-(along * along) / max(streakHalf * streakHalf * 0.55, 0.25));
    float cover = coverPerp * coverAlong * mix(1.0, 0.52, vBlurAmt);
    if (cover <= 0.002) discard;
    fragColor = vec4(vColor * cover, 0.0);
    return;
  }

  float cover;
  if (uShape < 0.5) {
    vec2 c = clamp(half_ - abs(q) + 0.5, 0.0, 1.0);
    cover = c.x * c.y;
  } else {
    cover = clamp(half_ - length(q) + 0.5, 0.0, 1.0);
  }
  if (cover <= 0.0) discard;
  fragColor = vec4(vColor * cover, 0.0);
}
`;

    const stirFragment = `#version 300 es
precision highp float;

uniform sampler2D tHome;
uniform sampler2D tSeed;
uniform sampler2D tOffset;
uniform sampler2D tVelocity;
uniform float uDt;
uniform float uReset;
uniform vec4 uBrush;
uniform float uBrushPower;
uniform vec4 uKick;

layout(location = 0) out vec4 outOffset;
layout(location = 1) out vec4 outVelocity;
${hashChunk}
${iotSdfChunk}
${dustChunk}

vec3 swirl(vec3 p) {
  float t = uDustTime * 0.15;
  vec3 a = vec3(1.7, 1.9, 1.5) * p.yzx + vec3(t, 1.2, 2.1);
  vec3 b = vec3(2.3, 2.1, 2.7) * p.zxy + vec3(0.4, t * 1.3, 0.9);
  vec3 ca = cos(a) * vec3(1.7, 1.9, 1.5);
  vec3 cb = cos(b) * vec3(2.3, 2.1, 2.7);
  return vec3(ca.z - cb.x, cb.y - ca.x, ca.y - cb.z);
}

void main() {
  ivec2 cell = ivec2(gl_FragCoord.xy);
  if (uReset > 0.5) {
    outOffset = vec4(0.0);
    outVelocity = vec4(0.0);
    return;
  }
  uint id = uint(cell.y * ${STATE_WIDTH} + cell.x);
  vec4 home = texelFetch(tHome, cell, 0);
  vec4 seed = texelFetch(tSeed, cell, 0);
  vec3 o = texelFetch(tOffset, cell, 0).xyz;
  vec3 v = texelFetch(tVelocity, cell, 0).xyz;
  float life;
  float spread;
  vec3 base = drift(home, seed, id, life, spread);
  vec3 p = base + o;

  float k = mix(0.8, 2.2, random(id * 7u + 11u));
  vec3 acc = -k * o - 1.5 * sqrt(k) * v;

  vec2 gap = p.xy - uBrush.xy;
  float touch = exp(-dot(gap, gap) / 0.07) * uBrushPower;
  acc += (vec3(uBrush.zw, 0.0) - v) * touch * 14.0;
  float pace = length(v);
  if (pace > 1e-4) {
    vec3 heading = v / pace;
    vec3 curl = swirl(p * 1.6);
    acc += (curl - heading * dot(curl, heading)) * min(pace, 2.0) * 1.8;
  }

  if (uKick.z > 0.0) {
    vec3 jolt = vec3(random(id * 7u + 12u), random(id * 7u + 13u), random(id * 7u + 14u)) - 0.5;
    float near = exp(-dot(p.xy - uKick.xy, p.xy - uKick.xy) / 0.4);
    vec3 spinKick = vec3(-p.z, 0.0, p.x) * 0.9;
    vec3 lift = vec3(0.0, 0.5 + 0.8 * random(id * 7u + 15u), 0.0) * (0.3 + 0.7 * smoothstep(0.2, -0.8, p.y));
    v += (jolt * 0.8 + spinKick + lift) * uKick.z * (0.4 + 0.45 * near);
  }

  v += acc * uDt;
  o += v * uDt;
  vec3 q = base + o;

  bool isSide = (abs(home.x) > 0.85 && home.z < -0.15);
  if (!isSide) {
    float len = length(q);
    if (len > 0.97) {
      vec3 n = q / len;
      o -= n * (len - 0.97);
      v -= n * max(dot(v, n), 0.0) * 1.5;
    }
  } else {
    float d = sdSideLetters(q.xy);
    if (d > 0.0) {
      o.xy *= 0.85;
      v.xy *= 0.5;
    }
  }
  outOffset = vec4(o, 1.0);
  outVelocity = vec4(v, 1.0);
}
`;

    const compositeFragment = `#version 300 es
precision highp float;

uniform sampler2D tScene;
uniform float uLight;
uniform float uDecode;
uniform float uTime;
uniform float uItBlur;
uniform vec2 uCenter;
uniform vec2 uViewport;
uniform float uRadius;
uniform float uDpr;
uniform vec3 uRim;
uniform vec3 uRimHot;
uniform vec3 uRimDeep;

in vec2 vUv;
out vec4 fragColor;

vec3 soften(vec3 x) {
  vec3 over = max(x - 0.6, 0.0);
  return min(x, 0.6) + 0.4 * (1.0 - exp(-over / 0.4));
}

float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float noise2(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  float a = hash21(i);
  float b = hash21(i + vec2(1.0, 0.0));
  float c = hash21(i + vec2(0.0, 1.0));
  float d = hash21(i + vec2(1.0, 1.0));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
  for (int i = 0; i < 5; i++) {
    v += a * noise2(p);
    p = rot * p * 2.04 + vec2(1.7, 9.2);
    a *= 0.5;
  }
  return v;
}

float ridgedFbm(vec2 p) {
  float v = 0.0;
  float a = 0.52;
  mat2 rot = mat2(0.8, -0.6, 0.6, 0.8);
  for (int i = 0; i < 5; i++) {
    float n = 1.0 - abs(noise2(p) * 2.0 - 1.0);
    v += a * n * n;
    p = rot * p * 2.12 + vec2(3.1, 5.7);
    a *= 0.5;
  }
  return v;
}

vec4 sampleWithItRadialBlur(vec2 uv, vec2 q, float blurStrength) {
  vec4 base = texture(tScene, uv) * uDecode;
  if (blurStrength <= 0.002) return base;

  float rO = length(q);
  float sideMask = smoothstep(0.82, 1.06, rO) * (1.0 - smoothstep(1.85, 2.35, abs(q.x))) * (1.0 - smoothstep(0.95, 1.35, abs(q.y)));
  float amount = blurStrength * sideMask;
  if (amount <= 0.002) return base;

  vec2 centerUv = uCenter / uViewport;
  vec2 delta = uv - centerUv;
  vec4 accum = base * 0.22;
  float totalWeight = 0.22;

  const int SAMPLES = 12;
  for (int i = 1; i <= SAMPLES; i++) {
    float t = float(i) / float(SAMPLES);
    float scale = 1.0 - t * 0.075 * amount;
    vec2 sampleUv = clamp(centerUv + delta * scale, vec2(0.001), vec2(0.999));
    float w = (1.0 - t * 0.65) * 0.14;
    accum += (texture(tScene, sampleUv) * uDecode) * w;
    totalWeight += w;
  }

  vec4 blurred = accum / totalWeight;
  blurred.rgb += uRimHot * max(blurred.rgb - 0.35, 0.0) * amount * 0.38;
  return mix(base, blurred, clamp(amount * 1.15, 0.0, 1.0));
}

void main() {
  vec2 pixel = gl_FragCoord.xy / uDpr;
  vec2 p = pixel - uCenter;
  float R = uRadius;
  vec2 q = p / R;

  vec4 scene = sampleWithItRadialBlur(vUv, q, uItBlur);
  vec3 light = max(scene.rgb, 0.0);

  float floorY = -0.97;
  if (q.y < floorY + 0.04) {
    float depth = floorY - q.y;
    float belowMask = smoothstep(-0.03, 0.02, depth);

    vec2 rippleUv = vec2(q.x * (1.2 + depth * 0.6), depth * 11.0);
    float n1 = fbm(rippleUv * vec2(2.4, 3.2) + vec2(uTime * 0.12, -uTime * 0.18));
    float n2 = noise2(vec2(q.x * 16.0 + n1 * 3.5, depth * 42.0 - uTime * 0.45));
    float streakWave = sin(depth * 68.0 + n1 * 7.5 + uTime * 0.8);

    float mirrorQy = floorY + depth * 1.18 + (n1 - 0.5) * 0.14 * smoothstep(0.0, 0.4, depth);
    float mirrorQx = q.x + (n1 - 0.5) * 0.11 * (0.3 + depth);
    vec2 mirrorPixel = uCenter + vec2(mirrorQx, mirrorQy) * R;
    vec2 mirrorUv = clamp(mirrorPixel / uViewport, vec2(0.001), vec2(0.999));

    vec3 refl = vec3(0.0);
    vec2 spread = vec2(0.006, 0.014) * (0.4 + depth * 1.4);
    refl += (texture(tScene, mirrorUv) * uDecode).rgb * 0.34;
    refl += (texture(tScene, clamp(mirrorUv + vec2(spread.x, spread.y), 0.001, 0.999)) * uDecode).rgb * 0.18;
    refl += (texture(tScene, clamp(mirrorUv + vec2(-spread.x, spread.y), 0.001, 0.999)) * uDecode).rgb * 0.18;
    refl += (texture(tScene, clamp(mirrorUv + vec2(0.0, spread.y * 2.1), 0.001, 0.999)) * uDecode).rgb * 0.15;
    refl += (texture(tScene, clamp(mirrorUv + vec2(0.0, -spread.y * 1.4), 0.001, 0.999)) * uDecode).rgb * 0.15;

    float puddleSpec = smoothstep(0.28, 0.82, n1 * 0.65 + n2 * 0.35);
    float horizontalBars = 0.65 + 0.45 * smoothstep(-0.3, 0.7, streakWave);
    float floorFade = exp(-max(depth, 0.0) * 1.45) * smoothstep(1.65, 0.15, depth);

    float ambientFloorSheen = smoothstep(0.48, 0.86, n1 * 0.7 + n2 * 0.3) * horizontalBars * floorFade;
    vec3 floorSheenColor = uRimDeep * 0.24 * ambientFloorSheen * smoothstep(2.1, 0.2, abs(q.x));

    float contactI = exp(-pow((q.x + 1.07) / 0.26, 2.0));
    float contactO = exp(-pow(q.x / 0.38, 2.0));
    float contactT = exp(-pow((q.x - 1.24) / 0.28, 2.0));
    float contactGlow = (contactI * 0.85 + contactO * 1.15 + contactT * 0.85) * exp(-abs(depth) * 16.0);

    vec3 wetReflection = refl * (0.42 + 0.88 * puddleSpec) * horizontalBars * floorFade * 0.88;
    wetReflection += floorSheenColor;
    wetReflection += mix(uRim, uRimHot, 0.45) * contactGlow * 0.48;

    light += wetReflection * belowMask;
  }

  float t = uTime * 0.45;
  float topMask = smoothstep(0.15, 1.55, q.y) * (1.0 - smoothstep(1.85, 2.65, q.y));
  float botMask = smoothstep(-0.85, -1.65, q.y) * (1.0 - smoothstep(-2.15, -2.75, q.y));
  float sideSmokeMask = smoothstep(0.95, 1.55, abs(q.x)) * (1.0 - smoothstep(1.55, 2.25, abs(q.x))) * (1.0 - smoothstep(0.85, 1.35, abs(q.y)));
  float smokeRegion = clamp(topMask * 1.1 + botMask * 1.15 + sideSmokeMask * 0.55, 0.0, 1.0);

  if (smokeRegion > 0.005) {
    vec2 smokeCoord = q * vec2(1.45, 1.15);
    float warp1 = fbm(smokeCoord * 1.6 + vec2(t * 0.22, -t * 0.18));
    float warp2 = fbm(smokeCoord * 2.8 + vec2(-t * 0.16 + warp1 * 1.8, t * 0.25));
    float wisp = ridgedFbm(smokeCoord * 2.1 + vec2(warp1 * 1.6, warp2 * 1.6 - t * 0.2));
    float smokeDensity = pow(smoothstep(0.32, 0.88, wisp * 0.65 + warp2 * 0.45), 1.65);

    vec3 smokeCol = mix(uRimDeep * 0.42, uRim * 0.55, smoothstep(0.45, 0.9, wisp));
    light += smokeCol * smokeDensity * smokeRegion * 0.72;
  }

  float peak = max(light.r, max(light.g, light.b));
  if (uLight > 0.5) {
    vec3 hue = light / max(peak, 1e-4);
    float cover = 1.0 - exp(-peak * 2.4);
    vec3 ink = hue * mix(0.92, 0.72, cover);
    float core = clamp(scene.a * 0.7, 0.0, 1.0) * cover;
    vec3 tint = mix(vec3(1.0), hue, 0.22);
    fragColor = vec4(tint * core + ink * cover * (1.0 - core), core + cover * (1.0 - core));
    return;
  }

  light += vec3(max(peak - 1.8, 0.0) * 0.25);
  vec3 shown = soften(light);
  fragColor = vec4(shown, 1.0);
}
`;

    const base = BALL_PRESETS[PROPS.preset];
    const tint = PROPS.color || base.color;
    const light = false;

    const s = {
      light,
      palette: buildPalette(parseHexOrCssColor(tint, [0.08, 0.91, 0.94]), light),
      size: PROPS.size,
      strands: PROPS.strands,
      crackle: PROPS.crackle,
      flares: PROPS.flares,
      glow: PROPS.glow,
      sparks: PROPS.sparks,
      particleCount: PROPS.particleCount,
      fill: PROPS.fill,
      motion: PROPS.motion,
      particleShape: PROPS.particleShape,
      depth: PROPS.depth,
      sway: PROPS.sway,
      twinkle: PROPS.twinkle,
      haze: PROPS.haze,
      dustSpeed: PROPS.dustSpeed,
      speed: PROPS.speed,
      interactive: PROPS.interactive,
      hoverStrength: PROPS.hoverStrength,
      intro: PROPS.intro,
      paused: PROPS.paused,
    };

    const renderer = new Renderer({ alpha: true, premultipliedAlpha: true, antialias: false, depth: false });
    const gl = renderer.gl as any;
    if (!renderer.isWebgl2) {
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return undefined;
    }

    const canvas = gl.canvas as HTMLCanvasElement;
    canvas.style.display = 'block';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.setAttribute('aria-hidden', 'true');
    container.innerHTML = '';
    container.appendChild(canvas);

    const fullFloat = !!gl.getExtension('EXT_color_buffer_float');
    const halfFloat = fullFloat || !!gl.getExtension('EXT_color_buffer_half_float');
    const encode = halfFloat ? 1 : 0.25;
    const geometry = new Triangle(gl);
    const blank = new Texture(gl);
    const strandData = buildStrands();

    const sceneTarget = new RenderTarget(gl, {
      width: 1,
      height: 1,
      depth: false,
      type: halfFloat ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE,
      format: gl.RGBA,
      internalFormat: halfFloat ? gl.RGBA16F : gl.RGBA,
      minFilter: gl.LINEAR,
      magFilter: gl.LINEAR,
    });

    const arcData = new Array<number>(MAX_ARCS * 4).fill(0);
    const fieldUniforms: Record<string, { value: any }> = {
      uCenter: { value: [0, 0] },
      uRadius: { value: 1 },
      uDpr: { value: 1 },
      uLine: { value: 0.6 },
      uTime: { value: 0 },
      uFrame: { value: 0 },
      uBins: { value: 420 },
      uStrands: { value: 6 },
      uCrackle: { value: 0.92 },
      uFlares: { value: 0.72 },
      uGlow: { value: 1.05 },
      uHaze: { value: 0.75 },
      uFill: { value: 0.48 },
      uPresence: { value: 0 },
      uUnfold: { value: 0 },
      uBloom: { value: 0 },
      uInside: { value: 0 },
      uEncode: { value: encode },
      uRim: { value: [1, 1, 1] },
      uRimHot: { value: [1, 1, 1] },
      uRimMid: { value: [1, 1, 1] },
      uRimDeep: { value: [1, 1, 1] },
      uSpark: { value: [1, 1, 1] },
      uSparkGlow: { value: [1, 1, 1] },
      uHazeColor: { value: [0, 0, 0] },
      uEdgeColor: { value: [0, 0, 0] },
      uHeat: { value: [0, 0, 0, 0] },
      uHarmonics: { value: strandData.harmonics },
      uRates: { value: strandData.rates },
      uPhases: { value: strandData.phases },
      uFlareHarmonics: { value: strandData.flareHarmonics },
      uFlareRates: { value: strandData.flareRates },
      uFlarePhases: { value: strandData.flarePhases },
      uArcs: { value: arcData },
    };

    const dustShared: Record<string, { value: any }> = {
      uDustTime: { value: 0 },
      uTurn: { value: [0, 0] },
      uMotion: { value: 0 },
      uFill: fieldUniforms.uFill,
      tHome: { value: blank },
      tSeed: { value: blank },
    };

    const dustUniforms: Record<string, { value: any }> = {
      ...dustShared,
      tOffset: { value: blank },
      uStirred: { value: 0 },
      uCenter: fieldUniforms.uCenter,
      uViewport: { value: [1, 1] },
      uRadius: fieldUniforms.uRadius,
      uDpr: fieldUniforms.uDpr,
      uDepth: { value: 0.65 },
      uTwinkle: { value: 0.6 },
      uPointScale: { value: 1 },
      uReveal: { value: 0 },
      uEncode: { value: encode },
      uItBlur: { value: 0 },
      uTones: { value: new Array(15).fill(1) },
      uRimTone: { value: [1, 1, 1] },
      uShape: { value: 0 },
    };

    const stirUniforms: Record<string, { value: any }> = {
      ...dustShared,
      tOffset: { value: blank },
      tVelocity: { value: blank },
      uDt: { value: 0.016 },
      uReset: { value: 1 },
      uBrush: { value: [0, 0, 0, 0] },
      uBrushPower: { value: 0 },
      uKick: { value: [0, 0, 0, 0] },
    };

    const compositeUniforms: Record<string, { value: any }> = {
      tScene: { value: sceneTarget.texture },
      uLight: { value: 0 },
      uDecode: { value: 1 / encode },
      uTime: { value: 0 },
      uItBlur: { value: 0 },
      uCenter: fieldUniforms.uCenter,
      uViewport: dustUniforms.uViewport,
      uRadius: fieldUniforms.uRadius,
      uDpr: fieldUniforms.uDpr,
      uRim: fieldUniforms.uRim,
      uRimHot: fieldUniforms.uRimHot,
      uRimDeep: fieldUniforms.uRimDeep,
    };

    const additive = (program: Program) => {
      program.setBlendFunc(gl.ONE, gl.ONE);
      return program;
    };

    const fieldMesh = new Mesh(gl, {
      geometry,
      program: additive(
        new Program(gl, {
          vertex: passVertex,
          fragment: fieldFragment,
          uniforms: fieldUniforms,
          transparent: true,
          depthTest: false,
          depthWrite: false,
        })
      ),
    });

    const dustProgram = additive(
      new Program(gl, {
        vertex: dustVertex,
        fragment: dustFragment,
        uniforms: dustUniforms,
        transparent: true,
        depthTest: false,
        depthWrite: false,
      })
    );

    const stirMesh = halfFloat
      ? new Mesh(gl, {
          geometry,
          program: new Program(gl, {
            vertex: passVertex,
            fragment: stirFragment,
            uniforms: stirUniforms,
            depthTest: false,
            depthWrite: false,
          }),
        })
      : null;

    const compositeMesh = new Mesh(gl, {
      geometry,
      program: new Program(gl, {
        vertex: passVertex,
        fragment: compositeFragment,
        uniforms: compositeUniforms,
        depthTest: false,
        depthWrite: false,
      }),
    });

    const disposeTarget = (target: RenderTarget | null) => {
      if (!target) return;
      gl.deleteFramebuffer(target.buffer);
      target.textures.forEach((texture) => gl.deleteTexture(texture.texture));
    };

    const stateTarget = (rows: number) =>
      new RenderTarget(gl, {
        width: STATE_WIDTH,
        height: rows,
        color: 2,
        depth: false,
        type: fullFloat ? gl.FLOAT : gl.HALF_FLOAT,
        format: gl.RGBA,
        internalFormat: fullFloat ? gl.RGBA32F : gl.RGBA16F,
        minFilter: gl.NEAREST,
        magFilter: gl.NEAREST,
      });

    const dataTexture = (data: Float32Array, rows: number) =>
      new Texture(gl, {
        image: data,
        width: STATE_WIDTH,
        height: rows,
        type: gl.FLOAT,
        format: gl.RGBA,
        internalFormat: gl.RGBA32F,
        minFilter: gl.NEAREST,
        magFilter: gl.NEAREST,
        generateMipmaps: false,
        flipY: false,
      });

    let dust: {
      requested: number;
      rows: number;
      home: Texture;
      seed: Texture;
      mesh: Mesh;
      read: RenderTarget | null;
      write: RenderTarget | null;
    } | null = null;

    const disposeDust = () => {
      if (!dust) return;
      dust.mesh.geometry.remove();
      gl.deleteTexture(dust.home.texture);
      gl.deleteTexture(dust.seed.texture);
      disposeTarget(dust.read);
      disposeTarget(dust.write);
      dust = null;
    };

    const resetStir = () => {
      if (!stirMesh || !dust || !dust.read || !dust.write) return;
      stirUniforms.tOffset.value = blank;
      stirUniforms.tVelocity.value = blank;
      stirUniforms.uReset.value = 1;
      renderer.render({ scene: stirMesh, target: dust.read, clear: false });
      renderer.render({ scene: stirMesh, target: dust.write, clear: false });
      stirUniforms.uReset.value = 0;
    };

    const rebuildDust = (requested: number) => {
      const total = clamp(Math.round(requested / 100) * 100, 0, MAX_PARTICLES);
      if (dust && dust.requested === total) return;
      disposeDust();
      if (!total) {
        dust = null;
        return;
      }
      const data = buildDust(total);
      const indices = new Float32Array(data.count);
      for (let i = 0; i < data.count; i++) indices[i] = i;
      const points = new Geometry(gl, { aIndex: { size: 1, data: indices } });
      dust = {
        requested: total,
        rows: data.rows,
        home: dataTexture(data.home, data.rows),
        seed: dataTexture(data.seed, data.rows),
        mesh: new Mesh(gl, { mode: gl.POINTS, geometry: points, program: dustProgram }),
        read: stirMesh ? stateTarget(data.rows) : null,
        write: stirMesh ? stateTarget(data.rows) : null,
      };
      dustShared.tHome.value = dust.home;
      dustShared.tSeed.value = dust.seed;
      resetStir();
      stirring = 0;
    };

    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    const random = seeded(913);

    let width = 1;
    let height = 1;
    let raf = 0;
    let last = performance.now();
    let rimTime = 0;
    let dustTime = 0;
    let swayClock = 0;
    let introClock = 0;
    let visible = true;
    let alive = true;
    let surge = 0;
    let stirring = 0;
    let stirEnergy = 0;
    let kick: { x: number; y: number; strength: number } | null = null;
    let nextArc = 0.3;
    const arcs: { start: number; span: number; curl: number; life: number; duration: number; drift: number; strength: number }[] = [];
    const pointer = { x: 0, y: 0, inside: false, fresh: true };
    const heat = { angle: 0, velocity: 0, power: 0, near: 0 };
    const brush = { x: 0, y: 0, vx: 0, vy: 0 };
    const look = { x: 0, y: 0, vx: 0, vy: 0 };

    let resizePending = false;
    const applyResize = () => {
      width = Math.max(1, container.clientWidth);
      height = Math.max(1, container.clientHeight);
      renderer.dpr = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(PIXEL_BUDGET / (width * height)));
      renderer.setSize(width, height);
      sceneTarget.setSize(gl.canvas.width, gl.canvas.height);
    };

    const resize = () => {
      resizePending = true;
      start();
    };

    const computeRadius = () => {
      const scale = clamp(s.size, 0.1, 1.5);
      const byHeight = (scale * height) / 3.4;
      const byWidth = (scale * width) / 3.12;
      return Math.max(8, Math.min(byHeight, byWidth));
    };

    const spawnArc = (angle: number, strength: number) => {
      if (arcs.length >= MAX_ARCS) return;
      arcs.push({
        start: angle,
        span: (0.05 + random() * 0.07) * (random() < 0.5 ? -1 : 1),
        curl: 0.02 + random() * 0.04,
        life: 0,
        duration: 0.2 + random() * 0.2,
        drift: (random() - 0.5) * 0.3,
        strength,
      });
    };

    const frame = (now: number) => {
      raf = 0;
      if (resizePending) {
        resizePending = false;
        applyResize();
      }
      if (!alive) return;
      const dt = Math.min(0.05, Math.max(1 / 240, (now - last) / 1000));
      last = now;

      const moving = !s.paused && !reducedMotion;
      introClock = s.intro && !reducedMotion ? Math.min(1, introClock + dt / INTRO_SECONDS) : 1;
      const presence = easeOut(smooth(0, 0.42, introClock));
      const unfold = easeOut(smooth(0, 0.32, introClock));
      const charge = Math.sin(Math.PI * smooth(0.22, 0.78, introClock)) * 0.35;
      const radius = computeRadius();

      const centerX = width / 2 - radius * 0.23;
      const centerY = height * 0.48;

      const strength = s.interactive && !reducedMotion ? clamp(s.hoverStrength, 0, 1) : 0;
      const px = pointer.x - centerX;
      const py = centerY - pointer.y;
      const reach = Math.hypot(px, py);
      const target = pointer.inside ? strength : 0;
      if (heat.power < 0.02) {
        heat.angle = Math.atan2(py, px);
        heat.velocity = 0;
      }
      const turn = wrapAngle(Math.atan2(py, px) - heat.angle);
      heat.velocity += (120 * turn - 19 * heat.velocity) * dt;
      heat.angle = wrapAngle(heat.angle + heat.velocity * dt);
      heat.power += (target - heat.power) * (1 - Math.exp(-dt / (target > heat.power ? 0.3 : 0.55)));
      const nearTarget = Math.exp(-Math.pow((reach - radius) / (radius * 0.65), 2));
      heat.near += (nearTarget - heat.near) * (1 - Math.exp(-dt / 0.15));
      surge *= Math.exp(-dt / 0.7);

      const bx = px / radius;
      const by = py / radius;
      if (Math.hypot(bx - brush.x, by - brush.y) > 0.6) pointer.fresh = true;
      if (pointer.fresh) {
        brush.x = bx;
        brush.y = by;
        brush.vx = 0;
        brush.vy = 0;
        pointer.fresh = false;
      }
      const follow = 1 - Math.exp(-dt / 0.05);
      brush.vx += ((bx - brush.x) / dt - brush.vx) * follow;
      brush.vy += ((by - brush.y) / dt - brush.vy) * follow;
      brush.x = bx;
      brush.y = by;
      const brushSpeed = Math.hypot(brush.vx, brush.vy);
      const cap = brushSpeed > 4 ? 4 / brushSpeed : 1;
      const inIot = Math.exp(-Math.max(0, Math.hypot(bx * 0.65, by) - 1.1) * 5);
      const brushPower = pointer.inside ? strength * inIot * presence : 0;
      stirEnergy = stirEnergy * Math.exp(-dt / 1.2) + brushPower * Math.min(brushSpeed, 4) * dt;

      if (moving) {
        const pace = 1 + surge * 0.6 + heat.power * heat.near * 0.3;
        const step = dt * Math.max(0, s.speed) * 2 * pace;
        rimTime += step;
        dustTime += dt * Math.max(0, s.dustSpeed) * (1 + surge * 0.4);
        swayClock += dt * Math.max(0, s.dustSpeed);
        const crackleNow = clamp(s.crackle + surge * 0.5, 0, 1.5);
        if (s.sparks > 0.01 && introClock > 0.55) {
          nextArc -= step * s.sparks * 2 * (0.6 + crackleNow * 0.6);
          if (nextArc <= 0) {
            const local = heat.power * heat.near;
            const angle =
              random() < local * 0.7
                ? heat.angle + (random() - 0.5) * 0.8
                : random() < 0.7
                  ? Math.PI / 2 + (random() - 0.5) * 1.5
                  : random() * Math.PI * 2;
            spawnArc(angle, 0.8 + local * 0.6 + surge * 0.4);
            nextArc = 0.15 + random() * 0.6;
          }
        }
        for (let i = arcs.length - 1; i >= 0; i--) {
          const arc = arcs[i];
          arc.life += step;
          arc.start += arc.drift * step;
          if (arc.life >= arc.duration) arcs.splice(i, 1);
        }
      } else {
        arcs.length = 0;
      }

      for (let i = 0; i < MAX_ARCS; i++) {
        const arc = arcs[i];
        arcData[i * 4] = arc ? arc.start : 0;
        arcData[i * 4 + 1] = arc ? arc.span : 0;
        arcData[i * 4 + 2] = arc ? arc.curl : 0;
        arcData[i * 4 + 3] = arc ? Math.sin((Math.PI * arc.life) / arc.duration) * arc.strength : 0;
      }

      const cycle = (rimTime * 0.48) % 4.2;
      const rawPulse = Math.exp(-Math.pow((cycle - 1.15) / 0.36, 2));
      const itBlur = reducedMotion ? 0 : clamp(rawPulse * 0.92 + surge * 0.65, 0, 1);

      rebuildDust(s.particleCount);
      const palette = s.palette;

      fieldUniforms.uCenter.value = [centerX, centerY];
      fieldUniforms.uRadius.value = radius;
      fieldUniforms.uDpr.value = renderer.dpr;
      fieldUniforms.uLine.value = Math.max(0.6, radius * 0.0038);
      fieldUniforms.uTime.value = rimTime;
      fieldUniforms.uFrame.value = Math.floor(rimTime * 24) % 100000;
      fieldUniforms.uBins.value = clamp(Math.round((Math.PI * 2 * radius) / 2.6), 240, 900);
      fieldUniforms.uStrands.value = Math.round(clamp(s.strands, 1, MAX_STRANDS));
      fieldUniforms.uCrackle.value = clamp(s.crackle, 0, 1) + surge * 0.5 + charge;
      fieldUniforms.uFlares.value = clamp(s.flares, 0, 1);
      fieldUniforms.uGlow.value = clamp(s.glow, 0, 2) * (1 + surge * 0.5 + charge) * (s.light ? 0.35 : 1);
      fieldUniforms.uHaze.value = clamp(s.haze, 0, 2) * (s.light ? 0.6 : 1);
      fieldUniforms.uFill.value = clamp(s.fill, 0, 1);
      fieldUniforms.uPresence.value = presence;
      fieldUniforms.uUnfold.value = unfold;
      fieldUniforms.uBloom.value = presence * presence;
      fieldUniforms.uInside.value = smooth(0.2, 0.95, introClock);
      fieldUniforms.uRim.value = palette.rim;
      fieldUniforms.uRimHot.value = palette.rimHot;
      fieldUniforms.uRimMid.value = palette.rimMid;
      fieldUniforms.uRimDeep.value = palette.rimDeep;
      fieldUniforms.uSpark.value = palette.spark;
      fieldUniforms.uSparkGlow.value = palette.sparkGlow;
      fieldUniforms.uHazeColor.value = palette.haze;
      fieldUniforms.uEdgeColor.value = palette.edge;
      fieldUniforms.uHeat.value = [heat.angle, heat.near, heat.power * presence, 0];

      dustShared.uDustTime.value = dustTime;
      const gaze = pointer.inside ? strength * presence : 0;
      const lookX = clamp(bx, -1.6, 1.6) * gaze;
      const lookY = clamp(by, -1.6, 1.6) * gaze;
      look.vx += (40 * (lookX - look.x) - 11 * look.vx) * dt;
      look.vy += (40 * (lookY - look.y) - 11 * look.vy) * dt;
      look.x += look.vx * dt;
      look.y += look.vy * dt;
      const swing = clamp(s.sway, 0, 1);
      dustShared.uTurn.value = [
        swing * 0.42 * Math.sin(swayClock * 0.23) + look.x * 0.3,
        swing * 0.12 * Math.sin(swayClock * 0.17 + 1.3) - look.y * 0.16,
      ];
      dustShared.uMotion.value = MOTIONS[s.motion] ?? 0;
      dustUniforms.uViewport.value = [width, height];
      dustUniforms.uDepth.value = clamp(s.depth, 0, 1);
      dustUniforms.uTwinkle.value = clamp(s.twinkle, 0, 1);
      dustUniforms.uPointScale.value = Math.max(1, radius / 460);
      dustUniforms.uReveal.value = smooth(0.18, 1, introClock);
      dustUniforms.uItBlur.value = itBlur;
      dustUniforms.uTones.value = palette.tones.flat();
      dustUniforms.uRimTone.value = palette.rim;
      dustUniforms.uShape.value = SHAPES[s.particleShape] ?? 0;

      const layer = dust;
      if (layer && stirMesh && (stirEnergy > 0.002 || kick)) stirring = SETTLE_SECONDS;
      let stirred = false;
      if (layer && layer.read && layer.write && stirMesh && stirring > 0) {
        stirUniforms.uDt.value = Math.min(dt, 1 / 30);
        stirUniforms.uBrush.value = [brush.x, brush.y, brush.vx * cap, brush.vy * cap];
        stirUniforms.uBrushPower.value = brushPower;
        stirUniforms.uKick.value = kick ? [kick.x, kick.y, kick.strength, 0] : [0, 0, 0, 0];
        stirUniforms.tOffset.value = layer.read.textures[0];
        stirUniforms.tVelocity.value = layer.read.textures[1];
        renderer.render({ scene: stirMesh, target: layer.write, clear: false });
        const swap = layer.read;
        layer.read = layer.write;
        layer.write = swap;
        stirring -= dt;
        stirred = stirring > 0;
        if (!stirred) {
          stirring = 0;
          resetStir();
        }
      }
      kick = null;
      dustUniforms.uStirred.value = stirred ? 1 : 0;
      dustUniforms.tOffset.value = layer && layer.read ? layer.read.textures[0] : blank;

      gl.clearColor(0, 0, 0, 0);
      renderer.render({ scene: fieldMesh, target: sceneTarget, clear: true });
      if (dust) renderer.render({ scene: dust.mesh, target: sceneTarget, clear: false });

      compositeUniforms.uLight.value = s.light ? 1 : 0;
      compositeUniforms.uTime.value = rimTime;
      compositeUniforms.uItBlur.value = itBlur;
      renderer.render({ scene: compositeMesh, clear: false });

      const settling =
        Math.abs(target - heat.power) > 0.002 ||
        surge > 0.002 ||
        stirring > 0 ||
        Math.abs(heat.velocity) > 0.01 ||
        Math.hypot(look.vx, look.vy, look.x - lookX, look.y - lookY) > 0.001;
      if (visible && (moving || introClock < 1 || settling)) raf = requestAnimationFrame(frame);
    };

    const start = () => {
      if (raf || !visible || !alive) return;
      last = performance.now();
      raf = requestAnimationFrame(frame);
    };

    const locate = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      return { x, y, inside: x >= 0 && y >= 0 && x <= rect.width && y <= rect.height };
    };

    const onPointerMove = (e: PointerEvent) => {
      const spot = locate(e);
      if (spot.inside && !pointer.inside) pointer.fresh = true;
      pointer.x = spot.x;
      pointer.y = spot.y;
      pointer.inside = spot.inside;
      if (spot.inside) start();
    };

    const onPointerDown = (e: PointerEvent) => {
      const spot = locate(e);
      if (!s.interactive || reducedMotion || !spot.inside) return;
      if (!pointer.inside) pointer.fresh = true;
      pointer.x = spot.x;
      pointer.y = spot.y;
      pointer.inside = true;
      const radius = computeRadius();
      const centerX = width / 2 - radius * 0.23;
      const centerY = height * 0.48;
      const kx = (spot.x - centerX) / radius;
      const ky = (centerY - spot.y) / radius;
      if (Math.hypot(kx * 0.6, ky) > 1.4) return;
      const strength = clamp(s.hoverStrength, 0, 1);
      kick = { x: kx, y: ky, strength: strength * 1.2 };
      surge = Math.max(surge, strength);
      const angle = Math.atan2(ky, kx);
      spawnArc(angle + (random() - 0.5) * 0.5, 1.3);
      spawnArc(angle + Math.PI + (random() - 0.5) * 1.2, 1.1);
      start();
    };

    const onPointerLeave = () => {
      pointer.inside = false;
      start();
    };

    const onPointerOut = (e: PointerEvent) => {
      if (!e.relatedTarget) onPointerLeave();
    };

    const onPointerUp = (e: PointerEvent) => {
      if (e.pointerType === 'touch') onPointerLeave();
    };

    const onVisibility = () => {
      if (!document.hidden) start();
    };

    const onContextLost = (e: Event) => {
      e.preventDefault();
      cancelAnimationFrame(raf);
      raf = 0;
    };

    canvas.addEventListener('webglcontextlost', onContextLost);
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    window.addEventListener('pointerout', onPointerOut, { passive: true });
    window.addEventListener('pointerup', onPointerUp, { passive: true });
    window.addEventListener('blur', onPointerLeave);
    document.addEventListener('visibilitychange', onVisibility);

    let resizeRaf = 0;
    const scheduleResize = () => {
      if (resizeRaf) return;
      resizeRaf = requestAnimationFrame(() => {
        resizeRaf = 0;
        if (alive) resize();
      });
    };
    const resizeObserver = new ResizeObserver(scheduleResize);
    resizeObserver.observe(container);
    const intersectionObserver = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      start();
    });
    intersectionObserver.observe(container);

    resize();

    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      if (resizeRaf) cancelAnimationFrame(resizeRaf);
      canvas.removeEventListener('webglcontextlost', onContextLost);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerout', onPointerOut);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('blur', onPointerLeave);
      document.removeEventListener('visibilitychange', onVisibility);
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
      disposeDust();
      disposeTarget(sceneTarget);
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      if (canvas.parentNode === container) container.removeChild(canvas);
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className="absolute inset-0 w-full h-full overflow-hidden touch-none bg-black"
    />
  );
};

export const CrystalizedIotVisual = React.memo(CrystalizedIotVisualComponent);

export default CrystalizedIotVisual;
