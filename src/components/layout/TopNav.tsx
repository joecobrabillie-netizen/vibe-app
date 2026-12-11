import { motion } from 'motion/react';
import { MessageSquare, Plus } from 'lucide-react';
import { useVibe } from '../../context/VibeContext';
import { getRankFromXP } from '../../logic/vibeRules';
import { SPRING_ORGANIC } from '../ui/MotionPrimitives';
import { SafeImage } from '../ui/SafeImage';
import { VibeurBadge } from '../ui/VibeurBadge';
import { VibeLogoMark } from '../ui/VibeLogoMark';

export function TopNav() {
  const {
    activePillar,
    setActivePillar,
    setSelectedCommunityId,
    currentUser,
    openCreateFor,
    t,
    localize,
    unreadDmCount,
  } = useVibe();

  const rankStatus = getRankFromXP(currentUser.xp);

  const handleOpenCreate = () => {
    openCreateFor(
      activePillar === 'sidequest'
        ? 'quest'
        : activePillar === 'unfiltered'
        ? 'discussion'
        : 'post'
    );
  };

  return (
    <header className="sticky top-0 z-40 border-b-2 border-[#14141F] dark:border-white/15 bg-[#FAF6F0]/95 dark:bg-[#131222]/95 backdrop-blur-md">
      <div className="w-full h-14 px-3 sm:px-5 flex items-center justify-between gap-2">
        {/* Left: VIBE. Brand Mark */}
        <motion.button
          type="button"
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.97 }}
          transition={SPRING_ORGANIC}
          onClick={() => {
            setSelectedCommunityId('all');
            setActivePillar('vibe');
          }}
          aria-label={t.brand.name}
          className="inline-flex items-center gap-1.5 sm:gap-2 font-display text-lg sm:text-xl font-extrabold tracking-tight text-[#14141F] dark:text-white whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#FF7A59] cursor-pointer"
        >
          <VibeLogoMark className="w-7 h-7 sm:w-8 sm:h-8" />
          <span>
            {t.brand.name}
            <span aria-hidden="true" className="text-[#FF6B8B]">
              .
            </span>
          </span>
        </motion.button>

        {/* Right: Direct Messages, Create CTA & User Level Summary */}
        <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setActivePillar('messages')}
            aria-label={
              unreadDmCount > 0 ? `${t.nav.messages} (${unreadDmCount})` : t.nav.messages
            }
            aria-current={activePillar === 'messages' ? 'page' : undefined}
            className={`min-h-[36px] sm:min-h-[38px] px-2 sm:px-3 py-1.5 rounded-xl border-2 text-xs font-bold inline-flex items-center gap-1 sm:gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              activePillar === 'messages'
                ? 'border-[#14141F] bg-[#DCD0FF] text-[#14141F]'
                : 'border-[#14141F]/20 dark:border-white/15 bg-white/80 dark:bg-[#1C1A32] text-[#14141F] dark:text-slate-200 hover:border-[#14141F]'
            }`}
          >
            <MessageSquare className="w-4 h-4 stroke-[1.75]" aria-hidden="true" />
            <span className="hidden sm:inline">{t.nav.messages}</span>
            {unreadDmCount > 0 && (
              <span className="font-mono text-[11px] tabular-nums text-[#C81E4B] dark:text-[#FF8C42]">
                ({unreadDmCount})
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={handleOpenCreate}
            className="vibe-btn-brutal min-h-[36px] sm:min-h-[38px] px-2.5 sm:px-3.5 py-1.5 rounded-xl bg-[#FF7A59] hover:bg-[#FF6842] text-[#14141F] text-xs sm:text-sm font-bold inline-flex items-center gap-1 sm:gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" aria-hidden="true" />
            <span>{t.nav.create}</span>
          </button>

          <button
            type="button"
            onClick={() => setActivePillar('profile')}
            aria-label={`${t.nav.profile}: ${currentUser.displayName}`}
            aria-current={activePillar === 'profile' ? 'page' : undefined}
            className="flex items-center gap-2 text-left rounded-xl p-0.5 sm:px-1.5 sm:py-1 hover:bg-black/5 dark:hover:bg-white/5 transition-colors cursor-pointer shrink-0"
          >
            <SafeImage
              src={currentUser.avatarUrl}
              alt={currentUser.displayName}
              className="w-8 h-8 rounded-full object-cover border-2 border-[#14141F] dark:border-white/25 shrink-0"
            />
            <div className="hidden sm:block leading-tight min-w-0">
              <p className="font-display text-xs font-bold text-[#14141F] dark:text-white flex items-center gap-1">
                <span className="truncate max-w-[100px]">{currentUser.displayName}</span>
                <VibeurBadge
                  certified={rankStatus.isCertified}
                  size="sm"
                  ariaLabel={t.sidequest.vibeurBadgeAria}
                />
              </p>
              <p className="text-[11px] font-mono tabular-nums text-slate-600 dark:text-slate-400 whitespace-nowrap">
                {localize(rankStatus.currentRank.label)} ({currentUser.xp.toLocaleString()} XP)
              </p>
            </div>
          </button>
        </div>
      </div>
    </header>
  );
}
