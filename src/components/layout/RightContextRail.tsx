import { motion } from 'motion/react';
import {
  Award,
  Bell,
  Flame,
  Globe,
  LogOut,
  MessageSquare,
  Moon,
  RotateCcw,
  Shield,
  Sun,
  Users,
  Zap,
} from 'lucide-react';
import { useVibe } from '../../context/VibeContext';
import {
  evaluateUnlockedAchievements,
  formatRelativeTime,
  getAgeGroup,
  getLevelProgress,
} from '../../logic/vibeRules';
import { SafeImage } from '../ui/SafeImage';
import { SPRING_ORGANIC, SPRING_SNAPPY } from '../ui/MotionPrimitives';
import { PWAInstallCard } from '../pwa/PWAInstallCard';

export function RightContextRail() {
  const {
    currentUser,
    state: { profiles: allProfiles, notifications, quests, achievements },
    userQuestProgress,
    completedQuestsCount,
    userPostsCount,
    authStatus,
    isCloudConnected,
    theme,
    locale,
    t,
    localize,
    toggleTheme,
    toggleLocale,
    switchDemoProfile,
    joinQuest,
    completeQuest,
    setActivePillar,
    markNotificationsRead,
    resetDemoData,
    signOutToWelcome,
  } = useVibe();

  const levelInfo = getLevelProgress(currentUser.xp);
  const { ageGroup: currentAgeGroup } = getAgeGroup(currentUser.birthDate);
  const unreadCount = notifications.filter((n) => !n.read).length;

  const unlockedBadges = evaluateUnlockedAchievements(
    achievements,
    currentUser.xp,
    completedQuestsCount,
    userPostsCount
  );

  const activeQuest =
    quests.find((q) => !q.isArchived && userQuestProgress[q.id] === 'joined') ||
    quests.find((q) => !q.isArchived && userQuestProgress[q.id] !== 'completed') ||
    quests.find((q) => !q.isArchived);

  const activeQuestStatus = activeQuest
    ? userQuestProgress[activeQuest.id] || 'open'
    : 'open';

  return (
    <aside className="space-y-4">
      {/* 1. Studio Profile Hero Card */}
      <section className="vibe-card rounded-2xl p-4 space-y-3.5">
        <motion.div
          key={currentUser.id}
          initial={{ opacity: 0.75, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          transition={SPRING_ORGANIC}
          className="flex flex-col items-center text-center space-y-2"
        >
          <div
            className="p-[2.5px] rounded-full shadow-[0_0_24px_-6px_rgba(118,87,246,0.7)]"
            style={{ background: 'linear-gradient(135deg, #20C9B5 0%, #7657F6 55%, #FF3E8A 100%)' }}
          >
            <SafeImage
              src={currentUser.avatarUrl}
              alt={currentUser.displayName}
              className="w-16 h-16 rounded-full object-cover bg-[#17152B]"
            />
          </div>

          <div className="min-w-0">
            <p className="font-display font-bold text-base text-[#17152B] dark:text-white truncate">
              {currentUser.displayName}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">@{currentUser.username}</p>
            <p className="text-[11px] text-slate-500 dark:text-slate-300 inline-flex items-center justify-center gap-1 mt-1">
              {currentAgeGroup === '15-17' && (
                <Shield className="w-3.5 h-3.5 text-[#20C9B5]" aria-hidden="true" />
              )}
              <span>
                {currentUser.role === 'admin'
                  ? t.controls.adminTag
                  : currentAgeGroup === '15-17'
                  ? t.controls.minorProtectedTag
                  : t.controls.adultTag}
              </span>
            </p>
          </div>
        </motion.div>

        {/* XP Progress */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-[#17152B] dark:text-slate-200">
              {t.sidequest.level} {levelInfo.level}
            </span>
            <span className="font-mono tabular-nums text-[#6241E8] dark:text-[#20C9B5]">
              {currentUser.xp} / {levelInfo.nextLevelXp} XP
            </span>
          </div>
          <div className="h-2 w-full rounded-full bg-slate-200 dark:bg-[#121024] overflow-hidden">
            <motion.div
              className="h-full w-full origin-left rounded-full"
              style={{ background: 'linear-gradient(90deg, #20C9B5 0%, #7657F6 55%, #FF3E8A 100%)' }}
              initial={false}
              animate={{ scaleX: Math.max(0.03, levelInfo.percent / 100) }}
              transition={SPRING_ORGANIC}
            />
          </div>
          <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 pt-0.5 tabular-nums">
            <span className="inline-flex items-center gap-1">
              <Flame className="w-3.5 h-3.5 text-[#FF8C42]" aria-hidden="true" />
              <span>
                {currentUser.streakDays} {t.controls.streakLabel}
              </span>
            </span>
            <span className="inline-flex items-center gap-1">
              <Award className="w-3.5 h-3.5 text-[#F5C451]" aria-hidden="true" />
              <span>
                {unlockedBadges.length}/{achievements.length}
              </span>
            </span>
          </div>
        </div>

        {/* Workspace Controls: Theme, Language & Sign Out */}
        <div className="pt-2.5 border-t border-black/6 dark:border-white/8 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? t.controls.lightMode : t.controls.darkMode}
              title={theme === 'dark' ? t.controls.lightMode : t.controls.darkMode}
              className="min-h-[34px] min-w-[34px] rounded-xl border border-black/8 dark:border-white/10 bg-[#F6F6FB] dark:bg-[#121024] inline-flex items-center justify-center hover:border-[#7657F6]/50 transition-colors cursor-pointer"
            >
              {theme === 'dark' ? (
                <Sun className="w-4 h-4 text-[#20C9B5]" aria-hidden="true" />
              ) : (
                <Moon className="w-4 h-4 text-[#6241E8]" aria-hidden="true" />
              )}
            </button>

            <button
              type="button"
              onClick={toggleLocale}
              aria-label={`${t.controls.language}: ${locale.toUpperCase()}`}
              className="min-h-[34px] px-2.5 rounded-xl border border-black/8 dark:border-white/10 bg-[#F6F6FB] dark:bg-[#121024] text-xs font-medium inline-flex items-center gap-1 hover:border-[#7657F6]/50 transition-colors cursor-pointer"
            >
              <Globe className="w-3.5 h-3.5 text-[#6241E8] dark:text-[#20C9B5]" aria-hidden="true" />
              <span className="font-mono uppercase">{locale}</span>
            </button>
          </div>

          <button
            type="button"
            onClick={signOutToWelcome}
            className="min-h-[34px] px-2.5 rounded-xl text-xs font-medium text-[#C81E4B] dark:text-[#FF7A96] hover:bg-[#FF6688]/10 inline-flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{t.auth.signOutBtn}</span>
          </button>
        </div>

        <p className="text-[11px] text-center text-slate-500 dark:text-slate-400">
          {isCloudConnected
            ? t.auth.cloudSyncedTag
            : `${authStatus === 'guest' ? `${t.auth.guestModeTag} · ` : ''}${t.brand.demoBanner}`}
        </p>
      </section>

      {/* 2. SIDEQUEST ACTIVE Card */}
      {activeQuest && (
        <section className="vibe-card rounded-2xl p-4 space-y-3 border-[#7657F6]/30 dark:border-[#7657F6]/40">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-xs font-bold tracking-wider text-[#6241E8] dark:text-[#20C9B5] inline-flex items-center gap-1.5">
              <Zap className="w-3.5 h-3.5 text-[#FF3E8A]" aria-hidden="true" />
              <span>{t.controls.activeSidequestTitle}</span>
            </h2>
            <button
              type="button"
              onClick={() => setActivePillar('sidequest')}
              className="text-[11px] font-medium text-slate-500 dark:text-slate-400 hover:text-[#17152B] dark:hover:text-white cursor-pointer"
            >
              {t.discover.openQuests}
            </button>
          </div>

          <div className="space-y-1">
            <p className="text-xs font-semibold text-[#17152B] dark:text-white leading-snug">
              {localize(activeQuest.title)}
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-2">
              {localize(activeQuest.description)}
            </p>
          </div>

          <div className="h-1.5 w-full rounded-full bg-slate-200 dark:bg-[#121024] overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{
                width:
                  activeQuestStatus === 'completed'
                    ? '100%'
                    : activeQuestStatus === 'joined'
                    ? '64%'
                    : '20%',
                background: 'linear-gradient(90deg, #7657F6 0%, #FF3E8A 100%)',
              }}
            />
          </div>

          <div className="flex items-center justify-between gap-2 pt-0.5">
            <span className="font-mono text-xs font-semibold tabular-nums text-[#9B6B00] dark:text-[#F5C451]">
              +{activeQuest.xpReward} XP
            </span>
            {activeQuestStatus === 'completed' ? (
              <span className="text-xs font-semibold text-[#0D7366] dark:text-[#20C9B5]">
                {t.sidequest.completed}
              </span>
            ) : activeQuestStatus === 'joined' ? (
              <motion.button
                type="button"
                whileTap={{ scale: 0.95 }}
                transition={SPRING_SNAPPY}
                onClick={() => completeQuest(activeQuest.id)}
                className="min-h-[32px] px-3 rounded-lg bg-[#20C9B5] text-[#0D0C1D] text-xs font-bold cursor-pointer"
              >
                {t.sidequest.completeQuest}
              </motion.button>
            ) : (
              <motion.button
                type="button"
                whileTap={{ scale: 0.95 }}
                transition={SPRING_SNAPPY}
                onClick={() => joinQuest(activeQuest.id)}
                className="min-h-[32px] px-3 rounded-lg text-white text-xs font-semibold cursor-pointer"
                style={{ background: 'linear-gradient(135deg, #7657F6 0%, #FF3E8A 100%)' }}
              >
                {t.sidequest.joinQuest}
              </motion.button>
            )}
          </div>
        </section>
      )}

      {/* 3. Active Members / Demo Profile Switcher */}
      <section className="vibe-card rounded-2xl p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-xs font-semibold tracking-wide text-slate-500 dark:text-slate-400 inline-flex items-center gap-1.5">
            <Users className="w-3.5 h-3.5 text-[#20C9B5]" aria-hidden="true" />
            <span>
              {t.controls.activeMembersTitle} ({allProfiles.length})
            </span>
          </h2>
          {!isCloudConnected && (
            <motion.button
              type="button"
              whileTap={{ scale: 0.94 }}
              transition={SPRING_SNAPPY}
              onClick={resetDemoData}
              title={t.controls.resetDemoTitle}
              aria-label={t.controls.resetDemoTitle}
              className="min-h-[30px] px-2 rounded-lg text-xs text-slate-600 dark:text-slate-300 hover:text-[#17152B] dark:hover:text-white inline-flex items-center gap-1 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" aria-hidden="true" />
              <span>{t.controls.resetDemo}</span>
            </motion.button>
          )}
        </div>

        <div className="space-y-1.5">
          {allProfiles.map((profile) => {
            const selected = profile.id === currentUser.id;
            const { age, ageGroup } = getAgeGroup(profile.birthDate);
            const isSelf = profile.id === currentUser.id;

            return (
              <div
                key={profile.id}
                className={`relative rounded-xl p-2 flex items-center justify-between gap-2 transition-colors ${
                  selected
                    ? 'bg-[#7657F6]/15 dark:bg-[#7657F6]/25'
                    : 'hover:bg-slate-100/80 dark:hover:bg-[#1F1C3A]/70'
                }`}
              >
                {!isCloudConnected ? (
                  <button
                    type="button"
                    onClick={() => switchDemoProfile(profile.id)}
                    className="flex items-center gap-2.5 min-w-0 flex-1 text-left cursor-pointer"
                  >
                    <SafeImage
                      src={profile.avatarUrl}
                      alt={profile.displayName}
                      className="w-8 h-8 rounded-full object-cover shrink-0 ring-1 ring-white/15"
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-semibold truncate text-[#17152B] dark:text-white">
                        {profile.displayName} ({age})
                      </p>
                      <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400 truncate">
                        @{profile.username} ·{' '}
                        {profile.role === 'admin' ? t.controls.roles.admin : ageGroup}
                      </p>
                    </div>
                  </button>
                ) : (
                  <div className="flex items-center gap-2.5 min-w-0 flex-1">
                    <SafeImage
                      src={profile.avatarUrl}
                      alt={profile.displayName}
                      className="w-8 h-8 rounded-full object-cover shrink-0 ring-1 ring-white/15"
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-semibold truncate text-[#17152B] dark:text-white">
                        {profile.displayName} ({age})
                      </p>
                      <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400 truncate">
                        @{profile.username}
                      </p>
                    </div>
                  </div>
                )}

                {!isSelf && (
                  <button
                    type="button"
                    onClick={() => setActivePillar('messages')}
                    aria-label={`${t.controls.messageMember} ${profile.displayName}`}
                    title={`${t.controls.messageMember} ${profile.displayName}`}
                    className="w-8 h-8 rounded-lg text-slate-500 dark:text-slate-300 hover:text-[#20C9B5] hover:bg-[#20C9B5]/10 inline-flex items-center justify-center shrink-0 transition-colors cursor-pointer"
                  >
                    <MessageSquare className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* 4. Notifications */}
      <section className="vibe-card rounded-2xl p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-xs font-semibold tracking-wide text-slate-500 dark:text-slate-400 inline-flex items-center gap-1.5">
            <Bell className="w-3.5 h-3.5 text-[#20C9B5]" aria-hidden="true" />
            <span>
              {t.controls.notifications}
              {unreadCount > 0 ? ` (${unreadCount})` : ''}
            </span>
          </h2>
          {unreadCount > 0 && (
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
          <ul className="space-y-2.5">
            {notifications.slice(0, 3).map((notif) => (
              <li
                key={notif.id}
                className={`text-xs leading-relaxed pb-2 border-b last:border-b-0 last:pb-0 border-black/6 dark:border-white/8 ${
                  notif.read
                    ? 'text-slate-500 dark:text-slate-400'
                    : 'text-[#17152B] dark:text-slate-100 font-medium'
                }`}
              >
                <p>{localize(notif.message)}</p>
                <span className="text-[11px] text-slate-500 dark:text-slate-400">
                  {formatRelativeTime(notif.createdAt, locale)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <PWAInstallCard />
    </aside>
  );
}
