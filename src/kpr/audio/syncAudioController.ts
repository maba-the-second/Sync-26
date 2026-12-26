export const SYNC_AUDIO_URL =
  './images/remote/ict day (mastered)1 (1).wav';

export const LIAH_AUDIO_URL =
  './images/remote/sync GTA 6 versionmp3.mp3';

export const LOADING_LOOP_END_SEC = 1.45;
export const REST_FLOOR = 6;
export const BAND_RANGES: ReadonlyArray<readonly [number, number]> = [
  [1, 5],
  [6, 20],
  [21, 85],
  [86, 260],
];

export interface Song2Cue {
  start: number;
  end: number;
  mode: number;
  synth: number;
  drum: number;
  glitch: number;
  hype: number;
  shift: number;
  disco?: number;
  sun?: number;
  storm?: number;
  lyric: string;
}

export const SONG2_TIMELINE: ReadonlyArray<Song2Cue> = [
  { start: 0.0, end: 6.5, mode: 0, synth: 0.75, drum: 0.0, glitch: 0.0, hype: 0.25, shift: -0.02, lyric: '' },
  { start: 6.5, end: 13.5, mode: 1, synth: 0.85, drum: 0.05, glitch: 0.15, hype: 0.4, shift: 0.03, lyric: '' },
  { start: 13.5, end: 26.5, mode: 1, synth: 0.92, drum: 0.2, glitch: 0.22, hype: 0.72, shift: 0.06, lyric: 'SYNC' },
  { start: 26.5, end: 36.5, mode: 3, synth: 0.95, drum: 1.35, glitch: 0.0, hype: 1.0, shift: 0.08, lyric: '' },
  { start: 36.5, end: 51.5, mode: 2, synth: 0.65, drum: 0.88, glitch: 0.0, hype: 0.55, shift: -0.04, disco: 1.0, lyric: '' },
  { start: 51.5, end: 67.0, mode: 2, synth: 0.8, drum: 1.05, glitch: 0.0, hype: 0.75, shift: 0.02, disco: 0.85, lyric: '' },
  { start: 67.0, end: 70.5, mode: 2, synth: 0.92, drum: 1.15, glitch: 0.0, hype: 0.9, shift: 0.04, disco: 0.8, lyric: '♪ Only love never hesitates ♪' },
  { start: 70.5, end: 74.2, mode: 2, synth: 0.92, drum: 1.15, glitch: 0.0, hype: 0.9, shift: 0.05, disco: 0.8, lyric: '♪ Only trust has a price to pay ♪' },
  { start: 74.2, end: 78.0, mode: 1, synth: 0.94, drum: 1.12, glitch: 0.0, hype: 0.92, shift: 0.07, disco: 0.7, lyric: '♪ Like a flower in a hurricane ♪' },
  { start: 78.0, end: 82.0, mode: 3, synth: 1.15, drum: 1.2, glitch: 0.0, hype: 1.1, shift: 0.14, sun: 1.0, lyric: '♪ We see the sun rise into another day ♪' },
  { start: 82.0, end: 85.5, mode: 2, synth: 1.0, drum: 1.22, glitch: 0.0, hype: 0.98, shift: 0.05, disco: 0.85, lyric: '♪ Only love never hesitates ♪' },
  { start: 85.5, end: 89.2, mode: 2, synth: 1.0, drum: 1.22, glitch: 0.0, hype: 0.98, shift: 0.06, disco: 0.85, lyric: '♪ Only trust has a price to pay ♪' },
  { start: 89.2, end: 93.0, mode: 1, synth: 1.02, drum: 1.2, glitch: 0.0, hype: 1.0, shift: 0.08, disco: 0.75, lyric: '♪ Like a flower in a hurricane ♪' },
  { start: 93.0, end: 97.5, mode: 3, synth: 1.05, drum: 1.28, glitch: 0.0, hype: 1.05, shift: 0.03, lyric: '♪ I will die before I walk away, walk away ♪' },
  { start: 97.5, end: 101.0, mode: 3, synth: 0.78, drum: 1.38, glitch: 0.35, hype: 0.88, shift: -0.1, storm: 1.0, lyric: '♪ Thunder crashes ♪' },
  { start: 101.0, end: 104.5, mode: 3, synth: 0.82, drum: 1.35, glitch: 0.3, hype: 0.88, shift: -0.08, storm: 0.95, lyric: '♪ Floods and flashes ♪' },
  { start: 104.5, end: 108.0, mode: 1, synth: 0.72, drum: 1.22, glitch: 0.12, hype: 0.76, shift: -0.09, storm: 0.55, lyric: '♪ In my heart is aching ♪' },
  { start: 108.0, end: 112.5, mode: 1, synth: 0.7, drum: 1.18, glitch: 0.1, hype: 0.72, shift: -0.07, storm: 0.45, lyric: "♪ 'Til I'm washed away once more ♪" },
  { start: 112.5, end: 128.0, mode: 1, synth: 0.92, drum: 1.22, glitch: 0.15, hype: 0.96, shift: 0.05, lyric: '' },
  { start: 128.0, end: 131.5, mode: 2, synth: 0.84, drum: 1.02, glitch: 0.0, hype: 0.78, shift: 0.02, disco: 0.9, lyric: "♪ Let's take it fast, just like a flash ♪" },
  { start: 131.5, end: 135.2, mode: 2, synth: 0.86, drum: 1.04, glitch: 0.0, hype: 0.8, shift: 0.03, disco: 0.9, lyric: "♪ And in a moment, we'll be gone like a second chance ♪" },
  { start: 135.2, end: 139.0, mode: 2, synth: 0.88, drum: 1.06, glitch: 0.0, hype: 0.84, shift: 0.04, disco: 0.9, lyric: "♪ You and me, we don't let this life go rushing past ♪" },
  { start: 139.0, end: 143.5, mode: 3, synth: 1.02, drum: 1.3, glitch: 0.18, hype: 1.05, shift: 0.08, lyric: "♪ (Oh) I'll live it to the very last breath ♪" },
  { start: 143.5, end: 150.8, mode: 1, synth: 0.58, drum: 0.04, glitch: 0.0, hype: 0.35, shift: -0.05, disco: 0.5, lyric: '' },
  { start: 150.8, end: 154.2, mode: 2, synth: 0.96, drum: 1.24, glitch: 0.0, hype: 0.96, shift: 0.04, disco: 0.85, lyric: '♪ Only love never hesitates ♪' },
  { start: 154.2, end: 158.0, mode: 2, synth: 0.96, drum: 1.24, glitch: 0.0, hype: 0.96, shift: 0.05, disco: 0.85, lyric: '♪ Only trust has a price to pay ♪' },
  { start: 158.0, end: 161.8, mode: 1, synth: 0.98, drum: 1.22, glitch: 0.0, hype: 0.98, shift: 0.07, disco: 0.75, lyric: '♪ Like a flower in a hurricane ♪' },
  { start: 161.8, end: 165.8, mode: 3, synth: 1.2, drum: 1.28, glitch: 0.0, hype: 1.15, shift: 0.15, sun: 1.0, lyric: '♪ We see the sun rise into another day ♪' },
  { start: 165.8, end: 169.5, mode: 3, synth: 1.04, drum: 1.34, glitch: 0.0, hype: 1.04, shift: 0.05, disco: 0.85, lyric: '♪ Only love never hesitates ♪' },
  { start: 169.5, end: 173.2, mode: 3, synth: 1.04, drum: 1.34, glitch: 0.0, hype: 1.04, shift: 0.06, disco: 0.85, lyric: '♪ Only trust has a price to pay ♪' },
  { start: 173.2, end: 177.0, mode: 1, synth: 1.06, drum: 1.3, glitch: 0.0, hype: 1.04, shift: 0.08, disco: 0.75, lyric: '♪ Like a flower in a hurricane ♪' },
  { start: 177.0, end: 181.5, mode: 3, synth: 1.08, drum: 1.36, glitch: 0.0, hype: 1.08, shift: 0.04, lyric: '♪ I will die before I walk away, walk away ♪' },
  { start: 181.5, end: 186.2, mode: 1, synth: 0.82, drum: 0.88, glitch: 0.0, hype: 0.68, shift: -0.06, lyric: "♪ ('Cause you know) You know I think about it now and then (Uh-huh) ♪" },
  { start: 186.2, end: 189.8, mode: 1, synth: 0.84, drum: 0.88, glitch: 0.0, hype: 0.7, shift: -0.05, lyric: '♪ Is it a matter of not if, but when? (Uh-huh) ♪' },
  { start: 189.8, end: 193.6, mode: 1, synth: 0.86, drum: 0.9, glitch: 0.0, hype: 0.72, shift: -0.04, lyric: "♪ Somethin' beautiful comin' to an end (An end) ♪" },
  { start: 193.6, end: 197.2, mode: 1, synth: 0.88, drum: 0.82, glitch: 0.08, hype: 0.78, shift: -0.02, lyric: '♪ And if we ever get there... ♪' },
  { start: 197.2, end: 211.0, mode: 3, synth: 1.12, drum: 1.35, glitch: 0.12, hype: 1.12, shift: 0.09, lyric: '' },
  { start: 211.0, end: 218.2, mode: 1, synth: 1.08, drum: 0.05, glitch: 0.25, hype: 0.95, shift: 0.11, lyric: '' },
  { start: 218.2, end: 225.0, mode: 1, synth: 1.04, drum: 0.92, glitch: 0.0, hype: 0.94, shift: 0.06, lyric: '♪ With the future... ♪' },
  { start: 225.0, end: 234.0, mode: 3, synth: 1.1, drum: 1.32, glitch: 0.22, hype: 1.14, shift: 0.08, lyric: '' },
  { start: 234.0, end: 250.5, mode: 3, synth: 1.22, drum: 1.55, glitch: 0.1, hype: 1.25, shift: 0.12, lyric: '' },
  { start: 250.5, end: 258.0, mode: 3, synth: 1.18, drum: 1.48, glitch: 0.0, hype: 1.2, shift: 0.1, lyric: '♪ With the future... ♪' },
  { start: 258.0, end: 265.5, mode: 3, synth: 1.2, drum: 1.48, glitch: 0.0, hype: 1.22, shift: 0.12, lyric: '♪ Ooh, with the future... ♪' },
  { start: 265.5, end: 281.0, mode: 3, synth: 1.18, drum: 1.45, glitch: 0.12, hype: 1.2, shift: 0.09, lyric: '' },
  { start: 281.0, end: 296.0, mode: 3, synth: 1.25, drum: 1.52, glitch: 0.08, hype: 1.28, shift: 0.13, lyric: '' },
  { start: 296.0, end: 311.5, mode: 1, synth: 1.14, drum: 1.38, glitch: 0.0, hype: 1.12, shift: 0.05, lyric: '' },
  { start: 311.5, end: 327.0, mode: 1, synth: 0.86, drum: 0.48, glitch: 0.1, hype: 0.74, shift: -0.03, lyric: '' },
  { start: 327.0, end: 342.0, mode: 3, synth: 1.24, drum: 1.55, glitch: 0.08, hype: 1.26, shift: 0.12, lyric: '' },
  { start: 342.0, end: 357.0, mode: 3, synth: 1.22, drum: 1.48, glitch: 0.0, hype: 1.22, shift: 0.11, lyric: '♪ Ooh, with the future... ♪' },
  { start: 357.0, end: 372.5, mode: 1, synth: 0.76, drum: 0.32, glitch: 0.0, hype: 0.45, shift: -0.05, lyric: '' },
  { start: 372.5, end: 395.0, mode: 0, synth: 0.55, drum: 0.0, glitch: 0.0, hype: 0.22, shift: -0.08, lyric: '' },
];

