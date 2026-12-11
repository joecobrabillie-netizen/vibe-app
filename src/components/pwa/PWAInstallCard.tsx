import { useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Check, Copy, Download, Smartphone, X } from 'lucide-react';
import { useVibe } from '../../context/VibeContext';
import { useDialogAccessibility } from '../../hooks/useDialogAccessibility';
import { usePWAInstall } from '../../hooks/usePWAInstall';
import { EASE_SMOOTH, SPRING_SHEET, SPRING_SNAPPY } from '../ui/MotionPrimitives';

export function PWAInstallCard() {
  const { t } = useVibe();
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showPhoneModal, setShowPhoneModal] = useState(false);
  const [copied, setCopied] = useState(false);
  const modalRef = useRef<HTMLDivElement>(null);

  useDialogAccessibility({
    isOpen: showPhoneModal,
    onClose: () => setShowPhoneModal(false),
    containerRef: modalRef,
  });

  const shareUrl =
    typeof window !== 'undefined' ? window.location.origin : '';

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback: modal displays the selectable URL
    }
  };

  if (isInstalled) {
    return (
      <section className="vibe-card rounded-2xl border-[#20C9B5]/30 p-4">
        <p className="text-xs font-medium text-[#0D7366] dark:text-[#20C9B5] inline-flex items-center gap-2">
          <Smartphone className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{t.pwa.installedLabel}</span>
        </p>
      </section>
    );
  }

  return (
    <>
      <section className="vibe-card rounded-2xl p-4 space-y-3">
        <div className="space-y-1">
          <h2 className="font-display text-sm font-semibold flex items-center gap-2">
            <Smartphone className="w-4 h-4 text-[#0D7366] dark:text-[#20C9B5] shrink-0" aria-hidden="true" />
            <span>{t.pwa.title}</span>
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
            {t.pwa.subtitle}
          </p>
        </div>

        <div className="flex flex-col gap-2">
          {isInstallable && (
            <motion.button
              type="button"
              whileTap={{ scale: 0.97 }}
              transition={SPRING_SNAPPY}
              onClick={install}
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-[#20C9B5] hover:bg-[#1ab5a2] text-[#17152B] text-xs font-semibold inline-flex items-center justify-center gap-2 cursor-pointer transition-[color,background-color,border-color,transform] duration-100 touch-manipulation active:scale-95"
            >
              <Download className="w-4 h-4" aria-hidden="true" />
              <span>{t.pwa.installApp}</span>
            </motion.button>
          )}

          {isIOS && (
            <motion.button
              type="button"
              whileTap={{ scale: 0.97 }}
              transition={SPRING_SNAPPY}
              onClick={() => setShowPhoneModal(true)}
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-[#20C9B5] hover:bg-[#1ab5a2] text-[#17152B] text-xs font-semibold inline-flex items-center justify-center gap-2 cursor-pointer transition-[color,background-color,border-color,transform] duration-100 touch-manipulation active:scale-95"
            >
              <Download className="w-4 h-4" aria-hidden="true" />
              <span>{t.pwa.installIOS}</span>
            </motion.button>
          )}

          <motion.button
            type="button"
            whileTap={{ scale: 0.97 }}
            transition={SPRING_SNAPPY}
            onClick={() => setShowPhoneModal(true)}
            className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-black/10 dark:border-white/15 bg-[#F6F6FB] dark:bg-[#17152B] text-xs font-medium inline-flex items-center justify-center gap-2 hover:border-[#7657F6]/50 cursor-pointer transition-[color,background-color,border-color,transform] duration-100 touch-manipulation active:scale-95"
          >
            <Smartphone className="w-4 h-4 text-[#6241E8] dark:text-[#20C9B5]" aria-hidden="true" />
            <span>{t.pwa.phoneGuideBtn}</span>
          </motion.button>
        </div>
      </section>

      <AnimatePresence>
        {showPhoneModal && (
          <motion.div
            ref={modalRef}
            tabIndex={-1}
            role="dialog"
            aria-modal="true"
            aria-labelledby="pwa-phone-modal-title"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18, ease: EASE_SMOOTH }}
            className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/60 backdrop-blur-sm p-0 md:p-4"
          >
            <motion.div
              initial={{ opacity: 0, y: 24, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 20, scale: 0.97 }}
              transition={SPRING_SHEET}
              className="w-full md:max-w-md max-h-[85dvh] overflow-y-auto rounded-t-3xl md:rounded-2xl bg-white dark:bg-[#201D3A] border border-black/10 dark:border-white/10 p-6 space-y-4 shadow-lg md:shadow-2xl"
            >
              <div className="flex items-center justify-between gap-4">
                <h3 id="pwa-phone-modal-title" className="font-display text-lg font-bold">
                  {t.pwa.iosStepsTitle}
                </h3>
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.92 }}
                  transition={SPRING_SNAPPY}
                  onClick={() => setShowPhoneModal(false)}
                  aria-label={t.pwa.close}
                  className="min-h-[44px] min-w-[44px] rounded-xl inline-flex items-center justify-center hover:bg-slate-100 dark:hover:bg-[#282447] cursor-pointer touch-manipulation active:scale-95 transition-transform duration-100"
                >
                  <X className="w-5 h-5" aria-hidden="true" />
                </motion.button>
              </div>

              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                {t.pwa.androidHint}
              </p>

              <div className="flex items-center gap-2 p-2.5 rounded-xl bg-[#F6F6FB] dark:bg-[#17152B] border border-black/10 dark:border-white/10">
                <input
                  type="text"
                  readOnly
                  aria-label={t.pwa.appUrlLabel}
                  value={shareUrl}
                  className="flex-1 bg-transparent font-mono text-base sm:text-xs truncate focus:outline-none"
                />
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.95 }}
                  transition={SPRING_SNAPPY}
                  onClick={handleCopy}
                  className="min-h-[44px] min-w-[44px] px-3 rounded-lg bg-[#7657F6] text-white text-xs font-medium inline-flex items-center justify-center gap-1.5 shrink-0 cursor-pointer touch-manipulation active:scale-95 transition-transform duration-100"
                >
                  {copied ? (
                    <>
                      <Check className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{t.pwa.copied}</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{t.pwa.copyLink}</span>
                    </>
                  )}
                </motion.button>
              </div>

              <ol className="space-y-2 text-xs text-slate-600 dark:text-slate-300 leading-relaxed list-decimal list-inside">
                <li>{t.pwa.iosStep1}</li>
                <li>{t.pwa.iosStep2}</li>
              </ol>

              <button
                type="button"
                onClick={() => setShowPhoneModal(false)}
                className="w-full min-h-[44px] rounded-xl bg-[#7657F6] hover:bg-[#6545EB] text-white text-sm font-medium cursor-pointer transition-[color,background-color,border-color,transform] duration-100 touch-manipulation active:scale-95"
              >
                {t.pwa.close}
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
