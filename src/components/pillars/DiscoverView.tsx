import { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { ArrowRight, Compass, Flame, Search, Sparkles, Users } from 'lucide-react';
import { useVibe } from '../../context/VibeContext';
import { useCanHover } from '../../hooks/useCanHover';
import { SPRING_SNAPPY, STAGGER_CONTAINER, STAGGER_ITEM } from '../ui/MotionPrimitives';
import { SafeImage } from '../ui/SafeImage';
import { VibeurBadge } from '../ui/VibeurBadge';

type InterestCategoryFilter = 'all' | 'creative' | 'music' | 'tech' | 'sport' | 'culture';

export function DiscoverView() {
  const {
    currentUser,
    state: { communities, interests, quests, profiles },
    searchQuery: query,
    setSearchQuery: setQuery,
    t,
    localize,
    toggleCommunityMembership,
    setActivePillar,
  } = useVibe();

  const canHover = useCanHover();
  const [category, setCategory] = useState<InterestCategoryFilter>('all');

  const filteredInterests = useMemo(() => {
    const q = query.trim().toLowerCase();
    return interests.filter((item) => {
      if (category !== 'all' && item.category !== category) return false;
      if (!q) return true;
      return localize(item.label).toLowerCase().includes(q);
    });
  }, [interests, category, query, localize]);

  const filteredCommunities = useMemo(() => {
    const q = query.trim().toLowerCase();
    return communities.filter((c) => {
      if (category !== 'all') {
        const matchesCat = c.interestIds.some(
          (id) => interests.find((i) => i.id === id)?.category === category
        );
        if (!matchesCat) return false;
      }
      if (!q) return true;
      return (
        localize(c.name).toLowerCase().includes(q) ||
        localize(c.description).toLowerCase().includes(q)
      );
    });
  }, [communities, interests, category, query, localize]);

  const featuredQuests = useMemo(
    () => quests.filter((q) => !q.isArchived).slice(0, 2),
    [quests]
  );

  const categories: { id: InterestCategoryFilter; label: string }[] = [
    { id: 'all', label: t.discover.allCategories },
    { id: 'creative', label: t.discover.categories.creative },
    { id: 'music', label: t.discover.categories.music },
    { id: 'tech', label: t.discover.categories.tech },
    { id: 'sport', label: t.discover.categories.sport },
    { id: 'culture', label: t.discover.categories.culture },
  ];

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
          <h1 className="font-display text-2xl md:text-3xl font-bold tracking-tight flex items-center gap-2.5">
            <Compass className="w-6 h-6 text-[#FF3E8A]" aria-hidden="true" />
            <span>{t.discover.title}</span>
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300 max-w-xl">
            {t.discover.subtitle}
          </p>
        </div>

        <motion.button
          type="button"
          whileHover={canHover ? { y: -1 } : undefined}
          whileTap={{ scale: 0.96 }}
          transition={SPRING_SNAPPY}
          onClick={() => setActivePillar('vibe')}
          className="min-h-[44px] min-w-[44px] px-4 py-2 rounded-xl text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer touch-manipulation active:scale-95 transition-transform duration-100 shadow-sm md:shadow-[0_6px_18px_-6px_rgba(217,30,107,0.5)]"
          style={{ background: 'linear-gradient(135deg, #D91E6B 0%, #D94826 100%)' }}
        >
          <span>{t.discover.openFeed}</span>
          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
        </motion.button>
      </motion.div>

      {/* Search & Category Filter */}
      <motion.div variants={STAGGER_ITEM} className="vibe-card rounded-2xl p-4 space-y-3">
        <div className="relative">
          <Search
            className="w-4 h-4 text-slate-500 dark:text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <label htmlFor="discover-search" className="sr-only">
            {t.discover.searchPlaceholder}
          </label>
          <input
            id="discover-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.discover.searchPlaceholder}
            className="w-full min-h-[44px] pl-10 pr-4 rounded-xl border border-black/10 dark:border-white/10 bg-[#F6F6FB] dark:bg-[#17152B] text-base sm:text-sm focus:outline-2 focus:outline-[#FF3E8A]"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto flex-nowrap scrollbar-none pb-0.5">
          {categories.map((cat) => {
            const active = category === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                aria-pressed={active}
                onClick={() => setCategory(cat.id)}
                className={`relative min-h-[44px] min-w-[44px] shrink-0 px-3.5 py-2 rounded-lg text-xs font-medium whitespace-nowrap cursor-pointer touch-manipulation active:scale-95 transition-[color,background-color,border-color,transform] duration-100 ${
                  active
                    ? 'text-white'
                    : 'text-slate-600 dark:text-slate-300 hover:text-[#17152B] dark:hover:text-white'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="discover-cat-pill"
                    transition={SPRING_SNAPPY}
                    aria-hidden="true"
                    className="absolute inset-0 rounded-lg"
                    style={{ background: 'linear-gradient(135deg, #D91E6B 0%, #D94826 100%)' }}
                  />
                )}
                <span className="relative z-10">{cat.label}</span>
              </button>
            );
          })}
        </div>
      </motion.div>

      {/* Communities Grid */}
      <section className="space-y-3">
        <h2 className="font-display text-lg font-semibold flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-[#FF3E8A]" aria-hidden="true" />
          <span>{t.vibe.communitiesTitle}</span>
        </h2>

        {filteredCommunities.length === 0 ? (
          <motion.div variants={STAGGER_ITEM} className="vibe-card rounded-2xl p-6 text-center text-sm text-slate-500 dark:text-slate-400">
            {t.discover.noResults}
          </motion.div>
        ) : (
          <motion.div
            variants={STAGGER_CONTAINER}
            className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4"
          >
            {filteredCommunities.map((community) => {
              const isJoined = currentUser.joinedCommunityIds.includes(community.id);
              return (
                <motion.article
                  key={community.id}
                  variants={STAGGER_ITEM}
                  whileHover={canHover ? { y: -2 } : undefined}
                  transition={SPRING_SNAPPY}
                  className="vibe-card vibe-card-interactive rounded-2xl p-5 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <span className="font-mono">/{community.slug}</span>
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <Users className="w-3.5 h-3.5" aria-hidden="true" />
                        {community.memberCount} {t.vibe.members}
                      </span>
                    </div>
                    <h3 className="font-display text-base font-bold">{localize(community.name)}</h3>
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                      {localize(community.description)}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-black/6 dark:border-white/8 flex items-center justify-between gap-3">
                    <span className="text-xs font-medium text-[#0D7366] dark:text-[#20C9B5]">
                      {community.isMinorSafe
                        ? t.admin.communitySafety.minorSafe
                        : t.admin.communitySafety.adultOnly}
                    </span>
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.94 }}
                      transition={SPRING_SNAPPY}
                      onClick={() => toggleCommunityMembership(community.id)}
                      className={`min-h-[44px] min-w-[44px] px-4 rounded-xl text-xs font-semibold cursor-pointer touch-manipulation active:scale-95 transition-[color,background-color,border-color,transform] duration-100 inline-flex items-center justify-center ${
                        isJoined
                          ? 'bg-[#20C9B5]/15 text-[#0D7366] dark:text-[#20C9B5]'
                          : 'text-white'
                      }`}
                      style={
                        isJoined
                          ? undefined
                          : { background: 'linear-gradient(135deg, #D91E6B 0%, #D94826 100%)' }
                      }
                    >
                      {isJoined ? t.vibe.joined : t.vibe.join}
                    </motion.button>
                  </div>
                </motion.article>
              );
            })}
          </motion.div>
        )}
      </section>

      {/* Interests & Featured Quests */}
      <motion.div variants={STAGGER_CONTAINER} className="grid grid-cols-1 md:grid-cols-2 gap-3 md:gap-4">
        <motion.section variants={STAGGER_ITEM} className="vibe-card rounded-2xl p-5 space-y-3">
          <h2 className="font-display text-base font-semibold">{t.vibe.yourInterests}</h2>
          <p className="text-xs font-medium text-slate-700 dark:text-slate-200 leading-relaxed">
            {filteredInterests.length === 0
              ? t.discover.noResults
              : filteredInterests.map((interest) => localize(interest.label)).join(' · ')}
          </p>
        </motion.section>

        <motion.section variants={STAGGER_ITEM} className="vibe-card rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-base font-semibold flex items-center gap-1.5">
              <Flame className="w-4 h-4 text-[#FF8C42]" aria-hidden="true" />
              <span>{t.discover.featuredQuestsTitle}</span>
            </h2>
            <button
              type="button"
              onClick={() => setActivePillar('sidequest')}
              className="min-h-[44px] min-w-[44px] px-2 text-xs font-medium text-[#C81E4B] dark:text-[#FF7A96] hover:underline cursor-pointer inline-flex items-center justify-end touch-manipulation active:scale-95 transition-transform duration-100"
            >
              {t.discover.openQuests}
            </button>
          </div>
          <div className="divide-y divide-black/6 dark:divide-white/8">
            {featuredQuests.map((q) => (
              <div key={q.id} className="py-2 first:pt-0 last:pb-0 flex items-center justify-between gap-3">
                <span className="text-xs font-medium truncate">{localize(q.title)}</span>
                <span className="font-mono text-xs tabular-nums text-[#0D7366] dark:text-[#20C9B5] shrink-0">
                  +{q.xpReward} XP
                </span>
              </div>
            ))}
          </div>
        </motion.section>
      </motion.div>

      {/* Active Creators */}
      <motion.section variants={STAGGER_ITEM} className="vibe-card rounded-2xl p-5 space-y-3">
        <h2 className="font-display text-base font-semibold">{t.discover.creatorsTitle}</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {profiles.map((p) => (
            <div
              key={p.id}
              className="flex items-center gap-3 p-3 rounded-xl bg-[#F6F6FB] dark:bg-[#17152B] border border-black/5 dark:border-white/8"
            >
              <SafeImage
                src={p.avatarUrl}
                alt={p.displayName}
                className="w-10 h-10 rounded-full object-cover shrink-0"
              />
              <div className="min-w-0">
                <p className="font-display text-sm font-semibold flex items-center gap-1.5">
                  <span className="truncate">{p.displayName}</span>
                  <VibeurBadge xp={p.xp} size="sm" ariaLabel={t.sidequest.vibeurBadgeAria} />
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                  {p.city} · {p.xp} XP
                </p>
              </div>
            </div>
          ))}
        </div>
      </motion.section>
    </motion.div>
  );
}
