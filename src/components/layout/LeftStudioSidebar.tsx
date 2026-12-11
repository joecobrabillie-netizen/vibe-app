import { Plus } from 'lucide-react';
import { useVibe } from '../../context/VibeContext';
import { SafeImage } from '../ui/SafeImage';
import { VibeLogoMark } from '../ui/VibeLogoMark';

const COMMUNITY_THUMBNAILS: Record<string, string> = {
  comm_synth: '/src/assets/images/vibe_post_studio_music_1796588027795.jpg',
  comm_visuals: '/src/assets/images/vibe_community_art_lab_1796588027921.jpg',
};

export function LeftStudioSidebar() {
  const {
    activePillar,
    setActivePillar,
    selectedCommunityId,
    setSelectedCommunityId,
    state: { communities },
    openCreateFor,
    t,
    localize,
  } = useVibe();

  return (
    <aside
      aria-label={t.nav.communityDockLabel}
      className="hidden lg:block sticky top-20"
    >
      {/* Community Icon Dock */}
      <nav
        aria-label={t.nav.communityDockLabel}
        className="w-[68px] shrink-0 vibe-card rounded-2xl py-3 px-2 flex flex-col items-center gap-3"
      >
        <button
          type="button"
          onClick={() => {
            setSelectedCommunityId('all');
            setActivePillar('vibe');
          }}
          title={t.vibe.allCommunities}
          aria-label={t.vibe.allCommunities}
          className={`w-11 h-11 rounded-xl flex items-center justify-center transition-all cursor-pointer ${
            activePillar === 'vibe' && selectedCommunityId === 'all'
              ? 'ring-2 ring-[#FF6B8B] bg-[#1D1B36] shadow-[0_0_20px_-6px_rgba(255,107,139,0.65)]'
              : 'bg-[#F6F6FB] dark:bg-[#1E1A38] hover:scale-105'
          }`}
        >
          <VibeLogoMark className="w-7 h-7" />
        </button>

        <div className="w-8 h-px bg-black/10 dark:bg-white/10" aria-hidden="true" />

        {communities.map((community) => {
          const isSelected = activePillar === 'vibe' && selectedCommunityId === community.id;
          const thumb = COMMUNITY_THUMBNAILS[community.id];
          const shortName = localize(community.name).split(' ')[0];

          return (
            <button
              key={community.id}
              type="button"
              onClick={() => {
                setSelectedCommunityId(isSelected ? 'all' : community.id);
                setActivePillar('vibe');
              }}
              title={localize(community.name)}
              aria-label={localize(community.name)}
              className="group flex flex-col items-center gap-1 w-full cursor-pointer"
            >
              <div
                className={`w-11 h-11 rounded-xl overflow-hidden transition-all flex items-center justify-center ${
                  isSelected
                    ? 'ring-2 ring-[#20C9B5] shadow-[0_0_18px_-4px_rgba(32,201,181,0.65)]'
                    : 'ring-1 ring-black/10 dark:ring-white/12 group-hover:ring-[#7657F6]/60'
                }`}
              >
                {thumb ? (
                  <SafeImage
                    src={thumb}
                    alt={localize(community.name)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div
                    className="w-full h-full flex items-center justify-center text-white font-display font-bold text-xs"
                    style={{
                      background: 'linear-gradient(135deg, #20C9B5 0%, #7657F6 100%)',
                    }}
                  >
                    {shortName.slice(0, 2).toUpperCase()}
                  </div>
                )}
              </div>
              <span className="text-[10px] text-slate-600 dark:text-slate-400 truncate max-w-full leading-tight">
                {shortName}
              </span>
            </button>
          );
        })}

        <button
          type="button"
          onClick={() => openCreateFor('post')}
          title={t.nav.create}
          aria-label={t.nav.create}
          className="w-11 h-11 rounded-xl border border-dashed border-black/20 dark:border-white/20 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:border-[#FF3E8A] hover:text-[#FF3E8A] transition-colors cursor-pointer"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
        </button>
      </nav>
    </aside>
  );
}
