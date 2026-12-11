import { AnimatePresence, motion } from 'motion/react';
import { WifiOff } from 'lucide-react';
import { useVibe } from '../../context/VibeContext';
import { useOnlineStatus } from '../../hooks/usePWAInstall';
import { SPRING_SNAPPY } from '../ui/MotionPrimitives';

export function OfflineBanner() {
  const { t } = useVibe();
  const isOnline = useOnlineStatus();

  return (
    <div role="status" aria-live="polite" aria-atomic="true">
      <AnimatePresence>
        {!isOnline && (
          <motion.div
            initial={{ opacity: 0, y: 12, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.96 }}
            transition={SPRING_SNAPPY}
            className="fixed bottom-[calc(6rem+env(safe-area-inset-bottom))] md:bottom-6 left-4 z-50 flex items-center gap-2 rounded-xl bg-[#201D3A] text-white px-3.5 py-2.5 text-xs font-medium shadow-xl border border-[#FF6688]/40"
          >
            <WifiOff className="w-4 h-4 text-[#FF7A96] shrink-0" aria-hidden="true" />
            <span>{t.pwa.offlineNotice}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
