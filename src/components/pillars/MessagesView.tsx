import { FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowLeft,
  Flag,
  Lock,
  MessageSquare,
  Search,
  Send,
  Shield,
  Trash2,
} from 'lucide-react';
import { useVibe } from '../../context/VibeContext';
import {
  canReceiveDirectMessage,
  formatRelativeTime,
  getAgeGroup,
  hasSharedCommunity,
  makeDmThreadId,
  MAX_DM_BODY_LENGTH,
} from '../../logic/vibeRules';
import { SPRING_SNAPPY, STAGGER_CONTAINER, STAGGER_ITEM } from '../ui/MotionPrimitives';
import { SafeImage } from '../ui/SafeImage';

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
  } = useVibe();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPartnerId, setSelectedPartnerId] = useState<string | null>(null);
  const [mobileThreadOpen, setMobileThreadOpen] = useState(false);
  const [draft, setDraft] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const messagesContainerRef = useRef<HTMLDivElement | null>(null);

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
        return {
          partner,
          threadId,
          lastMessage,
          unreadCount,
          allowed,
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

  // Keep newest message visible without scrolling the outer document viewport
  useEffect(() => {
    const el = messagesContainerRef.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }, [activeMessages.length, activePartner?.id, mobileThreadOpen]);

  const handleSelectPartner = (partnerId: string) => {
    setSelectedPartnerId(partnerId);
    setMobileThreadOpen(true);
    setErrorMsg(null);
    markDmThreadRead(partnerId);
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
    setErrorMsg(null);
  };

  return (
    <motion.div
      variants={STAGGER_CONTAINER}
      initial="hidden"
      animate="visible"
      className="space-y-5"
    >
      {/* Header */}
      <motion.div variants={STAGGER_ITEM} className="space-y-1">
        <h1 className="font-display text-2xl md:text-3xl font-bold tracking-tight flex items-center gap-2.5">
          <MessageSquare className="w-6 h-6 text-[#FF3E8A]" aria-hidden="true" />
          <span>{t.messages.title}</span>
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-300 max-w-2xl">
          {t.messages.subtitle}
        </p>
      </motion.div>

      {/* Main Split Inbox */}
      <motion.section
        variants={STAGGER_ITEM}
        aria-label={t.messages.conversationsList}
        className="vibe-card rounded-2xl overflow-hidden grid grid-cols-1 md:grid-cols-[270px_minmax(0,1fr)] md:h-[580px]"
      >
        {/* Left Pane: Conversations List */}
        <div
          className={`flex flex-col border-b md:border-b-0 md:border-r border-black/8 dark:border-white/10 min-h-0 ${
            mobileThreadOpen ? 'hidden md:flex' : 'flex'
          }`}
        >
          <div className="p-3 border-b border-black/6 dark:border-white/8">
            <div className="relative">
              <Search
                className="w-4 h-4 text-slate-500 dark:text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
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
                className="w-full min-h-[44px] pl-9 pr-3 rounded-xl border border-black/10 dark:border-white/10 bg-[#F6F6FB] dark:bg-[#17152B] text-sm focus:outline-2 focus:outline-[#FF3E8A]"
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-black/6 dark:divide-white/8">
            {threadSummaries.length === 0 ? (
              <p className="p-6 text-center text-xs text-slate-500 dark:text-slate-400">
                {t.messages.emptyConversations}
              </p>
            ) : (
              threadSummaries.map(({ partner, lastMessage, unreadCount, allowed }) => {
                const isSelected = activePartner?.id === partner.id;
                const previewText = lastMessage
                  ? lastMessage.status === 'deleted'
                    ? t.messages.deletedPlaceholder
                    : lastMessage.body
                  : `@${partner.username} · ${partner.city}`;

                return (
                  <button
                    key={partner.id}
                    type="button"
                    onClick={() => handleSelectPartner(partner.id)}
                    aria-current={isSelected ? 'true' : undefined}
                    className={`w-full min-h-[64px] px-3.5 py-3 text-left flex items-center gap-3 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[#FF3E8A] ${
                      isSelected
                        ? 'bg-[#D91E6B]/10 dark:bg-white/10'
                        : 'hover:bg-black/4 dark:hover:bg-white/5'
                    }`}
                  >
                    <SafeImage
                      src={partner.avatarUrl}
                      alt={partner.displayName}
                      className="w-10 h-10 rounded-full object-cover shrink-0"
                    />
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-display text-sm font-semibold truncate flex items-center gap-1.5">
                          <span className="truncate">{partner.displayName}</span>
                          {!allowed && (
                            <Lock
                              className="w-3 h-3 text-slate-400 shrink-0"
                              aria-label={t.messages.restrictedLabel}
                            />
                          )}
                        </span>
                        {lastMessage && (
                          <span className="text-[11px] text-slate-500 dark:text-slate-400 shrink-0 tabular-nums">
                            {formatRelativeTime(lastMessage.createdAt, locale)}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs text-slate-600 dark:text-slate-300 truncate">
                          {previewText}
                        </p>
                        {unreadCount > 0 && (
                          <span className="shrink-0 min-w-[20px] h-5 px-1.5 rounded-full bg-[#D91E6B] text-white font-mono text-[11px] font-semibold inline-flex items-center justify-center tabular-nums">
                            {unreadCount}
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Right Pane: Active Thread */}
        <div
          className={`flex flex-col min-h-[420px] md:min-h-0 ${
            mobileThreadOpen ? 'flex' : 'hidden md:flex'
          }`}
        >
          {!activePartner ? (
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-sm text-slate-500 dark:text-slate-400">
              <MessageSquare className="w-8 h-8 mb-2 opacity-60" aria-hidden="true" />
              <p>{t.messages.selectConversation}</p>
            </div>
          ) : (
            <>
              {/* Thread Header */}
              <div className="px-4 py-3 border-b border-black/8 dark:border-white/10 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <button
                    type="button"
                    onClick={() => setMobileThreadOpen(false)}
                    aria-label={t.messages.backToList}
                    className="md:hidden min-h-[44px] min-w-[44px] -ml-2 rounded-xl inline-flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
                  >
                    <ArrowLeft className="w-5 h-5" aria-hidden="true" />
                  </button>
                  <SafeImage
                    src={activePartner.avatarUrl}
                    alt={activePartner.displayName}
                    className="w-9 h-9 rounded-full object-cover shrink-0"
                  />
                  <div className="min-w-0">
                    <h2 className="font-display text-sm font-bold truncate">
                      {activePartner.displayName}
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                      @{activePartner.username}
                      <span aria-hidden="true"> · </span>
                      {activePartner.city}
                      <span aria-hidden="true"> · </span>
                      {canSendToActivePartner
                        ? t.messages.canMessageLabel
                        : t.messages.restrictedLabel}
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
                  className="min-h-[44px] min-w-[44px] px-2.5 rounded-xl text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-[#C81E4B] dark:hover:text-[#FF7A96] hover:bg-black/5 dark:hover:bg-white/10 inline-flex items-center justify-center gap-1.5 shrink-0 cursor-pointer transition-colors"
                >
                  <Flag className="w-4 h-4" aria-hidden="true" />
                  <span className="hidden sm:inline">{t.vibe.report}</span>
                </button>
              </div>

              {/* Message History */}
              <div
                ref={messagesContainerRef}
                className="flex-1 min-h-[220px] max-h-[44vh] md:max-h-none overflow-y-auto p-4 space-y-3"
              >
                {activeMessages.length === 0 ? (
                  <div className="h-full min-h-[180px] flex items-center justify-center text-center">
                    <p className="text-xs text-slate-500 dark:text-slate-400 max-w-xs leading-relaxed">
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
                        className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
                      >
                        <div
                          className={`max-w-[82%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${
                            isMine
                              ? 'text-white rounded-br-md shadow-sm'
                              : 'bg-[#F6F6FB] dark:bg-[#17152B] border border-black/8 dark:border-white/10 text-[#17152B] dark:text-[#F4F4FA] rounded-bl-md'
                          }`}
                          style={
                            isMine
                              ? { background: 'linear-gradient(135deg, #D91E6B 0%, #D94826 100%)' }
                              : undefined
                          }
                        >
                          <p
                            className={
                              isDeleted ? 'italic opacity-75 text-xs' : 'whitespace-pre-wrap break-words'
                            }
                          >
                            {isDeleted ? t.messages.deletedPlaceholder : msg.body}
                          </p>
                        </div>

                        <div className="mt-1 px-1 flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                          <span className="tabular-nums">
                            {formatRelativeTime(msg.createdAt, locale)}
                          </span>
                          {isMine && !isDeleted && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span>{msg.read ? t.messages.readLabel : t.messages.sentLabel}</span>
                              <button
                                type="button"
                                onClick={() => deleteDirectMessage(msg.id)}
                                aria-label={`${t.messages.deleteMessage}: ${msg.body.slice(0, 24)}`}
                                className="inline-flex items-center justify-center p-1.5 -my-1 rounded hover:text-[#C81E4B] dark:hover:text-[#FF7A96] cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {/* Composer / Safety Restriction Banner */}
              <div className="p-3.5 border-t border-black/8 dark:border-white/10">
                {restrictionReason ? (
                  <div className="rounded-xl bg-[#F6F6FB] dark:bg-[#17152B] border border-black/8 dark:border-white/10 px-3.5 py-3 flex items-start gap-2.5 text-xs text-slate-600 dark:text-slate-300">
                    <Shield className="w-4 h-4 text-[#0D7366] dark:text-[#20C9B5] shrink-0 mt-0.5" aria-hidden="true" />
                    <p className="leading-relaxed">{restrictionReason}</p>
                  </div>
                ) : (
                  <form onSubmit={handleSubmit} className="space-y-2">
                    {errorMsg && (
                      <p
                        role="alert"
                        className="text-xs font-medium text-[#C81E4B] dark:text-[#FF7A96]"
                      >
                        {errorMsg}
                      </p>
                    )}
                    <div className="flex items-center gap-2">
                      <label htmlFor="dm-composer-input" className="sr-only">
                        {t.messages.inputPlaceholder}
                      </label>
                      <input
                        id="dm-composer-input"
                        type="text"
                        value={draft}
                        maxLength={MAX_DM_BODY_LENGTH}
                        onChange={(e) => {
                          setDraft(e.target.value);
                          if (errorMsg) setErrorMsg(null);
                        }}
                        placeholder={t.messages.inputPlaceholder}
                        className="flex-1 min-w-0 min-h-[44px] px-3.5 rounded-xl border border-black/10 dark:border-white/10 bg-[#F6F6FB] dark:bg-[#17152B] text-sm focus:outline-2 focus:outline-[#FF3E8A]"
                      />
                      <span className="hidden sm:inline text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400 shrink-0">
                        {draft.length}/{MAX_DM_BODY_LENGTH}
                      </span>
                      <motion.button
                        type="submit"
                        whileTap={{ scale: 0.96 }}
                        transition={SPRING_SNAPPY}
                        className="min-h-[44px] px-4 rounded-xl text-white text-sm font-semibold inline-flex items-center gap-1.5 shrink-0 cursor-pointer shadow-[0_6px_18px_-6px_rgba(217,30,107,0.5)]"
                        style={{ background: 'linear-gradient(135deg, #D91E6B 0%, #D94826 100%)' }}
                      >
                        <Send className="w-4 h-4" aria-hidden="true" />
                        <span>{t.messages.send}</span>
                      </motion.button>
                    </div>
                  </form>
                )}
              </div>
            </>
          )}
        </div>
      </motion.section>
    </motion.div>
  );
}
