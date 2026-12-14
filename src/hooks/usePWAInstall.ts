import { useEffect, useState } from 'react';

import { saveReinstallSnapshot } from '../utils/storage';

// Cache prefixes strictly owned by Bomb Busters Assistant (never touch sibling GitHub Pages apps)
const OWNED_CACHE_PREFIXES = ['bomb-busters-assistant-2026', 'bb2026-'];

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export function usePWAInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isIOS, setIsIOS] = useState(false);
  const [isOnline, setIsOnline] = useState(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  useEffect(() => {
    const checkInstalled = () => {
      const standalone =
        window.matchMedia('(display-mode: standalone)').matches ||
        (navigator as unknown as { standalone?: boolean }).standalone === true;
      setIsInstalled(standalone);
    };
    checkInstalled();

    const ua = window.navigator.userAgent || '';
    const iosDevice =
      /iPad|iPhone|iPod/.test(ua) ||
      (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    setIsIOS(iosDevice);

    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const handleInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
    };

    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    window.addEventListener('appinstalled', handleInstalled);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
      window.removeEventListener('appinstalled', handleInstalled);
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const promptInstall = async (): Promise<boolean> => {
    if (!deferredPrompt) return false;
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    setDeferredPrompt(null);
    if (outcome === 'accepted') {
      setIsInstalled(true);
      return true;
    }
    return false;
  };

  const checkForAppUpdate = async (): Promise<'updated' | 'current' | 'unsupported'> => {
    if (!('serviceWorker' in navigator)) return 'unsupported';
    try {
      // Only inspect registrations scoped to THIS app's URL (never touch sibling GitHub Pages apps)
      const reg = await navigator.serviceWorker.getRegistration('./');
      if (!reg) return 'current';
      await reg.update();
      if (reg.waiting || reg.installing) {
        return 'updated';
      }
      return 'current';
    } catch {
      return 'current';
    }
  };

  /**
   * Reinstalls / refreshes ONLY this app's service worker and offline cache while strictly preserving
   * all Bomb Busters game state, settings, and history — and never touching sibling apps on GitHub Pages.
   */
  const reinstallAppPreservingSaves = async (): Promise<'offline' | 'reloading'> => {
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      return 'offline';
    }

    // 1. Create atomic snapshot of current game state + disable accidental reload prompt once
    saveReinstallSnapshot();

    // 2. Unregister ONLY the Service Worker scoped strictly to this app's base directory
    if ('serviceWorker' in navigator) {
      try {
        const expectedScope = new URL('./', window.location.href).href;
        const reg = await navigator.serviceWorker.getRegistration('./');
        if (reg && reg.scope === expectedScope) {
          await reg.unregister();
        }
      } catch (e) {
        console.warn('Scoped SW unregister failed:', e);
      }
    }

    // 3. Delete ONLY caches strictly owned by Bomb Busters Assistant
    if (typeof window !== 'undefined' && 'caches' in window) {
      try {
        const keys = await caches.keys();
        const ownedKeys = keys.filter((key) =>
          OWNED_CACHE_PREFIXES.some((prefix) => key.startsWith(prefix))
        );
        await Promise.all(ownedKeys.map((key) => caches.delete(key)));
      } catch (e) {
        console.warn('Scoped cache cleanup failed:', e);
      }
    }

    // 4. Reload fresh app shell from server (main.tsx will re-register fresh SW automatically)
    window.location.reload();
    return 'reloading';
  };

  return {
    canInstallNative: Boolean(deferredPrompt) && !isInstalled,
    isInstalled,
    isIOS,
    isOnline,
    promptInstall,
    checkForAppUpdate,
    reinstallAppPreservingSaves,
  };
}
