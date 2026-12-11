import { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { Check, Flag, MessageSquare, Plus, Send, ShieldCheck, Sparkles } from 'lucide-react';
import { useVibe } from '../../context/VibeContext';
import { useCanHover } from '../../hooks/useCanHover';
import {
  calculatePollPercentages,
  formatRelativeTime,
  isContentVisibleToUser,
  sanitizeUserText,
} from '../../logic/vibeRules';
import { Profile } from '../../types/vibe';
import { VibeurBadge } from '../ui/VibeurBadge';
import {
  SPRING_ORGANIC,
  SPRING_SNAPPY,
  STAGGER_CONTAINER,
  STAGGER_ITEM,
} from '../ui/MotionPrimitives';

export function UnfilteredView() {
  const {
    currentUser,
    state: { profiles, polls, discussions, comments },
    userPollVotes,
    userReactions,
    locale,
    t,
    localize,
    votePoll,
    reactToTarget,
    addComment,
    openCreateFor,
    setReportTarget,
  } = useVibe();

  const canHover = useCanHover();
  const [opinionDrafts, setOpinionDrafts] = useState<Record<string, string>>({});
  const [opinionErrors, setOpinionErrors] = useState<Record<string, string | null>>({});

  const profileMap = useMemo(() => {
    const map = new Map<string, Profile>();
    profiles.forEach((p) => map.set(p.id, p));
    return map;
  }, [profiles]);

  const activePolls = useMemo(
    () => polls.filter((p) => isContentVisibleToUser(p, currentUser)),
    [polls, currentUser]
  );

  const activeDiscussions = useMemo(
    () => discussions.filter((d) => isContentVisibleToUser(d, currentUser)),
    [discussions, currentUser]
  );

  const handleOpinionSubmit = (discId: string) => {
    const draft = opinionDrafts[discId] || '';
    if (!draft.trim()) return;
    if (!sanitizeUserText(draft).safe) {
      setOpinionErrors((prev) => ({ ...prev, [discId]: t.validation.unsafeContactInfo }));
      return;
    }
    const result = addComment(discId, 'discussion', draft);
    if (result && !result.ok && result.errorKey) {
      setOpinionErrors((prev) => ({ ...prev, [discId]: t.validation[result.errorKey!] }));
      return;
    }
    setOpinionErrors((prev) => ({ ...prev, [discId]: null }));
    setOpinionDrafts((prev) => ({ ...prev, [discId]: '' }));
  };

  return (
    <motion.div
      variants={STAGGER_CONTAINER}
      initial="hidden"
      animate="visible"
      className="space-y-6"
    >
      {/* Header */}
      <motion.div variants={STAGGER_ITEM} className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="font-display text-2xl md:text-3xl font-bold tracking-tight">
            {t.unfiltered.title}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300 max-w-xl">
            {t.unfiltered.subtitle}
          </p>
        </div>

        <motion.button
          type="button"
          whileHover={canHover ? { y: -1 } : undefined}
          whileTap={{ scale: 0.96 }}
          transition={SPRING_SNAPPY}
          onClick={() => openCreateFor('discussion')}
          className="min-h-[44px] min-w-[44px] px-4 py-2 rounded-xl bg-[#C9214D] hover:bg-[#B01B42] text-white text-sm font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 shadow-sm md:shadow-[0_6px_18px_-6px_rgba(201,33,77,0.45)] transition-[color,background-color,border-color,transform] duration-100 cursor-pointer touch-manipulation active:scale-95"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>{t.unfiltered.newDiscussion}</span>
        </motion.button>
      </motion.div>

      {/* Polls & Question of the Day */}
      <section className="space-y-4">
        <h2 className="font-display text-lg font-semibold">{t.unfiltered.pollsTitle}</h2>
        <motion.div variants={STAGGER_CONTAINER} className="grid grid-cols-1 gap-3 sm:gap-4">
          {activePolls.map((poll) => {
            const { totalVotes, results } = calculatePollPercentages(poll.options);
            const resultById = new Map(results.map((r) => [r.id, r]));
            const votedOptionId = userPollVotes[poll.id] ?? null;

            return (
              <motion.article
                key={poll.id}
                variants={STAGGER_ITEM}
                className="vibe-card rounded-2xl p-5 space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <span className="font-semibold text-[#C81E4B] dark:text-[#FF7A96]">
                    {poll.isQuestionOfTheDay ? t.unfiltered.qotdLabel : t.unfiltered.pollsTitle}
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="font-mono tabular-nums">
                      {totalVotes} {t.unfiltered.totalVotes}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{localize(poll.closesLabel)}</span>
                  </div>
                </div>

                <div className="space-y-1">
                  <h3 className="font-display text-lg md:text-xl font-bold leading-snug">
                    {localize(poll.question)}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {localize(poll.context)}
                  </p>
                </div>

                <div className="space-y-2.5">
                  {poll.options.map((option) => {
                    const stat = resultById.get(option.id);
                    const pct = stat ? stat.percentage : 0;
                    const isSelected = votedOptionId === option.id;

                    return (
                      <motion.button
                        key={option.id}
                        type="button"
                        aria-pressed={isSelected}
                        whileTap={{ scale: 0.99 }}
                        transition={SPRING_SNAPPY}
                        onClick={() => votePoll(poll.id, option.id)}
                        className={`relative w-full min-h-[48px] px-4 py-3 rounded-xl border text-left overflow-hidden transition-[color,background-color,border-color,transform] duration-100 cursor-pointer touch-manipulation active:scale-95 ${
                          isSelected
                            ? 'border-[#7657F6] dark:border-[#20C9B5]'
                            : 'border-black/10 dark:border-white/10 hover:border-[#7657F6]/50'
                        }`}
                      >
                        {/* Animated percentage bar (compositor-only scaleX) */}
                        <motion.div
                          aria-hidden="true"
                          initial={false}
                          animate={{ scaleX: votedOptionId ? pct / 100 : 0 }}
                          transition={SPRING_ORGANIC}
                          className={`absolute inset-0 origin-left ${
                            isSelected
                              ? 'bg-[#7657F6]/20 dark:bg-[#20C9B5]/20'
                              : 'bg-slate-200/75 dark:bg-[#282447]/85'
                          }`}
                        />
                        <div className="relative z-10 flex items-center justify-between gap-4">
                          <span className="text-sm font-medium inline-flex items-center gap-2">
                            {isSelected && (
                              <motion.span
                                initial={{ scale: 0.5, opacity: 0 }}
                                animate={{ scale: 1, opacity: 1 }}
                                transition={SPRING_SNAPPY}
                                className="inline-flex shrink-0"
                              >
                                <Check
                                  className="w-4 h-4 text-[#6241E8] dark:text-[#20C9B5]"
                                  aria-hidden="true"
                                />
                              </motion.span>
                            )}
                            <span>{localize(option.label)}</span>
                          </span>
                          {votedOptionId && (
                            <motion.span
                              initial={{ opacity: 0 }}
                              animate={{ opacity: 1 }}
                              transition={SPRING_ORGANIC}
                              className="font-mono text-xs font-semibold tabular-nums shrink-0"
                            >
                              {pct}%
                            </motion.span>
                          )}
                        </div>
                      </motion.button>
                    );
                  })}
                </div>

                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {votedOptionId ? t.unfiltered.voted : t.unfiltered.votePrompt}
                </p>
              </motion.article>
            );
          })}
        </motion.div>
      </section>

      {/* Moderated Discussions */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-lg font-semibold">{t.unfiltered.discussionsTitle}</h2>
          <span className="text-xs text-slate-500 dark:text-slate-400 inline-flex items-center gap-1">
            <ShieldCheck className="w-3.5 h-3.5 text-[#0D7366] dark:text-[#20C9B5]" aria-hidden="true" />
            {t.unfiltered.moderatedLabel}
          </span>
        </div>

        {activeDiscussions.length === 0 ? (
          <motion.div variants={STAGGER_ITEM} className="vibe-card rounded-2xl p-8 text-center">
            <p className="text-sm text-slate-500 dark:text-slate-400">
              {t.unfiltered.emptyDiscussions}
            </p>
          </motion.div>
        ) : (
          <motion.div variants={STAGGER_CONTAINER} className="space-y-4">
            {activeDiscussions.map((disc) => {
              const author = profileMap.get(disc.authorId);
              const discComments = comments.filter(
                (c) =>
                  c.targetType === 'discussion' &&
                  c.targetId === disc.id &&
                  isContentVisibleToUser(c, currentUser)
              );
              const sparked = userReactions[disc.id] === 'spark';

              return (
                <motion.article
                  key={disc.id}
                  variants={STAGGER_ITEM}
                  className="vibe-card vibe-card-interactive rounded-2xl p-5 space-y-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                        <span className="inline-flex items-center gap-1 font-medium">
                          <span>{author?.displayName || t.common.memberFallback}</span>
                          <VibeurBadge
                            xp={author?.xp}
                            size="sm"
                            ariaLabel={t.sidequest.vibeurBadgeAria}
                          />
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{formatRelativeTime(disc.createdAt, locale)}</span>
                        {disc.sensitivity === 'mature_18_plus' && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-medium text-[#C81E4B] dark:text-[#FF7A96]">
                              {t.unfiltered.matureBadge}
                            </span>
                          </>
                        )}
                      </div>
                      <h3 className="font-display text-lg font-semibold leading-snug">
                        {localize(disc.title)}
                      </h3>
                    </div>

                    {disc.authorId !== currentUser.id && (
                      <motion.button
                        type="button"
                        whileTap={{ scale: 0.9 }}
                        transition={SPRING_SNAPPY}
                        onClick={() =>
                          setReportTarget({
                            targetId: disc.id,
                            targetType: 'discussion',
                            targetAuthorId: disc.authorId,
                            targetExcerpt: localize(disc.title),
                          })
                        }
                        aria-label={`${t.unfiltered.report}: ${localize(disc.title)}`}
                        className="min-h-[44px] min-w-[44px] rounded-lg inline-flex items-center justify-center text-slate-500 dark:text-slate-400 hover:text-[#C81E4B] dark:hover:text-[#FF7A96] hover:bg-[#FF6688]/10 transition-[color,background-color,border-color,transform] duration-100 cursor-pointer touch-manipulation active:scale-95"
                      >
                        <Flag className="w-4 h-4" aria-hidden="true" />
                      </motion.button>
                    )}
                  </div>

                  <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    {localize(disc.prompt)}
                  </p>

                  <div className="flex items-center gap-3 pt-1">
                    <motion.button
                      type="button"
                      aria-pressed={sparked}
                      aria-label={`${t.vibe.reactions.spark} (${disc.reactions.spark})`}
                      whileTap={{ scale: 0.9 }}
                      transition={SPRING_SNAPPY}
                      onClick={() => reactToTarget('discussion', disc.id, 'spark')}
                      className={`min-h-[44px] min-w-[44px] px-3.5 py-1.5 rounded-xl text-xs font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer tabular-nums transition-[color,background-color,border-color,transform] duration-100 touch-manipulation active:scale-95 ${
                        sparked
                          ? 'bg-[#7657F6]/15 text-[#6241E8] dark:bg-[#20C9B5]/20 dark:text-[#20C9B5]'
                          : 'bg-[#F6F6FB] dark:bg-[#17152B] text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      <motion.span
                        animate={{ scale: sparked ? 1.15 : 1 }}
                        transition={SPRING_ORGANIC}
                        className="inline-flex"
                      >
                        <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                      </motion.span>
                      <span>{disc.reactions.spark}</span>
                    </motion.button>
                    <span className="text-xs text-slate-500 dark:text-slate-400 inline-flex items-center gap-1 tabular-nums">
                      <MessageSquare className="w-3.5 h-3.5" aria-hidden="true" />
                      {discComments.length}
                    </span>
                  </div>

                  {/* Opinions List */}
                  <div className="pt-3 border-t border-black/6 dark:border-white/8 space-y-3">
                    {discComments.map((op) => {
                      const opAuthor = profileMap.get(op.authorId);
                      return (
                        <div
                          key={op.id}
                          className="rounded-xl bg-[#F6F6FB] dark:bg-[#17152B] px-3.5 py-2.5 text-xs space-y-1"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-semibold inline-flex items-center gap-1">
                              <span>{opAuthor?.displayName || t.common.memberFallback}</span>
                              <VibeurBadge
                                xp={opAuthor?.xp}
                                size="sm"
                                ariaLabel={t.sidequest.vibeurBadgeAria}
                              />
                            </span>
                            <span className="text-[11px] text-slate-500 dark:text-slate-400">
                              {formatRelativeTime(op.createdAt, locale)}
                            </span>
                          </div>
                          <p className="text-slate-700 dark:text-slate-200 leading-relaxed">
                            {op.body}
                          </p>
                        </div>
                      );
                    })}

                    <div className="space-y-1.5">
                      <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                        <label htmlFor={`opinion-${disc.id}`} className="sr-only">
                          {t.unfiltered.opinionPlaceholder}
                        </label>
                        <input
                          id={`opinion-${disc.id}`}
                          type="text"
                          value={opinionDrafts[disc.id] || ''}
                          onChange={(e) => {
                            setOpinionDrafts((prev) => ({ ...prev, [disc.id]: e.target.value }));
                            if (opinionErrors[disc.id]) {
                              setOpinionErrors((prev) => ({ ...prev, [disc.id]: null }));
                            }
                          }}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              handleOpinionSubmit(disc.id);
                            }
                          }}
                          placeholder={t.unfiltered.opinionPlaceholder}
                          className="w-full sm:flex-1 min-h-[44px] px-3 rounded-xl border border-black/10 dark:border-white/10 bg-[#F6F6FB] dark:bg-[#17152B] text-base sm:text-xs"
                        />
                        <motion.button
                          type="button"
                          whileTap={{ scale: 0.95 }}
                          transition={SPRING_SNAPPY}
                          onClick={() => handleOpinionSubmit(disc.id)}
                          className="min-h-[44px] min-w-[44px] px-4 rounded-xl bg-[#7657F6] hover:bg-[#6545EB] text-white text-xs font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap transition-[color,background-color,border-color,transform] duration-100 touch-manipulation active:scale-95"
                        >
                          <Send className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{t.unfiltered.shareOpinion}</span>
                        </motion.button>
                      </div>
                      {opinionErrors[disc.id] && (
                        <p role="alert" className="text-xs font-medium text-[#C81E4B] dark:text-[#FF7A96]">
                          {opinionErrors[disc.id]}
                        </p>
                      )}
                    </div>
                  </div>
                </motion.article>
              );
            })}
          </motion.div>
        )}
      </section>
    </motion.div>
  );
}
