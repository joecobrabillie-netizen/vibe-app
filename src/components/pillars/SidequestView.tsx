import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Award,
  CheckCircle2,
  ChevronRight,
  Flame,
  Layers,
  Medal,
  Plus,
  Users,
  X,
  Zap,
} from 'lucide-react';
import { useVibe } from '../../context/VibeContext';
import { useCanHover } from '../../hooks/useCanHover';
import {
  evaluateUnlockedAchievements,
  getRankFromXP,
  GRAND_QUEST_XP,
  VIBEUR_CERTIFICATION_XP,
} from '../../logic/vibeRules';
import { QuestScope } from '../../types/vibe';
import { RanksDrawerModal } from '../modals/RanksDrawerModal';
import { SafeImage } from '../ui/SafeImage';
import { getTierColors, RankTierInsignia, VibeurBadge } from '../ui/VibeurBadge';
import {
  SPRING_ORGANIC,
  SPRING_SNAPPY,
  STAGGER_CONTAINER,
  STAGGER_ITEM,
} from '../ui/MotionPrimitives';

function formatCountdown(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

interface FloatingXpBurst {
  id: number;
  amount: number;
  questId: string;
}

export function SidequestView() {
  const {
    currentUser,
    state: { quests, achievements },
    userQuestProgress,
    userPostsCount,
    t,
    localize,
    joinQuest,
    completeQuest,
    openCreateFor,
  } = useVibe();

  const canHover = useCanHover();
  const [scopeFilter, setScopeFilter] = useState<'all' | QuestScope>('all');
  const [featuredOffset, setFeaturedOffset] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(522); // 08:42 live quest countdown
  const [ranksDrawerOpen, setRanksDrawerOpen] = useState(false);
  const [xpBurst, setXpBurst] = useState<FloatingXpBurst | null>(null);
  const burstTimerRef = useRef<number | null>(null);

  const activeCandidates = useMemo(() => {
    const active = quests.filter((q) => !q.isArchived);
    const joined = active.filter((q) => userQuestProgress[q.id] === 'joined');
    const open = active.filter(
      (q) => !userQuestProgress[q.id] || userQuestProgress[q.id] === 'open'
    );
    return [...joined, ...open];
  }, [quests, userQuestProgress]);

  const featuredQuest =
    activeCandidates.length > 0
      ? activeCandidates[featuredOffset % activeCandidates.length]
      : null;

  useEffect(() => {
    if (!featuredQuest) return undefined;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => (prev > 1 ? prev - 1 : 522));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [featuredQuest?.id]);

  useEffect(() => {
    return () => {
      if (burstTimerRef.current !== null) {
        window.clearTimeout(burstTimerRef.current);
      }
    };
  }, []);

  const triggerXpBurst = (questId: string, amount: number) => {
    if (burstTimerRef.current !== null) {
      window.clearTimeout(burstTimerRef.current);
    }
    setXpBurst({ id: Date.now(), questId, amount });
    burstTimerRef.current = window.setTimeout(() => {
      setXpBurst(null);
      burstTimerRef.current = null;
    }, 1450);
  };

  const visibleQuests = useMemo(() => {
    return quests
      .filter((q) => !q.isArchived)
      .filter((q) => (scopeFilter === 'all' ? true : q.scope === scopeFilter));
  }, [quests, scopeFilter]);

  const completedCount = useMemo(
    () => quests.filter((q) => userQuestProgress[q.id] === 'completed').length,
    [quests, userQuestProgress]
  );

  const unlockedIds = useMemo(
    () =>
      evaluateUnlockedAchievements(achievements, currentUser.xp, completedCount, userPostsCount),
    [achievements, currentUser.xp, completedCount, userPostsCount]
  );

  const rankStatus = getRankFromXP(currentUser.xp);
  const tierColors = getTierColors(rankStatus.currentRank.tier);
  const vibePoints = currentUser.xp * 5;
  const timerPercent = Math.min(99, Math.max(64, Math.round(((900 - secondsLeft) / 900) * 100) + 22));

  const handleCompleteWithFeedback = (questId: string, xpAmount: number, sourceKey: string) => {
    const status = userQuestProgress[questId] ?? 'open';
    if (status === 'completed') return;
    if (status === 'open') {
      joinQuest(questId);
    }
    completeQuest(questId);
    triggerXpBurst(sourceKey, xpAmount);
  };

  const handleClaimFeatured = () => {
    if (!featuredQuest) return;
    handleCompleteWithFeedback(featuredQuest.id, featuredQuest.xpReward, 'featured');
    setSecondsLeft(522);
  };

  const handleCycleFeatured = () => {
    setFeaturedOffset((prev) => prev + 1);
    setSecondsLeft(522);
  };

  const filterTabs: { id: 'all' | QuestScope; label: string }[] = [
    { id: 'all', label: t.sidequest.filters.all },
    { id: 'daily', label: t.sidequest.filters.daily },
    { id: 'weekly', label: t.sidequest.filters.weekly },
    { id: 'global', label: t.sidequest.filters.global },
    { id: 'friend', label: t.sidequest.filters.friend },
  ];

  return (
    <motion.div
      variants={STAGGER_CONTAINER}
      initial="hidden"
      animate="visible"
      className="space-y-6"
    >
      {/* Section Header */}
      <motion.div variants={STAGGER_ITEM} className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="font-display text-2xl md:text-3xl font-bold tracking-tight">
            {t.sidequest.title}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300 max-w-xl">
            {t.sidequest.subtitle}
          </p>
        </div>

        <motion.button
          type="button"
          whileHover={canHover ? { y: -1 } : undefined}
          whileTap={{ scale: 0.96 }}
          transition={SPRING_SNAPPY}
          onClick={() => openCreateFor('quest')}
          className="vibe-btn-brutal min-h-[44px] min-w-[44px] px-4 py-2 rounded-xl bg-[#57E6B1] hover:bg-[#41d89f] text-[#14141F] text-sm font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer touch-manipulation active:scale-95 transition-transform duration-100"
        >
          <Plus className="w-4 h-4 stroke-[2.5]" aria-hidden="true" />
          <span>{t.sidequest.newQuest}</span>
        </motion.button>
      </motion.div>

      {/* Player Rank Spotlight + Live Sidequest Active Panel */}
      <motion.div
        variants={STAGGER_ITEM}
        className="grid grid-cols-1 xl:grid-cols-2 gap-3 sm:gap-5 items-stretch"
      >
        {/* Left: Official 13-Rank & VIBEUR Progression Card */}
        <section className="vibe-card relative overflow-visible rounded-2xl p-5 flex flex-col justify-between gap-4">
          {/* Top Status Row: VIBE Points & Current Official Rank Pill */}
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border-2 border-[#6E44FF] bg-[#FAF7F2] dark:bg-[#19162E] text-sm font-bold tabular-nums">
              <span>{vibePoints.toLocaleString()}</span>
              <span
                aria-hidden="true"
                className="w-5 h-5 rounded-full bg-[#D4AF37] text-[#14141F] text-[11px] font-extrabold inline-flex items-center justify-center border border-[#14141F]"
              >
                V
              </span>
            </div>

            <div
              className={`inline-flex items-center gap-2 px-3 py-1 rounded-full border-2 ${tierColors.bg} ${tierColors.border} ${tierColors.text} text-xs font-extrabold tracking-wide`}
            >
              <RankTierInsignia tier={rankStatus.currentRank.tier} size="sm" />
              <span>{localize(rankStatus.currentRank.label)}</span>
            </div>
          </div>

          {/* Centered Avatar + Name + VIBEUR Certified Checkmark */}
          <div className="relative flex flex-col items-center text-center pt-1">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute top-11 left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-[#6E44FF]/55 to-transparent"
            />
            <div className="relative z-10 p-1 rounded-full bg-gradient-to-tr from-[#38BDF8] via-[#6E44FF] to-[#EC4899] shadow-sm md:shadow-md">
              <SafeImage
                src={currentUser.avatarUrl}
                alt={currentUser.displayName}
                className="w-20 h-20 rounded-full object-cover border-2 border-white dark:border-[#18162A]"
              />
              <span
                aria-hidden="true"
                className="absolute bottom-0.5 right-0.5 w-4 h-4 rounded-full bg-[#6E44FF] border-2 border-white dark:border-[#18162A]"
              />
            </div>

            <h2 className="font-display text-lg font-extrabold tracking-tight mt-3 inline-flex items-center gap-1.5 flex-wrap justify-center">
              <span>{currentUser.displayName}</span>
              <VibeurBadge
                certified={rankStatus.isCertified}
                size="md"
                ariaLabel={t.sidequest.vibeurBadgeAria}
              />
            </h2>

            <div className="mt-1 flex items-center gap-2 flex-wrap justify-center">
              <span className="inline-flex items-center px-3 py-0.5 rounded-full border border-[#6E44FF]/55 bg-[#6E44FF]/10 dark:bg-[#6E44FF]/25 text-[#5129D6] dark:text-[#D8C9FF] text-[11px] font-bold tracking-wider uppercase">
                {localize(rankStatus.currentRank.label)} · {rankStatus.xp.toLocaleString()} XP
              </span>
              {rankStatus.isCertified && (
                <VibeurBadge
                  certified
                  showLabel
                  label={t.sidequest.vibeurCertifiedBadge}
                  size="sm"
                  ariaLabel={t.sidequest.vibeurBadgeAria}
                />
              )}
            </div>
          </div>

          {/* Real-Time Rank Progress + VIBEUR 10,000 XP Counter */}
          <div className="space-y-3 relative">
            {/* Floating +5 XP / +25 XP animation on rank bar */}
            <AnimatePresence>
              {xpBurst && (
                <motion.div
                  key={`rank-burst-${xpBurst.id}`}
                  initial={{ opacity: 0, y: 10, scale: 0.8 }}
                  animate={{ opacity: [0, 1, 1, 0], y: -34, scale: [0.85, 1.15, 1] }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 1.25, ease: 'easeOut' }}
                  className="pointer-events-none absolute -top-6 right-2 z-20 px-2.5 py-1 rounded-full bg-[#57E6B1] border-2 border-[#14141F] text-[#14141F] font-mono text-xs font-extrabold shadow-[2px_2px_0_#14141F]"
                >
                  +{xpBurst.amount} XP
                </motion.div>
              )}
            </AnimatePresence>

            {/* Next Rank Progress Bar */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2 text-[11px] font-bold">
                <span className="text-slate-700 dark:text-slate-200 truncate">
                  {rankStatus.nextRank
                    ? `${t.sidequest.nextRankLabel} ${localize(rankStatus.nextRank.label)}`
                    : t.sidequest.maxRankLabel}
                </span>
                {rankStatus.nextRank && (
                  <span className="font-mono tabular-nums text-[#5129D6] dark:text-[#7DD3FC] shrink-0">
                    {rankStatus.xpMissingForNext.toLocaleString()} {t.sidequest.xpMissingSuffix}
                  </span>
                )}
              </div>

              <div className="relative h-6 w-full rounded-full bg-[#1C1A32] dark:bg-[#121024] border-2 border-[#14141F] dark:border-white/15 overflow-hidden">
                <motion.div
                  className="h-full origin-left rounded-full bg-gradient-to-r from-[#38BDF8] via-[#6E44FF] to-[#D946EF]"
                  initial={false}
                  animate={{ scaleX: Math.max(0.06, rankStatus.percentToNext / 100) }}
                  transition={SPRING_ORGANIC}
                />
                <span className="absolute inset-0 flex items-center justify-center text-[11px] font-mono font-extrabold tabular-nums text-white drop-shadow-[0_1px_2px_rgba(15,16,26,0.9)]">
                  {rankStatus.nextRank
                    ? `XP: ${rankStatus.xpIntoRank.toLocaleString()} / ${rankStatus.xpSpan.toLocaleString()} (${rankStatus.percentToNext}%)`
                    : `${rankStatus.xp.toLocaleString()} XP · VIBEUR`}
                </span>
              </div>
            </div>

            {/* VIBEUR 10,000 XP Certification Progress Meter */}
            <div className="rounded-xl border border-black/10 dark:border-white/15 bg-[#FAF7F2] dark:bg-[#131126] px-3 py-2 space-y-1.5">
              <div className="flex items-center justify-between gap-2 text-[11px] font-bold">
                <span className="inline-flex items-center gap-1.5 text-[#B91C5C] dark:text-[#FF9AC4]">
                  <VibeurBadge certified size="sm" ariaLabel={t.sidequest.vibeurBadgeAria} />
                  <span>{t.sidequest.vibeurGoalLabel}</span>
                </span>
                <span className="font-mono tabular-nums text-[#14141F] dark:text-white">
                  {rankStatus.xp.toLocaleString()} / {VIBEUR_CERTIFICATION_XP.toLocaleString()} XP
                </span>
              </div>
              <div className="h-2 w-full rounded-full bg-[#1C1A32]/15 dark:bg-white/10 overflow-hidden">
                <motion.div
                  className="h-full origin-left rounded-full bg-gradient-to-r from-[#FF3E8A] via-[#FF6B5A] to-[#FF962E]"
                  initial={false}
                  animate={{ scaleX: Math.max(0.02, rankStatus.percentToVibeur / 100) }}
                  transition={SPRING_ORGANIC}
                />
              </div>
            </div>

            {/* Bottom Row: Streak, Medals & "View All Ranks" Drawer Button */}
            <div className="flex items-center justify-between gap-2 pt-1 flex-wrap">
              <div className="flex items-center gap-3 text-xs font-semibold">
                <span className="inline-flex items-center gap-1.5 tabular-nums text-[#14141F] dark:text-slate-200">
                  <Flame className="w-4 h-4 text-[#FF5E3A]" aria-hidden="true" />
                  {currentUser.streakDays} {t.sidequest.days}
                </span>

                <div className="flex items-center gap-1" aria-label={t.sidequest.badgesTitle}>
                  <Medal
                    className={`w-4 h-4 ${
                      unlockedIds.length >= 1
                        ? 'text-[#D97706]'
                        : 'text-slate-300 dark:text-slate-600'
                    }`}
                    aria-hidden="true"
                  />
                  <Medal
                    className={`w-4 h-4 ${
                      unlockedIds.length >= 2
                        ? 'text-[#64748B] dark:text-slate-300'
                        : 'text-slate-300 dark:text-slate-600'
                    }`}
                    aria-hidden="true"
                  />
                  <Medal
                    className={`w-4 h-4 ${
                      unlockedIds.length >= 3
                        ? 'text-[#EAB308]'
                        : 'text-slate-300 dark:text-slate-600'
                    }`}
                    aria-hidden="true"
                  />
                </div>
              </div>

              <button
                type="button"
                onClick={() => setRanksDrawerOpen(true)}
                className="min-h-[44px] min-w-[44px] px-3.5 py-1.5 rounded-xl border-2 border-[#14141F] dark:border-white/25 bg-[#FFF0A6] hover:bg-[#ffe770] dark:bg-[#2A2313] dark:hover:bg-[#3A301A] text-[#14141F] dark:text-[#FDE68A] text-xs font-extrabold inline-flex items-center justify-center gap-1.5 shadow-[2px_2px_0_#14141F] dark:shadow-[2px_2px_0_rgba(0,0,0,0.6)] transition-[color,background-color,border-color,transform] duration-100 cursor-pointer touch-manipulation active:scale-95"
              >
                <Layers className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t.sidequest.viewAllRanks}</span>
                <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </section>

        {/* Right: SIDEQUEST ACTIVE Live Timer & Claim Card */}
        <section className="vibe-card relative max-h-[85dvh] overflow-y-auto rounded-2xl p-5 flex flex-col justify-between gap-4 border-[#6E44FF] dark:border-[#8B5CF6]/70">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-br from-[#38BDF8]/8 via-transparent to-[#D946EF]/10"
          />

          <div className="relative flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-extrabold tracking-wider text-[#5129D6] dark:text-[#7DD3FC]">
              <Zap className="w-4 h-4 fill-current" aria-hidden="true" />
              {t.sidequest.activeQuestHeader}
            </span>

            {activeCandidates.length > 1 && (
              <button
                type="button"
                onClick={handleCycleFeatured}
                aria-label={t.sidequest.dismissActiveQuest}
                title={t.sidequest.dismissActiveQuest}
                className="min-w-[44px] min-h-[44px] rounded-lg inline-flex items-center justify-center text-slate-500 hover:text-[#14141F] dark:text-slate-400 dark:hover:text-white hover:bg-black/5 dark:hover:bg-white/10 transition-[color,background-color,border-color,transform] duration-100 cursor-pointer touch-manipulation active:scale-95"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            )}
          </div>

          {featuredQuest ? (
            <>
              <div className="relative flex items-start justify-between gap-3">
                <div className="space-y-1.5 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold border border-[#14141F] ${
                        featuredQuest.xpReward >= GRAND_QUEST_XP
                          ? 'bg-[#DCD0FF] text-[#14141F]'
                          : 'bg-[#57E6B1] text-[#14141F]'
                      }`}
                    >
                      {featuredQuest.xpReward >= GRAND_QUEST_XP
                        ? t.sidequest.grandChallengeLabel
                        : t.sidequest.smallChallengeLabel}{' '}
                      · +{featuredQuest.xpReward} XP
                    </span>
                  </div>
                  <h2 className="font-display text-lg font-extrabold leading-snug">
                    {localize(featuredQuest.title)}
                  </h2>
                  <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2">
                    {localize(featuredQuest.description)}
                  </p>
                </div>

                <span className="shrink-0 px-2.5 py-1 rounded-lg border-2 border-[#DF5763] bg-[#DF5763]/10 text-[#B91C1C] dark:text-[#FF7A96] font-mono text-sm font-extrabold tabular-nums">
                  {formatCountdown(secondsLeft)}
                </span>
              </div>

              <div className="relative space-y-2">
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span className="text-slate-600 dark:text-slate-300">
                    {t.sidequest.liveTimer}
                  </span>
                  <span className="font-mono font-bold tabular-nums">{timerPercent}%</span>
                </div>
                <div className="h-2.5 w-full rounded-full bg-[#EFEAF8] dark:bg-[#121024] border border-[#14141F]/20 dark:border-white/15 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#38BDF8] via-[#6E44FF] to-[#D946EF] transition-all duration-500"
                    style={{ width: `${timerPercent}%` }}
                  />
                </div>
              </div>

              <div className="relative pt-2 border-t border-black/10 dark:border-white/10 flex items-center justify-between gap-3">
                <span className="text-xs font-extrabold tabular-nums text-[#9A6700] dark:text-[#FACC15]">
                  +{featuredQuest.xpReward} XP · +{featuredQuest.xpReward * 5}{' '}
                  {t.sidequest.vibePointsLabel}
                </span>

                <div className="relative">
                  <AnimatePresence>
                    {xpBurst?.questId === 'featured' && (
                      <motion.span
                        key={`featured-burst-${xpBurst.id}`}
                        initial={{ opacity: 0, y: 6, scale: 0.85 }}
                        animate={{ opacity: [0, 1, 1, 0], y: -32, scale: [0.9, 1.12, 1] }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 1.2, ease: 'easeOut' }}
                        className="pointer-events-none absolute -top-6 right-0 z-20 px-2.5 py-0.5 rounded-full bg-[#57E6B1] border-2 border-[#14141F] text-[#14141F] font-mono text-xs font-extrabold whitespace-nowrap"
                      >
                        +{xpBurst.amount} XP
                      </motion.span>
                    )}
                  </AnimatePresence>

                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.96 }}
                    transition={SPRING_SNAPPY}
                    onClick={handleClaimFeatured}
                    className="min-h-[44px] min-w-[44px] px-4 py-2 rounded-xl bg-gradient-to-r from-[#38BDF8] via-[#6E44FF] to-[#D946EF] text-white text-xs font-extrabold tracking-wide shadow-sm md:shadow-md hover:opacity-95 transition-[opacity,transform] duration-100 cursor-pointer whitespace-nowrap touch-manipulation active:scale-95"
                  >
                    {t.sidequest.claim}
                  </motion.button>
                </div>
              </div>
            </>
          ) : (
            <div className="relative py-6 text-center space-y-3">
              <p className="font-display font-bold text-base">
                {t.sidequest.allQuestsDoneTitle}
              </p>
              <button
                type="button"
                onClick={() => openCreateFor('quest')}
                className="vibe-btn-brutal min-h-[44px] min-w-[44px] px-4 py-2 rounded-xl bg-[#57E6B1] text-[#14141F] text-xs font-bold cursor-pointer touch-manipulation active:scale-95 transition-transform duration-100"
              >
                {t.sidequest.allQuestsDoneCta}
              </button>
            </div>
          )}
        </section>
      </motion.div>

      {/* Interactive Scope Filter Segmented Bar */}
      <motion.div
        variants={STAGGER_ITEM}
        role="tablist"
        aria-label={t.sidequest.scopesAriaLabel}
        className="vibe-card flex items-center gap-1.5 p-1 rounded-xl overflow-x-auto flex-nowrap scrollbar-none"
      >
        {filterTabs.map((tab) => {
          const active = scopeFilter === tab.id;
          return (
            <button
              key={tab.id}
              role="tab"
              aria-selected={active}
              type="button"
              onClick={() => setScopeFilter(tab.id)}
              className={`relative min-h-[44px] min-w-[44px] shrink-0 px-3.5 py-2 rounded-lg text-xs font-medium whitespace-nowrap transition-[color,background-color,border-color,transform] duration-100 cursor-pointer touch-manipulation active:scale-95 ${
                active
                  ? 'text-white'
                  : 'text-slate-600 dark:text-slate-300 hover:text-[#17152B] dark:hover:text-white'
              }`}
            >
              {active && (
                <motion.span
                  layoutId="sidequest-scope-pill"
                  transition={SPRING_SNAPPY}
                  aria-hidden="true"
                  className="absolute inset-0 rounded-lg bg-[#6E44FF]"
                />
              )}
              <span className="relative z-10">{tab.label}</span>
            </button>
          );
        })}
      </motion.div>

      {/* Quests List */}
      {visibleQuests.length === 0 ? (
        <motion.div variants={STAGGER_ITEM} className="vibe-card rounded-2xl p-8 text-center space-y-2">
          <p className="font-display font-semibold text-base">{t.sidequest.emptyTitle}</p>
          <p className="text-sm text-slate-500 dark:text-slate-400">{t.sidequest.emptyDesc}</p>
        </motion.div>
      ) : (
        <motion.div
          variants={STAGGER_CONTAINER}
          className="grid grid-cols-1 md:grid-cols-2 gap-3 md:gap-4"
        >
          {visibleQuests.map((quest) => {
            const status = userQuestProgress[quest.id] ?? 'open';
            const isCompleted = status === 'completed';
            const isJoined = status === 'joined';
            const isGrand = quest.xpReward >= GRAND_QUEST_XP;

            return (
              <motion.article
                key={quest.id}
                variants={STAGGER_ITEM}
                whileHover={canHover ? { y: -2 } : undefined}
                transition={SPRING_SNAPPY}
                className="vibe-card vibe-card-interactive relative rounded-2xl p-5 flex flex-col justify-between gap-4 max-h-[85dvh] overflow-y-auto"
              >
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <span className="font-semibold text-[#6E44FF] dark:text-[#57E6B1]">
                        {t.sidequest.filters[quest.scope]}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{isGrand ? t.sidequest.grandChallengeLabel : t.sidequest.smallChallengeLabel}</span>
                    </div>

                    {/* Clear "+5 XP" or "+25 XP" Official Challenge Badge */}
                    <span
                      className={`px-2.5 py-0.5 rounded-full border-2 border-[#14141F] font-mono tabular-nums text-xs font-extrabold shadow-[2px_2px_0_#14141F] ${
                        isGrand
                          ? 'bg-[#DCD0FF] text-[#14141F]'
                          : 'bg-[#57E6B1] text-[#14141F]'
                      }`}
                    >
                      +{quest.xpReward} XP
                    </span>
                  </div>

                  <h2 className="font-display text-lg font-bold leading-snug">
                    {localize(quest.title)}
                  </h2>

                  <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    {localize(quest.description)}
                  </p>
                </div>

                <div className="relative pt-3 border-t border-black/10 dark:border-white/10 flex items-center justify-between gap-3">
                  <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-3">
                    <span className="inline-flex items-center gap-1 tabular-nums">
                      <Users className="w-3.5 h-3.5" aria-hidden="true" />
                      {quest.participantsCount} {t.sidequest.participants}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{localize(quest.deadlineLabel)}</span>
                  </div>

                  {/* Floating "+5 XP" or "+25 XP" burst over the validated quest card */}
                  <AnimatePresence>
                    {xpBurst?.questId === quest.id && (
                      <motion.span
                        key={`card-burst-${xpBurst.id}`}
                        initial={{ opacity: 0, y: 8, scale: 0.85 }}
                        animate={{ opacity: [0, 1, 1, 0], y: -36, scale: [0.9, 1.15, 1] }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 1.3, ease: 'easeOut' }}
                        className="pointer-events-none absolute -top-5 right-2 z-20 px-2.5 py-0.5 rounded-full bg-[#57E6B1] border-2 border-[#14141F] text-[#14141F] font-mono text-xs font-extrabold shadow-[2px_2px_0_#14141F]"
                      >
                        +{xpBurst.amount} XP
                      </motion.span>
                    )}
                  </AnimatePresence>

                  {isCompleted ? (
                    <motion.span
                      initial={{ scale: 0.85, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      transition={SPRING_SNAPPY}
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0D7366] dark:text-[#57E6B1] whitespace-nowrap"
                    >
                      <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                      {t.sidequest.completed}
                    </motion.span>
                  ) : isJoined ? (
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.95 }}
                      transition={SPRING_SNAPPY}
                      onClick={() =>
                        handleCompleteWithFeedback(quest.id, quest.xpReward, quest.id)
                      }
                      className="vibe-btn-brutal min-h-[44px] min-w-[44px] px-4 py-2 rounded-xl bg-[#57E6B1] hover:bg-[#41d89f] text-[#14141F] text-xs font-bold whitespace-nowrap cursor-pointer inline-flex items-center justify-center touch-manipulation active:scale-95 transition-[color,background-color,border-color,transform] duration-100"
                    >
                      {t.sidequest.completeQuest}
                    </motion.button>
                  ) : (
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.95 }}
                      transition={SPRING_SNAPPY}
                      onClick={() => joinQuest(quest.id)}
                      className="vibe-btn-brutal min-h-[44px] min-w-[44px] px-4 py-2 rounded-xl bg-[#6E44FF] hover:bg-[#5b33e8] text-white text-xs font-bold whitespace-nowrap cursor-pointer inline-flex items-center justify-center touch-manipulation active:scale-95 transition-[color,background-color,border-color,transform] duration-100"
                    >
                      {t.sidequest.joinQuest}
                    </motion.button>
                  )}
                </div>
              </motion.article>
            );
          })}
        </motion.div>
      )}

      {/* Achievement Badges */}
      <section className="space-y-3 pt-2">
        <h2 className="font-display text-lg font-bold flex items-center gap-2">
          <Award className="w-5 h-5 text-[#6E44FF] dark:text-[#57E6B1]" aria-hidden="true" />
          <span>{t.sidequest.badgesTitle}</span>
        </h2>
        <motion.div variants={STAGGER_CONTAINER} className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
          {achievements.map((badge) => {
            const isUnlocked = unlockedIds.includes(badge.id);
            return (
              <motion.div
                key={badge.id}
                variants={STAGGER_ITEM}
                whileHover={canHover ? { y: -2 } : undefined}
                transition={SPRING_SNAPPY}
                className={`vibe-card rounded-2xl p-4 space-y-1.5 ${
                  isUnlocked
                    ? 'bg-[#EEF8F2] dark:bg-[#192826]'
                    : 'opacity-85'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display font-bold text-sm">
                    {localize(badge.title)}
                  </span>
                  <span
                    className={`text-xs font-bold ${
                      isUnlocked
                        ? 'text-[#0D7366] dark:text-[#57E6B1]'
                        : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {isUnlocked ? t.sidequest.unlocked : t.sidequest.locked}
                  </span>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  {localize(badge.description)}
                </p>
              </motion.div>
            );
          })}
        </motion.div>
      </section>

      {/* Slide-Over 13-Rank Ladder Drawer */}
      <RanksDrawerModal
        isOpen={ranksDrawerOpen}
        onClose={() => setRanksDrawerOpen(false)}
      />
    </motion.div>
  );
}
