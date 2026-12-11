import { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  Ban,
  Flame,
  Flag,
  Pause,
  Play,
  Radio,
  Send,
  Sparkles,
  Users,
  Volume2,
  VolumeX,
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
  SPRING_SNAPPY,
  STAGGER_CONTAINER,
  STAGGER_ITEM,
} from '../ui/MotionPrimitives';

const COMMUNITY_COVERS: Record<string, string> = {
  comm_synth: '/src/assets/images/vibe_post_studio_music_1796588027795.jpg',
  comm_visuals: '/src/assets/images/vibe_community_art_lab_1796588027921.jpg',
};

const QUICK_TAGS = ['#modularsynth', '#livestudio', '#vibecheck', '#jamming'];

const WAVEFORM_BARS = [
  28, 46, 36, 72, 54, 88, 62, 42, 78, 94, 58, 40, 84, 68,
  50, 90, 74, 48, 66, 96, 60, 44, 76, 52, 64, 38, 54, 32,
];

function OpenBuildersCoverSvg() {
  return (
    <svg
      viewBox="0 0 320 140"
      className="w-full h-full object-cover"
      aria-hidden="true"
      preserveAspectRatio="xMidYMid slice"
    >
      <defs>
        <linearGradient id="ob-bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#141838" />
          <stop offset="55%" stopColor="#261B4D" />
          <stop offset="100%" stopColor="#0E3B46" />
        </linearGradient>
        <linearGradient id="ob-cube" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#20C9B5" />
          <stop offset="100%" stopColor="#7657F6" />
        </linearGradient>
      </defs>
      <rect width="320" height="140" fill="url(#ob-bg)" />
      <g stroke="rgba(255,255,255,0.08)" strokeWidth="1">
        <path d="M0 35H320 M0 70H320 M0 105H320" />
        <path d="M64 0V140 M128 0V140 M192 0V140 M256 0V140" />
      </g>
      <polygon points="180,22 228,46 180,70 132,46" fill="url(#ob-cube)" opacity="0.85" />
      <polygon points="132,46 180,70 180,116 132,92" fill="#7657F6" opacity="0.7" />
      <polygon points="228,46 180,70 180,116 228,92" fill="#20C9B5" opacity="0.55" />
      <circle cx="255" cy="38" r="14" fill="#FF3E8A" opacity="0.45" />
      <circle cx="88" cy="84" r="22" fill="#20C9B5" opacity="0.22" />
    </svg>
  );
}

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

  // Studio session preview + live chat state
  const [isPlayingPreview, setIsPlayingPreview] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [liveChatDraft, setLiveChatDraft] = useState('');
  const [liveChatError, setLiveChatError] = useState<string | null>(null);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const audioTimerRef = useRef<number | null>(null);
  const chatScrollRef = useRef<HTMLDivElement | null>(null);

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

  const featuredPost = useMemo(() => {
    if (visiblePosts.length > 0) {
      return visiblePosts[0];
    }
    return posts.find((p) => isContentVisibleToUser(p, currentUser)) || posts[0];
  }, [visiblePosts, posts, currentUser]);

  const featuredAuthor = featuredPost ? profileMap.get(featuredPost.authorId) : undefined;
  const featuredCommunity = featuredPost ? communityMap.get(featuredPost.communityId) : undefined;
  const featuredCover =
    featuredPost?.imageUrl ||
    (featuredCommunity ? COMMUNITY_COVERS[featuredCommunity.id] : undefined) ||
    '/src/assets/images/vibe_post_studio_music_1796588027795.jpg';

  const featuredChatComments = useMemo(() => {
    if (!featuredPost) return [];
    return comments.filter(
      (c) =>
        c.targetType === 'post' &&
        c.targetId === featuredPost.id &&
        isContentVisibleToUser(c, currentUser)
    );
  }, [comments, featuredPost, currentUser]);

  useEffect(() => {
    if (selectedCommunityId !== 'all' && communityMap.has(selectedCommunityId)) {
      setComposerCommunity(selectedCommunityId);
    }
  }, [selectedCommunityId, communityMap]);

  useEffect(() => {
    const el = chatScrollRef.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }, [featuredChatComments.length]);

  // Subtle Web Audio API lo-fi synth preview pulse
  useEffect(() => {
    const stopAudioLoop = () => {
      if (audioTimerRef.current !== null) {
        window.clearInterval(audioTimerRef.current);
        audioTimerRef.current = null;
      }
      if (audioCtxRef.current && audioCtxRef.current.state === 'running') {
        audioCtxRef.current.suspend().catch(() => undefined);
      }
    };

    if (!isPlayingPreview || isMuted) {
      stopAudioLoop();
      return stopAudioLoop;
    }

    try {
      const AudioCtor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtor) return;

      if (!audioCtxRef.current) {
        audioCtxRef.current = new AudioCtor();
      }
      const ctx = audioCtxRef.current;
      if (ctx.state === 'suspended') {
        ctx.resume().catch(() => undefined);
      }

      const notes = [220, 261.63, 329.63, 392];
      let step = 0;

      const triggerPulse = () => {
        if (!audioCtxRef.current || audioCtxRef.current.state !== 'running') return;
        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(notes[step % notes.length], now);
        step += 1;
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.exponentialRampToValueAtTime(0.035, now + 0.04);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.38);
      };

      triggerPulse();
      audioTimerRef.current = window.setInterval(triggerPulse, 650);
    } catch {
      // Ignore Web Audio restriction errors in headless/restricted contexts
    }

    return stopAudioLoop;
  }, [isPlayingPreview, isMuted]);

  useEffect(() => {
    return () => {
      if (audioTimerRef.current !== null) {
        window.clearInterval(audioTimerRef.current);
      }
      if (audioCtxRef.current) {
        audioCtxRef.current.close().catch(() => undefined);
      }
    };
  }, []);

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

  const handleAppendTag = (tag: string) => {
    setComposerBody((prev) => {
      if (prev.includes(tag)) return prev;
      const trimmed = prev.trimEnd();
      return trimmed ? `${trimmed} ${tag}` : `${tag} `;
    });
    if (composerError) setComposerError(null);
  };

  const handleLiveChatSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!featuredPost) return;
    const draft = liveChatDraft.trim();
    if (!draft) return;
    if (!sanitizeUserText(draft).safe) {
      setLiveChatError(t.validation.unsafeContactInfo);
      return;
    }
    const result = addComment(featuredPost.id, 'post', draft);
    if (result && !result.ok && result.errorKey) {
      setLiveChatError(t.validation[result.errorKey]);
      return;
    }
    setLiveChatError(null);
    setLiveChatDraft('');
  };

  return (
    <motion.div
      variants={STAGGER_CONTAINER}
      initial="hidden"
      animate="visible"
      className="space-y-5"
    >
      {/* 1. Trending Communities Banner Row */}
      <motion.section variants={STAGGER_ITEM} className="space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <h1 className="font-display text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300 inline-flex items-center gap-1.5">
            <Flame className="w-4 h-4 text-[#FF8C42]" aria-hidden="true" />
            <span>{t.vibe.trendingCommunities}</span>
          </h1>
          {selectedCommunityId !== 'all' && (
            <button
              type="button"
              onClick={() => setSelectedCommunityId('all')}
              className="text-xs font-medium text-[#6241E8] dark:text-[#20C9B5] hover:underline cursor-pointer"
            >
              {t.vibe.resetFilters}
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {communities.map((community) => {
            const isJoined = currentUser.joinedCommunityIds.includes(community.id);
            const isSelected = selectedCommunityId === community.id;
            const cover = COMMUNITY_COVERS[community.id];

            return (
              <div
                key={community.id}
                className={`relative overflow-hidden rounded-2xl h-[118px] group transition-all ${
                  isSelected
                    ? 'ring-2 ring-[#FF3E8A] shadow-[0_10px_28px_-10px_rgba(255,62,138,0.55)]'
                    : 'border border-black/10 dark:border-white/12 hover:border-[#7657F6]/60'
                }`}
              >
                <div className="absolute inset-0">
                  {cover ? (
                    <SafeImage
                      src={cover}
                      alt={localize(community.name)}
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  ) : (
                    <OpenBuildersCoverSvg />
                  )}
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-t from-[#0D0C1D]/95 via-[#0D0C1D]/60 to-[#14122B]/30"
                  />
                </div>

                <div className="relative z-10 h-full p-3.5 flex flex-col justify-between">
                  <div className="flex items-start justify-end">
                    <button
                      type="button"
                      onClick={() => toggleCommunityMembership(community.id)}
                      className={`min-h-[28px] px-2.5 rounded-lg text-[11px] font-semibold whitespace-nowrap transition-colors cursor-pointer backdrop-blur-md ${
                        isJoined
                          ? 'bg-[#20C9B5]/25 text-[#66F2DF] border border-[#20C9B5]/40'
                          : 'bg-black/45 text-white border border-white/20 hover:bg-[#7657F6]/70'
                      }`}
                    >
                      {isJoined ? t.vibe.joined : t.vibe.join}
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => setSelectedCommunityId(isSelected ? 'all' : community.id)}
                    className="text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-[#FF3E8A] rounded-lg"
                  >
                    <p className="font-display font-bold text-sm text-white uppercase tracking-wide truncate">
                      {localize(community.name)}
                    </p>
                    <p className="text-[11px] text-slate-300 tabular-nums inline-flex items-center gap-1 mt-0.5">
                      <Users className="w-3 h-3 text-[#20C9B5]" aria-hidden="true" />
                      <span>
                        {community.memberCount} {t.vibe.members}
                      </span>
                    </p>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </motion.section>

      {/* 2. Featured Studio Session + Live Chat Split */}
      {featuredPost && (
        <motion.section
          variants={STAGGER_ITEM}
          className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_280px] gap-4 items-stretch"
        >
          {/* Left Column: Studio Media + Audio Waveform + Inline Composer */}
          <div className="space-y-4 min-w-0">
            <article className="vibe-card rounded-2xl overflow-hidden">
              {/* Studio Session Header */}
              <div className="px-4 py-3 flex items-center justify-between gap-3 border-b border-black/6 dark:border-white/8">
                <div className="flex items-center gap-2.5 min-w-0">
                  <SafeImage
                    src={featuredAuthor?.avatarUrl}
                    alt={featuredAuthor?.displayName || t.common.memberFallback}
                    className="w-9 h-9 rounded-full object-cover shrink-0 ring-2 ring-[#FF3E8A]/45"
                  />
                  <div className="min-w-0">
                    <p className="font-display text-xs font-bold uppercase tracking-wide text-[#17152B] dark:text-white truncate">
                      {t.vibe.featuredSessionLabel}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                      {featuredAuthor?.displayName || t.common.memberFallback} · @
                      {featuredAuthor?.username || 'creator'}
                      {featuredCommunity ? ` · ${localize(featuredCommunity.name)}` : ''}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => reactToTarget('post', featuredPost.id, 'spark')}
                    aria-pressed={userReactions[featuredPost.id] === 'spark'}
                    aria-label={`${t.vibe.reactions.spark} (${featuredPost.reactions.spark})`}
                    className={`min-h-[34px] px-2.5 rounded-xl text-xs font-medium inline-flex items-center gap-1.5 tabular-nums transition-colors cursor-pointer shrink-0 ${
                      userReactions[featuredPost.id] === 'spark'
                        ? 'bg-[#FF3E8A]/20 text-[#FF3E8A] border border-[#FF3E8A]/40'
                        : 'bg-[#F6F6FB] dark:bg-[#1E1B38] text-slate-600 dark:text-slate-300 border border-black/8 dark:border-white/10 hover:border-[#FF3E8A]/40'
                    }`}
                  >
                    <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{featuredPost.reactions.spark}</span>
                  </button>

                  {featuredPost.authorId !== currentUser.id && (
                    <>
                      <button
                        type="button"
                        onClick={() =>
                          setReportTarget({
                            targetId: featuredPost.id,
                            targetType: 'post',
                            targetAuthorId: featuredPost.authorId,
                            targetExcerpt: localize(featuredPost.content),
                          })
                        }
                        aria-label={`${t.vibe.report} (${featuredAuthor?.displayName || t.common.memberFallback})`}
                        className="min-h-[34px] min-w-[34px] rounded-xl inline-flex items-center justify-center text-slate-500 dark:text-slate-400 hover:text-[#C81E4B] dark:hover:text-[#FF7A96] hover:bg-[#FF6688]/10 transition-colors cursor-pointer"
                      >
                        <Flag className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => blockUser(featuredPost.authorId)}
                        aria-label={`${t.vibe.blockUser} ${featuredAuthor?.displayName || t.common.memberFallback}`}
                        className="min-h-[34px] min-w-[34px] rounded-xl inline-flex items-center justify-center text-slate-500 dark:text-slate-400 hover:text-[#C81E4B] dark:hover:text-[#FF7A96] hover:bg-[#FF6688]/10 transition-colors cursor-pointer"
                      >
                        <Ban className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </>
                  )}
                </div>
              </div>

              {/* Main Studio Cover Image */}
              <div className="relative h-44 sm:h-52 overflow-hidden bg-[#0E0D1E]">
                <SafeImage
                  src={featuredCover}
                  alt={localize(featuredPost.content)}
                  className="w-full h-full object-cover"
                  fallbackLabel={featuredCommunity ? localize(featuredCommunity.name) : t.brand.name}
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-[#0D0C1D]/95 via-[#0D0C1D]/25 to-transparent"
                />
                <div className="absolute inset-x-0 bottom-0 p-4 flex items-end justify-between gap-3">
                  <p className="text-xs sm:text-sm font-medium text-white line-clamp-2 leading-snug">
                    {localize(featuredPost.content)}
                  </p>
                  <button
                    type="button"
                    onClick={() => setIsMuted((prev) => !prev)}
                    aria-label={isMuted ? t.vibe.unmuteAudio : t.vibe.muteAudio}
                    className="w-9 h-9 rounded-xl bg-black/55 hover:bg-black/75 border border-white/15 text-white inline-flex items-center justify-center shrink-0 cursor-pointer backdrop-blur-md transition-colors"
                  >
                    {isMuted ? (
                      <VolumeX className="w-4 h-4 text-[#FF8C42]" aria-hidden="true" />
                    ) : (
                      <Volume2 className="w-4 h-4 text-[#20C9B5]" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>

              {/* Interactive Audio Waveform Preview Strip */}
              <div className="px-4 py-3 border-t border-black/6 dark:border-white/8 flex items-center gap-3 bg-white/40 dark:bg-[#121024]/90">
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.92 }}
                  transition={SPRING_SNAPPY}
                  onClick={() => setIsPlayingPreview((prev) => !prev)}
                  aria-label={isPlayingPreview ? t.vibe.pausePreview : t.vibe.playPreview}
                  aria-pressed={isPlayingPreview}
                  className="w-10 h-10 rounded-full text-white inline-flex items-center justify-center shrink-0 shadow-[0_6px_16px_-4px_rgba(217,30,107,0.6)] cursor-pointer"
                  style={{ background: 'linear-gradient(135deg, #7657F6 0%, #FF3E8A 100%)' }}
                >
                  {isPlayingPreview ? (
                    <Pause className="w-4 h-4" aria-hidden="true" />
                  ) : (
                    <Play className="w-4 h-4 translate-x-0.5" aria-hidden="true" />
                  )}
                </motion.button>

                <div
                  aria-hidden="true"
                  className="flex-1 h-9 flex items-center justify-between gap-[3px] min-w-0"
                >
                  {WAVEFORM_BARS.map((heightPct, idx) => {
                    const activeHeight =
                      isPlayingPreview && !isMuted
                        ? Math.max(22, ((heightPct + idx * 17) % 72) + 24)
                        : heightPct;
                    const color =
                      idx < 10 ? '#20C9B5' : idx < 20 ? '#7657F6' : '#FF3E8A';
                    return (
                      <span
                        key={idx}
                        className="flex-1 rounded-full transition-all duration-300"
                        style={{
                          height: `${activeHeight}%`,
                          backgroundColor: color,
                          opacity: isPlayingPreview && !isMuted ? 0.95 : 0.7,
                        }}
                      />
                    );
                  })}
                </div>

                <div className="text-right shrink-0 pl-2 border-l border-black/8 dark:border-white/10">
                  <p className="font-mono text-xs font-bold tabular-nums text-[#17152B] dark:text-white leading-none">
                    92
                  </p>
                  <p className="text-[10px] font-mono text-slate-500 dark:text-slate-400">BPM</p>
                </div>
              </div>
            </article>

            {/* Studio Inline Composer */}
            <form
              onSubmit={handlePublish}
              className="vibe-card rounded-2xl p-4 space-y-3 focus-within:border-[#7657F6]/45 dark:focus-within:border-[#20C9B5]/45 transition-colors"
            >
              <div className="flex items-start gap-3">
                <SafeImage
                  src={currentUser.avatarUrl}
                  alt={currentUser.displayName}
                  className="w-9 h-9 rounded-full object-cover shrink-0 ring-2 ring-[#7657F6]/30"
                />
                <div className="flex-1">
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
                    className="w-full p-2.5 rounded-xl border border-black/10 dark:border-white/10 bg-[#F6F6FB] dark:bg-[#121024] text-sm focus:outline-2 focus:outline-[#7657F6]"
                  />
                </div>
              </div>

              {/* Quick Tags + Community Selector + Gradient Submit */}
              <div className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                  <label htmlFor="vibe-composer-community" className="sr-only">
                    {t.vibe.selectCommunity}
                  </label>
                  <select
                    id="vibe-composer-community"
                    value={composerCommunity}
                    onChange={(e) => setComposerCommunity(e.target.value)}
                    className="min-h-[32px] max-w-[148px] px-2 rounded-lg border border-black/10 dark:border-white/10 bg-[#F6F6FB] dark:bg-[#121024] text-[11px] font-medium truncate"
                  >
                    {communities.map((c) => (
                      <option key={c.id} value={c.id}>
                        {localize(c.name)}
                      </option>
                    ))}
                  </select>

                  {QUICK_TAGS.map((tag) => (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => handleAppendTag(tag)}
                      className="min-h-[28px] px-1.5 rounded-lg bg-[#F6F6FB] dark:bg-[#1D1A36] border border-black/8 dark:border-white/10 text-[10.5px] font-mono text-slate-600 dark:text-slate-300 hover:border-[#20C9B5]/50 hover:text-[#17152B] dark:hover:text-white transition-colors cursor-pointer whitespace-nowrap"
                    >
                      {tag}
                    </button>
                  ))}
                </div>

                <motion.button
                  type="submit"
                  whileHover={{ y: -1 }}
                  whileTap={{ scale: 0.96 }}
                  transition={SPRING_SNAPPY}
                  className="min-h-[34px] px-4 py-1.5 rounded-xl text-white text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer shadow-[0_6px_18px_-6px_rgba(217,30,107,0.55)]"
                  style={{ background: 'linear-gradient(135deg, #D91E6B 0%, #7657F6 100%)' }}
                >
                  {t.vibe.publish}
                </motion.button>
              </div>

              {composerError && (
                <p role="alert" className="text-xs font-medium text-[#C81E4B] dark:text-[#FF7A96]">
                  {composerError}
                </p>
              )}
            </form>
          </div>

          {/* Right Column: Live Chat Panel for Featured Session */}
          <section
            aria-label={t.vibe.liveChatTitle}
            className="vibe-card rounded-2xl flex flex-col overflow-hidden min-h-[320px] lg:h-full"
          >
            <div className="px-4 py-3 border-b border-black/6 dark:border-white/8 flex items-center justify-between gap-2">
              <h2 className="font-display text-xs font-bold tracking-wider text-[#17152B] dark:text-white inline-flex items-center gap-1.5 truncate">
                <Radio className="w-3.5 h-3.5 text-[#FF3E8A] shrink-0" aria-hidden="true" />
                <span className="truncate">
                  {t.vibe.liveChatTitle} · #{featuredCommunity?.slug || 'vibe'}
                </span>
              </h2>
              <span className="font-mono text-[11px] tabular-nums text-slate-500 dark:text-slate-400 shrink-0">
                {featuredChatComments.length}
              </span>
            </div>

            <div
              ref={chatScrollRef}
              className="flex-1 overflow-y-auto p-3.5 space-y-3"
            >
              {featuredChatComments.length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-slate-400 py-8 text-center">
                  {t.vibe.chatEmpty}
                </p>
              ) : (
                featuredChatComments.map((comment) => {
                  const commentAuthor = profileMap.get(comment.authorId);
                  return (
                    <div key={comment.id} className="flex items-start gap-2.5 text-xs">
                      <SafeImage
                        src={commentAuthor?.avatarUrl}
                        alt={commentAuthor?.displayName || t.common.memberFallback}
                        className="w-7 h-7 rounded-full object-cover shrink-0 mt-0.5 ring-1 ring-white/15"
                      />
                      <div className="min-w-0 flex-1 space-y-0.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-[#17152B] dark:text-white truncate">
                            {commentAuthor?.displayName || t.common.memberFallback}
                          </span>
                          <span className="text-[10px] text-slate-400 tabular-nums shrink-0">
                            {formatRelativeTime(comment.createdAt, locale)}
                          </span>
                        </div>
                        <p className="rounded-xl bg-[#F6F6FB] dark:bg-[#1D1A36] border border-black/5 dark:border-white/8 px-2.5 py-1.5 text-slate-700 dark:text-slate-200 leading-relaxed break-words">
                          {comment.body}
                        </p>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            <form
              onSubmit={handleLiveChatSubmit}
              className="p-3 border-t border-black/6 dark:border-white/8 space-y-1.5 bg-white/30 dark:bg-[#111022]/80"
            >
              <div className="flex items-center gap-2">
                <label htmlFor="vibe-live-chat-input" className="sr-only">
                  {t.vibe.chatPlaceholder}
                </label>
                <input
                  id="vibe-live-chat-input"
                  type="text"
                  value={liveChatDraft}
                  onChange={(e) => {
                    setLiveChatDraft(e.target.value);
                    if (liveChatError) setLiveChatError(null);
                  }}
                  placeholder={t.vibe.chatPlaceholder}
                  className="flex-1 min-w-0 min-h-[38px] px-3 rounded-xl border border-black/10 dark:border-white/10 bg-[#F6F6FB] dark:bg-[#17152D] text-xs focus:outline-2 focus:outline-[#20C9B5]"
                />
                <button
                  type="submit"
                  aria-label={t.vibe.postComment}
                  className="min-h-[38px] min-w-[38px] rounded-xl bg-[#7657F6] hover:bg-[#6241E8] text-white inline-flex items-center justify-center shrink-0 cursor-pointer transition-colors"
                >
                  <Send className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
              {liveChatError && (
                <p role="alert" className="text-[11px] font-medium text-[#C81E4B] dark:text-[#FF7A96]">
                  {liveChatError}
                </p>
              )}
            </form>
          </section>
        </motion.section>
      )}
    </motion.div>
  );
}
