import React, { useState } from 'react';
import { Check, Download, ExternalLink, MoreVertical, Share, Smartphone, X } from 'lucide-react';
import { useUiLanguage } from '../contexts/UiLanguageContext';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'compact' | 'card' | 'menuitem';
  onlyWhenPromptAvailable?: boolean;
  onAction?: () => void;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  variant = 'compact',
  onlyWhenPromptAvailable = false,
  onAction,
}) => {
  const { t } = useUiLanguage();
  const { isInstalled, hasNativePrompt, platformHint, triggerNativeInstall } = usePWAInstall();
  const [guideOpen, setGuideOpen] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);

  if (isInstalled) {
    if (variant === 'card') {
      return (
        <div className="rounded-2xl bg-emerald-950/40 border border-emerald-500/30 px-4 py-3 flex items-center gap-2.5 text-xs font-semibold text-emerald-300">
          <Check className="w-4 h-4 shrink-0" />
          <span>{t('SATHI AI BD is installed as a standalone app!', 'SATHI AI BD অ্যাপ হিসেবে ইনস্টল করা আছে!')}</span>
        </div>
      );
    }
    return null;
  }

  if (onlyWhenPromptAvailable && !hasNativePrompt && !guideOpen) {
    return null;
  }

  const handleInstallClick = async () => {
    if (hasNativePrompt) {
      const outcome = await triggerNativeInstall();
      if (outcome === 'accepted') {
        onAction?.();
        return;
      }
      setGuideOpen(true);
      return;
    }
    setGuideOpen(true);
  };

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(window.location.origin);
      setCopiedUrl(true);
      window.setTimeout(() => setCopiedUrl(false), 2200);
    } catch {
      // Clipboard fallback ignored
    }
  };

  return (
    <>
      {variant === 'compact' ? (
        <button
          type="button"
          onClick={() => void handleInstallClick()}
          title={t('Install SATHI AI BD App', 'SATHI AI BD অ্যাপ ইনস্টল করুন')}
          aria-label={t('Install App', 'অ্যাপ ইনস্টল')}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 min-h-[36px] rounded-xl border border-white/15 bg-white/10 hover:bg-white/15 text-zinc-100 text-xs font-medium whitespace-nowrap shrink-0 transition-colors"
        >
          <Download className="w-3.5 h-3.5 text-blue-400 shrink-0" />
          <span className="hidden sm:inline">{t('Install App', 'অ্যাপ ইনস্টল')}</span>
        </button>
      ) : variant === 'menuitem' ? (
        <button
          type="button"
          role="menuitem"
          onClick={() => void handleInstallClick()}
          className="w-full min-h-[42px] px-3 rounded-xl hover:bg-white/10 text-sm text-zinc-100 flex items-center gap-3 text-left transition-colors"
        >
          <Download className="w-4 h-4 text-blue-400 shrink-0" />
          <span>{t('Install App', 'অ্যাপ ইনস্টল করুন')}</span>
        </button>
      ) : (
        <div className="rounded-2xl bg-[#18181d] border border-white/10 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-600/20 border border-blue-500/30 flex items-center justify-center shrink-0">
              <Smartphone className="w-5 h-5 text-blue-400" />
            </div>
            <div className="space-y-0.5">
              <p className="text-xs font-semibold text-white">
                {t('Install SATHI AI BD App', 'SATHI AI BD অ্যাপ ইনস্টল করুন')}
              </p>
              <p className="text-[11px] text-zinc-400 leading-relaxed">
                {t(
                  'Add to your home screen for fullscreen launch without browser bars.',
                  'ব্রাউজারের অ্যাড্রেস বার ছাড়াই সরাসরি মোবাইল অ্যাপের মতো ব্যবহার করুন।'
                )}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => void handleInstallClick()}
            className="min-h-[40px] px-3.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{t('Install App', 'ইনস্টল করুন')}</span>
          </button>
        </div>
      )}

      {guideOpen && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          aria-label={t('Install SATHI AI BD App', 'SATHI AI BD অ্যাপ ইনস্টল গাইড')}
        >
          <div className="w-full max-w-md rounded-3xl bg-[#111115] border border-white/15 p-5 sm:p-6 shadow-2xl space-y-4 text-white">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-blue-600/20 border border-blue-500/30 text-blue-400 flex items-center justify-center shrink-0">
                  <Download className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white">
                    {t('Install SATHI AI BD', 'SATHI AI BD ইনস্টল করুন')}
                  </h3>
                  <p className="text-xs text-zinc-400">
                    {t('Free Progressive Web App', 'ফ্রি মোবাইল ও ডেস্কটপ অ্যাপ')}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setGuideOpen(false);
                  onAction?.();
                }}
                className="p-2 rounded-xl text-zinc-400 hover:text-white hover:bg-white/10"
                aria-label={t('Close', 'বন্ধ করুন')}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {hasNativePrompt ? (
              <div className="p-4 rounded-2xl bg-[#18181d] border border-blue-500/30 space-y-3">
                <p className="text-xs text-zinc-200 leading-relaxed">
                  {t(
                    'Your browser supports one-tap installation. Tap below to install SATHI AI BD.',
                    'আপনার ব্রাউজারে এক ক্লিকেই ইনস্টল করা যাবে। নিচের বাটনে চাপ দিন:'
                  )}
                </p>
                <button
                  type="button"
                  onClick={async () => {
                    const out = await triggerNativeInstall();
                    if (out === 'accepted') {
                      setGuideOpen(false);
                      onAction?.();
                    }
                  }}
                  className="w-full min-h-[44px] rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold inline-flex items-center justify-center gap-2"
                >
                  <Download className="w-4 h-4" />
                  <span>{t('Install SATHI AI BD Now', 'এখনই ইনস্টল করুন')}</span>
                </button>
              </div>
            ) : platformHint === 'ios-safari' ? (
              <div className="p-4 rounded-2xl bg-[#18181d] border border-white/10 space-y-2.5 text-xs text-zinc-300">
                <p className="font-semibold text-white flex items-center gap-1.5">
                  <Share className="w-4 h-4 text-blue-400" />
                  <span>{t('iPhone / iPad Safari Steps:', 'iPhone / iPad-এ ইনস্টলের নিয়ম:')}</span>
                </p>
                <ol className="list-decimal list-inside space-y-1.5 leading-relaxed">
                  <li>{t('Tap the Share icon at the bottom of Safari.', 'নিচের Share বাটনে ট্যাপ করুন।')}</li>
                  <li>{t('Scroll down and tap "Add to Home Screen".', 'নিচে গিয়ে "Add to Home Screen" সিলেক্ট করুন।')}</li>
                  <li>{t('Tap "Add" — SATHI AI will open fullscreen like a native app.', 'ডানপাশে "Add" চাপলে হোম স্ক্রিনে অ্যাপ চলে আসবে।')}</li>
                </ol>
              </div>
            ) : (
              <div className="p-4 rounded-2xl bg-[#18181d] border border-white/10 space-y-2.5 text-xs text-zinc-300">
                <p className="font-semibold text-white flex items-center gap-1.5">
                  <MoreVertical className="w-4 h-4 text-blue-400" />
                  <span>
                    {t(
                      'How to Install in Chrome:',
                      'Google Chrome-এ অ্যাপ ইনস্টল করার নিয়ম:'
                    )}
                  </span>
                </p>
                <ol className="list-decimal list-inside space-y-1.5 leading-relaxed">
                  <li>
                    {t(
                      'Open this site directly in a full Chrome tab.',
                      'সাইটটি সরাসরি Chrome ব্রাউজারের পূর্ণ ট্যাবে খুলুন।'
                    )}
                  </li>
                  <li>
                    {t(
                      'On Android Chrome: tap the 3-dot menu (⋮) → "Install app" or "Add to Home screen".',
                      'মোবাইল Chrome-এ উপরে ডানপাশের ⋮ মেনু → "Install app" / "Add to Home screen" চাপুন।'
                    )}
                  </li>
                  <li>
                    {t(
                      'On Desktop Chrome: click the Install icon in the address bar.',
                      'ডেস্কটপ Chrome-এ অ্যাড্রেস বারের ডানদিকে Install আইকনে ক্লিক করুন।'
                    )}
                  </li>
                </ol>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button
                type="button"
                onClick={handleCopyUrl}
                className="flex-1 min-h-[40px] px-3 rounded-xl border border-white/15 text-xs font-medium text-zinc-200 hover:bg-white/10 inline-flex items-center justify-center gap-1.5"
              >
                {copiedUrl ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <ExternalLink className="w-3.5 h-3.5" />}
                <span>{copiedUrl ? t('Link Copied!', 'লিংক কপি হয়েছে!') : t('Copy Website Link', 'লিংক কপি করুন')}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setGuideOpen(false);
                  onAction?.();
                }}
                className="min-h-[40px] px-4 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold"
              >
                {t('Done', 'বুঝেছি')}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