export interface AudioEnergyState {
  sub: number;
  low: number;
  mid: number;
  high: number;
  overall: number;
  beatImpulse: number;
  fluxImpulse: number;
  prevSub: number;
  lastBeatTime: number;
  prevBands: [number, number, number, number];
  bandDeltas: [number, number, number, number];
  stageIndex: number;
  stageColorShift: number;
  synthGlow: number;
  drumEnergy: number;
  glitchIntensity: number;
  hypeBoost: number;
  volumeGainAdapter: number;
  solarBrightness: number;
  stormFlash: number;
  discoGroove: number;
  firePatternMode: number;
  drumHit: number;
  synthPresence: number;
  energyTrend: number;
  spectrum16: number[];
}

export interface SyncAudioSnapshot {
  isPlaying: boolean;
  isMuted: boolean;
  hasActiveAudioOutput: boolean;
  currentTrackIndex: 0 | 1;
  liahUnlocked: boolean;
  loadingPhaseActive: boolean;
  masterVolume: number;
  activeLyric: string;
  lockHintMessage: string;
}

type StateListener = (snap: SyncAudioSnapshot) => void;

class SyncAudioController {
  private audioCtx: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private dataArray: Uint8Array<ArrayBuffer> | null = null;
  private audioElement: HTMLAudioElement | null = null;
  private mediaSource: MediaElementAudioSourceNode | null = null;

