import { useRef } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Sparkles, X } from 'lucide-react';
import { useVibe } from '../../context/VibeContext';
import { useDialogAccessibility } from '../../hooks/useDialogAccessibility';
import { EASE_SMOOTH, SPRING_SHEET, SPRING_SNAPPY } from '../ui/MotionPrimitives';
import { VIB_CREST_IMAGE, VibeurBadge } from '../ui/VibeurBadge';

const BURST_PARTICLES = [
  { x: -115, y: -90, color: '#FF3E8A', delay: 0.05 },
  { x: 118, y: -84, color: '#FF962E', delay: 0.08 },
  { x: -135, y: 12, color: '#57E6B1', delay: 0.12 },
  { x: 135, y: 18, color: '#38BDF8', delay: 0.1 },
  { x: -95, y: 98, color: '#FF962E', delay: 0.15 },
  { x: 98, y: 96, color: '#FF3E8A', delay: 0.14 },
  { x: 0, y: -120, color: '#FACC15', delay: 0.06 },
  { x: -45, y: -108, color: '#C084FC', delay: 0.18 },
  { x: 50, y: -110, color: '#57E6B1', delay: 0.16 },
];

export function VibeurCelebrationModal() {
  const { vibeurCelebrationOpen, dismissVibeurCelebration, currentUser, t } = useVibe();
  const dialogRef = useRef<HTMLDivElement>(null);

  useDialogAccessibility({
    isOpen: vibeurCelebrationOpen,
    onClose: dismissVibeurCelebration,
    containerRef: dialogRef,
  });

  return (
    <AnimatePresence>
      {vibeurCelebrationOpen && (
        <motion.div
          ref={dialogRef}
          tabIndex={-1}
          role="dialog"
          aria-modal="true"
          aria-labelledby="vibeur-celebration-title"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22, ease: EASE_SMOOTH }}
          className="fixed inset-0 z-[80] flex items-center justify-center bg-black/70 backdrop-blur-sm md:backdrop-blur-md p-4"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.86, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 16 }}
            transition={SPRING_SHEET}
            className="relative w-full max-w-md max-h-[85dvh] overflow-y-auto rounded-3xl border-2 border-[#FF4D8D] bg-[#14141F] text-white p-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))] md:pb-6 text-center shadow-lg md:shadow-[0_0_45px_rgba(255,62,138,0.45)]"
          >
            {/* Ambient Gradient Glow */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-20 left-1/2 -translate-x-1/2 w-72 h-72 rounded-full bg-gradient-to-tr from-[#FF3E8A]/35 via-[#FF6B5A]/25 to-[#FF962E]/30 blur-md md:blur-3xl opacity-60 md:opacity-100"
            />

            <button
              type="button"
              onClick={dismissVibeurCelebration}
              aria-label={t.pwa.close}
              className="relative z-10 ml-auto min-w-[44px] min-h-[44px] rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center transition-[color,background-color,border-color,transform] duration-100 cursor-pointer touch-manipulation active:scale-95"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>

            <div className="relative z-10 flex flex-col items-center space-y-4 pb-2">
              {/* Celebratory Burst Crest */}
              <div className="relative flex items-center justify-center">
                {BURST_PARTICLES.map((particle, idx) => (
                  <motion.span
                    key={idx}
                    aria-hidden="true"
                    initial={{ x: 0, y: 0, scale: 0, opacity: 1 }}
                    animate={{
                      x: particle.x,
                      y: particle.y,
                      scale: [0, 1.35, 0],
                      opacity: [0, 1, 0],
                    }}
                    transition={{
                      duration: 1.4,
                      delay: particle.delay,
                      ease: 'easeOut',
                    }}
                    className="pointer-events-none absolute w-2.5 h-2.5 rounded-full"
                    style={{ backgroundColor: particle.color }}
                  />
                ))}

                <motion.img
                  src={VIB_CREST_IMAGE}
                  alt="VIBEUR 10 000 XP Certifié"
                  loading="lazy"
                  decoding="async"
                  initial={{ scale: 0.72, rotate: -6 }}
                  animate={{ scale: 1, rotate: 0 }}
                  transition={SPRING_SNAPPY}
                  className="w-36 h-36 rounded-2xl object-cover border-2 border-[#FF962E] shadow-md md:shadow-[0_0_30px_rgba(255,150,46,0.5)]"
                />
              </div>

              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-gradient-to-r from-[#FF3E8A] to-[#FF962E] text-white text-xs font-extrabold tracking-wider uppercase">
                <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t.sidequest.vibeurCertifiedBadge}</span>
              </div>

              <h2
                id="vibeur-celebration-title"
                className="font-display text-2xl font-extrabold tracking-tight flex items-center justify-center gap-2 flex-wrap"
              >
                <span>{currentUser.displayName}</span>
                <VibeurBadge
                  certified
                  size="lg"
                  ariaLabel={t.sidequest.vibeurBadgeAria}
                />
              </h2>

              <p className="font-display text-base font-bold text-[#FFD59E]">
                {t.sidequest.celebrationTitle}
              </p>

              <p className="text-xs text-slate-300 leading-relaxed max-w-xs">
                {t.sidequest.celebrationSubtitle} {t.sidequest.celebrationBadgeNotice}
              </p>

              <motion.button
                type="button"
                whileTap={{ scale: 0.96 }}
                transition={SPRING_SNAPPY}
                onClick={dismissVibeurCelebration}
                className="w-full min-h-[44px] mt-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#FF3E8A] via-[#FF6B5A] to-[#FF962E] text-white font-display text-sm font-extrabold tracking-wide shadow-lg hover:opacity-95 transition-[opacity,transform] duration-100 cursor-pointer touch-manipulation active:scale-95"
              >
                {t.sidequest.celebrationCta}
              </motion.button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
