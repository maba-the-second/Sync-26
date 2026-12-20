export interface MediaAssetEntry {
  key: string;
  url: string;
  contentType: string;
  priority: 'critical' | 'deferred';
}

export const MEDIA_REGISTRY: Record<string, MediaAssetEntry> = {
  'sync-layer-1': {
    key: 'sync-layer-1',
    url: './images/remote/1.png.webp',
    contentType: 'image/webp',
    priority: 'critical',
  },
  'sync-layer-2': {
    key: 'sync-layer-2',
    url: './images/remote/2.png.webp',
    contentType: 'image/webp',
    priority: 'critical',
  },
  'sync-layer-3': {
    key: 'sync-layer-3',
    url: './images/remote/3.png.webp',
    contentType: 'image/webp',
    priority: 'critical',
  },
  'sync-layer-4': {
    key: 'sync-layer-4',
    url: './images/remote/4.png.webp',
    contentType: 'image/webp',
    priority: 'critical',
  },
  'college-outline': {
    key: 'college-outline',
    url: './images/remote/Dharmaraja _ ICT_outline_.webp',
    contentType: 'image/webp',
    priority: 'critical',
  },
  'nav-sync-logo': {
    key: 'nav-sync-logo',
    url: './images/remote/Sync logo 2.webp',
    contentType: 'image/webp',
    priority: 'critical',
  },
  'hud-glitch-logo': {
    key: 'hud-glitch-logo',
    url: './images/remote/logo.webp',
    contentType: 'image/webp',
    priority: 'critical',
  },
  'hero-video': {
    key: 'hero-video',
    url: './images/remote/gemini_generated_video_8faf3984 - Trim (1).mp4',
    contentType: 'video/mp4',
    priority: 'critical',
  },
  'section1-bottom': {
    key: 'section1-bottom',
    url: './images/remote/Bottom.webp',
    contentType: 'image/webp',
    priority: 'deferred',
  },
  'section1-top': {
    key: 'section1-top',
    url: './images/remote/Top.webp',
    contentType: 'image/webp',
    priority: 'deferred',
  },
  'cosmic-1': {
    key: 'cosmic-1',
    url: './images/remote/1_2.webp',
    contentType: 'image/webp',
    priority: 'deferred',
  },
  'cosmic-2': {
    key: 'cosmic-2',
    url: './images/remote/2_2.webp',
    contentType: 'image/webp',
    priority: 'deferred',
  },
  'cosmic-3': {
    key: 'cosmic-3',
    url: './images/remote/3_2.webp',
    contentType: 'image/webp',
    priority: 'deferred',
  },
  'cosmic-4': {
    key: 'cosmic-4',
    url: './images/remote/4_2.webp',
    contentType: 'image/webp',
    priority: 'deferred',
  },
  'cosmic-5': {
    key: 'cosmic-5',
    url: './images/remote/5.webp',
    contentType: 'image/webp',
    priority: 'deferred',
  },
  'cosmic-6': {
    key: 'cosmic-6',
    url: './images/remote/6.webp',
    contentType: 'image/webp',
    priority: 'deferred',
  },
  'arena-1-gif': {
    key: 'arena-1-gif',
    url: './images/remote/1.gif.webp',
    contentType: 'image/webp',
    priority: 'critical',
  },
  'arena-2-gif': {
    key: 'arena-2-gif',
    url: './images/remote/2.gif.webp',
    contentType: 'image/webp',
    priority: 'critical',
  },
  'reg-gif-3': {
    key: 'reg-gif-3',
    url: './images/remote/ed1 (1).gif.webp',
    contentType: 'image/webp',
    priority: 'critical',
  },
  'reg-gif-4': {
    key: 'reg-gif-4',
    url: './images/remote/ed1 (2).gif.webp',
    contentType: 'image/webp',
    priority: 'critical',
  },
  'reg-gif-5': {
    key: 'reg-gif-5',
    url: './images/remote/ed1 (3).gif.webp',
    contentType: 'image/webp',
    priority: 'critical',
  },
  'reg-knight': {
    key: 'reg-knight',
    url: './images/remote/WK.webp',
    contentType: 'image/webp',
    priority: 'critical',
  },
  'arena-3-jpg': {
    key: 'arena-3-jpg',
    url: './images/remote/3.jpg.webp',
    contentType: 'image/webp',
    priority: 'deferred',
  },
  'footer-wordmark': {
    key: 'footer-wordmark',
    url: './images/remote/sync23.webp',
    contentType: 'image/webp',
    priority: 'deferred',
  },
  'about-portrait': {
    key: 'about-portrait',
    url: './images/remote/Hooded Figure in a Dissolving Clockscape.webp',
    contentType: 'image/webp',
    priority: 'deferred',
  },
};

const LOCAL_MEDIA_OVERRIDES: Partial<Record<keyof typeof MEDIA_REGISTRY, string>> = {
  'nav-sync-logo': './images/remote/Sync logo 2.webp',
  'hud-glitch-logo': './images/remote/logo.webp',
};

export function mediaUrl(key: keyof typeof MEDIA_REGISTRY): string {
  return LOCAL_MEDIA_OVERRIDES[key] ?? MEDIA_REGISTRY[key].url;
}

export function fallbackUrl(key: keyof typeof MEDIA_REGISTRY): string {
  return MEDIA_REGISTRY[key].url;
}
