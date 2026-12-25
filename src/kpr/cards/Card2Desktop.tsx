import { useEffect, useRef } from 'react';
import { getSmartGyroController } from '../mobile/smartgyromobile.tsx';
import './cardStyles.css';

const LAYER_4_URL = './images/remote/4 3PC.webp';
const LAYER_3_URL = './images/remote/3 3PC.webp';
const LAYER_2_URL = './images/remote/2 3PC.webp';
const LAYER_1_URL = './images/remote/1 3PC.webp';

const clamp = (v: number, lo: number, hi: number) => (v < lo ? lo : v > hi ? hi : v);
const rateFromFrameLerp = (c: number) => -60 * Math.log(1 - c);
const damp = (rate: number, dt: number) => 1 - Math.exp(-rate * dt);

const RATE = {
  parallax: rateFromFrameLerp(0.085),
  idle: rateFromFrameLerp(0.06),
  alpha: rateFromFrameLerp(0.2),
  boost: rateFromFrameLerp(0.1),
  erase: 1 / 0.009,
};

const DISPLACEMENT = { backgroundUnified: 1.5, smoke: 2.8, foreground: 5.4 };

interface FBO {
  texture: WebGLTexture;
  fbo: WebGLFramebuffer;
  width: number;
  height: number;
  texelSizeX: number;
  texelSizeY: number;
  attach: (id: number) => number;
}

interface DoubleFBO {
  width: number;
  height: number;
  texelSizeX: number;
  texelSizeY: number;
  read: FBO;
  write: FBO;
  swap: () => void;
  destroy: () => void;
}

interface FluidController {
  frame: (dt: number) => void;
  adapt: (ts: number, dt: number) => void;
  onResize: () => void;
  destroy: () => void;
}

