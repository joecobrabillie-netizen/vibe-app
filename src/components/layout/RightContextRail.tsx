import { motion } from 'motion/react';
import { Bell, Globe, LogOut, Moon, RotateCcw, Shield, Sun } from 'lucide-react';
import { useVibe } from '../../context/VibeContext';
import { formatRelativeTime, getAgeGroup, getLevelProgress } from '../../logic/vibeRules';
import { SafeImage } from '../ui/SafeImage';
import { SPRING_ORGANIC, SPRING_SNAPPY } from '../ui/MotionPrimitives';
import { PWAInstallCard } from '../pwa/PWAInstallCard';

export function RightContextRail() {
  const {
    currentUser,
    state: { profiles: allProfiles, notifications },
    authStatus,
    isCloudConnected,
    theme,
    locale,
    t,
    localize,
    toggleTheme,
    toggleLocale,
    switchDemoProfile,
    markNotificationsRead,
    resetDemoData,
    signOutToWelcome,
  } = useVibe();

  const levelInfo = getLevelProgress(currentUser.xp);
  const { ageGroup: currentAgeGroup } = getAgeGroup(currentUser.birthDate);
  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <aside className="space-y-4">
      {/* Workspace Preferences & Demo Notice */}
      <section className="vibe-card rounded-2xl p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <motion.button
            type="button"
            whileTap={{ scale: 0.96 }}
            transition={SPRING_SNAPPY}
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? t.controls.lightMode : t.controls.darkMode}
            className="min-h-[40px] flex-1 px-3 py-2 rounded-xl border border-black/8 dark:border-white/10 bg-[#F6F6FB] dark:bg-[#17152B] text-xs font-medium inline-flex items-center justify-center gap-2 hover:border-[#7657F6]/50 transition-colors cursor-pointer whitespace-nowrap"
          >
            {theme === 'dark' ? (
              <>
                <Sun className="w-4 h-4 text-[#20C9B5]" aria-hidden="true" />
                <span>{t.controls.lightMode}</span>
              </>
            ) : (
              <>
                <Moon className="w-4 h-4 text-[#6241E8]" aria-hidden="true" />
                <span>{t.controls.darkMode}</span>
              </>
            )}
          </motion.button>

          <motion.button
            type="button"
            whileTap={{ scale: 0.96 }}
            transition={SPRING_SNAPPY}
            onClick={toggleLocale}
            aria-label={`${t.controls.language}: ${locale.toUpperCase()}`}
            className="min-h-[40px] px-3 py-2 rounded-xl border border-black/8 dark:border-white/10 bg-[#F6F6FB] dark:bg-[#17152B] text-xs font-medium inline-flex items-center justify-center gap-1.5 hover:border-[#7657F6]/50 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Globe className="w-4 h-4 text-[#6241E8] dark:text-[#20C9B5]" aria-hidden="true" />
            <span className="font-mono uppercase">{locale}</span>
          </motion.button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {isCloudConnected
              ? t.auth.cloudSyncedTag
              : `${authStatus === 'guest' ? `${t.auth.guestModeTag} · ` : ''}${t.brand.demoBanner}`}
          </p>
          <button
            type="button"
            onClick={signOutToWelcome}
            className="min-h-[30px] px-2 rounded-lg text-xs font-medium text-[#C81E4B] dark:text-[#FF7A96] hover:bg-[#FF6688]/10 inline-flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{t.auth.signOutBtn}</span>
          </button>
        </div>
      </section>

      {/* Active Account & Age Safety Switcher */}
      <section className="vibe-card rounded-2xl p-4 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-xs font-semibold tracking-wide text-slate-500 dark:text-slate-400">
            {isCloudConnected ? t.controls.cloudAccount : t.controls.demoAccount}
          </h2>
          {!isCloudConnected && (
            <motion.button
              type="button"
              whileTap={{ scale: 0.94 }}
              transition={SPRING_SNAPPY}
              onClick={resetDemoData}
              title={t.controls.resetDemoTitle}
              aria-label={t.controls.resetDemoTitle}
              className="min-h-[32px] px-2 rounded-lg text-xs text-slate-600 dark:text-slate-300 hover:text-[#17152B] dark:hover:text-white inline-flex items-center gap-1 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t.controls.resetDemo}</span>
            </motion.button>
          )}
        </div>

        <motion.div
          key={currentUser.id}
          initial={{ opacity: 0.7, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          transition={SPRING_ORGANIC}
          className="flex items-center gap-3"
        >
          <SafeImage
            src={currentUser.avatarUrl}
            alt={currentUser.displayName}
            className="w-11 h-11 rounded-full object-cover shrink-0 ring-2 ring-[#7657F6]/25 dark:ring-[#20C9B5]/30"
          />
          <div className="min-w-0">
            <p className="font-display font-semibold text-sm truncate">
              {currentUser.displayName}{' '}
              <span className="font-sans font-normal text-slate-500 dark:text-slate-400">
                @{currentUser.username}
              </span>
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5 mt-0.5">
              {currentAgeGroup === '15-17' && (
                <Shield
                  className="w-3.5 h-3.5 text-[#0D7366] dark:text-[#20C9B5] shrink-0"
                  aria-hidden="true"
                />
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

        {/* XP Bar */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-slate-700 dark:text-slate-200">
              {t.sidequest.level} {levelInfo.level}
            </span>
            <span className="font-mono tabular-nums text-[#6241E8] dark:text-[#20C9B5]">
              {currentUser.xp} XP
            </span>
          </div>
          <div className="h-2 w-full rounded-full bg-slate-200 dark:bg-[#17152B] overflow-hidden">
            <motion.div
              className="h-full w-full origin-left rounded-full bg-gradient-to-r from-[#7657F6] to-[#20C9B5]"
              initial={false}
              animate={{ scaleX: Math.max(0.02, levelInfo.percent / 100) }}
              transition={SPRING_ORGANIC}
            />
          </div>
        </div>

        {/* Switch Persona Buttons (Demo / Guest mode only) */}
        {!isCloudConnected && (
          <div className="space-y-1.5 pt-1">
            {allProfiles.map((profile) => {
              const selected = profile.id === currentUser.id;
              const { age, ageGroup } = getAgeGroup(profile.birthDate);
              return (
                <motion.button
                  key={profile.id}
                  type="button"
                  whileTap={{ scale: 0.98 }}
                  transition={SPRING_SNAPPY}
                  onClick={() => switchDemoProfile(profile.id)}
                  className={`relative w-full min-h-[40px] px-3 py-2 rounded-xl text-left text-xs flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                    selected
                      ? 'text-[#6241E8] dark:text-white font-semibold'
                      : 'hover:bg-slate-100/80 dark:hover:bg-[#282447]/60 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {selected && (
                    <motion.span
                      layoutId="rail-persona-active"
                      transition={SPRING_SNAPPY}
                      aria-hidden="true"
                      className="absolute inset-0 rounded-xl bg-[#7657F6]/15 dark:bg-[#7657F6]/25 -z-0"
                    />
                  )}
                  <span className="relative z-10 truncate">
                    {profile.displayName} ({age})
                  </span>
                  <span className="relative z-10 font-mono text-[11px] opacity-90 shrink-0">
                    {profile.role === 'admin' ? t.controls.roles.admin : ageGroup}
                  </span>
                </motion.button>
              );
            })}
          </div>
        )}
      </section>

      {/* Notifications */}
      <section className="vibe-card rounded-2xl p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-xs font-semibold tracking-wide text-slate-500 dark:text-slate-400 inline-flex items-center gap-1.5">
            <Bell className="w-3.5 h-3.5" aria-hidden="true" />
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
