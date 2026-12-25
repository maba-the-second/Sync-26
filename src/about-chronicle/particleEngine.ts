import * as THREE from 'three';
import { DHARMARAJA_OUTLINE_COUNT, getDharmarajaOutlineData } from './dharmarajaOutlineData';

export interface ParticleStageState {
  mouseX: number;
  mouseY: number;
  scrollProgress: number;
  middleBlend: number;
  bottomBlend: number;
  /** Normalized gyroscope lateral tilt (-1..1) driving physical gravity & parallax */
  tiltX?: number;
  /** Normalized gyroscope vertical tilt (-1..1) driving physical gravity & parallax */
  tiltY?: number;
  /** Accelerometer shake/nudge impulse (0..1) sending kinetic ripples through particles */
  shakeImpulse?: number;
  /** Whether a finger is actively touching the screen for heightened tactile wake */
  touchActive?: boolean;
  /** Optional multi-touch pinch expansion multiplier (default 1.0) */
  pinchScale?: number;
}

// 11,500 stratified Dharmaraja ICT outline points + ~2,000 ambient atmospheric halo particles
const DEFAULT_PARTICLE_COUNT = 13500;
const OUTLINE_WORLD_SCALE = 1.12;

const PARTICLE_VERTEX_SHADER = /* glsl */ `
  attribute float aSize;
  attribute float aSeed;
  attribute float aSpeed;
  attribute float aIsHalo;
  attribute float aLuminance;
  attribute vec3 aColor;

  uniform float uTime;
  uniform float uPixelRatio;
  uniform float uGreenFactor;

  varying vec3 vColor;
  varying float vAlpha;
  varying float vBokeh;
  varying float vSparkle;

  void main() {
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    float depth = max(1.0, -mvPosition.z);

    // Optical depth-of-field circle of confusion around focal plane (~88 units)
    float focalDist = abs(depth - 88.0);
    float bokeh = clamp(focalDist / 50.0, 0.0, 1.0);
    vBokeh = bokeh;

    // Velocity + organic light-catching shimmer
    float shimmer = 0.80 + 0.20 * sin(uTime * (2.4 + aSeed * 3.2) + aSeed * 62.8318);
    float speedGlow = clamp(aSpeed * 0.03, 0.0, 0.40);
    vSparkle = shimmer + speedGlow;

    // Preserve razor-sharp outline precision when formed in the middle, softer bokeh for ambient halo
    float formCrispness = mix(1.0, mix(0.84, 1.05, aIsHalo), uGreenFactor);
    float lumScale = mix(0.82, 1.08, aLuminance);
    float baseScale = aSize * formCrispness * lumScale * (1.0 + bokeh * 0.72) * (1.0 + speedGlow * 0.22);
    float pointSize = baseScale * (210.0 / depth) * uPixelRatio;
    gl_PointSize = clamp(pointSize, 1.25, 20.0);

    // Atmospheric depth attenuation + authentic edge anti-aliasing luminance weight
    float depthFade = smoothstep(185.0, 40.0, depth);
    float haloDim = mix(1.0, 0.68, aIsHalo);
    float lumAlpha = mix(0.58, 1.0, aLuminance);
    vAlpha = clamp(
      (0.72 + 0.28 * shimmer + speedGlow * 0.28) * depthFade * haloDim * lumAlpha * (1.0 - bokeh * 0.24),
      0.14,
      1.0
    );

    // Subtle kinetic highlight boost on fast-moving particles
    vec3 highlightTint = mix(vec3(1.0, 1.0, 1.0), vec3(0.08, 0.56, 0.38), uGreenFactor);
    vColor = mix(aColor, highlightTint, clamp(speedGlow * 0.42, 0.0, 0.34));

    gl_Position = projectionMatrix * mvPosition;
  }
`;

