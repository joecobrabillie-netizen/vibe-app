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
import { VibeurBadge } from '../ui/VibeurBadge';
import {
  SPRING_ORGANIC,
  SPRING_SNAPPY,
  STAGGER_CONTAINER,
  STAGGER_ITEM,
} from '../ui/MotionPrimitives';

const COMMUNITY_CARD_STYLES: Record<string, { bg: string; thumb?: string }> = {
  comm_synth: {
    bg: 'bg-[#DCD0FF] dark:bg-[#242046]',
    thumb: '/src/assets/images/vibe_post_studio_music_1796588027795.jpg',
  },
  comm_visuals: {
    bg: 'bg-[#FFF0A6] dark:bg-[#2F2918]',
    thumb: '/src/assets/images/vibe_community_art_lab_1796588027921.jpg',
  },
  comm_code: {
    bg: 'bg-[#EEF8F2] dark:bg-[#192824]',
  },
};

export function VibeFeedView() {
  const {
    currentUser,
    state: { profiles, communities, posts, comments },
    userReactions,
    selectedCommunityId,
    setSelectedCommunityId,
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

  const spotlightCommunity = useMemo(
    () => communities.find((c) => c.id === 'comm_visuals') || communities[0],
    [communities]
  );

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
      {/* 1. Hero Header + Spotlight Banner Card */}
      <motion.div
        variants={STAGGER_ITEM}
        className="flex flex-col sm:flex-row sm:items-center justify-between gap-4"
      >
        <div className="space-y-1">
          <h1 className="font-display text-3xl md:text-4xl font-extrabold tracking-tight text-[#14141F] dark:text-white">
            {t.vibe.title}
          </h1>
          <p className="text-sm text-slate-700 dark:text-slate-300 max-w-xl">
            {t.vibe.subtitle}
          </p>
        </div>

        {spotlightCommunity && (
          <button
            type="button"
            onClick={() =>
              setSelectedCommunityId(
                selectedCommunityId === spotlightCommunity.id ? 'all' : spotlightCommunity.id
              )
            }
            className="vibe-btn-brutal min-h-[44px] rounded-2xl bg-[#FFF0A6] dark:bg-[#2F2918] px-3 py-2 flex items-center gap-3 text-left shrink-0 cursor-pointer touch-manipulation active:scale-95 transition-transform duration-100"
          >
            <SafeImage
              src="/src/assets/images/vibe_post_studio_music_1796588027795.jpg"
              alt={localize(spotlightCommunity.name)}
              className="w-11 h-11 rounded-xl object-cover border-2 border-[#14141F] shrink-0"
            />
            <div className="min-w-0">
              <p className="font-display text-sm font-extrabold leading-tight text-[#14141F] dark:text-white">
                {localize(spotlightCommunity.name)}
              </p>
              <p className="text-[11px] text-[#14141F]/75 dark:text-slate-300 truncate max-w-[160px]">
                {localize(spotlightCommunity.description)}
              </p>
            </div>
            <SafeImage
              src="/src/assets/images/vibe_community_art_lab_1796588027921.jpg"
              alt={localize(spotlightCommunity.name)}
              className="w-11 h-11 rounded-xl object-cover border-2 border-[#14141F] shrink-0 hidden sm:block"
            />
          </button>
        )}
      </motion.div>

      {/* 2. Lavender Inline Composer Card */}
      <motion.form
        variants={STAGGER_ITEM}
        onSubmit={handlePublish}
        className="rounded-2xl border-2 border-[#14141F] dark:border-white/20 bg-[#DCD0FF] dark:bg-[#221E42] shadow-[2px_2px_0_#14141F] md:shadow-[4px_4px_0_#14141F] dark:shadow-[2px_2px_0_rgba(0,0,0,0.5)] md:dark:shadow-[4px_4px_0_rgba(0,0,0,0.6)] p-4 space-y-3"
      >
        <div className="flex items-center gap-3">
          <SafeImage
            src={currentUser.avatarUrl}
            alt={currentUser.displayName}
            className="w-10 h-10 rounded-full object-cover shrink-0 border-2 border-[#14141F] dark:border-white/30"
          />
          <div className="flex-1">
            <label htmlFor="vibe-inline-composer" className="sr-only">
              {t.vibe.composerPlaceholder}
            </label>
            <input
              id="vibe-inline-composer"
              type="text"
              value={composerBody}
              onChange={(e) => {
                setComposerBody(e.target.value);
                if (composerError) setComposerError(null);
              }}
              placeholder={t.vibe.composerPlaceholder}
              className="w-full min-h-[46px] px-4 rounded-xl border-2 border-[#14141F] dark:border-white/20 bg-white dark:bg-[#141226] text-base sm:text-sm text-[#14141F] dark:text-white placeholder:text-slate-500 dark:placeholder:text-slate-400 focus:outline-2 focus:outline-[#6E44FF]"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <label htmlFor="vibe-composer-community" className="sr-only">
              {t.vibe.selectCommunity}
            </label>
            <select
              id="vibe-composer-community"
              value={composerCommunity}
              onChange={(e) => setComposerCommunity(e.target.value)}
              className="min-h-[44px] sm:min-h-[38px] px-3 rounded-xl border-2 border-[#14141F] dark:border-white/20 bg-white dark:bg-[#141226] text-base sm:text-xs font-bold text-[#14141F] dark:text-white touch-manipulation"
            >
              {communities.map((c) => (
                <option key={c.id} value={c.id}>
                  {localize(c.name)}
                </option>
              ))}
            </select>
            {composerError && (
              <span
                role="alert"
                className="text-xs font-semibold text-[#9E1437] dark:text-[#FF7A96]"
              >
                {composerError}
              </span>
            )}
          </div>

          <button
            type="submit"
            className="vibe-btn-brutal min-h-[44px] min-w-[44px] sm:min-h-[38px] px-4 py-1.5 rounded-xl bg-[#6E44FF] hover:bg-[#5D35EC] text-white text-xs font-bold whitespace-nowrap cursor-pointer touch-manipulation active:scale-95 transition-transform duration-100"
          >
            {t.vibe.publish}
          </button>
        </div>
      </motion.form>

      {/* 3. Communautés à découvrir (Pastel Neo-Brutalist Cards) */}
      <section className="space-y-3">
        <h2 className="font-display text-lg font-extrabold text-[#14141F] dark:text-white">
          {t.vibe.communitiesTitle}
        </h2>

        <motion.div variants={STAGGER_CONTAINER} className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-3.5">
          {communities.map((community) => {
            const isJoined = currentUser.joinedCommunityIds.includes(community.id);
            const cardStyle = COMMUNITY_CARD_STYLES[community.id] || {
              bg: 'bg-white dark:bg-[#1E1C36]',
            };
            const isSelected = selectedCommunityId === community.id;

            return (
              <motion.div
                key={community.id}
                variants={STAGGER_ITEM}
                className={`${cardStyle.bg} rounded-2xl border-2 border-[#14141F] dark:border-white/20 shadow-[2px_2px_0_#14141F] md:shadow-[4px_4px_0_#14141F] dark:shadow-[2px_2px_0_rgba(0,0,0,0.5)] md:dark:shadow-[4px_4px_0_rgba(0,0,0,0.6)] p-4 flex flex-col justify-between gap-3 transition-transform hover:-translate-y-0.5 ${
                  isSelected ? 'ring-2 ring-[#6E44FF] ring-offset-2 ring-offset-[#FAF7F2] dark:ring-offset-[#131222]' : ''
                }`}
              >
                <div className="flex items-start justify-between gap-2.5">
                  <div className="space-y-1 min-w-0">
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedCommunityId(isSelected ? 'all' : community.id)
                      }
                      className="min-h-[44px] inline-flex items-center font-display font-extrabold text-sm text-left text-[#14141F] dark:text-white hover:underline cursor-pointer touch-manipulation active:scale-95 transition-transform duration-100"
                    >
                      {localize(community.name)}
                    </button>
                    <p className="text-xs text-[#14141F]/80 dark:text-slate-300 line-clamp-3 leading-relaxed">
                      {localize(community.description)}
                    </p>
                  </div>

                  {cardStyle.thumb && (
                    <SafeImage
                      src={cardStyle.thumb}
                      alt={localize(community.name)}
                      className="w-12 h-12 rounded-xl object-cover border-2 border-[#14141F] shrink-0"
                    />
                  )}
                </div>

                <div className="flex items-center justify-between gap-2 pt-2">
                  <span className="text-xs font-medium text-[#14141F]/80 dark:text-slate-300 tabular-nums inline-flex items-center gap-1">
                    <Users className="w-3.5 h-3.5" aria-hidden="true" />
                    {community.memberCount} {t.vibe.members}
                  </span>

                  <button
                    type="button"
                    onClick={() => toggleCommunityMembership(community.id)}
                    className={`vibe-btn-brutal min-h-[44px] min-w-[44px] px-3.5 rounded-xl text-xs font-bold whitespace-nowrap cursor-pointer inline-flex items-center justify-center touch-manipulation active:scale-95 transition-transform duration-100 ${
                      isJoined
                        ? 'bg-[#57E6B1] text-[#14141F]'
                        : 'bg-[#14141F] text-white dark:bg-white dark:text-[#14141F]'
                    }`}
                  >
                    {isJoined ? t.vibe.joined : t.vibe.join}
                  </button>
                </div>
              </motion.div>
            );
          })}
        </motion.div>
      </section>

      {/* 4. Community Filter Tabs */}
      <motion.div
        variants={STAGGER_ITEM}
        className="flex items-center gap-2 overflow-x-auto flex-nowrap scrollbar-none pb-1 -mx-1 px-1"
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
              className={`vibe-btn-brutal min-h-[44px] min-w-[44px] shrink-0 px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap cursor-pointer touch-manipulation active:scale-95 transition-transform duration-100 ${
                active
                  ? 'bg-[#6E44FF] text-white'
                  : 'bg-white dark:bg-[#1C1A32] text-[#14141F] dark:text-slate-200 hover:bg-[#FAF7F2] dark:hover:bg-[#252242]'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </motion.div>

      {/* 5. Posts Feed */}
      {visiblePosts.length === 0 ? (
        <motion.div
          variants={STAGGER_ITEM}
          className="vibe-card rounded-2xl p-8 text-center space-y-3"
        >
          <p className="font-display font-bold text-base">{t.vibe.emptyFeedTitle}</p>
          <p className="text-sm text-slate-600 dark:text-slate-400">{t.vibe.emptyFeedDesc}</p>
          <button
            type="button"
            onClick={() => setSelectedCommunityId('all')}
            className="vibe-btn-brutal min-h-[44px] min-w-[44px] px-4 py-2 rounded-xl bg-[#6E44FF] text-white text-xs font-bold cursor-pointer touch-manipulation active:scale-95 transition-transform duration-100"
          >
            {t.vibe.resetFilters}
          </button>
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
                      className="w-10 h-10 rounded-full object-cover shrink-0 border-2 border-[#14141F] dark:border-white/25"
                    />
                    <div className="min-w-0">
                      <p className="font-display font-bold text-sm flex items-center gap-1.5">
                        <span className="truncate">{author?.displayName || t.common.memberFallback}</span>
                        <VibeurBadge
                          xp={author?.xp}
                          size="sm"
                          ariaLabel={t.sidequest.vibeurBadgeAria}
                        />
                      </p>
                      <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-600 dark:text-slate-400">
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
                      <button
                        type="button"
                        onClick={() =>
                          setReportTarget({
                            targetId: post.id,
                            targetType: 'post',
                            targetAuthorId: post.authorId,
                            targetExcerpt: localize(post.content),
                          })
                        }
                        aria-label={`${t.vibe.report} (${author?.displayName || t.common.memberFallback})`}
                        className="min-h-[44px] min-w-[44px] rounded-lg inline-flex items-center justify-center text-slate-600 dark:text-slate-400 hover:text-[#C81E4B] dark:hover:text-[#FF7A96] hover:bg-[#FF6688]/10 transition-[color,background-color,border-color,transform] duration-100 cursor-pointer touch-manipulation active:scale-95"
                      >
                        <Flag className="w-4 h-4" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => blockUser(post.authorId)}
                        aria-label={`${t.vibe.blockUser} ${author?.displayName || t.common.memberFallback}`}
                        className="min-h-[44px] min-w-[44px] rounded-lg inline-flex items-center justify-center text-slate-600 dark:text-slate-400 hover:text-[#C81E4B] dark:hover:text-[#FF7A96] hover:bg-[#FF6688]/10 transition-[color,background-color,border-color,transform] duration-100 cursor-pointer touch-manipulation active:scale-95"
                      >
                        <Ban className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </div>
                  )}
                </div>

                {/* Body */}
                <p className="text-sm md:text-[15px] leading-relaxed text-[#14141F] dark:text-slate-100">
                  {localize(post.content)}
                </p>

                {/* Optional Media */}
                {post.imageUrl && (
                  <div className="relative overflow-hidden rounded-xl border-2 border-[#14141F] dark:border-white/20">
                    <SafeImage
                      src={post.imageUrl}
                      alt={localize(post.content)}
                      className="w-full max-h-80 object-cover transition-transform duration-500 ease-out group-hover:scale-[1.02]"
                      fallbackLabel={community ? localize(community.name) : t.brand.name}
                    />
                    {community && (
                      <span className="absolute top-3 left-3 px-2.5 py-1 rounded-lg bg-[#57E6B1] border-2 border-[#14141F] text-[#14141F] text-xs font-bold shadow-[2px_2px_0_#14141F]">
                        {post.id === 'post_1' ? 'Ambient / 92 BPM' : localize(community.name)}
                      </span>
                    )}
                  </div>
                )}

                {/* Reactions & Comments Bar */}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-black/10 dark:border-white/10">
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
                          whileTap={{ scale: 0.92 }}
                          transition={SPRING_SNAPPY}
                          onClick={() => reactToTarget('post', post.id, item.kind)}
                          className={`min-h-[44px] min-w-[44px] px-3 py-1.5 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-[color,background-color,border-color,transform] duration-100 cursor-pointer touch-manipulation active:scale-95 tabular-nums border-2 ${
                            active
                              ? 'bg-[#DCD0FF] border-[#14141F] text-[#14141F] shadow-[2px_2px_0_#14141F]'
                              : 'bg-[#FAF7F2] dark:bg-[#141226] border-[#14141F]/20 dark:border-white/15 text-slate-700 dark:text-slate-300 hover:border-[#14141F]'
                          }`}
                        >
                          <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{post.reactions[item.kind]}</span>
                        </motion.button>
                      );
                    })}
                  </div>

                  <button
                    type="button"
                    aria-expanded={isCommentsOpen}
                    onClick={() =>
                      setOpenCommentsFor((prev) => ({
                        ...prev,
                        [post.id]: !prev[post.id],
                      }))
                    }
                    className="min-h-[44px] min-w-[44px] px-3 py-1.5 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-[#FAF7F2] dark:hover:bg-[#141226] border border-[#14141F]/15 dark:border-white/15 inline-flex items-center justify-center gap-1.5 cursor-pointer tabular-nums transition-[color,background-color,border-color,transform] duration-100 touch-manipulation active:scale-95"
                  >
                    <MessageCircle className="w-4 h-4" aria-hidden="true" />
                    <span>
                      {postComments.length}{' '}
                      {postComments.length === 1 ? t.vibe.commentSingular : t.vibe.comments}
                    </span>
                  </button>
                </div>

                {/* Expandable Comments */}
                <AnimatePresence>
                  {isCommentsOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: -6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      transition={SPRING_ORGANIC}
                      className="pt-3 border-t border-black/10 dark:border-white/10 space-y-3"
                    >
                      {postComments.map((comment) => {
                        const commentAuthor = profileMap.get(comment.authorId);
                        return (
                          <div key={comment.id} className="flex items-start gap-2.5 text-xs">
                            <SafeImage
                              src={commentAuthor?.avatarUrl}
                              alt={commentAuthor?.displayName || t.common.memberFallback}
                              className="w-7 h-7 rounded-full object-cover shrink-0 mt-0.5 border border-[#14141F]"
                            />
                            <div className="flex-1 rounded-xl bg-[#FAF7F2] dark:bg-[#141226] border border-[#14141F]/15 dark:border-white/10 px-3 py-2">
                              <div className="flex items-center justify-between gap-2 mb-0.5">
                                <span className="font-bold inline-flex items-center gap-1">
                                  <span>{commentAuthor?.displayName || t.common.memberFallback}</span>
                                  <VibeurBadge
                                    xp={commentAuthor?.xp}
                                    size="sm"
                                    ariaLabel={t.sidequest.vibeurBadgeAria}
                                  />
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
                              setCommentDrafts((prev) => ({
                                ...prev,
                                [post.id]: e.target.value,
                              }));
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
                            className="flex-1 min-h-[44px] px-3 rounded-xl border-2 border-[#14141F] dark:border-white/20 bg-white dark:bg-[#141226] text-base sm:text-xs"
                          />
                          <button
                            type="button"
                            onClick={() => handleCommentSubmit(post.id)}
                            aria-label={t.vibe.postComment}
                            className="vibe-btn-brutal min-h-[44px] min-w-[44px] px-3.5 rounded-xl bg-[#6E44FF] hover:bg-[#5D35EC] text-white text-xs font-bold inline-flex items-center justify-center gap-1 cursor-pointer touch-manipulation active:scale-95 transition-transform duration-100"
                          >
                            <Send className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>{t.vibe.postComment}</span>
                          </button>
                        </div>
                        {commentErrors[post.id] && (
                          <p
                            role="alert"
                            className="text-xs font-semibold text-[#C81E4B] dark:text-[#FF7A96]"
                          >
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
