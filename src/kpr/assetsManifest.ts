export interface MediaAssetEntry {
  key: string;
  url: string;
  contentType: string;
  priority: 'critical' | 'deferred';
}

export const MEDIA_REGISTRY: Record<string, MediaAssetEntry> = {
  'sync-layer-1': {
    key: 'sync-layer-1',
    url: 'https://raw.githubusercontent.com/rajansphotography/sync/main/1.png',
    contentType: 'image/png',
    priority: 'critical',
  },
  'sync-layer-2': {
    key: 'sync-layer-2',
    url: 'https://raw.githubusercontent.com/rajansphotography/sync/main/2.png',
    contentType: 'image/png',
    priority: 'critical',
  },
  'sync-layer-3': {
    key: 'sync-layer-3',
    url: 'https://raw.githubusercontent.com/rajansphotography/sync/main/3.png',
    contentType: 'image/png',
    priority: 'critical',
  },
  'sync-layer-4': {
    key: 'sync-layer-4',
    url: 'https://raw.githubusercontent.com/rajansphotography/sync/main/4.png',
    contentType: 'image/png',
    priority: 'critical',
  },
  'college-outline': {
    key: 'college-outline',
    url: 'https://raw.githubusercontent.com/rajansphotography/sync/main/Dharmaraja%20_%20ICT_outline_.png',
    contentType: 'image/png',
    priority: 'critical',
  },
  'nav-sync-logo': {
    key: 'nav-sync-logo',
    url: 'https://sync.dharmaraja.lk/images/Sync%20logo%202.png',
    contentType: 'image/png',
    priority: 'critical',
  },
  'hud-glitch-logo': {
    key: 'hud-glitch-logo',
    url: 'https://sync.dharmaraja.lk/images/logo.png',
    contentType: 'image/png',
    priority: 'critical',
  },
  'hero-video': {
    key: 'hero-video',
    url: 'https://raw.githubusercontent.com/rajansphotography/spec/main/gemini_generated_video_8faf3984%20-%20Trim%20(1).mp4',
    contentType: 'video/mp4',
    priority: 'critical',
  },
  'section1-bottom': {
    key: 'section1-bottom',
    url: 'https://raw.githubusercontent.com/rajansphotography/spec/main/Bottom.jpg',
    contentType: 'image/jpeg',
    priority: 'deferred',
  },
  'section1-top': {
    key: 'section1-top',
    url: 'https://raw.githubusercontent.com/rajansphotography/spec/main/Top.png',
    contentType: 'image/png',
    priority: 'deferred',
  },
  'cosmic-1': {
    key: 'cosmic-1',
    url: 'https://raw.githubusercontent.com/rajansphotography/spec/main/1.png',
    contentType: 'image/png',
    priority: 'deferred',
  },
  'cosmic-2': {
    key: 'cosmic-2',
    url: 'https://raw.githubusercontent.com/rajansphotography/spec/main/2.png',
    contentType: 'image/png',
    priority: 'deferred',
  },
  'cosmic-3': {
    key: 'cosmic-3',
    url: 'https://raw.githubusercontent.com/rajansphotography/spec/main/3.png',
    contentType: 'image/png',
    priority: 'deferred',
  },
  'cosmic-4': {
    key: 'cosmic-4',
    url: 'https://raw.githubusercontent.com/rajansphotography/spec/main/4.png',
    contentType: 'image/png',
    priority: 'deferred',
  },
  'cosmic-5': {
    key: 'cosmic-5',
    url: 'https://raw.githubusercontent.com/rajansphotography/spec/main/5.png',
    contentType: 'image/png',
    priority: 'deferred',
  },
  'cosmic-6': {
    key: 'cosmic-6',
    url: 'https://raw.githubusercontent.com/rajansphotography/spec/main/6.png',
    contentType: 'image/png',
    priority: 'deferred',
  },
  'arena-1-gif': {
    key: 'arena-1-gif',
    url: 'https://raw.githubusercontent.com/rajansphotography/spec/main/1.gif',
    contentType: 'image/gif',
    priority: 'critical',
  },
  'arena-2-gif': {
    key: 'arena-2-gif',
    url: 'https://raw.githubusercontent.com/rajansphotography/spec/main/2.gif',
    contentType: 'image/gif',
    priority: 'critical',
  },
  'reg-gif-3': {
    key: 'reg-gif-3',
    url: 'https://raw.githubusercontent.com/dulajbandara28-sketch/Rajans-Media-unit/main/ed1%20(1).gif',
    contentType: 'image/gif',
    priority: 'critical',
  },
  'reg-gif-4': {
    key: 'reg-gif-4',
    url: 'https://raw.githubusercontent.com/dulajbandara28-sketch/Rajans-Media-unit/main/ed1%20(2).gif',
    contentType: 'image/gif',
    priority: 'critical',
  },
  'reg-gif-5': {
    key: 'reg-gif-5',
    url: 'https://raw.githubusercontent.com/dulajbandara28-sketch/Rajans-Media-unit/main/ed1%20(3).gif',
    contentType: 'image/gif',
    priority: 'critical',
  },
  'reg-knight': {
    key: 'reg-knight',
    url: 'https://raw.githubusercontent.com/dulajbandara28-sketch/Rajans-Media-unit/main/WK.png',
    contentType: 'image/png',
    priority: 'critical',
  },
  'arena-3-jpg': {
    key: 'arena-3-jpg',
    url: 'https://raw.githubusercontent.com/rajansphotography/sync/main/3.jpg',
    contentType: 'image/jpeg',
    priority: 'deferred',
  },
  'footer-wordmark': {
    key: 'footer-wordmark',
    url: 'https://raw.githubusercontent.com/rajansphotography/sync/main/sync23.png',
    contentType: 'image/png',
    priority: 'deferred',
  },
  'about-portrait': {
    key: 'about-portrait',
    url: 'https://raw.githubusercontent.com/rajansphotography/sync/main/Hooded%20Figure%20in%20a%20Dissolving%20Clockscape.png',
    contentType: 'image/png',
    priority: 'deferred',
  },
};

const LOCAL_MEDIA_OVERRIDES: Partial<Record<keyof typeof MEDIA_REGISTRY, string>> = {
  'nav-sync-logo': './images/Sync logo 2.png',
  'hud-glitch-logo': './images/logo.png',
};

export function mediaUrl(key: keyof typeof MEDIA_REGISTRY): string {
  return LOCAL_MEDIA_OVERRIDES[key] ?? MEDIA_REGISTRY[key].url;
}

export function fallbackUrl(key: keyof typeof MEDIA_REGISTRY): string {
  return MEDIA_REGISTRY[key].url;
}