const PARTICLE_FRAGMENT_SHADER = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;
  varying float vBokeh;
  varying float vSparkle;

  void main() {
    vec2 uv = gl_PointCoord - vec2(0.5);
    float dist = length(uv);
    if (dist > 0.5) discard;

    // Realistic optical particle profile: crisp luminous core + delicate atmospheric halo
    // Out-of-focus particles smoothly broaden into soft cinema bokeh discs
    float sharpCore = exp(-dist * dist * mix(24.0, 7.8, vBokeh));
    float softDisc = smoothstep(0.5, mix(0.16, 0.04, vBokeh), dist);
    float shape = mix(sharpCore * 0.74 + softDisc * 0.38, softDisc * 0.84 + sharpCore * 0.22, vBokeh);

    // Micro hot-center glint for refined crystalline dust clarity
    float coreGlint = exp(-dist * dist * 60.0) * 0.26 * (1.0 - vBokeh * 0.7);
    vec3 finalRgb = vColor * (0.92 + 0.16 * vSparkle) + vColor * coreGlint;

    float finalAlpha = clamp(shape * vAlpha, 0.0, 1.0);
    if (finalAlpha < 0.01) discard;

    gl_FragColor = vec4(finalRgb, finalAlpha);
  }
`;

const COMPOSITE_VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

// Compositing pass guarantees exact viewport-level opacity & radial masking:
// - Start & End (white particles, uGreenFactor = 0):
//     Radial mask: 0% opacity in the middle -> smoothly 50% opacity at the outer ends
// - Middle scroll (greenish particles, uGreenFactor = 1):
//     90% opacity overall across the entire screen
const COMPOSITE_FRAGMENT_SHADER = /* glsl */ `
  uniform sampler2D tParticles;
  uniform float uGreenFactor;
  varying vec2 vUv;

  void main() {
    vec4 particleTex = texture2D(tParticles, vUv);
    if (particleTex.a < 0.001) discard;

    // Normalized radial coordinates: 0.0 at viewport center, 1.0 at edge midpoints, ~1.414 at corners
    vec2 norm = (vUv - vec2(0.5)) * 2.0;
    float radialDist = length(norm);

    // White state radial mask: 0% in the middle, ramping smoothly to 50% at the ends
    float radialMask = smoothstep(0.16, 0.96, radialDist);
    float whiteOpacity = radialMask * 0.50;

    // Greenish state: 90% overall opacity everywhere
    float greenOpacity = 0.90;

    float stageOpacity = mix(whiteOpacity, greenOpacity, uGreenFactor);

    // Un-premultiply color cleanly from the FBO while avoiding 8-bit quantization spikes
    vec3 rgb = clamp(particleTex.rgb / max(particleTex.a, 0.004), 0.0, 1.0);
    float outAlpha = clamp(particleTex.a * stageOpacity, 0.0, 1.0);

    gl_FragColor = vec4(rgb, outAlpha);
  }
