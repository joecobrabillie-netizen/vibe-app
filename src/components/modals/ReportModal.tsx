import { useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { X } from 'lucide-react';
import { useVibe } from '../../context/VibeContext';
import { useDialogAccessibility } from '../../hooks/useDialogAccessibility';
import { ReportReason } from '../../types/vibe';
import { EASE_SMOOTH, SPRING_SHEET, SPRING_SNAPPY } from '../ui/MotionPrimitives';

export function ReportModal() {
  const { reportTarget, setReportTarget, submitReport, showToast, t } = useVibe();
  const [reason, setReason] = useState<ReportReason>('harassment');
  const [details, setDetails] = useState('');
  const dialogRef = useRef<HTMLDivElement>(null);

  const handleClose = () => {
    setReportTarget(null);
  };

  useDialogAccessibility({
    isOpen: Boolean(reportTarget),
    onClose: handleClose,
    containerRef: dialogRef,
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reportTarget) return;
    submitReport({
      ...reportTarget,
      reason,
      details,
    });
    setDetails('');
    setReportTarget(null);
    showToast(t.validation.reportSuccess);
  };

  return (
    <AnimatePresence>
      {reportTarget && (
        <motion.div
          ref={dialogRef}
          tabIndex={-1}
          role="dialog"
          aria-modal="true"
          aria-labelledby="report-modal-title"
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
            className="w-full md:max-w-md max-h-[85dvh] overflow-y-auto rounded-t-3xl md:rounded-2xl bg-white dark:bg-[#201D3A] border border-black/10 dark:border-white/10 p-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))] md:pb-6 space-y-4 shadow-lg md:shadow-2xl"
          >
            <div className="flex items-center justify-between gap-4">
              <h2 id="report-modal-title" className="font-display text-lg font-bold">
                {t.modals.reportTitle}
              </h2>
              <motion.button
                type="button"
                whileTap={{ scale: 0.92 }}
                transition={SPRING_SNAPPY}
                onClick={handleClose}
                aria-label={t.pwa.close}
                className="min-h-[44px] min-w-[44px] rounded-xl inline-flex items-center justify-center hover:bg-slate-100 dark:hover:bg-[#282447] cursor-pointer touch-manipulation active:scale-95 transition-transform duration-100"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </motion.button>
            </div>

            <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2">
              “{reportTarget.targetExcerpt}”
            </p>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label htmlFor="report-reason" className="block text-xs font-medium">
                  {t.modals.reportReasonLabel}
                </label>
                <select
                  id="report-reason"
                  value={reason}
                  onChange={(e) => setReason(e.target.value as ReportReason)}
                  className="w-full min-h-[44px] px-3 rounded-xl border border-black/10 dark:border-white/15 bg-[#F6F6FB] dark:bg-[#17152B] text-base sm:text-sm"
                >
                  <option value="harassment">{t.modals.reportReasons.harassment}</option>
                  <option value="spam">{t.modals.reportReasons.spam}</option>
                  <option value="unsafe_minor">{t.modals.reportReasons.unsafe_minor}</option>
                  <option value="misinformation">{t.modals.reportReasons.misinformation}</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="report-details" className="block text-xs font-medium">
                  {t.modals.reportDetailsLabel}
                </label>
                <textarea
                  id="report-details"
                  rows={3}
                  value={details}
                  onChange={(e) => setDetails(e.target.value)}
                  placeholder={t.modals.reportDetailsPlaceholder}
                  className="w-full p-3 rounded-xl border border-black/10 dark:border-white/15 bg-[#F6F6FB] dark:bg-[#17152B] text-base sm:text-sm"
                />
              </div>

              <div className="flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={handleClose}
                  className="min-h-[44px] min-w-[44px] px-4 py-2 rounded-xl border border-black/10 dark:border-white/15 text-sm font-medium cursor-pointer touch-manipulation active:scale-95 transition-transform duration-100"
                >
                  {t.modals.cancel}
                </button>
                <motion.button
                  type="submit"
                  whileTap={{ scale: 0.97 }}
                  transition={SPRING_SNAPPY}
                  className="min-h-[44px] min-w-[44px] px-4 py-2 rounded-xl bg-[#C9214D] hover:bg-[#B01B42] text-white text-sm font-medium cursor-pointer touch-manipulation active:scale-95 transition-[color,background-color,border-color,transform] duration-100"
                >
                  {t.modals.sendReport}
                </motion.button>
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
