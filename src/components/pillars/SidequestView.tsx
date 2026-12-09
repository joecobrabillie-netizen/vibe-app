import { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { Award, CheckCircle2, Flame, Plus, Users } from 'lucide-react';
import { useVibe } from '../../context/VibeContext';
import { evaluateUnlockedAchievements, getLevelProgress } from '../../logic/vibeRules';
import { QuestScope } from '../../types/vibe';
import {
  SPRING_ORGANIC,
  SPRING_SNAPPY,
  STAGGER_CONTAINER,
  STAGGER_ITEM,
} from '../ui/MotionPrimitives';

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

  const [scopeFilter, setScopeFilter] = useState<'all' | QuestScope>('all');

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
    () => evaluateUnlockedAchievements(achievements, currentUser.xp, completedCount, userPostsCount),
    [achievements, currentUser.xp, completedCount, userPostsCount]
  );

  const levelInfo = getLevelProgress(currentUser.xp);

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
          whileHover={{ y: -1 }}
          whileTap={{ scale: 0.96 }}
          transition={SPRING_SNAPPY}
          onClick={() => openCreateFor('quest')}
          className="min-h-[44px] px-4 py-2 rounded-xl bg-[#20C9B5] hover:bg-[#1ab5a2] text-[#17152B] text-sm font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 shadow-[0_6px_18px_-6px_rgba(32,201,181,0.45)] transition-colors cursor-pointer"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>{t.sidequest.newQuest}</span>
        </motion.button>
      </motion.div>

      {/* Progression Summary Bar */}
      <motion.section
        variants={STAGGER_ITEM}
        className="vibe-card relative overflow-hidden rounded-2xl p-5 space-y-4"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-br from-[#7657F6]/6 via-transparent to-[#20C9B5]/8"
        />
        <div className="relative flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-0.5">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {t.sidequest.xpProgress}
            </span>
            <div className="flex items-baseline gap-3">
              <span className="font-display text-2xl md:text-3xl font-bold tabular-nums">
                {t.sidequest.level} {levelInfo.level}
              </span>
              <span className="font-mono text-sm font-semibold tabular-nums text-[#6241E8] dark:text-[#20C9B5]">
                {currentUser.xp} XP
              </span>
            </div>
          </div>

          <div className="flex items-center gap-6 text-sm">
            <div>
              <span className="block text-xs text-slate-500 dark:text-slate-400">
                {t.sidequest.streak}
              </span>
              <span className="font-display font-semibold tabular-nums inline-flex items-center gap-1">
                <Flame className="w-4 h-4 text-[#C81E4B] dark:text-[#FF7A96]" aria-hidden="true" />
                {currentUser.streakDays} {t.sidequest.days}
              </span>
            </div>
            <div>
              <span className="block text-xs text-slate-500 dark:text-slate-400">
                {t.sidequest.nextLevelIn}
              </span>
              <span className="font-mono font-medium tabular-nums">
                {levelInfo.xpNeededForNext} XP
              </span>
            </div>
          </div>
        </div>

        <div className="relative h-2.5 w-full rounded-full bg-slate-200 dark:bg-[#17152B] overflow-hidden">
          <motion.div
            className="h-full w-full origin-left rounded-full bg-gradient-to-r from-[#7657F6] via-[#4C96D7] to-[#20C9B5]"
            initial={false}
            animate={{ scaleX: Math.max(0.02, levelInfo.percent / 100) }}
            transition={SPRING_ORGANIC}
          />
        </div>
      </motion.section>

      {/* Interactive Scope Filter Segmented Bar */}
      <motion.div
        variants={STAGGER_ITEM}
        role="tablist"
        aria-label={t.sidequest.scopesAriaLabel}
        className="vibe-card flex flex-wrap items-center gap-1.5 p-1 rounded-xl"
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
              className={`relative min-h-[40px] px-3.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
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
                  className="absolute inset-0 rounded-lg bg-[#7657F6]"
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
          className="grid grid-cols-1 md:grid-cols-2 gap-4"
        >
          {visibleQuests.map((quest) => {
            const status = userQuestProgress[quest.id] ?? 'open';
            const isCompleted = status === 'completed';
            const isJoined = status === 'joined';
            return (
              <motion.article
                key={quest.id}
                variants={STAGGER_ITEM}
                whileHover={{ y: -2 }}
                transition={SPRING_SNAPPY}
                className="vibe-card vibe-card-interactive rounded-2xl p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2.5">
                  {/* Unboxed Typographic Metadata */}
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span className="font-medium text-[#6241E8] dark:text-[#20C9B5]">
                      {t.sidequest.filters[quest.scope]}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{t.sidequest.difficulty[quest.difficulty]}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums font-medium text-[#17152B] dark:text-white">
                      +{quest.xpReward} XP
                    </span>
                  </div>

                  <h2 className="font-display text-lg font-semibold leading-snug">
                    {localize(quest.title)}
                  </h2>

                  <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    {localize(quest.description)}
                  </p>
                </div>

                <div className="pt-3 border-t border-black/6 dark:border-white/8 flex items-center justify-between gap-3">
                  <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-3">
                    <span className="inline-flex items-center gap-1 tabular-nums">
                      <Users className="w-3.5 h-3.5" aria-hidden="true" />
                      {quest.participantsCount} {t.sidequest.participants}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{localize(quest.deadlineLabel)}</span>
                  </div>

                  {isCompleted ? (
                    <motion.span
                      initial={{ scale: 0.85, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      transition={SPRING_SNAPPY}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0D7366] dark:text-[#20C9B5] whitespace-nowrap"
                    >
                      <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                      {t.sidequest.completed}
                    </motion.span>
                  ) : isJoined ? (
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.95 }}
                      transition={SPRING_SNAPPY}
                      onClick={() => completeQuest(quest.id)}
                      className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-[#20C9B5] hover:bg-[#1ab5a2] text-[#17152B] text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors"
                    >
                      {t.sidequest.completeQuest}
                    </motion.button>
                  ) : (
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.95 }}
                      transition={SPRING_SNAPPY}
                      onClick={() => joinQuest(quest.id)}
                      className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-[#7657F6] hover:bg-[#6545EB] text-white text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors"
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
        <h2 className="font-display text-lg font-semibold flex items-center gap-2">
          <Award className="w-5 h-5 text-[#6241E8] dark:text-[#20C9B5]" aria-hidden="true" />
          <span>{t.sidequest.badgesTitle}</span>
        </h2>
        <motion.div variants={STAGGER_CONTAINER} className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {achievements.map((badge) => {
            const isUnlocked = unlockedIds.includes(badge.id);
            return (
              <motion.div
                key={badge.id}
                variants={STAGGER_ITEM}
                whileHover={{ y: -2 }}
                transition={SPRING_SNAPPY}
                className={`vibe-card rounded-2xl p-4 space-y-1.5 ${
                  isUnlocked
                    ? 'border-[#20C9B5]/45 bg-gradient-to-br from-[#20C9B5]/10 to-transparent'
                    : 'opacity-85'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display font-semibold text-sm">
                    {localize(badge.title)}
                  </span>
                  <span
                    className={`text-xs font-medium ${
                      isUnlocked
                        ? 'text-[#0D7366] dark:text-[#20C9B5]'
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
    </motion.div>
  );
}
