import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Ban,
  Flame,
  Flag,
  HeartHandshake,
  MessageCircle,
  Send,
  Sparkles,
  Users,
} from 'lucide-react';
import { useVibe } from '../../context/VibeContext';
import {
  formatRelativeTime,
  isContentVisibleToUser,
  sanitizeUserText,
  validatePostInput,
} from '../../logic/vibeRules';
import { Community, Profile } from '../../types/vibe';
import { SafeImage } from '../ui/SafeImage';
import {
  SPRING_ORGANIC,
  SPRING_SNAPPY,
  STAGGER_CONTAINER,
  STAGGER_ITEM,
} from '../ui/MotionPrimitives';

export function VibeFeedView() {
  const {
    currentUser,
    state: { profiles, communities, posts, comments },
    userReactions,
    locale,
    t,
    localize,
    toggleCommunityMembership,
    createPost,
    reactToTarget,
    addComment,
    blockUser,
    setReportTarget,
  } = useVibe();

  const [selectedCommunityId, setSelectedCommunityId] = useState<string>('all');
  const [composerBody, setComposerBody] = useState('');
  const [composerCommunity, setComposerCommunity] = useState(communities[0]?.id || '');
  const [composerError, setComposerError] = useState<string | null>(null);
  const [openCommentsFor, setOpenCommentsFor] = useState<Record<string, boolean>>({});
  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({});
  const [commentErrors, setCommentErrors] = useState<Record<string, string | null>>({});

  const profileMap = useMemo(() => {
    const map = new Map<string, Profile>();
    profiles.forEach((p) => map.set(p.id, p));
    return map;
  }, [profiles]);

  const communityMap = useMemo(() => {
    const map = new Map<string, Community>();
    communities.forEach((c) => map.set(c.id, c));
    return map;
  }, [communities]);

  const visiblePosts = useMemo(() => {
    return posts
      .filter((post) => isContentVisibleToUser(post, currentUser))
      .filter((post) =>
        selectedCommunityId === 'all' ? true : post.communityId === selectedCommunityId
      );
  }, [posts, currentUser, selectedCommunityId]);

  const handlePublish = (e: React.FormEvent) => {
    e.preventDefault();
    const check = validatePostInput(composerBody, composerCommunity);
    if (!check.valid && check.errorKey) {
      setComposerError(t.validation[check.errorKey]);
      return;
    }
    if (!sanitizeUserText(composerBody).safe) {
      setComposerError(t.validation.unsafeContactInfo);
      return;
    }
    const result = createPost(composerBody, composerCommunity, 'standard');
    if (result && !result.ok && result.errorKey) {
      setComposerError(t.validation[result.errorKey]);
      return;
    }
    setComposerError(null);
    setComposerBody('');
  };

  const handleCommentSubmit = (postId: string) => {
    const draft = commentDrafts[postId] || '';
    if (!draft.trim()) return;
    if (!sanitizeUserText(draft).safe) {
      setCommentErrors((prev) => ({ ...prev, [postId]: t.validation.unsafeContactInfo }));
      return;
    }
    const result = addComment(postId, 'post', draft);
    if (result && !result.ok && result.errorKey) {
      setCommentErrors((prev) => ({ ...prev, [postId]: t.validation[result.errorKey!] }));
      return;
    }
    setCommentErrors((prev) => ({ ...prev, [postId]: null }));
    setCommentDrafts((prev) => ({ ...prev, [postId]: '' }));
  };

  return (
    <motion.div
      variants={STAGGER_CONTAINER}
      initial="hidden"
      animate="visible"
      className="space-y-6"
    >
      {/* Header */}
      <motion.div variants={STAGGER_ITEM} className="space-y-1">
        <h1 className="font-display text-2xl md:text-3xl font-bold tracking-tight">
          {t.vibe.title}
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-300 max-w-xl">
          {t.vibe.subtitle}
        </p>
      </motion.div>

      {/* Inline Social Composer */}
      <motion.form
        variants={STAGGER_ITEM}
        onSubmit={handlePublish}
        className="vibe-card rounded-2xl p-4 md:p-5 space-y-3 focus-within:border-[#7657F6]/45 dark:focus-within:border-[#20C9B5]/45 transition-colors"
      >
        <div className="flex items-start gap-3">
          <SafeImage
            src={currentUser.avatarUrl}
            alt={currentUser.displayName}
            className="w-10 h-10 rounded-full object-cover shrink-0 ring-2 ring-[#7657F6]/20 dark:ring-[#20C9B5]/25"
          />
          <div className="flex-1 space-y-2">
            <label htmlFor="vibe-inline-composer" className="sr-only">
              {t.vibe.composerPlaceholder}
            </label>
            <textarea
              id="vibe-inline-composer"
              rows={2}
              value={composerBody}
              onChange={(e) => {
                setComposerBody(e.target.value);
                if (composerError) setComposerError(null);
              }}
              placeholder={t.vibe.composerPlaceholder}
              className="w-full p-3 rounded-xl border border-black/10 dark:border-white/10 bg-[#F6F6FB] dark:bg-[#17152B] text-sm focus:outline-2 focus:outline-[#7657F6]"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex items-center gap-2">
            <label htmlFor="vibe-composer-community" className="sr-only">
              {t.vibe.selectCommunity}
            </label>
            <select
              id="vibe-composer-community"
              value={composerCommunity}
              onChange={(e) => setComposerCommunity(e.target.value)}
              className="min-h-[40px] px-3 rounded-xl border border-black/10 dark:border-white/10 bg-[#F6F6FB] dark:bg-[#17152B] text-xs font-medium"
            >
              {communities.map((c) => (
                <option key={c.id} value={c.id}>
                  {localize(c.name)}
                </option>
              ))}
            </select>
            {composerError && (
              <span role="alert" className="text-xs font-medium text-[#C81E4B] dark:text-[#FF7A96]">
                {composerError}
              </span>
            )}
          </div>

          <motion.button
            type="submit"
            whileHover={{ y: -1 }}
            whileTap={{ scale: 0.96 }}
            transition={SPRING_SNAPPY}
            className="min-h-[40px] px-4 py-2 rounded-xl bg-gradient-to-r from-[#7657F6] to-[#6241E8] hover:from-[#6B4AF0] hover:to-[#5635DC] text-white text-xs font-semibold whitespace-nowrap cursor-pointer shadow-[0_6px_16px_-6px_rgba(98,65,232,0.5)] transition-colors"
          >
            {t.vibe.publish}
          </motion.button>
        </div>
      </motion.form>

      {/* Communities Discovery Strip */}
      <section className="space-y-3">
        <h2 className="font-display text-base font-semibold">{t.vibe.communitiesTitle}</h2>
        <motion.div variants={STAGGER_CONTAINER} className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {communities.map((community) => {
            const isJoined = currentUser.joinedCommunityIds.includes(community.id);
            return (
              <motion.div
                key={community.id}
                variants={STAGGER_ITEM}
                whileHover={{ y: -2 }}
                transition={SPRING_SNAPPY}
                className="vibe-card vibe-card-interactive rounded-2xl p-4 flex flex-col justify-between gap-3"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedCommunityId(
                          selectedCommunityId === community.id ? 'all' : community.id
                        )
                      }
                      className="font-display font-semibold text-sm text-left hover:text-[#6241E8] dark:hover:text-[#20C9B5] transition-colors cursor-pointer"
                    >
                      {localize(community.name)}
                    </button>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2">
                    {localize(community.description)}
                  </p>
                </div>

                <div className="flex items-center justify-between gap-2 pt-2 border-t border-black/6 dark:border-white/8">
                  <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums inline-flex items-center gap-1">
                    <Users className="w-3.5 h-3.5" aria-hidden="true" />
                    {community.memberCount} {t.vibe.members}
                  </span>
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.94 }}
                    transition={SPRING_SNAPPY}
                    onClick={() => toggleCommunityMembership(community.id)}
                    className={`min-h-[34px] px-3 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                      isJoined
                        ? 'bg-[#20C9B5]/15 text-[#0D7366] dark:text-[#20C9B5]'
                        : 'bg-[#7657F6]/12 text-[#6241E8] dark:bg-[#7657F6]/25 dark:text-white hover:bg-[#7657F6]/20'
                    }`}
                  >
                    {isJoined ? t.vibe.joined : t.vibe.join}
                  </motion.button>
                </div>
              </motion.div>
            );
          })}
        </motion.div>
      </section>

      {/* Community Filter Tabs */}
      <motion.div
        variants={STAGGER_ITEM}
        className="vibe-card flex flex-wrap items-center gap-1.5 p-1 rounded-xl"
      >
        {[
          { id: 'all', label: t.vibe.allCommunities },
          ...communities.map((c) => ({ id: c.id, label: localize(c.name) })),
        ].map((tab) => {
          const active = selectedCommunityId === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSelectedCommunityId(tab.id)}
              className={`relative min-h-[40px] px-3.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap cursor-pointer transition-colors ${
                active
                  ? 'text-white'
                  : 'text-slate-600 dark:text-slate-300 hover:text-[#17152B] dark:hover:text-white'
              }`}
            >
              {active && (
                <motion.span
                  layoutId="vibe-community-pill"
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

      {/* Posts Feed */}
      {visiblePosts.length === 0 ? (
        <motion.div
          variants={STAGGER_ITEM}
          className="vibe-card rounded-2xl p-8 text-center space-y-3"
        >
          <p className="font-display font-semibold text-base">{t.vibe.emptyFeedTitle}</p>
          <p className="text-sm text-slate-500 dark:text-slate-400">{t.vibe.emptyFeedDesc}</p>
          <motion.button
            type="button"
            whileTap={{ scale: 0.96 }}
            transition={SPRING_SNAPPY}
            onClick={() => setSelectedCommunityId('all')}
            className="min-h-[40px] px-4 py-2 rounded-xl bg-[#7657F6] text-white text-xs font-medium cursor-pointer"
          >
            {t.vibe.resetFilters}
          </motion.button>
        </motion.div>
      ) : (
        <motion.div variants={STAGGER_CONTAINER} className="space-y-4">
          {visiblePosts.map((post) => {
            const author = profileMap.get(post.authorId);
            const community = communityMap.get(post.communityId);
            const postComments = comments.filter(
              (c) =>
                c.targetType === 'post' &&
                c.targetId === post.id &&
                isContentVisibleToUser(c, currentUser)
            );
            const isCommentsOpen = !!openCommentsFor[post.id];

            return (
              <motion.article
                key={post.id}
                variants={STAGGER_ITEM}
                className="vibe-card vibe-card-interactive group rounded-2xl p-5 space-y-4"
              >
                {/* Author Header */}
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <SafeImage
                      src={author?.avatarUrl}
                      alt={author?.displayName || t.common.memberFallback}
                      className="w-10 h-10 rounded-full object-cover shrink-0 ring-1 ring-black/10 dark:ring-white/15"
                    />
                    <div className="min-w-0">
                      <p className="font-display font-semibold text-sm truncate">
                        {author?.displayName || t.common.memberFallback}
                      </p>
                      <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                        <span>{community ? localize(community.name) : ''}</span>
                        <span aria-hidden="true">·</span>
                        <span>{author?.city}</span>
                        <span aria-hidden="true">·</span>
                        <span>{formatRelativeTime(post.createdAt, locale)}</span>
                      </div>
                    </div>
                  </div>

                  {post.authorId !== currentUser.id && (
                    <div className="flex items-center gap-1 shrink-0">
                      <motion.button
                        type="button"
                        whileTap={{ scale: 0.9 }}
                        transition={SPRING_SNAPPY}
                        onClick={() =>
                          setReportTarget({
                            targetId: post.id,
                            targetType: 'post',
                            targetAuthorId: post.authorId,
                            targetExcerpt: localize(post.content),
                          })
                        }
                        aria-label={`${t.vibe.report} (${author?.displayName || t.common.memberFallback})`}
                        className="min-h-[36px] min-w-[36px] rounded-lg inline-flex items-center justify-center text-slate-500 dark:text-slate-400 hover:text-[#C81E4B] dark:hover:text-[#FF7A96] hover:bg-[#FF6688]/10 transition-colors cursor-pointer"
                      >
                        <Flag className="w-4 h-4" aria-hidden="true" />
                      </motion.button>
                      <motion.button
                        type="button"
                        whileTap={{ scale: 0.9 }}
                        transition={SPRING_SNAPPY}
                        onClick={() => blockUser(post.authorId)}
                        aria-label={`${t.vibe.blockUser} ${author?.displayName || t.common.memberFallback}`}
                        className="min-h-[36px] min-w-[36px] rounded-lg inline-flex items-center justify-center text-slate-500 dark:text-slate-400 hover:text-[#C81E4B] dark:hover:text-[#FF7A96] hover:bg-[#FF6688]/10 transition-colors cursor-pointer"
                      >
                        <Ban className="w-4 h-4" aria-hidden="true" />
                      </motion.button>
                    </div>
                  )}
                </div>

                {/* Body */}
                <p className="text-sm md:text-[15px] leading-relaxed text-[#17152B] dark:text-slate-100">
                  {localize(post.content)}
                </p>

                {/* Optional Media */}
                {post.imageUrl && (
                  <div className="overflow-hidden rounded-xl border border-black/8 dark:border-white/10">
                    <SafeImage
                      src={post.imageUrl}
                      alt={localize(post.content)}
                      className="w-full max-h-80 object-cover transition-transform duration-500 ease-out group-hover:scale-[1.02]"
                      fallbackLabel={community ? localize(community.name) : t.brand.name}
                    />
                  </div>
                )}

                {/* Reactions & Comments Bar */}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-black/6 dark:border-white/8">
                  <div className="flex items-center gap-2">
                    {(
                      [
                        { kind: 'spark', icon: Sparkles, label: t.vibe.reactions.spark },
                        { kind: 'clap', icon: HeartHandshake, label: t.vibe.reactions.clap },
                        { kind: 'fire', icon: Flame, label: t.vibe.reactions.fire },
                      ] as const
                    ).map((item) => {
                      const Icon = item.icon;
                      const active = userReactions[post.id] === item.kind;
                      return (
                        <motion.button
                          key={item.kind}
                          type="button"
                          aria-pressed={active}
                          aria-label={`${item.label} (${post.reactions[item.kind]})`}
                          whileTap={{ scale: 0.9 }}
                          transition={SPRING_SNAPPY}
                          onClick={() => reactToTarget('post', post.id, item.kind)}
                          className={`min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer tabular-nums ${
                            active
                              ? 'bg-[#7657F6]/15 text-[#6241E8] dark:bg-[#20C9B5]/20 dark:text-[#20C9B5]'
                              : 'bg-[#F6F6FB] dark:bg-[#17152B] text-slate-600 dark:text-slate-300 hover:text-[#17152B] dark:hover:text-white'
                          }`}
                        >
                          <motion.span
                            animate={{ scale: active ? 1.15 : 1 }}
                            transition={SPRING_ORGANIC}
                            className="inline-flex"
                          >
                            <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                          </motion.span>
                          <span>{post.reactions[item.kind]}</span>
                        </motion.button>
                      );
                    })}
                  </div>

                  <motion.button
                    type="button"
                    aria-expanded={isCommentsOpen}
                    whileTap={{ scale: 0.96 }}
                    transition={SPRING_SNAPPY}
                    onClick={() =>
                      setOpenCommentsFor((prev) => ({
                        ...prev,
                        [post.id]: !prev[post.id],
                      }))
                    }
                    className="min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-[#F6F6FB] dark:hover:bg-[#17152B] inline-flex items-center gap-1.5 cursor-pointer tabular-nums transition-colors"
                  >
                    <MessageCircle className="w-4 h-4" aria-hidden="true" />
                    <span>
                      {postComments.length}{' '}
                      {postComments.length === 1 ? t.vibe.commentSingular : t.vibe.comments}
                    </span>
                  </motion.button>
                </div>

                {/* Expandable Comments */}
                <AnimatePresence>
                  {isCommentsOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: -6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      transition={SPRING_ORGANIC}
                      className="pt-3 border-t border-black/6 dark:border-white/8 space-y-3"
                    >
                      {postComments.map((comment) => {
                        const commentAuthor = profileMap.get(comment.authorId);
                        return (
                          <div key={comment.id} className="flex items-start gap-2.5 text-xs">
                            <SafeImage
                              src={commentAuthor?.avatarUrl}
                              alt={commentAuthor?.displayName || t.common.memberFallback}
                              className="w-7 h-7 rounded-full object-cover shrink-0 mt-0.5"
                            />
                            <div className="flex-1 rounded-xl bg-[#F6F6FB] dark:bg-[#17152B] px-3 py-2">
                              <div className="flex items-center justify-between gap-2 mb-0.5">
                                <span className="font-semibold">
                                  {commentAuthor?.displayName || t.common.memberFallback}
                                </span>
                                <span className="text-[11px] text-slate-500 dark:text-slate-400">
                                  {formatRelativeTime(comment.createdAt, locale)}
                                </span>
                              </div>
                              <p className="text-slate-700 dark:text-slate-200 leading-relaxed">
                                {comment.body}
                              </p>
                            </div>
                          </div>
                        );
                      })}

                      <div className="space-y-1.5">
                        <div className="flex items-center gap-2">
                          <label htmlFor={`comment-${post.id}`} className="sr-only">
                            {t.vibe.commentPlaceholder}
                          </label>
                          <input
                            id={`comment-${post.id}`}
                            type="text"
                            value={commentDrafts[post.id] || ''}
                            onChange={(e) => {
                              setCommentDrafts((prev) => ({ ...prev, [post.id]: e.target.value }));
                              if (commentErrors[post.id]) {
                                setCommentErrors((prev) => ({ ...prev, [post.id]: null }));
                              }
                            }}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                handleCommentSubmit(post.id);
                              }
                            }}
                            placeholder={t.vibe.commentPlaceholder}
                            className="flex-1 min-h-[40px] px-3 rounded-xl border border-black/10 dark:border-white/10 bg-[#F6F6FB] dark:bg-[#17152B] text-xs"
                          />
                          <motion.button
                            type="button"
                            whileTap={{ scale: 0.95 }}
                            transition={SPRING_SNAPPY}
                            onClick={() => handleCommentSubmit(post.id)}
                            aria-label={t.vibe.postComment}
                            className="min-h-[40px] px-3 rounded-xl bg-[#7657F6] hover:bg-[#6545EB] text-white text-xs font-medium inline-flex items-center gap-1 cursor-pointer transition-colors"
                          >
                            <Send className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>{t.vibe.postComment}</span>
                          </motion.button>
                        </div>
                        {commentErrors[post.id] && (
                          <p role="alert" className="text-xs font-medium text-[#C81E4B] dark:text-[#FF7A96]">
                            {commentErrors[post.id]}
                          </p>
                        )}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.article>
            );
          })}
        </motion.div>
      )}
    </motion.div>
  );
}
