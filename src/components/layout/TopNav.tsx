import { FormEvent, useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { Bell, Compass, Flame, MessageSquare, Plus, Search, ShieldCheck, Sparkles, Trophy, User } from 'lucide-react';
import { useVibe } from '../../context/VibeContext';
import { formatRelativeTime, getLevelProgress } from '../../logic/vibeRules';
import { PillarId } from '../../types/vibe';
import { SPRING_ORGANIC } from '../ui/MotionPrimitives';
import { VibeLogoMark } from '../ui/VibeLogoMark';

export function TopNav() {
  const {
    activePillar,
    setActivePillar,
    setSelectedCommunityId,
    searchQuery,
    setSearchQuery,
    currentUser,
    state: { notifications },
    locale,
    localize,
    markNotificationsRead,
    openCreateFor,
    t,
    pendingReportsCount,
    unreadDmCount,
  } = useVibe();

  const [notifOpen, setNotifOpen] = useState(false);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const notifRef = useRef<HTMLDivElement | null>(null);

  const levelInfo = getLevelProgress(currentUser.xp);
  const unreadNotifCount = notifications.filter((n) => !n.read).length;

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    if (!notifOpen) return;
    const onOutside = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    };
    window.addEventListener('mousedown', onOutside);
    return () => window.removeEventListener('mousedown', onOutside);
  }, [notifOpen]);

  const handleOpenCreate = () => {
    openCreateFor(
      activePillar === 'sidequest'
        ? 'quest'
        : activePillar === 'unfiltered'
        ? 'discussion'
        : 'post'
    );
  };

  const handleSearchSubmit = (e: FormEvent) => {
    e.preventDefault();
    setActivePillar('discover');
  };

  const navItems: { id: PillarId; label: string; icon: typeof Compass }[] = [
    { id: 'vibe', label: t.nav.home, icon: Sparkles },
    { id: 'discover', label: t.nav.discover, icon: Compass },
    { id: 'sidequest', label: t.nav.sidequest, icon: Trophy },
    { id: 'messages', label: t.nav.messages, icon: MessageSquare },
    { id: 'unfiltered', label: t.nav.unfiltered, icon: Flame },
    { id: 'profile', label: t.nav.profile, icon: User },
    { id: 'admin', label: t.nav.admin, icon: ShieldCheck },
  ];

  return (
    <header className="sticky top-0 z-30 border-b border-black/8 dark:border-white/10 bg-[#F6F6FB]/90 dark:bg-[#0E0D1B]/90 backdrop-blur-xl">
      <div className="max-w-[1440px] mx-auto h-14 md:h-16 px-4 md:px-6 flex items-center justify-between gap-4 xl:gap-6">
        {/* Zone 1: Brand Emblem + Wordmark + Primary Nav */}
        <div className="flex items-center gap-4 lg:gap-5 min-w-0">
          <motion.button
            type="button"
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            transition={SPRING_ORGANIC}
            onClick={() => {
              setSelectedCommunityId('all');
              setActivePillar('vibe');
            }}
            aria-label={t.brand.name}
            className="inline-flex items-center gap-2 font-display text-xl font-extrabold tracking-tight text-[#17152B] dark:text-white whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#FF3E8A] cursor-pointer"
          >
            <VibeLogoMark className="w-8 h-8" />
            <span>
              {t.brand.name}
              <span aria-hidden="true" className="text-[#FF6B8B]">
                .
              </span>
            </span>
          </motion.button>

          {/* Desktop concise single-line nav links */}
          <nav
            aria-label={t.nav.primaryNavLabel}
            className="hidden md:flex items-center gap-0.5 lg:gap-1"
          >
            {navItems.map((item) => {
              const isActive = activePillar === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActivePillar(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`relative px-2 lg:px-2.5 py-2 text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#FF3E8A] ${
                    isActive
                      ? 'text-[#17152B] dark:text-white font-semibold'
                      : 'text-slate-600 dark:text-slate-400 hover:text-[#17152B] dark:hover:text-white'
                  }`}
                >
                  <span className="relative z-10">{item.label}</span>
                  {item.id === 'messages' && unreadDmCount > 0 && (
                    <span className="relative z-10 ml-1 font-mono text-xs tabular-nums text-[#C81E4B] dark:text-[#FF8C42]">
                      ({unreadDmCount})
                    </span>
                  )}
                  {item.id === 'admin' && pendingReportsCount > 0 && (
                    <span className="relative z-10 ml-1 font-mono text-xs tabular-nums text-[#C81E4B] dark:text-[#FF8C42]">
                      ({pendingReportsCount})
                    </span>
                  )}
                  {isActive && (
                    <motion.span
                      layoutId="vibe-nav-underline"
                      transition={SPRING_ORGANIC}
                      aria-hidden="true"
                      className="absolute left-2 right-2 -bottom-[11px] h-[2.5px] rounded-full"
                      style={{ background: 'linear-gradient(90deg, #9333EA 0%, #FF3E8A 55%, #20C9B5 100%)' }}
                    />
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Zone 2: Studio Global Search (XL+) */}
        <form
          onSubmit={handleSearchSubmit}
          className="hidden xl:flex items-center flex-1 max-w-xs"
        >
          <div className="relative w-full">
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <label htmlFor="topnav-global-search" className="sr-only">
              {t.nav.searchPlaceholder}
            </label>
            <input
              ref={searchInputRef}
              id="topnav-global-search"
              type="search"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                if (e.target.value.trim() && activePillar !== 'discover') {
                  setActivePillar('discover');
                }
              }}
              placeholder={t.nav.searchPlaceholder}
              className="w-full h-9 pl-9 pr-12 rounded-xl border border-black/10 dark:border-white/10 bg-white/80 dark:bg-[#17152D]/90 text-xs text-[#17152B] dark:text-slate-100 placeholder:text-slate-400 focus:outline-2 focus:outline-[#7657F6]"
            />
            <kbd
              aria-hidden="true"
              className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-[10px] font-mono text-slate-400 px-1.5 py-0.5 rounded border border-black/10 dark:border-white/10"
            >
              ⌘K
            </kbd>
          </div>
        </form>

        {/* Zone 3: XP Status, Notifications & Primary Action */}
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => setActivePillar('sidequest')}
            className="hidden sm:inline-flex items-center gap-2 min-h-[38px] px-3 rounded-xl border border-black/10 dark:border-white/12 bg-white/80 dark:bg-[#17152D] text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer hover:border-[#7657F6]/45 transition-colors"
          >
            <span className="font-mono font-semibold tabular-nums text-[#6241E8] dark:text-[#F4F4FA]">
              {currentUser.xp.toLocaleString(locale)} XP
            </span>
            <span aria-hidden="true" className="text-slate-400">·</span>
            <span className="font-display font-semibold text-[#9B6B00] dark:text-[#F5C451] tabular-nums">
              {t.sidequest.level} {levelInfo.level}
            </span>
          </button>

          {/* Notification Bell Popover */}
          <div ref={notifRef} className="relative">
            <button
              type="button"
              onClick={() => setNotifOpen((prev) => !prev)}
              aria-expanded={notifOpen}
              aria-label={`${t.controls.notifications}${unreadNotifCount > 0 ? ` (${unreadNotifCount})` : ''}`}
              className="relative min-h-[40px] min-w-[40px] rounded-xl border border-black/10 dark:border-white/12 bg-white/80 dark:bg-[#17152D] inline-flex items-center justify-center text-slate-600 dark:text-slate-200 hover:border-[#7657F6]/45 cursor-pointer transition-colors"
            >
              <Bell className="w-4 h-4" aria-hidden="true" />
              {unreadNotifCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#D91E6B] text-white font-mono text-[10px] font-semibold inline-flex items-center justify-center tabular-nums">
                  {unreadNotifCount}
                </span>
              )}
            </button>

            {notifOpen && (
              <div className="absolute right-0 mt-2 w-80 vibe-card rounded-2xl p-4 shadow-2xl z-50 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                    {t.controls.notifications}
                  </span>
                  {unreadNotifCount > 0 && (
                    <button
                      type="button"
                      onClick={markNotificationsRead}
                      className="text-xs font-medium text-[#6241E8] dark:text-[#20C9B5] hover:underline cursor-pointer"
                    >
                      {t.controls.markAllRead}
                    </button>
                  )}
                </div>
                {notifications.length === 0 ? (
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {t.controls.noNotifications}
                  </p>
                ) : (
                  <ul className="space-y-2.5 max-h-60 overflow-y-auto">
                    {notifications.slice(0, 4).map((n) => (
                      <li
                        key={n.id}
                        className={`text-xs pb-2 border-b last:border-b-0 last:pb-0 border-black/6 dark:border-white/8 ${
                          n.read
                            ? 'text-slate-500 dark:text-slate-400'
                            : 'text-[#17152B] dark:text-white font-medium'
                        }`}
                      >
                        <p>{localize(n.message)}</p>
                        <span className="text-[11px] text-slate-400 tabular-nums">
                          {formatRelativeTime(n.createdAt, locale)}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>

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

      {/* Mobile Top Sub-Nav Strip */}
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
              className={`relative min-h-[38px] px-2 py-1.5 rounded-xl text-[11px] font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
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
              {item.id === 'messages' && unreadDmCount > 0 && (
                <span
                  className={`relative z-10 ml-1 font-mono text-[10px] tabular-nums ${
                    isActive ? 'text-white/95' : 'text-[#C81E4B] dark:text-[#FF8C42]'
                  }`}
                >
                  ({unreadDmCount})
                </span>
              )}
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