`;

export class RealisticParticleEngine {
  private canvas: HTMLCanvasElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private renderTarget: THREE.WebGLRenderTarget;

  private postScene: THREE.Scene;
  private postCamera: THREE.OrthographicCamera;
  private postMaterial: THREE.ShaderMaterial;

  private points: THREE.Points;
  private geometry: THREE.BufferGeometry;
  private material: THREE.ShaderMaterial;

  // Physics state arrays
  private positions: Float32Array;
  private velocities: Float32Array;
  private targets: Float32Array;
  private scatterDirs: Float32Array;
  private colors: Float32Array;
  private speeds: Float32Array;
  private masses: Float32Array;
  private invMasses: Float32Array;
  private seeds: Float32Array;
  private isHalo: Float32Array;
  private luminances: Float32Array;

  private particleCount: number;
  private prevMouseX = 0.5;
  private prevMouseY = 0.5;
  private prevScroll = 0;
  private lastTimestamp = 0;
  private disposed = false;
  private lastShadowMode: 'white' | 'green' | '' = '';

  // Reusable math objects (zero GC churn per frame)
  private inverseQuat = new THREE.Quaternion();
  private cursorLocal = new THREE.Vector3();
  private cursorVelLocal = new THREE.Vector3();
  private gravityLocal = new THREE.Vector3();

  constructor(canvas: HTMLCanvasElement, particleCount: number = DEFAULT_PARTICLE_COUNT) {
    this.canvas = canvas;
    this.particleCount = particleCount;

    const isLightDevice =
      document.documentElement.classList.contains('low-end-device') || window.innerWidth <= 1024;

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: !isLightDevice,
      powerPreference: isLightDevice ? 'low-power' : 'high-performance',
    });
    const dpr = isLightDevice ? 1 : Math.min(window.devicePixelRatio || 1, 1.35);
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setClearColor(0x000000, 0);

    this.scene = new THREE.Scene();
    const aspect = window.innerWidth / Math.max(1, window.innerHeight);
    this.camera = new THREE.PerspectiveCamera(55, aspect, 0.1, 450);
    // Pull camera back gracefully on portrait phones so the full 3D emblem stays centered & unclipped
    this.camera.position.set(0, 0, aspect < 0.78 ? 118 : aspect < 1.0 ? 100 : 88);

    // Offscreen FBO for clean composited radial masking & exact opacity control
    this.renderTarget = new THREE.WebGLRenderTarget(
      Math.max(1, Math.floor(window.innerWidth * dpr)),
      Math.max(1, Math.floor(window.innerHeight * dpr)),
      {
        minFilter: THREE.LinearFilter,
        magFilter: THREE.LinearFilter,
        format: THREE.RGBAFormat,
        depthBuffer: false,
        stencilBuffer: false,
      }
    );

    this.postScene = new THREE.Scene();
    this.postCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.postMaterial = new THREE.ShaderMaterial({
      uniforms: {
        tParticles: { value: this.renderTarget.texture },
        uGreenFactor: { value: 0.0 },
      },
      vertexShader: COMPOSITE_VERTEX_SHADER,
      fragmentShader: COMPOSITE_FRAGMENT_SHADER,
      transparent: true,
      depthTest: false,
      depthWrite: false,
    });
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.postMaterial);
    this.postScene.add(quad);

    // Synchronously decode the exact Dharmaraja ICT outline formation
    const outline = getDharmarajaOutlineData();
    const outlinePts = outline.points;
    const outlineTotal = outline.count;

    const count = this.particleCount;
    // Map up to 1-to-1 with every exact outline coordinate on desktop, or an evenly stratified full-logo
    // slice on mobile/tablet while reserving ~12.5% for ambient atmospheric halo motes
    const coreCount = Math.min(outlineTotal, Math.floor(count * 0.875));

    // Allocate typed arrays for physics simulation
    this.positions = new Float32Array(count * 3);
    this.velocities = new Float32Array(count * 3);
    this.targets = new Float32Array(count * 3);
    this.scatterDirs = new Float32Array(count * 3);
    this.colors = new Float32Array(count * 3);
    this.speeds = new Float32Array(count);
    this.masses = new Float32Array(count);
    this.invMasses = new Float32Array(count);
    this.seeds = new Float32Array(count);
    this.isHalo = new Float32Array(count);
    this.luminances = new Float32Array(count);
    const sizes = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      const idx = i * 3;
      const seed = Math.random();
      this.seeds[i] = seed;

      // Natural outward 3D dispersion vectors for the start/end atmospheric cloud
      const sTheta = Math.random() * Math.PI * 2;
      const sPhi = Math.acos(2 * Math.random() - 1);
      const sDist = 18 + Math.random() * 44;
      const sx = Math.sin(sPhi) * Math.cos(sTheta) * sDist * 1.28;
      const sy = Math.sin(sPhi) * Math.sin(sTheta) * sDist * 0.88;
      const sz = Math.cos(sPhi) * sDist * 0.65;
      this.scatterDirs[idx] = sx;
      this.scatterDirs[idx + 1] = sy;
      this.scatterDirs[idx + 2] = sz;

      let tx: number;
      let ty: number;
      let tz: number;

      if (i < coreCount) {
        // Stratified coordinate from Dharmaraja ICT outline formation (preserves full outline at any particle budget)
        const pIdx = Math.min(outlineTotal - 1, Math.floor((i * outlineTotal) / coreCount)) * 3;
        const ox = outlinePts[pIdx] * OUTLINE_WORLD_SCALE;
        const oy = outlinePts[pIdx + 1] * OUTLINE_WORLD_SCALE;
        const lum = outlinePts[pIdx + 2];

        tx = ox;
        ty = oy;
        // Subtle sculpted 3D relief depth weighted by luminance so strokes stay razor-sharp in 3D rotation
        tz = (Math.random() - 0.5) * (1.4 + lum * 2.2);

        this.isHalo[i] = 0.0;
        this.luminances[i] = lum;
        this.masses[i] = 0.72 + Math.pow(Math.random(), 1.25) * 0.88;
        this.invMasses[i] = 1.0 / this.masses[i];

        // Crisp high-definition grain sizing for accurate outline strokes
        const rSize = Math.random();
        sizes[i] = rSize > 0.94 ? 1.38 + Math.random() * 0.55 : 0.72 + Math.pow(rSize, 1.35) * 0.62;
      } else {
        // Ambient 3D atmospheric halo motes orbiting the emblem
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(2 * Math.random() - 1);
        const rad = 36 + Math.random() * 34;
        tx = rad * Math.sin(phi) * Math.cos(theta) * 1.15;
        ty = rad * Math.sin(phi) * Math.sin(theta) * 0.85;
        tz = rad * Math.cos(phi) * 0.65;

        this.isHalo[i] = 1.0;
        this.luminances[i] = 0.75 + Math.random() * 0.25;
        this.masses[i] = 0.65 + Math.pow(Math.random(), 1.3) * 1.35;
        this.invMasses[i] = 1.0 / this.masses[i];

        const rSize = Math.random();
        sizes[i] = rSize > 0.82 ? 1.75 + Math.random() * 1.35 : 0.7 + Math.pow(rSize, 1.4) * 1.1;
      }

      this.targets[idx] = tx;
      this.targets[idx + 1] = ty;
      this.targets[idx + 2] = tz;

      // Start already gracefully dispersed in the initial white atmospheric state (zero startup pop)
      this.positions[idx] = tx * 1.42 + sx;
      this.positions[idx + 1] = ty * 1.42 + sy;
      this.positions[idx + 2] = tz + sz;

      // Pure luminous white at startup
      this.colors[idx] = 1.0;
      this.colors[idx + 1] = 1.0;
      this.colors[idx + 2] = 1.0;
    }

    this.geometry = new THREE.BufferGeometry();
    this.geometry.setAttribute('position', new THREE.BufferAttribute(this.positions, 3));
    this.geometry.setAttribute('aColor', new THREE.BufferAttribute(this.colors, 3));
    this.geometry.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    this.geometry.setAttribute('aSeed', new THREE.BufferAttribute(this.seeds, 1));
    this.geometry.setAttribute('aSpeed', new THREE.BufferAttribute(this.speeds, 1));
    this.geometry.setAttribute('aIsHalo', new THREE.BufferAttribute(this.isHalo, 1));
    this.geometry.setAttribute('aLuminance', new THREE.BufferAttribute(this.luminances, 1));

    this.material = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uPixelRatio: { value: dpr },
        uGreenFactor: { value: 0 },
      },
      vertexShader: PARTICLE_VERTEX_SHADER,
      fragmentShader: PARTICLE_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      blending: THREE.NormalBlending,
    });

    this.points = new THREE.Points(this.geometry, this.material);
    this.scene.add(this.points);
  }

  public resize() {
    if (this.disposed) return;
    const width = window.innerWidth;
    const height = Math.max(1, window.innerHeight);
    const isLightDevice =
      document.documentElement.classList.contains('low-end-device') || width <= 1024;
    const dpr = isLightDevice ? 1 : Math.min(window.devicePixelRatio || 1, 1.35);
    const aspect = width / height;

    this.camera.aspect = aspect;
    this.camera.position.z = aspect < 0.78 ? 118 : aspect < 1.0 ? 100 : 88;
    this.camera.updateProjectionMatrix();
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(width, height);
    this.renderTarget.setSize(Math.max(1, Math.floor(width * dpr)), Math.max(1, Math.floor(height * dpr)));
    this.material.uniforms.uPixelRatio.value = dpr;
  }

  public update(nowMs: number, time: number, stage: ParticleStageState) {
    if (this.disposed) return;

    const dt =
      this.lastTimestamp > 0 ? Math.min(0.033, Math.max(0.004, (nowMs - this.lastTimestamp) / 1000)) : 0.016;
    this.lastTimestamp = nowMs;

    const mid = stage.middleBlend;
    const bot = stage.bottomBlend;
    const tiltX = stage.tiltX ?? 0;
    const tiltY = stage.tiltY ?? 0;
    const shakeImpulse = stage.shakeImpulse ?? 0;
    const touchActive = stage.touchActive ?? false;
    const pinchScale = stage.pinchScale ?? 1.0;

    // Synchronized greenness factor: 0 at start & bottom finale (white + radial mask), 1 in middle (greenish + 90% overall)
    const greenFactor = Math.max(0, Math.min(1, mid * (1 - bot)));

    // Smoothly rotate & scale particle sculpture (fuses scroll, pointer, and natural gyro tilt)
    const scrollAngleY = stage.scrollProgress * Math.PI * 2.5 + time * 0.24;
    const scrollAngleX =
      Math.sin(stage.scrollProgress * Math.PI * 2) * 0.32 + (stage.mouseY - 0.5) * 0.35 + tiltY * 0.38;
    this.points.rotation.y = scrollAngleY + (stage.mouseX - 0.5) * 0.45 + tiltX * 0.52;
    this.points.rotation.x = scrollAngleX;
    this.points.rotation.z = -tiltX * 0.14;

    const zoomScale = (0.86 + mid * 0.40) * pinchScale;
    this.points.scale.set(zoomScale, zoomScale, zoomScale);

    // Update canvas drop-shadow aura only when stage polarity crosses threshold
    const shadowMode: 'white' | 'green' = bot <= 0.45 && mid > 0.35 ? 'green' : 'white';
    if (shadowMode !== this.lastShadowMode) {
      this.lastShadowMode = shadowMode;
      this.canvas.style.filter =
        shadowMode === 'green'
          ? 'drop-shadow(0 0 22px rgba(4, 120, 87, 0.45))'
          : 'drop-shadow(0 0 20px rgba(255, 255, 255, 0.25))';
    }

    // Map cursor & cursor velocity into local particle-cloud space for genuine 3D fluid repulsion + vortex wake
    const camZ = this.camera.position.z;
    const worldHalfH = Math.tan(THREE.MathUtils.degToRad(55 * 0.5)) * camZ;
    const worldHalfW = worldHalfH * this.camera.aspect;

    const cursorWorldX = (stage.mouseX * 2 - 1) * worldHalfW;
    const cursorWorldY = -(stage.mouseY * 2 - 1) * worldHalfH;

    const rawVelX = (stage.mouseX - this.prevMouseX) / dt;
    const rawVelY = (stage.mouseY - this.prevMouseY) / dt;
    this.prevMouseX = stage.mouseX;
    this.prevMouseY = stage.mouseY;

    const scrollVel = THREE.MathUtils.clamp((stage.scrollProgress - this.prevScroll) / dt, -2.5, 2.5);
    this.prevScroll = stage.scrollProgress;

    this.inverseQuat.setFromEuler(this.points.rotation).invert();
    this.cursorLocal.set(cursorWorldX / zoomScale, cursorWorldY / zoomScale, 0).applyQuaternion(this.inverseQuat);
    this.cursorVelLocal
      .set(
        THREE.MathUtils.clamp(rawVelX * 18, -45, 45),
        THREE.MathUtils.clamp(-rawVelY * 18, -45, 45),
        0
      )
      .applyQuaternion(this.inverseQuat);

    // Real physical gravity tilt vector rotated into particle local space (from mobile/tablet gyroscope)
    const gravityStrength = 26.0 * (1.0 - greenFactor * 0.42);
    this.gravityLocal
      .set(tiltX * gravityStrength, -tiltY * gravityStrength, 0)
      .applyQuaternion(this.inverseQuat);

    const cx = this.cursorLocal.x;
    const cy = this.cursorLocal.y;
    const cz = this.cursorLocal.z;
    const cvx = this.cursorVelLocal.x;
    const cvy = this.cursorVelLocal.y;
    const cvz = this.cursorVelLocal.z;
    const gx = this.gravityLocal.x;
    const gy = this.gravityLocal.y;
    const gz = this.gravityLocal.z;
    const cursorSpeed = Math.hypot(cvx, cvy, cvz);

    // Next-gen smooth physics tuning:
    // - Start & End: airy ambient white drift across the outer radial mask
    // - Middle: crisp, velvety spring convergence locking accurately onto the exact Dharmaraja ICT outline
    const scatterWeight = 1 - greenFactor;
    const coreSpringStiffness = 5.4 + greenFactor * 16.5;
    const haloSpringStiffness = 4.6 + greenFactor * 6.8;
    const dampingFactor = Math.exp(-(3.1 + greenFactor * 2.1) * dt);

    const baseTurbulence = 4.5 + Math.abs(scrollVel) * 14.0 + shakeImpulse * 36.0;
    // Keep core emblem lines ultra-clean and readable when formed while halo stays fluid & alive
    const coreTurbulenceAmp = baseTurbulence * (1.0 - greenFactor * 0.68) + greenFactor * 2.1;
    const haloTurbulenceAmp = baseTurbulence + greenFactor * 7.8;

    const tFlow = time * (0.82 + greenFactor * 0.65);
    const interactRadius = touchActive ? 23.0 : 18.0;
    const interactRadiusSq = interactRadius * interactRadius;
    const scrollDraftY = scrollVel * 24.0;

    const pos = this.positions;
    const vel = this.velocities;
    const tgt = this.targets;
    const sDir = this.scatterDirs;
    const col = this.colors;
    const spd = this.speeds;
    const masses = this.masses;
    const invMasses = this.invMasses;
    const seeds = this.seeds;
    const haloArr = this.isHalo;
    const lumArr = this.luminances;
    const count = this.particleCount;

    for (let i = 0; i < count; i++) {
      const idx = i * 3;
      const seed = seeds[i];
      const mass = masses[i];
      const invMass = invMasses[i];
      const halo = haloArr[i];
      const lum = lumArr[i];

      const txBase = tgt[idx];
      const tyBase = tgt[idx + 1];
      const tzBase = tgt[idx + 2];

      // Scattered atmospheric cloud at start/end (reaching into outer ends where radial mask is 50%)
      // Pulling cleanly & accurately into the 3D Dharmaraja ICT outline in the middle
      const expand = 1.0 + scatterWeight * 0.42;
      const goalX = txBase * expand + sDir[idx] * scatterWeight;
      const goalY = tyBase * expand + sDir[idx + 1] * scatterWeight;
      const goalZ = tzBase + sDir[idx + 2] * scatterWeight;

      const px = pos[idx];
      const py = pos[idx + 1];
      const pz = pos[idx + 2];

      const springK = halo > 0.5 ? haloSpringStiffness : coreSpringStiffness;
      const turbAmp = halo > 0.5 ? haloTurbulenceAmp : coreTurbulenceAmp;
      const gravScale = (0.65 + mass * 0.35) * (halo > 0.5 ? 1.15 : 0.72);

      // 1) Hooke's law spring restoring force + natural physical gravity tilt (proportional to mass)
      let ax = (goalX - px) * springK * invMass + gx * gravScale;
      let ay = (goalY - py) * springK * invMass + gy * gravScale;
      let az = (goalZ - pz) * springK * invMass + gz * gravScale;

      // 2) Analytical 3D curl-like fluid turbulence field (realistic eddies & atmospheric currents)
      const nx = px * 0.048;
      const ny = py * 0.048;
      const nz = pz * 0.048;
      const phase = seed * 6.2831853;
      const curlX = Math.sin(ny * 1.65 + tFlow + phase) * Math.cos(nz * 1.25 - tFlow * 0.7);
      const curlY = Math.sin(nz * 1.65 - tFlow * 0.85 + phase) * Math.cos(nx * 1.25 + tFlow * 0.75);
      const curlZ = Math.sin(nx * 1.65 + tFlow * 0.75 + phase) * Math.cos(ny * 1.25 - tFlow * 0.65);

      ax += curlX * turbAmp * invMass;
      ay += (curlY * turbAmp + scrollDraftY * (halo > 0.5 ? 1.15 : 0.65)) * invMass;
      az += curlZ * turbAmp * 0.85 * invMass;

      // 2b) Accelerometer kinetic nudge/shake radial ripple
      if (shakeImpulse > 0.02) {
        const radialBurst = shakeImpulse * 48.0 * invMass;
        ax += Math.cos(phase * 2.0 + time) * radialBurst;
        ay += Math.sin(phase * 3.0 - time) * radialBurst;
        az += Math.sin(phase - time * 1.4) * radialBurst * 0.75;
      }

      // 3) 3D Pointer / Touch physical repulsion + vortex swirl + fluid wake drag
      const dx = px - cx;
      const dy = py - cy;
      const dz = (pz - cz) * 0.65;
      const distSq = dx * dx + dy * dy + dz * dz;

      if (distSq < interactRadiusSq && distSq > 0.001) {
        const dist = Math.sqrt(distSq);
        const falloff = 1.0 - dist / interactRadius;
        const falloffSq = falloff * falloff;
        const touchBoost = touchActive ? 1.45 : 1.0;
        const repulse = (22.0 * touchBoost + cursorSpeed * 1.65) * falloffSq * invMass;
        const invDist = 1.0 / dist;

        // Radial pressure + smooth vortex swirl + pointer wake
        ax += dx * invDist * repulse + -dy * invDist * repulse * 0.3 + cvx * falloffSq * 1.4 * invMass;
        ay += dy * invDist * repulse + dx * invDist * repulse * 0.3 + cvy * falloffSq * 1.4 * invMass;
        az += dz * invDist * repulse * 0.7 + cvz * falloffSq * 0.9 * invMass;
      }

      // 4) Symplectic Euler integration with exponential aerodynamic drag
      const nvx = (vel[idx] + ax * dt) * dampingFactor;
      const nvy = (vel[idx + 1] + ay * dt) * dampingFactor;
      const nvz = (vel[idx + 2] + az * dt) * dampingFactor;

      vel[idx] = nvx;
      vel[idx + 1] = nvy;
      vel[idx + 2] = nvz;

      pos[idx] = px + nvx * dt;
      pos[idx + 1] = py + nvy * dt;
      pos[idx + 2] = pz + nvz * dt;

      spd[i] = Math.sqrt(nvx * nvx + nvy * nvy + nvz * nvz);

      // 5) Stage-reactive authentic color blending:
      //    Start & End: Pure luminous white (0.90..1.0 natural shimmer)
      //    Middle: Two-tone moving Dark Emerald Green (#065f46 -> #047857) & Dark Pine Green (#052e16 -> #064e3b)
      const lumTone = 0.84 + lum * 0.16;
      const whiteLum = (0.9 + seed * 0.1) * lumTone;
      const flowWave = 0.5 + 0.5 * Math.sin(time * 2.4 + txBase * 0.11 + tyBase * 0.11 + seed * 5.0);
      const isEmeraldShade = ((seed + flowWave * 0.45) % 1) > 0.45;

      let midR: number;
      let midG: number;
      let midB: number;
      if (isEmeraldShade) {
        midR = (0.02 + flowWave * 0.02) * lumTone;
        midG = (0.28 + flowWave * 0.16) * lumTone;
        midB = (0.18 + flowWave * 0.10) * lumTone;
      } else {
        midR = (0.015 + flowWave * 0.015) * lumTone;
        midG = (0.15 + flowWave * 0.11) * lumTone;
        midB = (0.09 + flowWave * 0.07) * lumTone;
      }

      col[idx] = whiteLum * (1 - greenFactor) + midR * greenFactor;
      col[idx + 1] = whiteLum * (1 - greenFactor) + midG * greenFactor;
      col[idx + 2] = whiteLum * (1 - greenFactor) + midB * greenFactor;
    }

    (this.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    (this.geometry.attributes.aColor as THREE.BufferAttribute).needsUpdate = true;
    (this.geometry.attributes.aSpeed as THREE.BufferAttribute).needsUpdate = true;

    this.material.uniforms.uTime.value = time;
    this.material.uniforms.uGreenFactor.value = greenFactor;
    this.postMaterial.uniforms.uGreenFactor.value = greenFactor;

    // Pass 1: Render realistic physics particles into offscreen RGBA render target
    this.renderer.setRenderTarget(this.renderTarget);
    this.renderer.clear();
    this.renderer.render(this.scene, this.camera);

    // Pass 2: Composite onto screen with exact radial mask (0% center -> 50% ends when white; 90% overall when greenish)
    this.renderer.setRenderTarget(null);
    this.renderer.clear();
    this.renderer.render(this.postScene, this.postCamera);
  }

  public dispose() {
    this.disposed = true;
    this.geometry.dispose();
    this.material.dispose();
    this.postMaterial.dispose();
    this.renderTarget.dispose();
    this.renderer.dispose();
  }
}
