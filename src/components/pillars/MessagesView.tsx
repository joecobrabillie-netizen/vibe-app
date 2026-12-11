import { FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion } from 'motion/react';
import {
  ArrowLeft,
  Flag,
  Lock,
  MessageSquare,
  Mic,
  Paperclip,
  Search,
  Send,
  Shield,
  Smile,
  Trash2,
} from 'lucide-react';
import { useVibe } from '../../context/VibeContext';
import {
  canReceiveDirectMessage,
  formatRelativeTime,
  getAgeGroup,
  getRankFromXP,
  hasSharedCommunity,
  makeDmThreadId,
  MAX_DM_BODY_LENGTH,
} from '../../logic/vibeRules';
import { SPRING_SNAPPY, STAGGER_CONTAINER, STAGGER_ITEM } from '../ui/MotionPrimitives';
import { SafeImage } from '../ui/SafeImage';
import { VibeurBadge } from '../ui/VibeurBadge';

const QUICK_EMOJIS = ['😊', '✨', '🔥', '🎶', '💜', '🙌', '👏', '🎧'] as const;

export function MessagesView() {
  const {
    currentUser,
    state: { profiles, directMessages },
    locale,
    t,
    sendDirectMessage,
    markDmThreadRead,
    deleteDirectMessage,
    setReportTarget,
    setMobileChatOpen,
  } = useVibe();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPartnerId, setSelectedPartnerId] = useState<string | null>(null);
  const [mobileThreadOpen, setMobileThreadOpen] = useState(false);
  const [isMobileViewport, setIsMobileViewport] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.matchMedia('(max-width: 767px)').matches : false
  );
  const [draft, setDraft] = useState('');
  const [emojiMenuOpen, setEmojiMenuOpen] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const messagesContainerRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(max-width: 767px)');
    const handleChange = (e: MediaQueryListEvent) => setIsMobileViewport(e.matches);
    setIsMobileViewport(mq.matches);
    if (typeof mq.addEventListener === 'function') {
      mq.addEventListener('change', handleChange);
      return () => mq.removeEventListener('change', handleChange);
    }
    mq.addListener(handleChange);
    return () => mq.removeListener(handleChange);
  }, []);

  const otherProfiles = useMemo(
    () => profiles.filter((p) => p.id !== currentUser.id),
    [profiles, currentUser.id]
  );

  const threadSummaries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return otherProfiles
      .filter((partner) => {
        if (!q) return true;
        return (
          partner.displayName.toLowerCase().includes(q) ||
          partner.username.toLowerCase().includes(q) ||
          partner.city.toLowerCase().includes(q)
        );
      })
      .map((partner) => {
        const threadId = makeDmThreadId(currentUser.id, partner.id);
        const threadMessages = directMessages.filter((m) => m.threadId === threadId);
        const lastMessage =
          threadMessages.length > 0 ? threadMessages[threadMessages.length - 1] : null;
        const unreadCount = threadMessages.filter(
          (m) => m.status === 'active' && m.recipientId === currentUser.id && !m.read
        ).length;
        const allowed = canReceiveDirectMessage(
          currentUser,
          partner,
          hasSharedCommunity(currentUser, partner)
        );
        const isMinor = getAgeGroup(partner.birthDate).ageGroup === '15-17';
        return {
          partner,
          threadId,
          lastMessage,
          unreadCount,
          allowed,
          isMinor,
          isCertified: getRankFromXP(partner.xp).isCertified,
          lastTimestamp: lastMessage ? Date.parse(lastMessage.createdAt) : 0,
        };
      })
      .sort((a, b) => {
        if (b.lastTimestamp !== a.lastTimestamp) {
          return b.lastTimestamp - a.lastTimestamp;
        }
        return a.partner.displayName.localeCompare(b.partner.displayName);
      });
  }, [otherProfiles, searchQuery, currentUser, directMessages]);

  // Keep a sensible default partner selected on desktop when available
  useEffect(() => {
    if (otherProfiles.length === 0) {
      setSelectedPartnerId(null);
      return;
    }
    const stillExists =
      selectedPartnerId && otherProfiles.some((p) => p.id === selectedPartnerId);
    if (!stillExists) {
      const firstSummary = threadSummaries[0] ?? null;
      setSelectedPartnerId(firstSummary ? firstSummary.partner.id : otherProfiles[0].id);
    }
  }, [otherProfiles, selectedPartnerId, threadSummaries]);

  const activePartner = useMemo(
    () => otherProfiles.find((p) => p.id === selectedPartnerId) ?? null,
    [otherProfiles, selectedPartnerId]
  );

  const activeThreadId = useMemo(
    () => (activePartner ? makeDmThreadId(currentUser.id, activePartner.id) : null),
    [currentUser.id, activePartner]
  );

  const activeMessages = useMemo(() => {
    if (!activeThreadId) return [];
    return directMessages
      .filter((m) => m.threadId === activeThreadId)
      .sort((a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt));
  }, [directMessages, activeThreadId]);

  const canSendToActivePartner = useMemo(() => {
    if (!activePartner) return false;
    return canReceiveDirectMessage(
      currentUser,
      activePartner,
      hasSharedCommunity(currentUser, activePartner)
    );
  }, [currentUser, activePartner]);

  const activePartnerIsMinor = useMemo(() => {
    if (!activePartner) return false;
    return getAgeGroup(activePartner.birthDate).ageGroup === '15-17';
  }, [activePartner]);

  const activePartnerCertified = useMemo(() => {
    if (!activePartner) return false;
    return getRankFromXP(activePartner.xp).isCertified;
  }, [activePartner]);

  const restrictionReason = useMemo(() => {
    if (!activePartner || canSendToActivePartner) return null;
    if (currentUser.isSuspended || activePartner.isSuspended) {
      return t.messages.suspendedNotice;
    }
    if (
      currentUser.blockedUserIds.includes(activePartner.id) ||
      activePartner.blockedUserIds.includes(currentUser.id)
    ) {
      return t.messages.blockedNotice;
    }
    const { ageGroup } = getAgeGroup(activePartner.birthDate);
    if (ageGroup === '15-17') {
      return t.messages.minorShieldNotice;
    }
    return t.messages.mutualsOnlyNotice;
  }, [activePartner, canSendToActivePartner, currentUser, t.messages]);

  // Mark incoming messages read when viewing the thread
  useEffect(() => {
    if (!activePartner) return;
    const isDesktop =
      typeof window !== 'undefined' ? window.matchMedia('(min-width: 768px)').matches : true;
    if (!isDesktop && !mobileThreadOpen) return;

    const hasUnread = activeMessages.some(
      (m) => m.status === 'active' && m.senderId === activePartner.id && !m.read
    );
    if (hasUnread) {
      markDmThreadRead(activePartner.id);
    }
  }, [activePartner, activeMessages, markDmThreadRead, mobileThreadOpen]);

  const isMobileChatFullscreen = isMobileViewport && mobileThreadOpen && Boolean(activePartner);

  // Hide mobile bottom navigation dock while full-screen mobile chat is open
  useEffect(() => {
    setMobileChatOpen(isMobileChatFullscreen);
    return () => {
      setMobileChatOpen(false);
    };
  }, [isMobileChatFullscreen, setMobileChatOpen]);

  // Lock document/body scrolling while full-screen mobile chat is open
  useEffect(() => {
    if (!isMobileChatFullscreen || typeof document === 'undefined') return;
    const prevBodyOverflow = document.body.style.overflow;
    const prevHtmlOverflow = document.documentElement.style.overflow;
    const prevBodyOverscroll = document.body.style.overscrollBehavior;

    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';
    document.body.style.overscrollBehavior = 'none';

    return () => {
      document.body.style.overflow = prevBodyOverflow;
      document.documentElement.style.overflow = prevHtmlOverflow;
      document.body.style.overscrollBehavior = prevBodyOverscroll;
    };
  }, [isMobileChatFullscreen]);

  // Keep newest message visible without scrolling the outer document viewport
  useEffect(() => {
    const scrollToBottom = () => {
      const el = messagesContainerRef.current;
      if (el) {
        el.scrollTop = el.scrollHeight;
      }
    };
    scrollToBottom();
    const rafId = window.requestAnimationFrame(scrollToBottom);
    return () => window.cancelAnimationFrame(rafId);
  }, [activeMessages.length, activePartner?.id, mobileThreadOpen, isMobileChatFullscreen]);

  const handleSelectPartner = (partnerId: string) => {
    setSelectedPartnerId(partnerId);
    setMobileThreadOpen(true);
    setEmojiMenuOpen(false);
    setErrorMsg(null);
    markDmThreadRead(partnerId);
  };

  const appendToDraft = (token: string) => {
    setDraft((prev) => {
      const separator = prev.length > 0 && !prev.endsWith(' ') ? ' ' : '';
      const combined = `${prev}${separator}${token}`;
      return combined.slice(0, MAX_DM_BODY_LENGTH);
    });
    if (errorMsg) setErrorMsg(null);
    inputRef.current?.focus();
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!activePartner) return;
    const res = sendDirectMessage(activePartner.id, draft);
    if (!res.ok) {
      const key = res.errorKey ?? 'requiredText';
      setErrorMsg(t.validation[key]);
      return;
    }
    setDraft('');
    setEmojiMenuOpen(false);
    setErrorMsg(null);
  };

  const chatPanelContent = !activePartner ? (
    <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-sm text-slate-600 dark:text-slate-400">
      <MessageSquare className="w-8 h-8 mb-2 opacity-60" aria-hidden="true" />
      <p>{t.messages.selectConversation}</p>
    </div>
  ) : (
    <>
      {/* Zone 1: Fixed Contact Header */}
      <div
        className={`shrink-0 border-b-2 border-[#14141F] dark:border-white/15 bg-[#FAF6F0]/95 dark:bg-[#1C1A33]/95 backdrop-blur-sm flex items-center justify-between gap-2.5 md:gap-3 ${
          isMobileChatFullscreen
            ? 'px-3 pt-[calc(0.75rem+env(safe-area-inset-top))] pb-3'
            : 'sticky top-0 z-10 px-3 md:px-5 py-3 md:py-3.5'
        }`}
      >
        <button
          type="button"
          onClick={() => setMobileThreadOpen(false)}
          aria-label={t.messages.backToList}
          className="md:hidden min-h-[44px] min-w-[44px] rounded-xl border-2 border-[#14141F] dark:border-white/20 bg-white dark:bg-[#23203E] inline-flex items-center justify-center text-[#14141F] dark:text-slate-200 cursor-pointer shrink-0 touch-manipulation active:scale-95 transition-transform duration-100"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
        </button>

        <div className="flex-1 min-w-0 flex items-center gap-2.5 md:gap-3">
          <SafeImage
            src={activePartner.avatarUrl}
            alt={activePartner.displayName}
            className="w-9 h-9 md:w-10 md:h-10 rounded-full object-cover border-2 border-[#14141F] dark:border-white/25 shrink-0"
          />
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-1.5 md:gap-2 flex-wrap min-w-0">
              <h2 className="font-display text-sm sm:text-base font-extrabold text-[#14141F] dark:text-white truncate inline-flex items-center gap-1.5 max-w-full min-w-0">
                <span className="truncate">{activePartner.displayName}</span>
                <VibeurBadge
                  certified={activePartnerCertified}
                  size="sm"
                  ariaLabel={t.sidequest.vibeurBadgeAria}
                />
              </h2>
              <span
                className={`inline-flex items-center gap-1 max-w-full min-w-0 px-2 md:px-2.5 py-0.5 rounded-full border border-[#14141F] dark:border-white/25 text-[11px] font-bold ${
                  canSendToActivePartner
                    ? 'bg-[#DCFCE7] text-[#14532D] dark:bg-[#143D2B] dark:text-[#6EE7B7]'
                    : 'bg-[#F3E8FF] text-[#4C1D95] dark:bg-[#2E214F] dark:text-[#DDD6FE]'
                }`}
              >
                {activePartnerIsMinor && (
                  <Shield className="w-3 h-3 shrink-0" aria-hidden="true" />
                )}
                <span className="truncate">
                  {canSendToActivePartner
                    ? t.messages.canMessageLabel
                    : activePartnerIsMinor
                    ? t.messages.minorShieldBadge
                    : t.messages.restrictedLabel}
                </span>
              </span>
            </div>
            <p className="text-xs font-medium text-slate-600 dark:text-slate-300 truncate">
              @{activePartner.username}
              <span aria-hidden="true"> · </span>
              {activePartner.city}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() =>
            setReportTarget({
              targetId: activePartner.id,
              targetType: 'user',
              targetAuthorId: activePartner.id,
              targetExcerpt: `@${activePartner.username}`,
            })
          }
          aria-label={`${t.messages.reportUser} ${activePartner.displayName}`}
          className="vibe-btn-brutal min-h-[44px] min-w-[44px] md:min-h-[38px] px-2.5 md:px-3 py-1.5 rounded-xl bg-white dark:bg-[#23203E] text-xs font-bold text-[#14141F] dark:text-slate-100 hover:text-[#C81E4B] dark:hover:text-[#FF7A96] inline-flex items-center justify-center gap-1.5 shrink-0 whitespace-nowrap cursor-pointer touch-manipulation active:scale-95 transition-transform duration-100"
        >
          <Flag className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>{t.vibe.report}</span>
        </button>
      </div>

      {/* Zone 2: Scrollable Message Thread */}
      <div
        ref={messagesContainerRef}
        data-testid="messages-scroll-thread"
        className={`flex-1 min-h-0 overflow-y-auto overscroll-contain space-y-4 ${
          isMobileChatFullscreen ? 'px-4 py-3' : 'px-4 py-4 md:px-6 md:py-5'
        }`}
      >
        {activeMessages.length === 0 ? (
          <div className="h-full min-h-[180px] flex items-center justify-center text-center">
            <p className="text-xs font-medium text-slate-600 dark:text-slate-400 max-w-xs leading-relaxed">
              {t.messages.emptyThread}
            </p>
          </div>
        ) : (
          activeMessages.map((msg) => {
            const isMine = msg.senderId === currentUser.id;
            const isDeleted = msg.status === 'deleted';
            return (
              <div
                key={msg.id}
                className={`group flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[82%] rounded-2xl border-2 border-[#14141F] dark:border-white/20 px-4 py-3 text-sm leading-relaxed shadow-[2px_2px_0_#14141F] md:shadow-[3px_3px_0_#14141F] dark:shadow-[2px_2px_0_rgba(0,0,0,0.5)] md:dark:shadow-[3px_3px_0_rgba(0,0,0,0.65)] ${
                    isMine
                      ? 'text-white rounded-br-sm font-medium'
                      : 'bg-gradient-to-br from-[#FAF7FF] to-[#F1E8FF] dark:from-[#23203E] dark:to-[#1C1A33] text-[#14141F] dark:text-[#F4F4FA] rounded-bl-sm'
                  }`}
                  style={
                    isMine
                      ? { background: 'linear-gradient(135deg, #D92662 0%, #E8553E 100%)' }
                      : undefined
                  }
                >
                  <p
                    className={
                      isDeleted
                        ? 'italic opacity-80 text-xs'
                        : 'whitespace-pre-wrap break-words'
                    }
                  >
                    {isDeleted ? t.messages.deletedPlaceholder : msg.body}
                  </p>
                </div>

                <div className="mt-1.5 px-1 flex items-center gap-3 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="tabular-nums">
                      {formatRelativeTime(msg.createdAt, locale)}
                    </span>
                    {isMine && !isDeleted && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-semibold text-slate-700 dark:text-slate-300">
                          {msg.read ? t.messages.readLabel : t.messages.sentLabel}
                        </span>
                      </>
                    )}
                  </span>
                  {isMine && !isDeleted && (
                    <button
                      type="button"
                      onClick={() => deleteDirectMessage(msg.id)}
                      aria-label={`${t.messages.deleteMessage}: ${msg.body.slice(0, 24)}`}
                      className="min-w-[44px] min-h-[44px] md:min-w-0 md:min-h-0 inline-flex items-center justify-center p-1 -my-1 rounded-lg opacity-100 sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100 hover:text-[#C81E4B] dark:hover:text-[#FF7A96] transition-[opacity,transform] duration-100 cursor-pointer touch-manipulation active:scale-95"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Zone 3: Fixed Bottom Composer Bar / Safety Restriction Notice */}
      <div
        data-testid="messages-composer-bar"
        className={`shrink-0 border-t-2 border-[#14141F] dark:border-white/15 bg-white dark:bg-[#1B1932] ${
          isMobileChatFullscreen
            ? 'px-3 py-2.5 pb-[calc(0.625rem+env(safe-area-inset-bottom))]'
            : 'p-4'
        }`}
      >
        {restrictionReason ? (
          <div className="rounded-2xl bg-[#FAF6F0] dark:bg-[#141326] border-2 border-[#14141F] dark:border-white/15 px-4 py-3 flex items-start gap-3 text-xs font-medium text-slate-700 dark:text-slate-300 shadow-[2px_2px_0_#14141F]">
            <Shield
              className="w-4 h-4 text-[#0D7366] dark:text-[#57E6B1] shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <p className="leading-relaxed">{restrictionReason}</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-2">
            {errorMsg && (
              <p
                role="alert"
                className="text-xs font-semibold text-[#C81E4B] dark:text-[#FF7A96]"
              >
                {errorMsg}
              </p>
            )}

            {emojiMenuOpen && (
              <div
                role="group"
                aria-label={t.messages.pickEmoji}
                className="flex items-center gap-1.5 flex-wrap rounded-xl border-2 border-[#14141F] dark:border-white/20 bg-[#FAF6F0] dark:bg-[#141326] p-2 shadow-[2px_2px_0_#14141F]"
              >
                {QUICK_EMOJIS.map((emoji) => (
                  <button
                    key={emoji}
                    type="button"
                    onClick={() => appendToDraft(emoji)}
                    className="min-w-[44px] min-h-[44px] rounded-lg hover:bg-white dark:hover:bg-white/10 text-base inline-flex items-center justify-center cursor-pointer transition-[color,background-color,border-color,transform] duration-100 touch-manipulation active:scale-95"
                  >
                    {emoji}
                  </button>
                ))}
              </div>
            )}

            <div className="rounded-2xl border-2 border-[#14141F] dark:border-white/20 bg-[#FAF6F0] dark:bg-[#141326] p-2 md:p-2.5 shadow-[2px_2px_0_#14141F] md:shadow-[3px_3px_0_#14141F] dark:shadow-[2px_2px_0_rgba(0,0,0,0.5)] md:dark:shadow-[3px_3px_0_rgba(0,0,0,0.55)] space-y-1.5 md:space-y-2.5">
              <label htmlFor="dm-composer-input" className="sr-only">
                {t.messages.inputPlaceholder}
              </label>
              <input
                ref={inputRef}
                id="dm-composer-input"
                type="text"
                value={draft}
                maxLength={MAX_DM_BODY_LENGTH}
                onChange={(e) => {
                  setDraft(e.target.value);
                  if (errorMsg) setErrorMsg(null);
                }}
                placeholder={t.messages.inputPlaceholder}
                className="w-full min-h-[44px] px-2 bg-transparent text-base sm:text-sm text-[#14141F] dark:text-white placeholder:text-slate-500 focus:outline-none"
              />

              <div className="flex items-center justify-between gap-2 md:gap-3 pt-1.5 border-t border-[#14141F]/12 dark:border-white/10">
                <div className="flex items-center gap-0.5 md:gap-1">
                  <button
                    type="button"
                    onClick={() => appendToDraft(t.messages.snippetStudio)}
                    aria-label={t.messages.attachMedia}
                    title={t.messages.attachMedia}
                    className="min-w-[44px] min-h-[44px] rounded-xl border border-transparent hover:border-[#14141F] dark:hover:border-white/20 hover:bg-white dark:hover:bg-white/10 text-slate-600 dark:text-slate-300 inline-flex items-center justify-center transition-[color,background-color,border-color,transform] duration-100 cursor-pointer touch-manipulation active:scale-95"
                  >
                    <Paperclip className="w-4 h-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => appendToDraft(t.messages.snippetVoice)}
                    aria-label={t.messages.recordVoice}
                    title={t.messages.recordVoice}
                    className="min-w-[44px] min-h-[44px] rounded-xl border border-transparent hover:border-[#14141F] dark:hover:border-white/20 hover:bg-white dark:hover:bg-white/10 text-slate-600 dark:text-slate-300 inline-flex items-center justify-center transition-[color,background-color,border-color,transform] duration-100 cursor-pointer touch-manipulation active:scale-95"
                  >
                    <Mic className="w-4 h-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setEmojiMenuOpen((open) => !open)}
                    aria-expanded={emojiMenuOpen}
                    aria-label={t.messages.pickEmoji}
                    title={t.messages.pickEmoji}
                    className={`min-w-[44px] min-h-[44px] rounded-xl border inline-flex items-center justify-center transition-[color,background-color,border-color,transform] duration-100 cursor-pointer touch-manipulation active:scale-95 ${
                      emojiMenuOpen
                        ? 'border-[#14141F] bg-[#FCE8F2] text-[#14141F]'
                        : 'border-transparent hover:border-[#14141F] dark:hover:border-white/20 hover:bg-white dark:hover:bg-white/10 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    <Smile className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>

                <div className="flex items-center gap-2.5 md:gap-3 shrink-0">
                  <span className="text-xs font-mono font-semibold tabular-nums text-slate-600 dark:text-slate-400">
                    {draft.length}/{MAX_DM_BODY_LENGTH}
                  </span>
                  <motion.button
                    type="submit"
                    whileTap={{ scale: 0.96 }}
                    transition={SPRING_SNAPPY}
                    className="vibe-btn-brutal min-h-[44px] min-w-[44px] px-4 py-2 rounded-xl text-white text-xs sm:text-sm font-extrabold inline-flex items-center justify-center gap-1.5 shrink-0 whitespace-nowrap cursor-pointer touch-manipulation active:scale-95 transition-transform duration-100"
                    style={{
                      background: 'linear-gradient(135deg, #D92662 0%, #E8553E 100%)',
                    }}
                  >
                    <Send className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{t.messages.send}</span>
                  </motion.button>
                </div>
              </div>
            </div>
          </form>
        )}
      </div>
    </>
  );

  const mobileChatPortalTarget =
    typeof document !== 'undefined'
      ? document.getElementById('vibe-mobile-chat-root') ?? document.body
      : null;

  return (
    <motion.div
      variants={STAGGER_CONTAINER}
      initial="hidden"
      animate="visible"
      className="space-y-5"
    >
      {/* Top Header */}
      <motion.div variants={STAGGER_ITEM} className="space-y-1.5">
        <h1 className="font-display text-2xl md:text-3xl font-extrabold tracking-tight flex items-center gap-2.5 text-[#14141F] dark:text-white">
          <span className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#FF4D79] to-[#FF7A59] border-2 border-[#14141F] shadow-[2px_2px_0_#14141F] inline-flex items-center justify-center shrink-0">
            <MessageSquare className="w-4 h-4 text-white stroke-[2.25]" aria-hidden="true" />
          </span>
          <span>{t.messages.title}</span>
        </h1>
        <p className="text-sm text-slate-700 dark:text-slate-300 max-w-2xl leading-relaxed">
          {t.messages.subtitle}
        </p>
      </motion.div>

      {/* Neobrutalist Split-Pane Inbox */}
      <motion.section
        variants={STAGGER_ITEM}
        aria-label={t.messages.conversationsList}
        className="rounded-3xl border-2 border-[#14141F] dark:border-white/20 bg-white dark:bg-[#191730] shadow-[2px_2px_0_#14141F] md:shadow-[5px_5px_0_#14141F] dark:shadow-[2px_2px_0_rgba(0,0,0,0.5)] md:dark:shadow-[5px_5px_0_rgba(0,0,0,0.65)] overflow-hidden grid grid-cols-1 md:grid-cols-[310px_minmax(0,1fr)] md:h-[600px]"
      >
        {/* Left Sidebar: Search & Member List */}
        <div
          className={`flex flex-col bg-[#FAF6F0]/65 dark:bg-[#16142A] border-b-2 md:border-b-0 md:border-r-2 border-[#14141F] dark:border-white/15 min-h-0 ${
            mobileThreadOpen ? 'hidden md:flex' : 'flex'
          }`}
        >
          <div className="p-3.5 border-b-2 border-[#14141F] dark:border-white/15 bg-white dark:bg-[#1C1A33]">
            <div className="relative">
              <Search
                className="w-4 h-4 text-[#14141F]/65 dark:text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <label htmlFor="dm-search" className="sr-only">
                {t.messages.searchPlaceholder}
              </label>
              <input
                id="dm-search"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t.messages.searchPlaceholder}
                className="w-full min-h-[44px] pl-10 pr-3.5 rounded-xl border-2 border-[#14141F] dark:border-white/20 bg-[#FAF6F0] dark:bg-[#141326] text-base sm:text-sm font-medium text-[#14141F] dark:text-white placeholder:text-slate-500 shadow-[2px_2px_0_#14141F] dark:shadow-[2px_2px_0_rgba(0,0,0,0.5)] focus:outline-2 focus:outline-[#FF3E8A]"
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto divide-y-2 divide-[#14141F]/12 dark:divide-white/10">
            {threadSummaries.length === 0 ? (
              <p className="p-6 text-center text-xs font-medium text-slate-600 dark:text-slate-400">
                {t.messages.emptyConversations}
              </p>
            ) : (
              threadSummaries.map(
                ({ partner, lastMessage, unreadCount, allowed, isMinor, isCertified }) => {
                  const isSelected = activePartner?.id === partner.id;
                  const previewText = lastMessage
                    ? lastMessage.status === 'deleted'
                      ? t.messages.deletedPlaceholder
                      : lastMessage.body
                    : t.messages.emptyThread;

                  return (
                    <button
                      key={partner.id}
                      type="button"
                      onClick={() => handleSelectPartner(partner.id)}
                      aria-current={isSelected ? 'true' : undefined}
                      className={`w-full min-h-[44px] px-4 py-3.5 text-left flex items-start gap-3 transition-[color,background-color,border-color,transform] duration-100 cursor-pointer touch-manipulation active:scale-95 focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[#FF3E8A] ${
                        isSelected
                          ? 'bg-gradient-to-r from-[#F4EAFF] via-[#FCE8F2] to-[#FFF2EB] dark:from-[#2B244F] dark:via-[#362241] dark:to-[#2D2036]'
                          : 'bg-white/75 dark:bg-transparent hover:bg-[#F5EFFF]/60 dark:hover:bg-white/5'
                      }`}
                    >
                      <SafeImage
                        src={partner.avatarUrl}
                        alt={partner.displayName}
                        className="w-11 h-11 rounded-full object-cover border-2 border-[#14141F] dark:border-white/25 shrink-0"
                      />
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-display text-sm font-extrabold text-[#14141F] dark:text-white truncate flex items-center gap-1.5">
                            <span className="truncate">{partner.displayName}</span>
                            <VibeurBadge
                              certified={isCertified}
                              size="sm"
                              ariaLabel={t.sidequest.vibeurBadgeAria}
                            />
                            {(!allowed || isMinor) && (
                              <Lock
                                className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400 shrink-0"
                                aria-label={
                                  isMinor ? t.messages.minorShieldBadge : t.messages.restrictedLabel
                                }
                              />
                            )}
                          </span>
                          {lastMessage && (
                            <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400 shrink-0 tabular-nums">
                              {formatRelativeTime(lastMessage.createdAt, locale)}
                            </span>
                          )}
                        </div>

                        <p className="text-[11px] font-medium text-slate-600 dark:text-slate-400 truncate">
                          @{partner.username} · {partner.city}
                        </p>

                        <div className="flex items-center justify-between gap-2">
                          <p className="text-xs text-slate-700 dark:text-slate-300 truncate">
                            {previewText}
                          </p>
                          {unreadCount > 0 && (
                            <span className="shrink-0 min-w-[22px] h-[22px] px-1.5 rounded-full bg-[#FF4D8D] border border-[#14141F] text-white font-mono text-[11px] font-extrabold inline-flex items-center justify-center tabular-nums shadow-[1px_1px_0_#14141F]">
                              {unreadCount}
                            </span>
                          )}
                        </div>
                      </div>
                    </button>
                  );
                }
              )
            )}
          </div>
        </div>

        {/* Right Chat Panel (Desktop Split-Pane) */}
        {!isMobileChatFullscreen && (
          <div className="hidden md:flex flex-col bg-[#FFFDF9] dark:bg-[#141326] min-h-0">
            {chatPanelContent}
          </div>
        )}
      </motion.section>

      {/* Full-Screen Locked Mobile Chat Overlay (< 768px) */}
      {isMobileChatFullscreen &&
        mobileChatPortalTarget &&
        createPortal(
          <div
            role="region"
            data-testid="mobile-fullscreen-chat"
            aria-label={
              activePartner ? `${t.messages.title} — ${activePartner.displayName}` : t.messages.title
            }
            className="fixed inset-0 z-40 flex flex-col h-[100dvh] overflow-hidden bg-[#FDFBF7] dark:bg-[#141326]"
          >
            {chatPanelContent}
          </div>,
          mobileChatPortalTarget
        )}
    </motion.div>
  );
}