  public isPlaying = false;
  public isMuted = false;
  public hasActiveAudioOutput = false;
  public currentTrackIndex: 0 | 1 = 0;
  public liahUnlocked = false;
  public loadingPhaseActive = true;
  public heroEntered = false;
  public masterVolume = 0.85;
  public activeLyric = '';
  public lockHintMessage = '';

  private silenceDuration = 0;
  private userPausedManually = false;
  private userManuallySeeked = false;
  private lockHintTimer: number | null = null;
  private listeners = new Set<StateListener>();

  private bandFloor: [number, number, number, number] = [40, 35, 20, 10];
  private bandPeak: [number, number, number, number] = [180, 165, 130, 95];
  private rawBandPrev: [number, number, number, number] = [0, 0, 0, 0];
  private slowOverall = 0.25;

  public readonly barPhysics = [0, 1, 2, 3].map(() => ({
    current: REST_FLOOR,
    velocity: 0,
  }));

  public readonly audioEnergy: AudioEnergyState = {
    sub: 0,
    low: 0,
    mid: 0,
    high: 0,
    overall: 0,
    beatImpulse: 0,
    fluxImpulse: 0,
    prevSub: 0,
    lastBeatTime: 0,
    prevBands: [0, 0, 0, 0],
    bandDeltas: [0, 0, 0, 0],
    stageIndex: 0,
    stageColorShift: 0,
    synthGlow: 0.35,
    drumEnergy: 0,
    glitchIntensity: 0,
    hypeBoost: 0,
    volumeGainAdapter: 1.0,
    solarBrightness: 0,
    stormFlash: 0,
    discoGroove: 0,
    firePatternMode: 0,
    drumHit: 0,
    synthPresence: 0,
    energyTrend: 0,
    spectrum16: new Array(16).fill(0),
  };

  private highDetailMode = false;

  public setVisualizerDetail(highDetail: boolean): void {
    if (this.highDetailMode === highDetail) return;
    this.highDetailMode = highDetail;
    if (this.analyser) {
      const targetSize = highDetail ? 1024 : 256;
      if (this.analyser.fftSize !== targetSize) {
        try {
          this.analyser.fftSize = targetSize;
          this.dataArray = new Uint8Array(new ArrayBuffer(this.analyser.frequencyBinCount));
        } catch {
          // ignore if analyser is locked
        }
      }
    }
  }

  public subscribe(fn: StateListener): () => void {
    this.listeners.add(fn);
    fn(this.getSnapshot());
    return () => {
      this.listeners.delete(fn);
    };
  }

  public getSnapshot(): SyncAudioSnapshot {
    return {
      isPlaying: this.isPlaying,
      isMuted: this.isMuted,
      hasActiveAudioOutput: this.hasActiveAudioOutput,
      currentTrackIndex: this.currentTrackIndex,
      liahUnlocked: this.liahUnlocked,
      loadingPhaseActive: this.loadingPhaseActive,
      masterVolume: this.masterVolume,
      activeLyric: this.activeLyric,
      lockHintMessage: this.lockHintMessage,
    };
  }

  private emit() {
    const snap = this.getSnapshot();
    this.listeners.forEach((fn) => fn(snap));
  }

