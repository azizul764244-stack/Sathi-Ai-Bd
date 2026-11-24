import { useCallback, useEffect, useState } from 'react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

export type InstallPlatformHint = 'chrome-prompt' | 'android-chrome' | 'ios-safari' | 'desktop-chrome';

let sharedDeferredPrompt: BeforeInstallPromptEvent | null = null;
let listenerInitialized = false;
const promptSubscribers = new Set<(prompt: BeforeInstallPromptEvent | null) => void>();
const installedSubscribers = new Set<(installed: boolean) => void>();

function notifyPromptSubscribers(prompt: BeforeInstallPromptEvent | null) {
  sharedDeferredPrompt = prompt;
  promptSubscribers.forEach((cb) => cb(prompt));
}

function notifyInstalledSubscribers(installed: boolean) {
  installedSubscribers.forEach((cb) => cb(installed));
}

function detectStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    (window.navigator as { standalone?: boolean }).standalone === true
  );
}

function detectPlatformHint(): InstallPlatformHint {
  if (typeof window === 'undefined') return 'desktop-chrome';
  if (sharedDeferredPrompt) return 'chrome-prompt';
  const ua = window.navigator.userAgent || '';
  const isIos =
    /iPad|iPhone|iPod/.test(ua) ||
    (window.navigator.platform === 'MacIntel' && window.navigator.maxTouchPoints > 1);
  if (isIos) return 'ios-safari';
  if (/Android/i.test(ua)) return 'android-chrome';
  return 'desktop-chrome';
}

export function initPWAInstallListener(): void {
  if (typeof window === 'undefined' || listenerInitialized) return;
  listenerInitialized = true;

  window.addEventListener('beforeinstallprompt', (event: Event) => {
    event.preventDefault();
    notifyPromptSubscribers(event as BeforeInstallPromptEvent);
  });

  window.addEventListener('appinstalled', () => {
    notifyPromptSubscribers(null);
    notifyInstalledSubscribers(true);
  });
}

initPWAInstallListener();

export function usePWAInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(
    () => sharedDeferredPrompt
  );
  const [isInstalled, setIsInstalled] = useState<boolean>(detectStandalone);
  const [platformHint, setPlatformHint] = useState<InstallPlatformHint>(detectPlatformHint);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    initPWAInstallListener();

    setDeferredPrompt(sharedDeferredPrompt);
    setPlatformHint(detectPlatformHint());
    setIsInstalled(detectStandalone());

    const handlePromptUpdate = (prompt: BeforeInstallPromptEvent | null) => {
      setDeferredPrompt(prompt);
      setPlatformHint(prompt ? 'chrome-prompt' : detectPlatformHint());
    };

    const handleInstalledUpdate = (installed: boolean) => {
      setIsInstalled(installed);
    };

    promptSubscribers.add(handlePromptUpdate);
    installedSubscribers.add(handleInstalledUpdate);

    const mediaQuery = window.matchMedia('(display-mode: standalone)');
    const syncStandalone = () => {
      setIsInstalled(detectStandalone());
    };
    mediaQuery.addEventListener?.('change', syncStandalone);

    return () => {
      promptSubscribers.delete(handlePromptUpdate);
      installedSubscribers.delete(handleInstalledUpdate);
      mediaQuery.removeEventListener?.('change', syncStandalone);
    };
  }, []);

  const triggerNativeInstall = useCallback(async (): Promise<'accepted' | 'dismissed' | 'unavailable'> => {
    const promptEvent = deferredPrompt ?? sharedDeferredPrompt;
    if (!promptEvent) return 'unavailable';
    await promptEvent.prompt();
    const { outcome } = await promptEvent.userChoice;
    if (outcome === 'accepted') {
      notifyPromptSubscribers(null);
    }
    return outcome;
  }, [deferredPrompt]);

  return {
    isInstalled,
    hasNativePrompt: Boolean(deferredPrompt),
    platformHint,
    triggerNativeInstall,
  };
}
