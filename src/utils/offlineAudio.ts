import { resolveAssetUrl } from './i18n';

// Dedicated cache name scoped solely to this app so sibling GitHub Pages apps are never impacted
export const AUDIO_CACHE_NAME = 'bb2026-audio-cache';

const MISSION_AUDIO_PATHS = [
  '/assets/aistudio/19_78ed6177.mp3',
  '/assets/aistudio/30_704f65d1.mp3',
  '/assets/aistudio/42_81c19952.mp3',
  '/assets/aistudio/54_8dd8d469.mp3',
  '/assets/aistudio/66_8744c360.mp3',
];

export async function getCachedAudioCount(): Promise<{ cached: number; total: number }> {
  const total = MISSION_AUDIO_PATHS.length;
  if (typeof window === 'undefined' || !('caches' in window)) {
    return { cached: 0, total };
  }
  try {
    const cache = await caches.open(AUDIO_CACHE_NAME);
    let cached = 0;
    for (const rawPath of MISSION_AUDIO_PATHS) {
      const url = resolveAssetUrl(rawPath);
      const match = await cache.match(url);
      if (match) cached++;
    }
    return { cached, total };
  } catch {
    return { cached: 0, total };
  }
}

export async function precacheMissionAudio(
  onProgress?: (done: number, total: number) => void
): Promise<{ cached: number; total: number }> {
  const total = MISSION_AUDIO_PATHS.length;
  if (typeof window === 'undefined' || !('caches' in window)) {
    return { cached: 0, total };
  }

  const cache = await caches.open(AUDIO_CACHE_NAME);
  let done = 0;

  for (const rawPath of MISSION_AUDIO_PATHS) {
    const url = resolveAssetUrl(rawPath);
    try {
      const existing = await cache.match(url);
      if (!existing) {
        const res = await fetch(url);
        if (res.ok) {
          await cache.put(url, res);
        }
      }
      done++;
      onProgress?.(done, total);
    } catch (e) {
      console.warn('Audio precache failed for', url, e);
    }
  }

  return getCachedAudioCount();
}