  public ensureAudioElement(): HTMLAudioElement {
    if (!this.audioElement) {
      const audio = new Audio();
      const ua = typeof navigator !== 'undefined' ? navigator.userAgent : '';
      const isMobileOrIOS =
        /iPhone|iPad|iPod|Android|Mobile/i.test(ua) ||
        (typeof navigator !== 'undefined' && navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
      audio.crossOrigin = 'anonymous';
      audio.src = this.currentTrackIndex === 1 ? LIAH_AUDIO_URL : SYNC_AUDIO_URL;
      audio.loop = this.currentTrackIndex === 1;
      audio.preload = isMobileOrIOS ? 'metadata' : 'auto';
      audio.volume = this.masterVolume;
      audio.muted = this.isMuted;

      audio.addEventListener('play', () => {
        this.isPlaying = true;
        this.emit();
      });

      audio.addEventListener('pause', () => {
        this.isPlaying = false;
        this.hasActiveAudioOutput = false;
        this.emit();
      });

      audio.addEventListener('timeupdate', () => {
        this.enforceTrackLoopWindow();
      });

      audio.addEventListener('ended', () => {
        if (this.currentTrackIndex === 0) {
          audio.currentTime = this.loadingPhaseActive ? 0 : LOADING_LOOP_END_SEC;
          audio.play().catch(() => {});
        } else {
          audio.currentTime = 0;
          audio.play().catch(() => {});
        }
      });

      this.audioElement = audio;
    }
    return this.audioElement;
  }

  public preloadAudio() {
    const audio = this.ensureAudioElement();
    try {
      if (audio.readyState === 0) {
        audio.load();
      }
    } catch {
      // ignore preload errors
    }
  }

  public async attachWebAudioIfRunning(): Promise<boolean> {
    const audio = this.ensureAudioElement();
    try {
      if (!this.audioCtx) {
        const AudioContextClass =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (!AudioContextClass) return false;
        this.audioCtx = new AudioContextClass();
      }

      if (this.audioCtx.state === 'suspended') {
        await this.audioCtx.resume();
      }

      if (this.audioCtx.state !== 'running') {
        // Never route audioElement into a suspended AudioContext (would output total silence)
        return false;
      }

      if (!this.analyser) {
        this.analyser = this.audioCtx.createAnalyser();
        this.analyser.fftSize = this.highDetailMode ? 1024 : 256;
        this.analyser.smoothingTimeConstant = 0.62;
        this.dataArray = new Uint8Array(new ArrayBuffer(this.analyser.frequencyBinCount));
      }

      if (!this.mediaSource) {
        this.mediaSource = this.audioCtx.createMediaElementSource(audio);
        this.mediaSource.connect(this.analyser);
        this.analyser.connect(this.audioCtx.destination);
      }

      return true;
    } catch {
      return false;
    }
  }

  public initAudioContext() {
    this.ensureAudioElement();
    void this.attachWebAudioIfRunning();
  }

  public primeAudioContext() {
    this.preloadAudio();
    void this.attachWebAudioIfRunning();
  }

  public async unlockAudioForHero(): Promise<void> {
    this.preloadAudio();
    await this.attachWebAudioIfRunning();
  }

  public isAudiblyPlaying(): boolean {
    const audio = this.audioElement;
    if (!this.isPlaying || this.isMuted || !audio || audio.paused) return false;
    if (this.mediaSource && this.audioCtx && this.audioCtx.state !== 'running') return false;
    return true;
  }

  public enforceTrackLoopWindow() {
    const audio = this.audioElement;
    if (!audio) return;

    if (this.currentTrackIndex === 0) {
      if (this.loadingPhaseActive) {
        if (audio.currentTime >= LOADING_LOOP_END_SEC) {
          audio.currentTime = 0;
        }
      } else {
        if (audio.duration && Number.isFinite(audio.duration) && audio.duration > LOADING_LOOP_END_SEC + 1) {
          if (audio.currentTime >= audio.duration - 0.08) {
            audio.currentTime = LOADING_LOOP_END_SEC;
            if (this.isPlaying && audio.paused) {
              audio.play().catch(() => {});
            }
          }
        }
      }
    }
  }

  public async completeLoadingPhase(): Promise<boolean> {
    this.loadingPhaseActive = false;
    this.heroEntered = true;
    this.ensureAudioElement();
    this.emit();

    if (!this.userPausedManually && !this.isMuted && !this.isAudiblyPlaying()) {
      return this.startAudioTrack(false);
    }
    return this.isAudiblyPlaying();
  }

  public async startAudioTrack(fromUserGesture = false): Promise<boolean> {
    try {
      if (!fromUserGesture && (this.isMuted || this.userPausedManually)) {
        return false;
      }
      if (fromUserGesture) {
        this.userPausedManually = false;
        this.isMuted = false;
      }
      const audio = this.ensureAudioElement();
      // Only attach Web Audio analyser if AudioContext is actually running so we never trap playback in silence
      await this.attachWebAudioIfRunning();

      if (this.mediaSource && this.audioCtx && this.audioCtx.state !== 'running') {
        try {
          await this.audioCtx.resume();
        } catch {
          // ignore
        }
        if ((this.audioCtx.state as AudioContextState) !== 'running') {
          this.isPlaying = false;
          this.emit();
          return false;
        }
      }

      audio.muted = this.isMuted;
      audio.volume = this.masterVolume;

      if (audio.paused) {
        await audio.play();
      }
      this.isPlaying = !audio.paused;
      this.silenceDuration = 0;
      this.emit();
      return this.isAudiblyPlaying();
    } catch {
      this.isPlaying = false;
      this.emit();
      return false;
    }
  }

  public pauseAudioTrack(manual = true) {
    if (manual) {
      this.userPausedManually = true;
    }
    if (this.audioElement) {
      this.audioElement.pause();
    }
    this.isPlaying = false;
    this.hasActiveAudioOutput = false;
    this.activeLyric = '';
    this.resetEnergy();
    this.emit();
  }

  public setMuted(muted: boolean) {
    this.isMuted = muted;
    if (muted) {
      this.userPausedManually = true;
      if (this.audioElement) {
        this.audioElement.muted = true;
      }
      this.pauseAudioTrack(true);
    } else {
      this.userPausedManually = false;
      if (this.audioElement) {
        this.audioElement.muted = false;
      }
      void this.startAudioTrack(true);
      this.emit();
    }
  }

  public toggleMute() {
    this.setMuted(!this.isMuted);
  }

  public toggleAudioPlayback() {
    if (this.isPlaying) {
      this.pauseAudioTrack(true);
    } else {
      void this.startAudioTrack(true);
    }
  }

  public isUserPausedManually(): boolean {
    return this.userPausedManually || this.isMuted;
  }

  public isLiahPlaying(): boolean {
    return this.currentTrackIndex === 1 && this.isPlaying;
  }

  public showLockHint(message = 'TV SIGNAL LOCKED // CLICK THE RED BUTTON ON THE TV TWICE') {
    this.lockHintMessage = message;
    if (this.lockHintTimer !== null) {
      window.clearTimeout(this.lockHintTimer);
    }
    this.lockHintTimer = window.setTimeout(() => {
      this.lockHintMessage = '';
      this.lockHintTimer = null;
      this.emit();
    }, 3600);
    this.emit();
  }

  public switchSong(trackIdx: 0 | 1) {
    // Strictly block switching to LIAH until unlocked via Card 1 red button double-click
    if (trackIdx === 1 && !this.liahUnlocked) {
      this.showLockHint('CLICK THE RED BUTTON ON THE TV TWICE TO UNLOCK');
      return false;
    }

    this.currentTrackIndex = trackIdx;
    this.userPausedManually = false;
    this.userManuallySeeked = false;
    this.silenceDuration = 0;
    this.activeLyric = '';
    this.lockHintMessage = '';
    this.audioEnergy.solarBrightness = 0;
    this.audioEnergy.stormFlash = 0;
    this.audioEnergy.discoGroove = 0;
    this.audioEnergy.firePatternMode = 0;

    this.initAudioContext();
    const audio = this.audioElement!;
    const targetUrl = trackIdx === 1 ? LIAH_AUDIO_URL : SYNC_AUDIO_URL;
    audio.pause();
    audio.src = targetUrl;
    audio.loop = trackIdx === 1;
    audio.load();

    const startTime = trackIdx === 0 && !this.loadingPhaseActive ? LOADING_LOOP_END_SEC : 0;
    const seekAndPlay = () => {
      if (startTime > 0) {
        try {
          audio.currentTime = startTime;
        } catch {
          // ignore
        }
      }
      void this.startAudioTrack(true);
    };

    if (audio.readyState >= 1) {
      seekAndPlay();
    } else {
      audio.addEventListener('loadedmetadata', seekAndPlay, { once: true });
      void this.startAudioTrack(true);
    }

    this.emit();
    return true;
  }

  public tryNextSong(): { switched: boolean; locked: boolean } {
    if (this.currentTrackIndex === 0 && !this.liahUnlocked) {
      // Keep sync.theme playing uninterrupted and show the TV double-click red button clue
      this.showLockHint('CLICK THE RED BUTTON ON THE TV TWICE TO UNLOCK');
      return { switched: false, locked: true };
    }
    const nextIdx: 0 | 1 = this.currentTrackIndex === 0 ? 1 : 0;
    const switched = this.switchSong(nextIdx);
    return { switched, locked: false };
  }

  public unlockAndPlayLiah() {
    this.liahUnlocked = true;
    this.loadingPhaseActive = false;
    this.userPausedManually = false;
    this.switchSong(1);
  }

  public applyVolume(vol: number) {
    this.masterVolume = Math.max(0, Math.min(1, vol));
    if (this.audioElement) {
      this.audioElement.volume = this.masterVolume;
    }
    this.audioEnergy.volumeGainAdapter =
      this.masterVolume <= 0.01
        ? 0
        : Math.min(1.65, Math.max(0.72, 1.0 / Math.pow(this.masterVolume, 0.32)));
    this.emit();
  }

  public seekRatio(ratio: number) {
    const audio = this.audioElement;
    if (!audio || !audio.duration || !Number.isFinite(audio.duration)) return;
    const clamped = Math.max(0, Math.min(1, ratio));
    this.userManuallySeeked = true;
    if (this.currentTrackIndex === 0 && this.loadingPhaseActive) {
      audio.currentTime = clamped * LOADING_LOOP_END_SEC;
    } else {
      audio.currentTime = clamped * audio.duration;
    }
  }

  public getProgressPercent(): number {
    const audio = this.audioElement;
    if (!audio || !audio.duration || !Number.isFinite(audio.duration) || audio.duration <= 0) {
      return 0;
    }
    return Math.min(100, Math.max(0, (audio.currentTime / audio.duration) * 100));
  }

  private resetEnergy() {
    for (let i = 0; i < 4; i++) {
      this.barPhysics[i].current = REST_FLOOR;
      this.barPhysics[i].velocity = 0;
    }
    this.audioEnergy.sub = 0;
    this.audioEnergy.low = 0;
    this.audioEnergy.mid = 0;
    this.audioEnergy.high = 0;
    this.audioEnergy.overall = 0;
    this.audioEnergy.beatImpulse = 0;
    this.audioEnergy.fluxImpulse = 0;
    this.audioEnergy.drumHit = 0;
    this.audioEnergy.synthPresence = 0;
    this.audioEnergy.energyTrend = 0;
    for (let i = 0; i < 16; i++) {
      this.audioEnergy.spectrum16[i] = 0;
    }
  }

  private updateMusicalTimeline(tSec: number) {
    let stageIdx = 0;
    let colorShift = 0.0;
    let synthGlow = 0.35;
    let drumEnergy = 0.0;
    let glitchIntensity = 0.0;
    let hypeBoost = 0.0;

    if (tSec < 7.0) {
      stageIdx = 0;
      glitchIntensity = 0.72;
      synthGlow = 0.85;
      drumEnergy = 0.05;
      hypeBoost = 0.25;
      colorShift = 0.02;
    } else if (tSec < 13.0) {
      stageIdx = 1;
      glitchIntensity = 0.28;
      synthGlow = 0.62;
      drumEnergy = 0.15;
      hypeBoost = 0.35;
      colorShift = -0.045;
    } else if (tSec < 27.0) {
      stageIdx = 2;
      const build = (tSec - 13.0) / 14.0;
      glitchIntensity = 0.15 * (1.0 - build);
      synthGlow = 0.72 + 0.28 * build;
      drumEnergy = 0.18 * build;
      hypeBoost = 0.35 + 0.65 * build;
      colorShift = 0.035 * build;
    } else if (tSec < 31.0) {
      stageIdx = 3;
      glitchIntensity = 0.0;
      synthGlow = 0.85;
      drumEnergy = 1.25;
      hypeBoost = 0.9;
      colorShift = 0.06;
    } else if (tSec < 36.1) {
      stageIdx = 4;
      const preDropRiser = Math.max(0, (tSec - 32.5) / 3.6);
      glitchIntensity = 0.35 * preDropRiser;
      synthGlow = 0.48 + 0.52 * preDropRiser;
      drumEnergy = 0.35 * (1.0 - preDropRiser * 0.5);
      hypeBoost = 0.2 + 0.85 * Math.pow(preDropRiser, 1.4);
      colorShift = 0.02 + 0.06 * preDropRiser;
    } else if (tSec < 55.0) {
      stageIdx = 5;
      glitchIntensity = 0.0;
      synthGlow = 1.0;
      drumEnergy = 0.22;
      hypeBoost = 1.0;
      colorShift = 0.11;
    } else {
      stageIdx = 6;
      glitchIntensity = 0.0;
      synthGlow = 0.72;
      drumEnergy = 0.82;
      hypeBoost = 0.65;
      colorShift = -0.06;
    }

    this.audioEnergy.stageIndex = stageIdx;
    this.audioEnergy.stageColorShift = colorShift;
    this.audioEnergy.synthGlow = synthGlow;
    this.audioEnergy.drumEnergy = drumEnergy;
    this.audioEnergy.glitchIntensity = glitchIntensity;
    this.audioEnergy.hypeBoost = hypeBoost;
    this.audioEnergy.solarBrightness = 0;
    this.audioEnergy.stormFlash = 0;
    this.audioEnergy.discoGroove = 0;
    this.audioEnergy.firePatternMode = 0;

    if (this.activeLyric !== '') {
      this.activeLyric = '';
      this.emit();
    }
  }

  private updateSong2Timeline(tSec: number) {
    let cue = SONG2_TIMELINE[SONG2_TIMELINE.length - 1];
    for (let i = 0; i < SONG2_TIMELINE.length; i++) {
      if (tSec >= SONG2_TIMELINE[i].start && tSec < SONG2_TIMELINE[i].end) {
        cue = SONG2_TIMELINE[i];
        break;
      }
    }

    this.audioEnergy.firePatternMode = cue.mode || 0;
    this.audioEnergy.synthGlow = cue.synth ?? 0.85;
    this.audioEnergy.drumEnergy = cue.drum ?? 0.9;
    this.audioEnergy.glitchIntensity = cue.glitch ?? 0.0;
    this.audioEnergy.hypeBoost = cue.hype ?? 0.8;
    this.audioEnergy.stageColorShift = (cue.shift ?? 0.0) + 0.03 * Math.sin(tSec * 0.9);
    this.audioEnergy.solarBrightness += ((cue.sun || 0) - this.audioEnergy.solarBrightness) * 0.14;
    this.audioEnergy.stormFlash += ((cue.storm || 0) - this.audioEnergy.stormFlash) * 0.18;
    this.audioEnergy.discoGroove += ((cue.disco || 0) - this.audioEnergy.discoGroove) * 0.16;

    const nextLyric = (cue.lyric || '').trim();
    if (nextLyric !== this.activeLyric) {
      this.activeLyric = nextLyric;
      this.emit();
    }
  }

  public tickFrame(now: number, dt: number): { bandValues: [number, number, number, number]; isSilentDrop: boolean } {
    this.enforceTrackLoopWindow();

    const audio = this.audioElement;
    const isVolumeMuted = this.masterVolume <= 0.01 || Boolean(audio && audio.muted);
    const isStreamStalled = !audio || audio.paused || audio.ended || audio.readyState < 2;

    if (!this.isPlaying || isVolumeMuted || isStreamStalled) {
      this.hasActiveAudioOutput = false;
      this.audioEnergy.sub *= 0.85;
      this.audioEnergy.low *= 0.85;
      this.audioEnergy.mid *= 0.85;
      this.audioEnergy.high *= 0.85;
      this.audioEnergy.overall *= 0.85;
      this.audioEnergy.beatImpulse *= 0.8;
      this.audioEnergy.fluxImpulse *= 0.8;
      this.audioEnergy.solarBrightness *= 0.88;
      this.audioEnergy.stormFlash *= 0.88;
      this.audioEnergy.drumHit *= 0.82;
      this.audioEnergy.synthPresence *= 0.86;
      this.audioEnergy.energyTrend *= 0.85;
      for (let i = 0; i < 16; i++) {
        this.audioEnergy.spectrum16[i] *= 0.84;
      }
      if (this.activeLyric !== '') {
        this.activeLyric = '';
        this.emit();
      }
      for (let i = 0; i < 4; i++) {
        this.barPhysics[i].current += (REST_FLOOR - this.barPhysics[i].current) * (1 - Math.exp(-dt * 12));
        this.barPhysics[i].velocity *= 0.7;
      }
      return { bandValues: [0, 0, 0, 0], isSilentDrop: true };
    }

    const bandValues: [number, number, number, number] = [0, 0, 0, 0];
    let isSilentDrop = false;
    const volAdapter = this.audioEnergy.volumeGainAdapter || 1.0;

    if (this.currentTrackIndex === 0) {
      this.updateMusicalTimeline(audio.currentTime || 0);
    } else {
      this.updateSong2Timeline(audio.currentTime || 0);
    }

    let rawKickTransient = 0;
    let rawSnareTransient = 0;

    if (this.analyser && this.dataArray) {
      this.analyser.getByteFrequencyData(this.dataArray);

      const binScale = this.dataArray.length / 512;
      const meanLimit = Math.max(8, Math.min(this.dataArray.length, Math.round(220 * binScale)));
      let totalEnergySum = 0;
      for (let b = 1; b < meanLimit; b++) {
        totalEnergySum += this.dataArray[b];
      }
      const meanSignal = totalEnergySum / Math.max(1, meanLimit - 1);

      if (meanSignal < 2.2) {
        this.silenceDuration += dt;
      } else {
        this.silenceDuration = 0;
      }
      isSilentDrop = this.silenceDuration > 0.22;
      this.hasActiveAudioOutput = !isSilentDrop;

      const deviceVolCurve = Math.pow(this.masterVolume, 0.42) * volAdapter;
      // Pink-noise tilt compensation so low/sub bands never pin permanently at full height
      const tiltGain = [0.72, 0.80, 1.06, 1.38];

      for (let i = 0; i < 4; i++) {
        const [rawStart, rawEnd] = BAND_RANGES[i];
        const startBin = Math.max(1, Math.floor(rawStart * binScale));
        const endBin = Math.max(startBin, Math.min(this.dataArray.length - 1, Math.ceil(rawEnd * binScale)));
        let sum = 0;
        let peakBin = 0;
        let count = 0;

        for (let b = startBin; b <= endBin && b < this.dataArray.length; b++) {
          const val = this.dataArray[b];
          sum += val;
          if (val > peakBin) peakBin = val;
          count++;
        }

        const avg = count > 0 ? sum / count : 0;
        const blended = i <= 1 ? avg * 0.74 + peakBin * 0.26 : avg * 0.64 + peakBin * 0.36;

        // Adaptive rolling floor & ceiling per band so every band breathes dynamically with the beat
        const floorRate = blended < this.bandFloor[i] ? 6.5 : 1.45;
        this.bandFloor[i] += (blended - this.bandFloor[i]) * (1 - Math.exp(-dt * floorRate));
        const peakRate = blended > this.bandPeak[i] ? 11.0 : 0.75;
        this.bandPeak[i] += (blended - this.bandPeak[i]) * (1 - Math.exp(-dt * peakRate));

        const dynamicSpan = Math.max(26, this.bandPeak[i] - this.bandFloor[i]);
        const adaptiveNorm = Math.max(0, Math.min(1, (blended - this.bandFloor[i] * 0.86) / dynamicSpan));
        const absNorm = Math.max(0, Math.min(1, (blended / 255) * tiltGain[i] * deviceVolCurve));

        // Positive transient onset punch (makes kicks, snares, and synth hits pop distinctly)
        const rawDelta = Math.max(0, (blended - this.rawBandPrev[i]) / 255);
        this.rawBandPrev[i] = blended;
        if (i === 0) rawKickTransient = rawDelta;
        if (i === 1) rawSnareTransient = rawDelta;

        const combined = Math.min(1, absNorm * 0.42 + adaptiveNorm * 0.52 + rawDelta * (i <= 1 ? 1.85 : 1.45));
        // Power curve > 1 creates genuine deep valleys between beats and tall peaks on hits
        const shaped = isSilentDrop ? 0 : Math.min(0.98, Math.pow(combined, i <= 1 ? 1.32 : 1.12));
        bandValues[i] = shaped;
      }

      // Compute 16 logarithmic spectrum columns only when the visualizer modal is open
      if (this.highDetailMode) {
        const maxBin = Math.min(this.dataArray.length - 1, Math.round(320 * binScale));
        for (let s = 0; s < 16; s++) {
          const f0 = Math.floor(Math.pow(maxBin, s / 16));
          const f1 = Math.max(f0 + 1, Math.floor(Math.pow(maxBin, (s + 1) / 16)));
          let sum = 0;
          let peak = 0;
          let cnt = 0;
          for (let b = Math.max(1, f0); b <= Math.min(maxBin, f1); b++) {
            const v = this.dataArray[b];
            sum += v;
            if (v > peak) peak = v;
            cnt++;
          }
          const avg = cnt > 0 ? sum / cnt : 0;
          const specTilt = 0.68 + (s / 15) * 0.85;
          const rawSpec = isSilentDrop ? 0 : Math.min(1, ((avg * 0.65 + peak * 0.35) / 255) * specTilt * deviceVolCurve);
          const shapedSpec = Math.pow(rawSpec, 1.18);
          this.audioEnergy.spectrum16[s] += (shapedSpec - this.audioEnergy.spectrum16[s]) * (1 - Math.exp(-dt * 20));
        }
      }
    } else {
      // Fallback gentle synthetic pulse if AnalyserNode couldn't initialize
      this.hasActiveAudioOutput = true;
      for (let i = 0; i < 4; i++) {
        bandValues[i] = 0.22 + 0.55 * Math.pow(0.5 + 0.5 * Math.sin(now * (0.0042 + i * 0.0011) + i * 1.7), 1.6);
      }
      for (let s = 0; s < 16; s++) {
        this.audioEnergy.spectrum16[s] = 0.18 + 0.55 * Math.pow(0.5 + 0.5 * Math.sin(now * 0.005 + s * 0.45), 1.5);
      }
    }

    let frameFlux = 0;
    for (let i = 0; i < 4; i++) {
      const delta = Math.abs(bandValues[i] - this.audioEnergy.prevBands[i]);
      this.audioEnergy.bandDeltas[i] = delta;
      frameFlux += delta;
      this.audioEnergy.prevBands[i] = bandValues[i];
    }
    const normalizedFlux = Math.min(1.5, frameFlux * 2.35);
    this.audioEnergy.fluxImpulse = Math.max(normalizedFlux, this.audioEnergy.fluxImpulse * Math.exp(-8.5 * dt));

    for (let i = 0; i < 4; i++) {
      const val = bandValues[i];
      const targetHeight = isSilentDrop ? REST_FLOOR : Math.max(REST_FLOOR, Math.min(96, REST_FLOOR + val * 90));
      const state = this.barPhysics[i];
      const stiffness = 390;
      const damping = 20;
      const force = (targetHeight - state.current) * stiffness;
      state.velocity = (state.velocity + force * dt) * Math.exp(-damping * dt);
      state.current = Math.max(REST_FLOOR, Math.min(98, state.current + state.velocity * dt));
    }

    this.audioEnergy.sub += (bandValues[0] - this.audioEnergy.sub) * 0.44;
    this.audioEnergy.low += (bandValues[1] - this.audioEnergy.low) * 0.4;
    this.audioEnergy.mid += (bandValues[2] - this.audioEnergy.mid) * 0.36;
    this.audioEnergy.high += (bandValues[3] - this.audioEnergy.high) * 0.34;
    this.audioEnergy.overall =
      this.audioEnergy.sub * 0.32 +
      this.audioEnergy.low * 0.26 +
      this.audioEnergy.mid * 0.24 +
      this.audioEnergy.high * 0.18;

    // Track slow rolling energy to expose live UP (rising/surge) vs DOWN (dropping/calm) musical dynamics
    this.slowOverall += (this.audioEnergy.overall - this.slowOverall) * (1 - Math.exp(-dt * 1.65));
    const rawTrend = Math.max(-1, Math.min(1, (this.audioEnergy.overall - this.slowOverall) * 4.2));
    this.audioEnergy.energyTrend += (rawTrend - this.audioEnergy.energyTrend) * (1 - Math.exp(-dt * 7.5));

    // Real-time DRUMS onset hit (kick + snare transients weighted by timeline drum presence)
    const instantDrum = Math.min(
      1.5,
      (rawKickTransient * 6.5 + rawSnareTransient * 5.2 + Math.max(0, bandValues[0] - 0.55) * 0.9) *
        (0.65 + this.audioEnergy.drumEnergy * 0.55)
    );
    this.audioEnergy.drumHit = Math.max(instantDrum, this.audioEnergy.drumHit * Math.exp(-9.5 * dt));

    // Real-time SYNTH harmonic presence (mid + high sustain weighted by timeline synth presence)
    const targetSynth = Math.min(
      1.25,
      (this.audioEnergy.mid * 0.68 + this.audioEnergy.high * 0.48) * (0.65 + this.audioEnergy.synthGlow * 0.55)
    );
    this.audioEnergy.synthPresence += (targetSynth - this.audioEnergy.synthPresence) * (1 - Math.exp(-dt * 7.0));

    const subDelta = bandValues[0] - this.audioEnergy.prevSub;
    this.audioEnergy.prevSub = bandValues[0];
    if ((subDelta > 0.07 || rawKickTransient > 0.06) && bandValues[0] > 0.34 && now - this.audioEnergy.lastBeatTime > 155) {
      this.audioEnergy.beatImpulse = Math.min(
        1.3,
        (subDelta * 3.4 + rawKickTransient * 4.2) * (1 + this.audioEnergy.drumEnergy * 0.35)
      );
      this.audioEnergy.lastBeatTime = now;
    } else {
      this.audioEnergy.beatImpulse *= Math.exp(-8.5 * dt);
    }

    return { bandValues, isSilentDrop };
  }
}

export const syncAudioController = new SyncAudioController();
