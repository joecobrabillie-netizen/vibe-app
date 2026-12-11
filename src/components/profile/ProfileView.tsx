import { motion } from 'motion/react';
import { Award, Check, Globe, LogOut, Moon, Shield, ShieldCheck, Sun, UserX, Zap } from 'lucide-react';
import { useVibe } from '../../context/VibeContext';
import { useCanHover } from '../../hooks/useCanHover';
import { evaluateUnlockedAchievements, getAgeGroup, getRankFromXP } from '../../logic/vibeRules';
import { SafeImage } from '../ui/SafeImage';
import { PWAInstallCard } from '../pwa/PWAInstallCard';
import { SPRING_SNAPPY } from '../ui/MotionPrimitives';
import { VibeurBadge } from '../ui/VibeurBadge';

export function ProfileView() {
  const {
    currentUser,
    state: { profiles: allProfiles, interests, achievements },
    completedQuestsCount,
    userPostsCount,
    theme,
    locale,
    t,
    localize,
    toggleInterest,
    updateDmPolicy,
    unblockUser,
    toggleTheme,
    toggleLocale,
    switchDemoProfile,
    setActivePillar,
    pendingReportsCount,
    signOutToWelcome,
    grantDemoXp,
    isCloudConnected,
  } = useVibe();

  const rankStatus = getRankFromXP(currentUser.xp);
  const unlockedIds = evaluateUnlockedAchievements(
    achievements,
    currentUser.xp,
    completedQuestsCount,
    userPostsCount
  );
  const canHover = useCanHover();
  const blockedProfiles = allProfiles.filter((p) => currentUser.blockedUserIds.includes(p.id));
  const { age: currentAge, ageGroup: currentAgeGroup } = getAgeGroup(currentUser.birthDate);
  const isMinor = currentAgeGroup === '15-17';

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="font-display text-2xl md:text-3xl font-bold tracking-tight">
            {t.profile.title}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300">{t.profile.subtitle}</p>
        </div>

        <motion.button
          type="button"
          whileHover={canHover ? { y: -1 } : undefined}
          whileTap={{ scale: 0.96 }}
          transition={SPRING_SNAPPY}
          onClick={signOutToWelcome}
          className="min-h-[44px] min-w-[44px] px-4 py-2 rounded-xl border border-[#FF6688]/30 bg-[#FF6688]/10 hover:bg-[#FF6688]/18 text-xs sm:text-sm font-semibold text-[#C81E4B] dark:text-[#FF7A96] inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 transition-[color,background-color,border-color,transform] duration-100 cursor-pointer touch-manipulation active:scale-95"
        >
          <LogOut className="w-4 h-4" aria-hidden="true" />
          <span>{t.auth.signOutBtn}</span>
        </motion.button>
      </div>

      {/* Mobile Quick Controls (since RightContextRail is hidden below lg) */}
      <section className="lg:hidden vibe-card rounded-2xl p-4 space-y-3">
        <div className="flex items-center gap-2">
          <motion.button
            type="button"
            whileTap={{ scale: 0.96 }}
            transition={SPRING_SNAPPY}
            onClick={toggleTheme}
            className="min-h-[44px] min-w-[44px] flex-1 px-3 rounded-xl border border-black/10 dark:border-white/10 bg-[#F6F6FB] dark:bg-[#17152B] text-xs font-medium inline-flex items-center justify-center gap-2 cursor-pointer touch-manipulation active:scale-95 transition-transform duration-100"
          >
            {theme === 'dark' ? (
              <Sun className="w-4 h-4 text-[#20C9B5]" aria-hidden="true" />
            ) : (
              <Moon className="w-4 h-4 text-[#6241E8]" aria-hidden="true" />
            )}
            <span>{theme === 'dark' ? t.controls.lightMode : t.controls.darkMode}</span>
          </motion.button>
          <motion.button
            type="button"
            whileTap={{ scale: 0.96 }}
            transition={SPRING_SNAPPY}
            onClick={toggleLocale}
            className="min-h-[44px] min-w-[44px] px-4 rounded-xl border border-black/10 dark:border-white/10 bg-[#F6F6FB] dark:bg-[#17152B] text-xs font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer touch-manipulation active:scale-95 transition-transform duration-100"
          >
            <Globe className="w-4 h-4" aria-hidden="true" />
            <span className="font-mono uppercase">{locale}</span>
          </motion.button>
        </div>

        {!isCloudConnected && (
          <div className="flex flex-wrap gap-1.5">
            {allProfiles.map((p) => {
              const { age } = getAgeGroup(p.birthDate);
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => switchDemoProfile(p.id)}
                  className={`min-h-[44px] min-w-[44px] px-3 rounded-lg text-xs font-medium cursor-pointer transition-[color,background-color,border-color,transform] duration-100 touch-manipulation active:scale-95 ${
                    p.id === currentUser.id
                      ? 'bg-[#7657F6] text-white'
                      : 'bg-[#F6F6FB] dark:bg-[#17152B] text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {p.displayName} ({age})
                </button>
              );
            })}
          </div>
        )}

        {(currentUser.role === 'admin' || currentUser.role === 'moderator') && (
          <motion.button
            type="button"
            whileTap={{ scale: 0.97 }}
            transition={SPRING_SNAPPY}
            onClick={() => setActivePillar('admin')}
            className="w-full min-h-[44px] px-3.5 rounded-xl border border-black/10 dark:border-white/10 bg-[#F6F6FB] dark:bg-[#17152B] text-xs font-semibold flex items-center justify-between gap-2 cursor-pointer touch-manipulation active:scale-95 transition-transform duration-100"
          >
            <span className="inline-flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#C81E5A] dark:text-[#FF7A96]" aria-hidden="true" />
              <span>{t.profile.openAdminPanel}</span>
            </span>
            {pendingReportsCount > 0 && (
              <span className="font-mono text-xs tabular-nums text-[#C81E4B] dark:text-[#FF8C42]">
                ({pendingReportsCount})
              </span>
            )}
          </motion.button>
        )}

        <button
          type="button"
          onClick={() => grantDemoXp(1000)}
          className="w-full min-h-[44px] px-3 py-1.5 rounded-xl border-2 border-[#14141F] dark:border-white/25 bg-gradient-to-r from-[#FF3E8A]/15 via-[#FF6B5A]/15 to-[#FF962E]/20 text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer touch-manipulation active:scale-95 transition-transform duration-100"
        >
          <Zap className="w-3.5 h-3.5 text-[#FF4D8D]" aria-hidden="true" />
          <span>{t.controls.demoAddXp}</span>
        </button>
      </section>

      <div className="lg:hidden">
        <PWAInstallCard />
      </div>

      {/* Identity Card */}
      <section className="vibe-card relative overflow-hidden rounded-2xl p-6 space-y-5">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-br from-[#7657F6]/6 via-transparent to-[#20C9B5]/6"
        />
        <div className="relative flex flex-wrap items-center gap-4">
          <SafeImage
            src={currentUser.avatarUrl}
            alt={currentUser.displayName}
            className="w-16 h-16 rounded-full object-cover ring-2 ring-[#7657F6]/30 dark:ring-[#20C9B5]/35"
          />
          <div className="space-y-1">
            <h2 className="font-display text-xl font-bold flex items-center gap-2 flex-wrap">
              <span>{currentUser.displayName}</span>
              <VibeurBadge
                certified={rankStatus.isCertified}
                showLabel={rankStatus.isCertified}
                label={t.sidequest.vibeurCertifiedBadge}
                size="md"
                ariaLabel={t.sidequest.vibeurBadgeAria}
              />
              <span className="font-sans text-sm font-normal text-slate-500 dark:text-slate-400">
                @{currentUser.username}
              </span>
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {currentAge} {t.common.yearsOld} · {currentUser.city} ·{' '}
              {localize(rankStatus.currentRank.label)}
            </p>
            <p className="text-sm text-slate-700 dark:text-slate-200 pt-1">
              {localize(currentUser.bio)}
            </p>
          </div>
        </div>

        <div className="relative grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4 pt-4 border-t border-black/6 dark:border-white/8">
          <div className="flex sm:block items-center justify-between">
            <span className="block text-xs text-slate-500 dark:text-slate-400">
              {t.profile.statsXp}
            </span>
            <span className="font-display text-xl font-bold tabular-nums">{currentUser.xp}</span>
          </div>
          <div className="flex sm:block items-center justify-between">
            <span className="block text-xs text-slate-500 dark:text-slate-400">
              {t.profile.statsQuests}
            </span>
            <span className="font-display text-xl font-bold tabular-nums">
              {completedQuestsCount}
            </span>
          </div>
          <div className="flex sm:block items-center justify-between">
            <span className="block text-xs text-slate-500 dark:text-slate-400">
              {t.profile.statsCommunities}
            </span>
            <span className="font-display text-xl font-bold tabular-nums">
              {currentUser.joinedCommunityIds.length}
            </span>
          </div>
        </div>
      </section>

      {/* Age-Based Safety & 15-17 Protection */}
      <section className="vibe-card rounded-2xl p-5 space-y-4">
        <div className="flex items-start gap-3">
          <Shield
            className={`w-5 h-5 shrink-0 mt-0.5 ${
              isMinor ? 'text-[#0D7366] dark:text-[#20C9B5]' : 'text-[#6241E8] dark:text-[#B3A1FF]'
            }`}
            aria-hidden="true"
          />
          <div className="space-y-1">
            <h2 className="font-display text-base font-semibold">
              {isMinor ? t.profile.minorSafetyActive : t.profile.ageSafetyTitle}
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              {isMinor ? t.profile.minorSafetyDesc : t.profile.standardSafetyDesc}
            </p>
          </div>
        </div>

        <div className="pt-2 space-y-2">
          <span className="block text-xs font-medium text-slate-500 dark:text-slate-400">
            {t.profile.dmPolicyLabel}
          </span>
          {isMinor ? (
            <p className="text-xs font-semibold text-[#0D7366] dark:text-[#20C9B5]">
              {t.profile.dmRestricted}
            </p>
          ) : (
            <div className="flex flex-wrap gap-2">
              <motion.button
                type="button"
                whileTap={{ scale: 0.96 }}
                transition={SPRING_SNAPPY}
                onClick={() => updateDmPolicy('mutuals_only')}
                className={`min-h-[44px] min-w-[44px] px-3.5 py-2 rounded-xl text-xs font-medium cursor-pointer transition-[color,background-color,border-color,transform] duration-100 touch-manipulation active:scale-95 ${
                  currentUser.dmPolicy === 'mutuals_only'
                    ? 'bg-[#7657F6] text-white'
                    : 'bg-[#F6F6FB] dark:bg-[#17152B] text-slate-600 dark:text-slate-300'
                }`}
              >
                {t.profile.dmMutuals}
              </motion.button>
              <motion.button
                type="button"
                whileTap={{ scale: 0.96 }}
                transition={SPRING_SNAPPY}
                onClick={() => updateDmPolicy('community_members')}
                className={`min-h-[44px] min-w-[44px] px-3.5 py-2 rounded-xl text-xs font-medium cursor-pointer transition-[color,background-color,border-color,transform] duration-100 touch-manipulation active:scale-95 ${
                  currentUser.dmPolicy === 'community_members'
                    ? 'bg-[#7657F6] text-white'
                    : 'bg-[#F6F6FB] dark:bg-[#17152B] text-slate-600 dark:text-slate-300'
                }`}
              >
                {t.profile.dmCommunity}
              </motion.button>
            </div>
          )}
        </div>
      </section>

      {/* Interests Picker */}
      <section className="vibe-card rounded-2xl p-5 space-y-3">
        <div className="space-y-0.5">
          <h2 className="font-display text-base font-semibold">{t.profile.interestsTitle}</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">{t.profile.interestsHint}</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-2.5 pt-1">
          {interests.map((interest) => {
            const active = currentUser.interests.includes(interest.id);
            return (
              <motion.button
                key={interest.id}
                type="button"
                aria-pressed={active}
                whileTap={{ scale: 0.96 }}
                transition={SPRING_SNAPPY}
                onClick={() => toggleInterest(interest.id)}
                className={`min-h-[44px] px-3.5 py-2 rounded-xl border text-xs font-medium flex items-center justify-between gap-2 transition-[color,background-color,border-color,transform] duration-100 cursor-pointer touch-manipulation active:scale-95 ${
                  active
                    ? 'border-[#7657F6] bg-[#7657F6]/12 text-[#6241E8] dark:border-[#20C9B5] dark:bg-[#20C9B5]/15 dark:text-[#20C9B5]'
                    : 'border-black/10 dark:border-white/10 text-slate-600 dark:text-slate-300 hover:border-[#7657F6]/40'
                }`}
              >
                <span className="truncate">{localize(interest.label)}</span>
                {active && (
                  <motion.span
                    initial={{ scale: 0.5, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={SPRING_SNAPPY}
                    className="shrink-0"
                  >
                    <Check className="w-3.5 h-3.5" aria-hidden="true" />
                  </motion.span>
                )}
              </motion.button>
            );
          })}
        </div>
      </section>

      {/* Achievements */}
      <section className="vibe-card rounded-2xl p-5 space-y-3">
        <h2 className="font-display text-base font-semibold flex items-center gap-2">
          <Award className="w-4 h-4 text-[#6241E8] dark:text-[#20C9B5]" aria-hidden="true" />
          <span>{t.profile.achievementsTitle}</span>
        </h2>
        <div className="divide-y divide-black/6 dark:divide-white/8">
          {achievements.map((badge) => {
            const unlocked = unlockedIds.includes(badge.id);
            return (
              <div key={badge.id} className="py-2.5 flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-medium">{localize(badge.title)}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {localize(badge.description)}
                  </p>
                </div>
                <span
                  className={`text-xs font-medium shrink-0 ${
                    unlocked ? 'text-[#0D7366] dark:text-[#20C9B5]' : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {unlocked ? t.sidequest.unlocked : t.sidequest.locked}
                </span>
              </div>
            );
          })}
        </div>
      </section>

      {/* Blocked Users */}
      <section className="vibe-card rounded-2xl p-5 space-y-3">
        <h2 className="font-display text-base font-semibold flex items-center gap-2">
          <UserX className="w-4 h-4 text-[#C81E4B] dark:text-[#FF7A96]" aria-hidden="true" />
          <span>{t.profile.blockedUsersTitle}</span>
        </h2>
        {blockedProfiles.length === 0 ? (
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {t.profile.noBlockedUsers}
          </p>
        ) : (
          <div className="space-y-2">
            {blockedProfiles.map((bp) => (
              <div
                key={bp.id}
                className="flex items-center justify-between gap-3 py-2 border-b last:border-b-0 border-black/6 dark:border-white/8"
              >
                <span className="text-sm font-medium">
                  {bp.displayName} (@{bp.username})
                </span>
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.95 }}
                  transition={SPRING_SNAPPY}
                  onClick={() => unblockUser(bp.id)}
                  className="min-h-[44px] min-w-[44px] px-3.5 rounded-lg border border-black/10 dark:border-white/15 text-xs font-medium cursor-pointer touch-manipulation active:scale-95 transition-transform duration-100"
                >
                  {t.profile.unblockUser}
                </motion.button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
