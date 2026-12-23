import { useState } from 'react';
import { Download, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export function PWAInstallButton({ compact = false }: { compact?: boolean }) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => {
          install().catch(() => {});
        }}
        className={
          compact
            ? 'w-full flex items-center justify-center gap-2 h-10 px-3 rounded-xl bg-violet-600/15 hover:bg-violet-600/25 text-violet-700 dark:text-violet-300 text-xs font-semibold transition-colors cursor-pointer'
            : 'inline-flex items-center justify-center gap-2 h-10 px-4 rounded-full bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold transition-colors cursor-pointer'
        }
      >
        <Download className="w-3.5 h-3.5" />
        <span>Install Nexa App</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className={
            compact
              ? 'w-full flex items-center justify-center gap-2 h-10 px-3 rounded-xl border border-violet-500/30 text-violet-700 dark:text-violet-300 text-xs font-semibold cursor-pointer'
              : 'inline-flex items-center justify-center gap-2 h-10 px-4 rounded-full border border-violet-500/30 text-violet-700 dark:text-violet-300 text-xs font-semibold cursor-pointer'
          }
        >
          <Smartphone className="w-3.5 h-3.5" />
          <span>Install on iPhone</span>
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4" role="dialog" aria-modal="true">
            <div className="w-full max-w-sm rounded-3xl bg-white dark:bg-[#16181d] border border-black/[0.08] dark:border-white/[0.1] p-6 space-y-4 text-slate-900 dark:text-white">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-base font-bold">Install Nexa on iPhone</h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="Close install guide"
                  className="w-8 h-8 rounded-full hover:bg-black/[0.06] dark:hover:bg-white/[0.08] flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <ol className="space-y-2 text-sm text-slate-600 dark:text-neutral-300 list-decimal pl-5 leading-relaxed">
                <li>Tap the <strong>Share</strong> icon in Safari.</li>
                <li>Scroll down and choose <strong>Add to Home Screen</strong>.</li>
                <li>Tap <strong>Add</strong> for full-screen app launch.</li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="w-full h-11 rounded-full bg-violet-600 text-white text-sm font-semibold cursor-pointer"
              >
                Got it
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
}
