import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Download, Smartphone, X } from 'lucide-react';
import { useVibe } from '../../context/VibeContext';
import { usePWAInstall } from '../../hooks/usePWAInstall';
import { shouldShowInstallPrompt } from '../../logic/vibeRules';
import { SPRING_ORGANIC, SPRING_SNAPPY } from '../ui/MotionPrimitives';

const DISMISS_STORAGE_KEY = 'vibe_pwa_prompt_dismissed';

function getInitialDismissed(): boolean {
  if (typeof window !== 'undefined') {
    return window.localStorage.getItem(DISMISS_STORAGE_KEY) === '1';
  }
  return false;
}

export function PWAInstallPrompt() {
  const { t } = useVibe();
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [isDismissed, setIsDismissed] = useState<boolean>(getInitialDismissed);
  const [showInstructions, setShowInstructions] = useState(false);

  const visible = shouldShowInstallPrompt({ isInstalled, isDismissed });

  const handleDismiss = () => {
    setIsDismissed(true);
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(DISMISS_STORAGE_KEY, '1');
    }
  };

  const handleAction = async () => {
    if (isInstallable) {
      await install();
      return;
    }
    setShowInstructions((prev) => !prev);
  };

  return (
    <AnimatePresence>
      {visible && (
        <motion.aside
          aria-label={t.pwa.promptTitle}
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={SPRING_ORGANIC}
          className="vibe-card mb-5 rounded-2xl px-4 py-3 space-y-2.5"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-[#7657F6]/12 dark:bg-[#20C9B5]/15 flex items-center justify-center shrink-0">
                <Smartphone
                  className="w-4 h-4 text-[#6241E8] dark:text-[#20C9B5]"
                  aria-hidden="true"
                />
              </div>
              <div className="min-w-0">
                <p className="font-display text-sm font-semibold leading-tight truncate">
                  {t.pwa.promptTitle}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                  {t.pwa.promptDesc}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0 ml-auto">
              <motion.button
                type="button"
                whileTap={{ scale: 0.96 }}
                transition={SPRING_SNAPPY}
                onClick={handleAction}
                className="min-h-[44px] min-w-[44px] px-3.5 py-2 rounded-xl bg-[#20C9B5] hover:bg-[#1ab5a2] text-[#17152B] text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer touch-manipulation active:scale-95 transition-transform duration-100"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                <span>
                  {isInstallable
                    ? t.pwa.installApp
                    : isIOS
                    ? t.pwa.installIOS
                    : t.pwa.promptCta}
                </span>
              </motion.button>

              <motion.button
                type="button"
                whileTap={{ scale: 0.92 }}
                transition={SPRING_SNAPPY}
                onClick={handleDismiss}
                aria-label={t.pwa.promptDismiss}
                className="min-h-[44px] min-w-[44px] rounded-xl inline-flex items-center justify-center text-slate-500 dark:text-slate-400 hover:text-[#17152B] dark:hover:text-white hover:bg-slate-100 dark:hover:bg-[#282447] cursor-pointer touch-manipulation active:scale-95 transition-transform duration-100"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </motion.button>
            </div>
          </div>

          <AnimatePresence>
            {showInstructions && !isInstallable && (
              <motion.div
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={SPRING_ORGANIC}
                className="pt-2.5 border-t border-black/6 dark:border-white/8 text-xs text-slate-600 dark:text-slate-300 space-y-1 leading-relaxed"
              >
                <p>{t.pwa.iosStep1}</p>
                <p>{t.pwa.iosStep2}</p>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