function createFluid(canvas: HTMLCanvasElement): FluidController | null {
  const isLightGpu =
    document.documentElement.classList.contains('low-end-device') ||
    (typeof navigator !== 'undefined' && (navigator.hardwareConcurrency || 4) <= 6);

  const config = {
    SIM_RESOLUTION: isLightGpu ? 128 : 192,
    DYE_RESOLUTION: isLightGpu ? 512 : 768,
    DENSITY_DISSIPATION: 0.9985,
    VELOCITY_DISSIPATION: 0.996,
    PRESSURE: 0.85,
    PRESSURE_ITERATIONS: isLightGpu ? 16 : 22,
    CURL: 44,
    SPLAT_RADIUS: 0.34,
    EMITTER_INTENSITY: 0.92,
  };

  const palette = {
    bgDark: [0.0, 0.0, 0.0],
    bgMid: [0.055, 0.095, 0.098],
    smokeLow: [0.105, 0.175, 0.178],
    smokeMid: [0.157, 0.255, 0.259],
    smokeHigh: [0.129, 0.314, 0.298],
  };

  const MAX_DPR = isLightGpu ? 1 : Math.min(window.devicePixelRatio || 1, 1.35);
  const MIN_DPR = 0.55;
  let renderDpr = isLightGpu ? 0.85 : Math.min(MAX_DPR, 1.15);

  const params: WebGLContextAttributes = {
    alpha: true,
    premultipliedAlpha: false,
    depth: false,
    stencil: false,
    antialias: false,
    preserveDrawingBuffer: false,
    powerPreference: 'high-performance',
  };

  const gl2 = canvas.getContext('webgl2', params);
  const isWebGL2 = !!gl2;
  const gl: WebGLRenderingContext | WebGL2RenderingContext | null =
    gl2 ||
    canvas.getContext('webgl', params) ||
    (canvas.getContext('experimental-webgl', params) as WebGLRenderingContext | null);

  if (!gl) return null;

  let halfFloatExt: OES_texture_half_float | null = null;
  let supportLinearFiltering = false;
  if (isWebGL2) {
    gl.getExtension('EXT_color_buffer_float');
    gl.getExtension('EXT_color_buffer_half_float');
    supportLinearFiltering = !!gl.getExtension('OES_texture_float_linear');
  } else {
    halfFloatExt = gl.getExtension('OES_texture_half_float');
    supportLinearFiltering = !!gl.getExtension('OES_texture_half_float_linear');
  }

  gl.clearColor(0.0, 0.0, 0.0, 0.0);

  const supportRenderTextureFormat = (internalFormat: number, format: number, type: number) => {
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, internalFormat, 4, 4, 0, format, type, null);

    const fbo = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);

    const status = gl.checkFramebufferStatus(gl.FRAMEBUFFER);
    gl.deleteFramebuffer(fbo);
    gl.deleteTexture(texture);
    return status === gl.FRAMEBUFFER_COMPLETE;
  };

  const getSupportedFormat = (
    internalFormat: number,
    format: number,
    type: number
  ): { internalFormat: number; format: number } | null => {
    if (!supportRenderTextureFormat(internalFormat, format, type)) {
      if (isWebGL2) {
        const w2 = gl as WebGL2RenderingContext;
        if (internalFormat === w2.R16F) return getSupportedFormat(w2.RG16F, w2.RG, type);
        if (internalFormat === w2.RG16F) return getSupportedFormat(w2.RGBA16F, w2.RGBA, type);
      }
      return null;
    }
    return { internalFormat, format };
  };

  const halfFloatTexType = isWebGL2
    ? (gl as WebGL2RenderingContext).HALF_FLOAT
    : halfFloatExt
      ? halfFloatExt.HALF_FLOAT_OES
      : gl.UNSIGNED_BYTE;

  let formatRGBA: { internalFormat: number; format: number } | null;
  let formatRG: { internalFormat: number; format: number } | null;
  let formatR: { internalFormat: number; format: number } | null;

  if (isWebGL2) {
    const w2 = gl as WebGL2RenderingContext;
    formatRGBA = getSupportedFormat(w2.RGBA16F, w2.RGBA, halfFloatTexType);
    formatRG = getSupportedFormat(w2.RG16F, w2.RG, halfFloatTexType);
    formatR = getSupportedFormat(w2.R16F, w2.RED, halfFloatTexType);
  } else {
    formatRGBA = getSupportedFormat(gl.RGBA, gl.RGBA, halfFloatTexType);
    formatRG = getSupportedFormat(gl.RGBA, gl.RGBA, halfFloatTexType);
    formatR = getSupportedFormat(gl.RGBA, gl.RGBA, halfFloatTexType);
  }

  if (!formatRGBA || !formatRG || !formatR) return null;

  let contextLost = false;
  const onContextLost = (e: Event) => {
    e.preventDefault();
    contextLost = true;
  };
  canvas.addEventListener('webglcontextlost', onContextLost);

  const createdShaders: WebGLShader[] = [];
  const createdPrograms: WebGLProgram[] = [];

  function compileShader(type: number, source: string): WebGLShader | null {
    const shader = gl!.createShader(type);
    if (!shader) return null;
    gl!.shaderSource(shader, source);
    gl!.compileShader(shader);
    if (!gl!.getShaderParameter(shader, gl!.COMPILE_STATUS)) {
      gl!.deleteShader(shader);
      return null;
    }
    createdShaders.push(shader);
    return shader;
  }

  let activeProgram: Program | null = null;
  class Program {
    uniforms: Record<string, WebGLUniformLocation | null> = {};
    program: WebGLProgram | null = null;

    constructor(vertexShader: WebGLShader | null, fragmentShader: WebGLShader | null) {
      if (!vertexShader || !fragmentShader) return;
      const prog = gl!.createProgram();
      if (!prog) return;
      this.program = prog;
      createdPrograms.push(prog);
      gl!.attachShader(prog, vertexShader);
      gl!.attachShader(prog, fragmentShader);
      gl!.bindAttribLocation(prog, 0, 'aPosition');
      gl!.linkProgram(prog);

      const uniformCount = gl!.getProgramParameter(prog, gl!.ACTIVE_UNIFORMS);
      for (let i = 0; i < uniformCount; i++) {
        const info = gl!.getActiveUniform(prog, i);
        if (info) {
          this.uniforms[info.name] = gl!.getUniformLocation(prog, info.name);
        }
      }
    }

    bind() {
      if (activeProgram !== this && this.program) {
        gl!.useProgram(this.program);
        activeProgram = this;
      }
    }
  }

  const quadBuffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, quadBuffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, -1, 1, 1, 1, 1, -1]), gl.STATIC_DRAW);
  const indexBuffer = gl.createBuffer();
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indexBuffer);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array([0, 1, 2, 0, 2, 3]), gl.STATIC_DRAW);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.enableVertexAttribArray(0);
  gl.disable(gl.BLEND);

  let currentTarget: FBO | null | undefined;
  function blit(target: FBO | null) {
    if (target !== currentTarget) {
      if (target == null) {
        gl!.viewport(0, 0, gl!.drawingBufferWidth, gl!.drawingBufferHeight);
        gl!.bindFramebuffer(gl!.FRAMEBUFFER, null);
      } else {
        gl!.viewport(0, 0, target.width, target.height);
        gl!.bindFramebuffer(gl!.FRAMEBUFFER, target.fbo);
      }
      currentTarget = target;
    }
    gl!.drawElements(gl!.TRIANGLES, 6, gl!.UNSIGNED_SHORT, 0);
  }

  const baseVertexShader = compileShader(
    gl.VERTEX_SHADER,
    `
      precision highp float;
      attribute vec2 aPosition;
      varying vec2 vUv;
      varying vec2 vL;
      varying vec2 vR;
      varying vec2 vT;
      varying vec2 vB;
      uniform vec2 texelSize;
      void main () {
        vUv = aPosition * 0.5 + 0.5;
        vL = vUv - vec2(texelSize.x, 0.0);
        vR = vUv + vec2(texelSize.x, 0.0);
        vT = vUv + vec2(0.0, texelSize.y);
        vB = vUv - vec2(0.0, texelSize.y);
        gl_Position = vec4(aPosition, 0.0, 1.0);
      }
    `
  );

  const clearShader = compileShader(
    gl.FRAGMENT_SHADER,
    `
      precision mediump float;
      precision mediump sampler2D;
      varying highp vec2 vUv;
      uniform sampler2D uTexture;
      uniform float value;
      void main () {
        gl_FragColor = value * texture2D(uTexture, vUv);
      }
    `
  );

  const splatShader = compileShader(
    gl.FRAGMENT_SHADER,
    `
      precision highp float;
      precision highp sampler2D;
      varying vec2 vUv;
      uniform sampler2D uTarget;
      uniform float aspectRatio;
      uniform vec3 color;
      uniform vec2 point;
      uniform float radius;
      void main () {
        vec2 p = vUv - point.xy;
        p.x *= aspectRatio;
        vec3 splat = exp(-dot(p, p) / radius) * color;
        vec3 base = texture2D(uTarget, vUv).xyz;
        gl_FragColor = vec4(base + splat, 1.0);
      }
    `
  );

  const advectionShader = compileShader(
    gl.FRAGMENT_SHADER,
    `
      precision highp float;
      precision highp sampler2D;
      varying vec2 vUv;
      uniform sampler2D uVelocity;
      uniform sampler2D uSource;
      uniform vec2 texelSize;
      uniform vec2 dyeTexelSize;
      uniform float dt;
      uniform float dissipation;
      vec4 bilerp (sampler2D sam, vec2 uv, vec2 tsize) {
        vec2 st = uv / tsize - 0.5;
        vec2 iuv = floor(st);
        vec2 fuv = fract(st);
        vec4 a = texture2D(sam, (iuv + vec2(0.5, 0.5)) * tsize);
        vec4 b = texture2D(sam, (iuv + vec2(1.5, 0.5)) * tsize);
        vec4 c = texture2D(sam, (iuv + vec2(0.5, 1.5)) * tsize);
        vec4 d = texture2D(sam, (iuv + vec2(1.5, 1.5)) * tsize);
        return mix(mix(a, b, fuv.x), mix(c, d, fuv.x), fuv.y);
      }
      void main () {
        vec2 coord = vUv - dt * texture2D(uVelocity, vUv).xy * texelSize;
        vec4 result = bilerp(uSource, coord, dyeTexelSize);
        float decay = 1.0 + dissipation * dt;
        gl_FragColor = result / decay;
      }
    `
  );

  const divergenceShader = compileShader(
    gl.FRAGMENT_SHADER,
    `
      precision mediump float;
      precision mediump sampler2D;
      varying highp vec2 vUv;
      varying highp vec2 vL;
      varying highp vec2 vR;
      varying highp vec2 vT;
      varying highp vec2 vB;
      uniform sampler2D uVelocity;
      void main () {
        float L = texture2D(uVelocity, vL).x;
        float R = texture2D(uVelocity, vR).x;
        float T = texture2D(uVelocity, vT).y;
        float B = texture2D(uVelocity, vB).y;
        vec2 C = texture2D(uVelocity, vUv).xy;
        if (vL.x < 0.0) { L = -C.x; }
        if (vR.x > 1.0) { R = C.x; }
        if (vT.y > 1.0) { T = -C.y; }
        if (vB.y < 0.0) { B = -C.y; }
        float div = 0.5 * (R - L + T - B);
        gl_FragColor = vec4(div, 0.0, 0.0, 1.0);
      }
    `
  );

  const curlShader = compileShader(
    gl.FRAGMENT_SHADER,
    `
      precision mediump float;
      precision mediump sampler2D;
      varying highp vec2 vUv;
      varying highp vec2 vL;
      varying highp vec2 vR;
      varying highp vec2 vT;
      varying highp vec2 vB;
      uniform sampler2D uVelocity;
      void main () {
        float L = texture2D(uVelocity, vL).y;
        float R = texture2D(uVelocity, vR).y;
        float T = texture2D(uVelocity, vT).x;
        float B = texture2D(uVelocity, vB).x;
        float vorticity = R - L - T + B;
        gl_FragColor = vec4(0.5 * vorticity, 0.0, 0.0, 1.0);
      }
    `
  );

  const vorticityShader = compileShader(
    gl.FRAGMENT_SHADER,
    `
      precision highp float;
      precision highp sampler2D;
      varying vec2 vUv;
      varying vec2 vL;
      varying vec2 vR;
      varying vec2 vT;
      varying vec2 vB;
      uniform sampler2D uVelocity;
      uniform sampler2D uCurl;
      uniform float curl;
      uniform float dt;
      void main () {
        float L = texture2D(uCurl, vL).x;
        float R = texture2D(uCurl, vR).x;
        float T = texture2D(uCurl, vT).x;
        float B = texture2D(uCurl, vB).x;
        float C = texture2D(uCurl, vUv).x;
        vec2 force = 0.5 * vec2(abs(T) - abs(B), abs(R) - abs(L));
        force /= length(force) + 0.0001;
        force *= curl * C;
        force.y *= -1.0;
        vec2 velocity = texture2D(uVelocity, vUv).xy;
        velocity += force * dt;
        velocity = min(max(velocity, -1000.0), 1000.0);
        gl_FragColor = vec4(velocity, 0.0, 1.0);
      }
    `
  );

  const pressureShader = compileShader(
    gl.FRAGMENT_SHADER,
    `
      precision mediump float;
      precision mediump sampler2D;
      varying highp vec2 vUv;
      varying highp vec2 vL;
      varying highp vec2 vR;
      varying highp vec2 vT;
      varying highp vec2 vB;
      uniform sampler2D uPressure;
      uniform sampler2D uDivergence;
      void main () {
        float L = texture2D(uPressure, vL).x;
        float R = texture2D(uPressure, vR).x;
        float T = texture2D(uPressure, vT).x;
        float B = texture2D(uPressure, vB).x;
        float divergence = texture2D(uDivergence, vUv).x;
        float pressure = (L + R + B + T - divergence) * 0.25;
        gl_FragColor = vec4(pressure, 0.0, 0.0, 1.0);
      }
    `
  );

  const gradientSubtractShader = compileShader(
    gl.FRAGMENT_SHADER,
    `
      precision mediump float;
      precision mediump sampler2D;
      varying highp vec2 vUv;
      varying highp vec2 vL;
      varying highp vec2 vR;
      varying highp vec2 vT;
      varying highp vec2 vB;
      uniform sampler2D uPressure;
      uniform sampler2D uVelocity;
      void main () {
        float L = texture2D(uPressure, vL).x;
        float R = texture2D(uPressure, vR).x;
        float T = texture2D(uPressure, vT).x;
        float B = texture2D(uPressure, vB).x;
        vec2 velocity = texture2D(uVelocity, vUv).xy;
        velocity.xy -= vec2(R - L, T - B);
        gl_FragColor = vec4(velocity, 0.0, 1.0);
      }
    `
  );

  const emitterShader = compileShader(
    gl.FRAGMENT_SHADER,
    `
      precision highp float;
      precision highp sampler2D;
      varying vec2 vUv;
      uniform sampler2D uVelocity;
      uniform sampler2D uDye;
      uniform float time;
      uniform float dt;
      uniform float intensity;
      uniform bool isVelocity;
      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }
      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), f.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
          f.y
        );
      }
      float fbmEmitter(vec2 p) {
        float v = 0.0;
        float a = 0.5;
        mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
        for (int i = 0; i < 4; i++) {
          v += a * noise(p);
          p = rot * p * 2.05;
          a *= 0.5;
        }
        return v;
      }
      void main () {
        float cornerSource = smoothstep(0.30, 0.0, vUv.x) * smoothstep(0.34, 0.0, vUv.y);
        float bottomFloor  = smoothstep(0.18, 0.0, vUv.y) * smoothstep(1.0, 0.0, vUv.x * 0.72);
        float midPlume     = smoothstep(0.34, 0.035, vUv.y) * smoothstep(0.02, 0.30, vUv.x) * smoothstep(1.0, 0.52, vUv.x);
        float plumeNoise = fbmEmitter(vec2(vUv.x * 10.0 - time * 0.22, vUv.y * 13.0 + time * 0.12));
        float gaps = smoothstep(0.30, 0.72, plumeNoise);
        float mask = max(cornerSource, max(bottomFloor * 0.58, midPlume * 0.30));
        mask *= mix(0.28, 1.0, gaps);
        float turb1 = fbmEmitter(vec2(vUv.x * 6.5 - time * 1.35, vUv.y * 8.0 - time * 0.45));
        float turb2 = fbmEmitter(vec2(vUv.x * 15.0 - time * 2.2, vUv.y * 16.0 + sin(time * 0.6) * 1.4));
        float turb = turb1 * 0.62 + turb2 * 0.38;
        if (isVelocity) {
          vec2 vel = texture2D(uVelocity, vUv).xy;
          float globalWindX = (1.75 + turb1 * 0.92) * intensity;
          float globalLiftY = (0.18 + (turb2 - 0.48) * 0.62) * intensity;
          float sourcePushX = mask * (1.75 + turb * 1.45) * intensity;
          float sourceLiftY = mask * (0.42 + (turb - 0.42) * 1.35) * intensity;
          vec2 targetVel = vec2(globalWindX + sourcePushX, globalLiftY + sourceLiftY);
          vel = mix(vel, targetVel, clamp(dt * 3.8, 0.0, 1.0));
          gl_FragColor = vec4(vel, 0.0, 1.0);
        } else {
          vec3 dye = texture2D(uDye, vUv).rgb;
          float emit = mask * smoothstep(0.24, 0.78, turb) * 2.15 * dt * intensity;
          dye += vec3(emit);
          float upperFade = 1.0 - smoothstep(0.30, 0.66, vUv.y);
          dye *= mix(0.72, 1.0, upperFade);
          gl_FragColor = vec4(min(dye, vec3(1.85)), 1.0);
        }
      }
    `
  );

  const displayShader = compileShader(
    gl.FRAGMENT_SHADER,
    `
      precision highp float;
      precision highp sampler2D;
      varying vec2 vUv;
      uniform sampler2D uDye;
      uniform sampler2D uVelocity;
      uniform float time;
      uniform float aspectRatio;
      uniform vec3 uBgDark;
      uniform vec3 uBgMid;
      uniform vec3 uSmokeLow;
      uniform vec3 uSmokeMid;
      uniform vec3 uSmokeHigh;
      float hash(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }
      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        float a = hash(i);
        float b = hash(i + vec2(1.0, 0.0));
        float c = hash(i + vec2(0.0, 1.0));
        float d = hash(i + vec2(1.0, 1.0));
        return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
      }
      float fbm(vec2 p) {
        float value = 0.0;
        float amp = 0.5;
        mat2 rot = mat2(0.80, -0.60, 0.60, 0.80);
        for (int i = 0; i < 5; i++) {
          value += amp * noise(p);
          p = rot * p * 2.03 + vec2(1.7, 9.2);
          amp *= 0.5;
        }
        return value;
      }
      void main () {
        vec2 vel = texture2D(uVelocity, vUv).xy;
        vec2 warp1 = vec2(
          fbm(vUv * vec2(3.5 * aspectRatio, 3.5) + vec2(time * 0.14, -time * 0.08) - vel * 0.012),
          fbm(vUv * vec2(3.5 * aspectRatio, 3.5) + vec2(-time * 0.10, time * 0.12) - vel * 0.012)
        );
        vec2 warp2 = vec2(
          fbm(vUv * vec2(7.0 * aspectRatio, 7.0) + warp1 * 1.9 + vec2(time * 0.18, 0.0)),
          fbm(vUv * vec2(7.0 * aspectRatio, 7.0) + warp1 * 1.9 + vec2(0.0, -time * 0.16))
        );
        vec2 distUv = clamp(vUv + (warp2 - 0.5) * 0.022, 0.001, 0.999);
        float rawDye = texture2D(uDye, distUv).r;
        float wispNoise = fbm(vUv * vec2(6.5 * aspectRatio, 6.5) + warp1 * 2.8 - vec2(time * 0.32, time * 0.08));
        float fineCurl  = fbm(vUv * vec2(16.0 * aspectRatio, 16.0) + warp2 * 3.2 - vec2(time * 0.48, time * 0.14));
        float microWisp = fbm(vUv * vec2(32.0 * aspectRatio, 32.0) - warp1 * 2.0 - vec2(time * 0.65, time * 0.18));
        float ambientStream = fbm(vUv * vec2(3.6 * aspectRatio, 3.6) + warp1 * 2.2 - vec2(time * 0.38, time * 0.12));
        float rightReach = smoothstep(0.05, 0.85, vUv.x) * smoothstep(0.88, 0.0, vUv.y);
        float ambientBreakup = smoothstep(0.38, 0.76, fbm(vUv * vec2(11.0 * aspectRatio, 11.0) + warp2 * 2.0 - vec2(time * 0.16, -time * 0.07)));
        float ambientDensity = smoothstep(0.38, 0.82, ambientStream) * rightReach * ambientBreakup * 0.27;
        float filament = mix(0.42, 1.55, wispNoise) * mix(0.62, 1.42, fineCurl) * mix(0.78, 1.25, microWisp);
        float density = (rawDye + ambientDensity) * filament;
        float depthNoise = fbm(vUv * vec2(8.0 * aspectRatio, 8.0) + warp2 * 2.4 - vec2(time * 0.36, time * 0.10));
        float selfShadow = smoothstep(0.25, 0.78, depthNoise);
        vec3 shadedLow = uSmokeLow * mix(0.55, 1.15, selfShadow);
        vec3 smokeColor = mix(shadedLow, uSmokeMid, smoothstep(0.05, 0.55, density * selfShadow + density * 0.30));
        smokeColor = mix(smokeColor, uSmokeHigh, smoothstep(0.45, 1.45, density * (0.62 + 0.58 * selfShadow)));
        float hueNoise = fbm(vUv * vec2(5.2 * aspectRatio, 5.2) + warp1 * 2.1 - vec2(time * 0.10, time * 0.035));
        vec3 variedTeal = mix(uSmokeMid, uSmokeHigh, smoothstep(0.25, 0.78, hueNoise));
        smokeColor = mix(smokeColor, variedTeal, 0.38);
        float alpha = smoothstep(0.025, 0.78, density);
        vec3 finalSmoke = mix(vec3(0.0), smokeColor, clamp(alpha * 0.95, 0.0, 1.0));
        gl_FragColor = vec4(finalSmoke, 1.0);
      }
    `
  );

  const clearProgram = new Program(baseVertexShader, clearShader);
  const splatProgram = new Program(baseVertexShader, splatShader);
  const advectionProgram = new Program(baseVertexShader, advectionShader);
  const divergenceProgram = new Program(baseVertexShader, divergenceShader);
  const curlProgram = new Program(baseVertexShader, curlShader);
  const vorticityProgram = new Program(baseVertexShader, vorticityShader);
  const pressureProgram = new Program(baseVertexShader, pressureShader);
  const gradientSubtractProgram = new Program(baseVertexShader, gradientSubtractShader);
  const emitterProgram = new Program(baseVertexShader, emitterShader);
  const displayProgram = new Program(baseVertexShader, displayShader);

  displayProgram.bind();
  gl.uniform3fv(displayProgram.uniforms.uBgDark, palette.bgDark);
  gl.uniform3fv(displayProgram.uniforms.uBgMid, palette.bgMid);
  gl.uniform3fv(displayProgram.uniforms.uSmokeLow, palette.smokeLow);
  gl.uniform3fv(displayProgram.uniforms.uSmokeMid, palette.smokeMid);
  gl.uniform3fv(displayProgram.uniforms.uSmokeHigh, palette.smokeHigh);

  function createFBO(w: number, h: number, internalFormat: number, format: number, type: number, param: number): FBO {
    gl!.activeTexture(gl!.TEXTURE0);
    const texture = gl!.createTexture()!;
    gl!.bindTexture(gl!.TEXTURE_2D, texture);
    gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_MIN_FILTER, param);
    gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_MAG_FILTER, param);
    gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_WRAP_S, gl!.CLAMP_TO_EDGE);
    gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_WRAP_T, gl!.CLAMP_TO_EDGE);
    gl!.texImage2D(gl!.TEXTURE_2D, 0, internalFormat, w, h, 0, format, type, null);

    const fbo = gl!.createFramebuffer()!;
    gl!.bindFramebuffer(gl!.FRAMEBUFFER, fbo);
    gl!.framebufferTexture2D(gl!.FRAMEBUFFER, gl!.COLOR_ATTACHMENT0, gl!.TEXTURE_2D, texture, 0);
    gl!.viewport(0, 0, w, h);
    gl!.clear(gl!.COLOR_BUFFER_BIT);
    currentTarget = undefined;

    return {
      texture,
      fbo,
      width: w,
      height: h,
      texelSizeX: 1.0 / w,
      texelSizeY: 1.0 / h,
      attach(id: number) {
        gl!.activeTexture(gl!.TEXTURE0 + id);
        gl!.bindTexture(gl!.TEXTURE_2D, texture);
        return id;
      },
    };
  }

  function destroyFBO(f: FBO | null | undefined) {
    if (!f) return;
    gl!.deleteFramebuffer(f.fbo);
    gl!.deleteTexture(f.texture);
  }

  function createDoubleFBO(
    w: number,
    h: number,
    internalFormat: number,
    format: number,
    type: number,
    param: number
  ): DoubleFBO {
    let fbo1 = createFBO(w, h, internalFormat, format, type, param);
    let fbo2 = createFBO(w, h, internalFormat, format, type, param);

    return {
      width: w,
      height: h,
      texelSizeX: fbo1.texelSizeX,
      texelSizeY: fbo1.texelSizeY,
      get read() {
        return fbo1;
      },
      set read(value: FBO) {
        fbo1 = value;
      },
      get write() {
        return fbo2;
      },
      set write(value: FBO) {
        fbo2 = value;
      },
      swap() {
        const temp = fbo1;
        fbo1 = fbo2;
        fbo2 = temp;
      },
      destroy() {
        destroyFBO(fbo1);
        destroyFBO(fbo2);
      },
    };
  }

  function getResolution(resolution: number) {
    let aspectRatio = gl!.drawingBufferWidth / Math.max(1, gl!.drawingBufferHeight);
    if (aspectRatio < 1) aspectRatio = 1.0 / aspectRatio;
    const min = Math.round(resolution);
    const max = Math.round(resolution * aspectRatio);
    return gl!.drawingBufferWidth > gl!.drawingBufferHeight ? { width: max, height: min } : { width: min, height: max };
  }

  let dye!: DoubleFBO;
  let velocity!: DoubleFBO;
  let divergence!: FBO;
  let curl!: FBO;
  let pressure!: DoubleFBO;

  function initFramebuffers() {
    if (dye) {
      dye.destroy();
      velocity.destroy();
      destroyFBO(divergence);
      destroyFBO(curl);
      pressure.destroy();
    }
    const simRes = getResolution(config.SIM_RESOLUTION);
    const dyeRes = getResolution(config.DYE_RESOLUTION);
    const filtering = supportLinearFiltering ? gl!.LINEAR : gl!.NEAREST;

    dye = createDoubleFBO(dyeRes.width, dyeRes.height, formatRGBA!.internalFormat, formatRGBA!.format, halfFloatTexType, filtering);
    velocity = createDoubleFBO(simRes.width, simRes.height, formatRG!.internalFormat, formatRG!.format, halfFloatTexType, filtering);
    divergence = createFBO(simRes.width, simRes.height, formatR!.internalFormat, formatR!.format, halfFloatTexType, gl!.NEAREST);
    curl = createFBO(simRes.width, simRes.height, formatR!.internalFormat, formatR!.format, halfFloatTexType, gl!.NEAREST);
    pressure = createDoubleFBO(simRes.width, simRes.height, formatR!.internalFormat, formatR!.format, halfFloatTexType, gl!.NEAREST);
  }

  function applyCanvasSize() {
    const width = Math.max(1, Math.floor(window.innerWidth * renderDpr));
    const height = Math.max(1, Math.floor(window.innerHeight * renderDpr));
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
      currentTarget = undefined;
      return true;
    }
    return false;
  }

  applyCanvasSize();
  initFramebuffers();

  function correctRadius(radius: number) {
    const aspectRatio = canvas.width / Math.max(1, canvas.height);
    if (aspectRatio > 1) return radius * aspectRatio;
    return radius;
  }

  function splat(x: number, y: number, dx: number, dy: number, color: { r: number; g: number; b: number }) {
    splatProgram.bind();
    gl!.uniform1i(splatProgram.uniforms.uTarget, velocity.read.attach(0));
    gl!.uniform1f(splatProgram.uniforms.aspectRatio, canvas.width / Math.max(1, canvas.height));
    gl!.uniform2f(splatProgram.uniforms.point, x, y);
    gl!.uniform3f(splatProgram.uniforms.color, dx, dy, 0.0);
    gl!.uniform1f(splatProgram.uniforms.radius, correctRadius(config.SPLAT_RADIUS / 100.0));
    blit(velocity.write);
    velocity.swap();

    gl!.uniform1i(splatProgram.uniforms.uTarget, dye.read.attach(0));
    gl!.uniform3f(splatProgram.uniforms.color, color.r, color.g, color.b);
    blit(dye.write);
    dye.swap();
  }

  function seedInitialSmoke() {
    for (let i = 0; i < 34; i++) {
      const progress = i / 34;
      const x = progress * 1.02;
      const wave = Math.sin(progress * Math.PI * 4.2) * 0.045;
      const baseHeight = 0.045 + progress * 0.22 + wave;
      const y = Math.max(0.025, baseHeight + (Math.random() - 0.5) * 0.075);
      const dx = 900 + Math.random() * 520;
      const dy = 90 + (Math.random() - 0.45) * 210;
      const density = 0.6 - progress * 0.18;
      splat(x, y, dx, dy, { r: density, g: density, b: density });
    }
  }

  seedInitialSmoke();

  let simTime = 0;

  function step(dt: number) {
    curlProgram.bind();
    gl!.uniform2f(curlProgram.uniforms.texelSize, velocity.texelSizeX, velocity.texelSizeY);
    gl!.uniform1i(curlProgram.uniforms.uVelocity, velocity.read.attach(0));
    blit(curl);

    vorticityProgram.bind();
    gl!.uniform2f(vorticityProgram.uniforms.texelSize, velocity.texelSizeX, velocity.texelSizeY);
    gl!.uniform1i(vorticityProgram.uniforms.uVelocity, velocity.read.attach(0));
    gl!.uniform1i(vorticityProgram.uniforms.uCurl, curl.attach(1));
    gl!.uniform1f(vorticityProgram.uniforms.curl, config.CURL);
    gl!.uniform1f(vorticityProgram.uniforms.dt, dt);
    blit(velocity.write);
    velocity.swap();

    emitterProgram.bind();
    gl!.uniform1f(emitterProgram.uniforms.time, simTime);
    gl!.uniform1f(emitterProgram.uniforms.dt, dt);
    gl!.uniform1f(emitterProgram.uniforms.intensity, config.EMITTER_INTENSITY);

    gl!.uniform1i(emitterProgram.uniforms.isVelocity, 1);
    gl!.uniform1i(emitterProgram.uniforms.uVelocity, velocity.read.attach(0));
    blit(velocity.write);
    velocity.swap();

    gl!.uniform1i(emitterProgram.uniforms.isVelocity, 0);
    gl!.uniform1i(emitterProgram.uniforms.uDye, dye.read.attach(0));
    blit(dye.write);
    dye.swap();

    divergenceProgram.bind();
    gl!.uniform2f(divergenceProgram.uniforms.texelSize, velocity.texelSizeX, velocity.texelSizeY);
    gl!.uniform1i(divergenceProgram.uniforms.uVelocity, velocity.read.attach(0));
    blit(divergence);

    clearProgram.bind();
    gl!.uniform1i(clearProgram.uniforms.uTexture, pressure.read.attach(0));
    gl!.uniform1f(clearProgram.uniforms.value, config.PRESSURE);
    blit(pressure.write);
    pressure.swap();

    pressureProgram.bind();
    gl!.uniform2f(pressureProgram.uniforms.texelSize, velocity.texelSizeX, velocity.texelSizeY);
    gl!.uniform1i(pressureProgram.uniforms.uDivergence, divergence.attach(0));
    for (let i = 0; i < config.PRESSURE_ITERATIONS; i++) {
      gl!.uniform1i(pressureProgram.uniforms.uPressure, pressure.read.attach(1));
      blit(pressure.write);
      pressure.swap();
    }

    gradientSubtractProgram.bind();
    gl!.uniform2f(gradientSubtractProgram.uniforms.texelSize, velocity.texelSizeX, velocity.texelSizeY);
    gl!.uniform1i(gradientSubtractProgram.uniforms.uPressure, pressure.read.attach(0));
    gl!.uniform1i(gradientSubtractProgram.uniforms.uVelocity, velocity.read.attach(1));
    blit(velocity.write);
    velocity.swap();

    advectionProgram.bind();
    gl!.uniform2f(advectionProgram.uniforms.texelSize, velocity.texelSizeX, velocity.texelSizeY);
    gl!.uniform2f(advectionProgram.uniforms.dyeTexelSize, velocity.texelSizeX, velocity.texelSizeY);
    const velocityId = velocity.read.attach(0);
    gl!.uniform1i(advectionProgram.uniforms.uVelocity, velocityId);
    gl!.uniform1i(advectionProgram.uniforms.uSource, velocityId);
    gl!.uniform1f(advectionProgram.uniforms.dt, dt);
    gl!.uniform1f(advectionProgram.uniforms.dissipation, (1.0 - config.VELOCITY_DISSIPATION) * 60.0);
    blit(velocity.write);
    velocity.swap();

    gl!.uniform2f(advectionProgram.uniforms.dyeTexelSize, dye.texelSizeX, dye.texelSizeY);
    gl!.uniform1i(advectionProgram.uniforms.uVelocity, velocity.read.attach(0));
    gl!.uniform1i(advectionProgram.uniforms.uSource, dye.read.attach(1));
    gl!.uniform1f(advectionProgram.uniforms.dissipation, (1.0 - config.DENSITY_DISSIPATION) * 60.0);
    blit(dye.write);
    dye.swap();
  }

  function render() {
    displayProgram.bind();
    gl!.uniform1i(displayProgram.uniforms.uDye, dye.read.attach(0));
    gl!.uniform1i(displayProgram.uniforms.uVelocity, velocity.read.attach(1));
    gl!.uniform1f(displayProgram.uniforms.time, simTime);
    gl!.uniform1f(displayProgram.uniforms.aspectRatio, canvas.width / Math.max(1, canvas.height));
    blit(null);
  }

  function frame(dt: number) {
    if (contextLost) return;
    simTime += dt;
    step(dt);
    render();
  }

  const samples = new Float32Array(90);
  let sampleCount = 0;
  let warmup = 60;
  let refreshFloor = 1 / 48;
  let goodWindows = 0;
  let cooldownUntil = 0;
  let lockUpUntil = 0;
  let lastUpAt = -1e9;

  function adapt(ts: number, dt: number) {
    if (dt > 0.25) {
      sampleCount = 0;
      return;
    }
    if (warmup > 0) {
      warmup--;
      return;
    }
    samples[sampleCount++] = dt;
    if (sampleCount < samples.length) return;
    sampleCount = 0;

    let sum = 0;
    for (let i = 0; i < samples.length; i++) sum += samples[i];
    const avg = sum / samples.length;
    const best = Array.from(samples).sort((a, b) => a - b)[9];
    refreshFloor = clamp(Math.min(refreshFloor * 1.02, best), 1 / 240, 1 / 48);

    if (ts >= cooldownUntil && avg > refreshFloor * 1.35 && renderDpr > MIN_DPR + 0.001) {
      renderDpr = Math.max(MIN_DPR, renderDpr * 0.82);
      if (ts - lastUpAt < 20000) lockUpUntil = ts + 60000;
      goodWindows = 0;
      cooldownUntil = ts + 1200;
      applyCanvasSize();
    } else if (avg < refreshFloor * 1.12) {
      if (++goodWindows >= 4 && ts >= cooldownUntil && ts >= lockUpUntil && renderDpr < MAX_DPR - 0.001) {
        renderDpr = Math.min(MAX_DPR, renderDpr / 0.82);
        lastUpAt = ts;
        goodWindows = 0;
        cooldownUntil = ts + 2000;
        applyCanvasSize();
      }
    } else {
      goodWindows = 0;
    }
  }

  let resizeTimer = 0;
  function onResize() {
    applyCanvasSize();
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(() => {
      if (contextLost) return;
      initFramebuffers();
      seedInitialSmoke();
    }, 150);
  }

  function destroy() {
    window.clearTimeout(resizeTimer);
    canvas.removeEventListener('webglcontextlost', onContextLost);
    if (!contextLost) {
      if (dye) dye.destroy();
      if (velocity) velocity.destroy();
      destroyFBO(divergence);
      destroyFBO(curl);
      if (pressure) pressure.destroy();
      gl!.deleteBuffer(quadBuffer);
      gl!.deleteBuffer(indexBuffer);
      createdPrograms.forEach((p) => gl!.deleteProgram(p));
      createdShaders.forEach((s) => gl!.deleteShader(s));
      gl!.getExtension('WEBGL_lose_context')?.loseContext();
    }
    canvas.width = 0;
    canvas.height = 0;
  }

  return { frame, adapt, onResize, destroy };
}

