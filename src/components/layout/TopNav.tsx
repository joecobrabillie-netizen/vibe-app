import { motion } from 'motion/react';
import { Compass, Flame, Plus, ShieldCheck, Sparkles, User } from 'lucide-react';
import { useVibe } from '../../context/VibeContext';
import { PillarId } from '../../types/vibe';
import { SPRING_ORGANIC } from '../ui/MotionPrimitives';

export function TopNav() {
  const { activePillar, setActivePillar, openCreateFor, t, pendingReportsCount } = useVibe();

  const handleOpenCreate = () => {
    openCreateFor(
      activePillar === 'sidequest'
        ? 'quest'
        : activePillar === 'unfiltered'
        ? 'discussion'
        : 'post'
    );
  };
  const navItems: { id: PillarId; label: string; icon: typeof Compass }[] = [
    { id: 'vibe', label: t.nav.vibe, icon: Sparkles },
    { id: 'sidequest', label: t.nav.sidequest, icon: Compass },
    { id: 'discover', label: t.nav.discover, icon: Compass },
    { id: 'unfiltered', label: t.nav.unfiltered, icon: Flame },
    { id: 'profile', label: t.nav.profile, icon: User },
    { id: 'admin', label: t.nav.admin, icon: ShieldCheck },
  ];

  return (
    <header className="sticky top-0 z-30 border-b border-black/8 dark:border-white/10 bg-[#F6F6FB]/85 dark:bg-[#17152B]/85 backdrop-blur-xl">
      <div className="max-w-7xl mx-auto h-14 md:h-16 px-4 md:px-6 flex items-center justify-between gap-8">
        {/* Zone 1: Single text element wordmark */}
        <motion.button
          type="button"
          whileHover={{ scale: 1.03 }}
          whileTap={{ scale: 0.97 }}
          transition={SPRING_ORGANIC}
          onClick={() => setActivePillar('vibe')}
          className="font-display text-xl font-bold tracking-tight text-[#17152B] dark:text-white whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#FF3E8A] cursor-pointer"
        >
          {t.brand.name}
        </motion.button>

        {/* Zone 2: Clean single-line text nav links with spring navigation bubble (Desktop) */}
        <nav
          aria-label={t.nav.primaryNavLabel}
          className="hidden md:flex items-center gap-1.5"
        >
          {navItems.map((item) => {
            const isActive = activePillar === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActivePillar(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`relative px-3.5 py-2 rounded-xl text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#FF3E8A] ${
                  isActive
                    ? 'text-white'
                    : 'text-slate-600 dark:text-slate-300 hover:text-[#17152B] dark:hover:text-white'
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId="vibe-nav-bubble"
                    transition={SPRING_ORGANIC}
                    aria-hidden="true"
                    className="absolute inset-0 rounded-xl shadow-[0_6px_18px_-6px_rgba(217,30,107,0.5)]"
                    style={{ background: 'linear-gradient(135deg, #D91E6B 0%, #D94826 100%)' }}
                  />
                )}
                <span className="relative z-10">{item.label}</span>
                {item.id === 'admin' && pendingReportsCount > 0 && (
                  <span
                    className={`relative z-10 ml-1.5 font-mono text-xs tabular-nums ${
                      isActive ? 'text-white/95' : 'text-[#C81E4B] dark:text-[#FF8C42]'
                    }`}
                  >
                    ({pendingReportsCount})
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center shrink-0">
          <motion.button
            type="button"
            whileHover={{ y: -1 }}
            whileTap={{ scale: 0.96 }}
            transition={SPRING_ORGANIC}
            onClick={handleOpenCreate}
            className="min-h-[40px] px-4 py-2 rounded-xl text-white text-sm font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 shadow-[0_6px_18px_-6px_rgba(217,30,107,0.55)] transition-opacity hover:opacity-95 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF8C42]"
            style={{ background: 'linear-gradient(135deg, #D91E6B 0%, #D94826 100%)' }}
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>{t.nav.create}</span>
          </motion.button>
        </div>
      </div>

      {/* Mobile Top Sub-Nav Strip with spring navigation bubble */}
      <nav
        aria-label={t.nav.mobileNavLabel}
        className="md:hidden border-t border-black/6 dark:border-white/8 px-2 py-1.5 flex items-center justify-between gap-0.5 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {navItems.map((item) => {
          const isActive = activePillar === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActivePillar(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`relative min-h-[38px] px-1.5 py-1.5 rounded-xl text-[11px] font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                isActive
                  ? 'text-white'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              {isActive && (
                <motion.span
                  layoutId="vibe-mobile-nav-bubble"
                  transition={SPRING_ORGANIC}
                  aria-hidden="true"
                  className="absolute inset-0 rounded-xl shadow-[0_4px_14px_-4px_rgba(217,30,107,0.45)]"
                  style={{ background: 'linear-gradient(135deg, #D91E6B 0%, #D94826 100%)' }}
                />
              )}
              <span className="relative z-10">{item.label}</span>
              {item.id === 'admin' && pendingReportsCount > 0 && (
                <span
                  className={`relative z-10 ml-1 font-mono text-[10px] tabular-nums ${
                    isActive ? 'text-white/95' : 'text-[#C81E4B] dark:text-[#FF8C42]'
                  }`}
                >
                  ({pendingReportsCount})
                </span>
              )}
            </button>
          );
        })}
      </nav>
    </header>
  );
}