export function Card2Desktop() {
  const stageRef = useRef<HTMLDivElement>(null);
  const layerBottomRef = useRef<HTMLImageElement>(null);
  const greenSmokeRef = useRef<HTMLDivElement>(null);
  const layer3Ref = useRef<HTMLImageElement>(null);
  const smokeRef = useRef<HTMLDivElement>(null);
  const layer2Ref = useRef<HTMLImageElement>(null);
  const layer1Ref = useRef<HTMLImageElement>(null);
  const lightLeftRef = useRef<HTMLImageElement>(null);
  const lightRightRef = useRef<HTMLImageElement>(null);
  const fluidCanvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const stage = stageRef.current;
    const layerBottom = layerBottomRef.current;
    const greenSmokeLayer = greenSmokeRef.current;
    const layer3 = layer3Ref.current;
    const smokeLayer = smokeRef.current;
    const layer2 = layer2Ref.current;
    const layer1 = layer1Ref.current;
    const lightL = lightLeftRef.current;
    const lightR = lightRightRef.current;
    const fluidCanvas = fluidCanvasRef.current;

    if (
      !stage ||
      !layerBottom ||
      !greenSmokeLayer ||
      !layer3 ||
      !smokeLayer ||
      !layer2 ||
      !layer1 ||
      !lightL ||
      !lightR ||
      !fluidCanvas
    ) {
      return;
    }

    const sceneEl = stage.closest<HTMLElement>('#scene-2');

    let viewW = 1;
    let viewH = 1;
    const measureViewport = () => {
      viewW = stage.clientWidth || window.innerWidth;
      viewH = stage.clientHeight || window.innerHeight;
    };
    measureViewport();

    let targetX = 0;
    let targetY = 0;
    let currentX = 0;
    let currentY = 0;
    let prevX = 0;
    let prevY = 0;
    let boost = 0;
    let isPointerInside = false;
    let lastMoveTime = 0;
    let pointerX = viewW * 0.5;
    let pointerY = viewH * 0.5;
    let eraseX = pointerX;
    let eraseY = pointerY;
    let eraseAlpha = 0;

    const isCardVisible = () =>
      !document.hidden &&
      (!sceneEl ||
        sceneEl.dataset.active === 'true' ||
        (!sceneEl.classList.contains('is-offscreen') && sceneEl.style.opacity !== '0'));

    const onPointerSample = (x: number, y: number) => {
      if (!isCardVisible()) return;
      targetX = clamp((x / viewW) * 2 - 1, -1, 1);
      targetY = clamp((y / viewH) * 2 - 1, -1, 1);
      pointerX = x;
      pointerY = y;
      if (!isPointerInside && eraseAlpha < 0.05) {
        eraseX = x;
        eraseY = y;
      }
      isPointerInside = true;
      lastMoveTime = performance.now();
    };

    const onPointerLeave = () => {
      isPointerInside = false;
      targetX = 0;
      targetY = 0;
    };

    const onMouseMove = (e: MouseEvent) => onPointerSample(e.clientX, e.clientY);
    const onPointerRawUpdate = (e: Event) => {
      const pe = e as PointerEvent;
      if (pe.pointerType !== 'touch') onPointerSample(pe.clientX, pe.clientY);
    };
    const onDocMouseOut = (e: MouseEvent) => {
      if (!e.relatedTarget) onPointerLeave();
    };

    window.addEventListener('mousemove', onMouseMove, { passive: true });
    const hasPointerRaw = 'onpointerrawupdate' in window;
    if (hasPointerRaw) {
      window.addEventListener('pointerrawupdate', onPointerRawUpdate, { passive: true });
    }
    document.documentElement.addEventListener('mouseleave', onPointerLeave);
    document.addEventListener('mouseleave', onPointerLeave);
    document.addEventListener('mouseout', onDocMouseOut);
    window.addEventListener('blur', onPointerLeave);

    const written = {
      bg: '',
      smoke: '',
      fg: '',
      ex: NaN,
      ey: NaN,
      ea: NaN,
      sweep: NaN,
      rimX: NaN,
      rimY: NaN,
      boost: NaN,
    };

    function updateDOM(ts: number, dt: number) {
      const isMobLand = document.documentElement.classList.contains('kpr-mobile-landscape');
      const smartGyro = isMobLand && !isPointerInside ? getSmartGyroController() : null;
      const gyroSnap = smartGyro ? smartGyro.getSnapshot() : null;

      if (gyroSnap && gyroSnap.active) {
        const a = damp(RATE.parallax * 1.6, dt);
        currentX += (clamp(gyroSnap.nx, -1, 1) - currentX) * a;
        currentY += (clamp(gyroSnap.ny, -1, 1) - currentY) * a;
      } else if (!isPointerInside || ts - lastMoveTime > 3500) {
        const t = ts * 0.00065;
        const idleWeight = isPointerInside ? 0.18 : 0.25;
        const baseX = isPointerInside ? targetX : 0;
        const baseY = isPointerInside ? targetY : 0;
        const a = damp(RATE.idle, dt);
        currentX += (clamp(baseX + Math.sin(t) * idleWeight, -1, 1) - currentX) * a;
        currentY += (clamp(baseY + Math.cos(t * 0.85) * (idleWeight * 0.8), -1, 1) - currentY) * a;
      } else {
        const a = damp(RATE.parallax, dt);
        currentX += (targetX - currentX) * a;
        currentY += (targetY - currentY) * a;
      }

      const bgX = -currentX * DISPLACEMENT.backgroundUnified;
      const bgY = -currentY * DISPLACEMENT.backgroundUnified;
      const bgT = `translate3d(${bgX.toFixed(3)}%, ${bgY.toFixed(3)}%, 0) scale(1.02)`;
      const smT = `translate3d(${(-currentX * DISPLACEMENT.smoke).toFixed(3)}%, ${(-currentY * DISPLACEMENT.smoke).toFixed(3)}%, 0) scale(1.03)`;
      const fgT = `translate3d(${(-currentX * DISPLACEMENT.foreground).toFixed(3)}%, ${(-currentY * DISPLACEMENT.foreground).toFixed(3)}%, 0) scale(1.04)`;

      if (bgT !== written.bg) {
        written.bg = bgT;
        layerBottom!.style.transform = bgT;
        greenSmokeLayer!.style.transform = bgT;
        layer3!.style.transform = bgT;
      }
      if (smT !== written.smoke) {
        written.smoke = smT;
        smokeLayer!.style.transform = smT;
      }
      if (fgT !== written.fg) {
        written.fg = fgT;
        layer2!.style.transform = fgT;
        layer1!.style.transform = fgT;
        lightL!.style.transform = fgT;
        lightR!.style.transform = fgT;
      }

      const ea = damp(RATE.erase, dt);
      eraseX += (pointerX - eraseX) * ea;
      eraseY += (pointerY - eraseY) * ea;
      eraseAlpha += ((isPointerInside ? 1 : 0) - eraseAlpha) * damp(RATE.alpha, dt);

      const rectLeft = viewW * 0.5 + (bgX / 100) * (viewW * 1.12) - viewW * 0.56 * 1.02;
      const rectTop = viewH * 0.5 + (bgY / 100) * (viewH * 1.12) - viewH * 0.56 * 1.02;
      const localX = eraseX - rectLeft;
      const localY = eraseY - rectTop;

      if (!(Math.abs(localX - written.ex) <= 0.04) || !(Math.abs(localY - written.ey) <= 0.04)) {
        written.ex = localX;
        written.ey = localY;
        layer3!.style.setProperty('--erase-x', `${localX.toFixed(2)}px`);
        layer3!.style.setProperty('--erase-y', `${localY.toFixed(2)}px`);
      }
      if (!(Math.abs(eraseAlpha - written.ea) <= 0.0005)) {
        written.ea = eraseAlpha;
        layer3!.style.setProperty('--erase-alpha', eraseAlpha.toFixed(4));
      }

      const cycleElapsed = ts % 6500;
      let sweep = -0.45;
      if (cycleElapsed <= 3800) {
        const t = cycleElapsed / 3800;
        const eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
        sweep = -0.45 + eased * 1.9;
      }
      sweep = Math.round(sweep * 10000) / 10000;
      if (sweep !== written.sweep) {
        written.sweep = sweep;
        layer3!.style.setProperty('--sweep-progress', String(sweep));
      }

      const rimX = Math.round((-3.5 - currentX * 5.0) * 50) / 50;
      const rimY = Math.round((-2.0 - currentY * 4.0) * 50) / 50;
      if (rimX !== written.rimX || rimY !== written.rimY) {
        written.rimX = rimX;
        written.rimY = rimY;
        layer2!.style.setProperty('--rim-x', `${rimX}px`);
        layer2!.style.setProperty('--rim-y', `${rimY}px`);
      }

      const speed = (Math.hypot(currentX - prevX, currentY - prevY) / Math.max(dt, 1 / 240)) * (65 / 60);
      const offset = Math.hypot(currentX, currentY) * 0.45;
      boost += (clamp(speed + offset, 0, 1) - boost) * damp(RATE.boost, dt);
      const boostQ = Math.round(boost * 500) / 500;
      if (boostQ !== written.boost) {
        written.boost = boostQ;
        const b = String(boostQ);
        lightL!.style.setProperty('--boost', b);
        lightR!.style.setProperty('--boost', b);
      }
      prevX = currentX;
      prevY = currentY;
    }

    // Lazily allocate WebGL fluid context only when Scene 2 becomes visible (saves 1 live WebGL context offscreen)
    let activeFluidCanvas: HTMLCanvasElement = fluidCanvas;
    let fluid: ReturnType<typeof createFluid> = null;
    let releaseTimer = 0;
    let wasDestroyedOnce = false;

    const ensureFluid = () => {
      if (releaseTimer) {
        window.clearTimeout(releaseTimer);
        releaseTimer = 0;
      }
      if (!fluid) {
        if (wasDestroyedOnce && activeFluidCanvas.parentNode) {
          const fresh = document.createElement('canvas');
          fresh.className = activeFluidCanvas.className;
          activeFluidCanvas.parentNode.replaceChild(fresh, activeFluidCanvas);
          activeFluidCanvas = fresh;
        }
        fluid = createFluid(activeFluidCanvas);
      }
    };

    const scheduleFluidRelease = () => {
      if (!fluid || releaseTimer) return;
      releaseTimer = window.setTimeout(() => {
        releaseTimer = 0;
        if (!disposed && !isCardVisible() && fluid) {
          fluid.destroy();
          fluid = null;
          wasDestroyedOnce = true;
        }
      }, 1500);
    };

    const onResize = () => {
      measureViewport();
      if (fluid) fluid.onResize();
    };
    window.addEventListener('resize', onResize);

    let disposed = false;
    let rafId = 0;
    let prev = 0;

    const tick = (ts: number) => {
      if (disposed) {
        rafId = 0;
        return;
      }

      if (!isCardVisible()) {
        prev = ts;
        rafId = 0;
        scheduleFluidRelease();
        return;
      }

      ensureFluid();
      rafId = window.requestAnimationFrame(tick);

      let dt = prev ? (ts - prev) / 1000 : 1 / 60;
      prev = ts;
      if (!(dt > 0)) dt = 1 / 60;

      updateDOM(ts, Math.min(dt, 0.1));
      if (fluid) {
        fluid.frame(Math.min(dt, 1 / 30));
        fluid.adapt(ts, dt);
      }
    };

    const syncVisibility = () => {
      if (disposed) return;
      if (isCardVisible()) {
        ensureFluid();
        if (!rafId) {
          prev = 0;
          rafId = window.requestAnimationFrame(tick);
        }
      } else {
        if (rafId) {
          window.cancelAnimationFrame(rafId);
          rafId = 0;
        }
        scheduleFluidRelease();
      }
    };

    const visObserver = sceneEl ? new MutationObserver(syncVisibility) : null;
    if (visObserver && sceneEl) {
      visObserver.observe(sceneEl, { attributes: true, attributeFilter: ['data-active', 'class', 'style'] });
    }
    document.addEventListener('visibilitychange', syncVisibility);
    syncVisibility();

    return () => {
      disposed = true;
      if (releaseTimer) window.clearTimeout(releaseTimer);
      visObserver?.disconnect();
      document.removeEventListener('visibilitychange', syncVisibility);
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('mousemove', onMouseMove);
      if (hasPointerRaw) {
        window.removeEventListener('pointerrawupdate', onPointerRawUpdate);
      }
      document.documentElement.removeEventListener('mouseleave', onPointerLeave);
      document.removeEventListener('mouseleave', onPointerLeave);
      document.removeEventListener('mouseout', onDocMouseOut);
      window.removeEventListener('blur', onPointerLeave);
      if (fluid) {
        fluid.destroy();
        fluid = null;
      }
    };
  }, []);

  return (
    <div id="gaming-pc-stage" ref={stageRef} className="c2d-stage" aria-hidden="true">
      <img
        ref={layerBottomRef}
        loading="lazy"
        className="c2d-layer c2d-layer-bottom"
        src={LAYER_4_URL}
        decoding="async"
        alt=""
        draggable={false}
        onError={(e) => {
          const img = e.currentTarget;
          if (!img.dataset.fb) {
            img.dataset.fb = '1';
            img.src = 'https://placehold.co/1920x1080/090d16/090d16?text=+';
          }
        }}
      />

      <div ref={greenSmokeRef} className="c2d-layer c2d-green-smoke" />

      <img
        ref={layer3Ref}
        loading="lazy"
        className="c2d-layer c2d-layer-3"
        src={LAYER_3_URL}
        decoding="async"
        alt=""
        draggable={false}
        onError={(e) => {
          const img = e.currentTarget;
          if (!img.dataset.fb) {
            img.dataset.fb = '1';
            img.src = 'https://placehold.co/1920x1080/0f172a/0f172a?text=+';
          }
        }}
      />

      <div ref={smokeRef} className="c2d-layer c2d-smoke" />

      <img
        ref={layer2Ref}
        loading="lazy"
        className="c2d-layer c2d-layer-2"
        src={LAYER_2_URL}
        decoding="async"
        alt=""
        draggable={false}
        onError={(e) => {
          const img = e.currentTarget;
          if (!img.dataset.fb) {
            img.dataset.fb = '1';
            img.src = 'https://placehold.co/1920x1080/1e293b/1e293b?text=+';
          }
        }}
      />

      <img
        ref={layer1Ref}
        loading="lazy"
        className="c2d-layer c2d-layer-1"
        src={LAYER_1_URL}
        decoding="async"
        alt=""
        draggable={false}
        onError={(e) => {
          const img = e.currentTarget;
          if (!img.dataset.fb) {
            img.dataset.fb = '1';
            img.src = 'https://placehold.co/1920x1080/334155/334155?text=+';
          }
        }}
      />

      <img
        ref={lightLeftRef}
        loading="lazy"
        className="c2d-layer c2d-hand-light c2d-light-left"
        src={LAYER_1_URL}
        decoding="async"
        alt=""
        draggable={false}
      />

      <img
        ref={lightRightRef}
        loading="lazy"
        className="c2d-layer c2d-hand-light c2d-light-right"
        src={LAYER_1_URL}
        decoding="async"
        alt=""
        draggable={false}
      />

      <canvas ref={fluidCanvasRef} className="c2d-fluid-canvas" />
    </div>
  );
}

export default Card2Desktop;
