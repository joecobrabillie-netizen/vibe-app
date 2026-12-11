import { ReactNode } from 'react';
import { MapPin, Pencil, Sparkles } from 'lucide-react';
import { motion } from 'motion/react';
import { BannerPresetId } from '../../logic/profileCustomization';
import { SafeImage } from '../ui/SafeImage';
import { SPRING_SNAPPY } from '../ui/MotionPrimitives';
import { VibeurBadge } from '../ui/VibeurBadge';

const BANNER_PRESET_CLASSES: Record<
  BannerPresetId,
  {
    bg: string;
    orbA: string;
    orbB: string;
    spark: string;
  }
> = {
  'peach-fizz': {
    bg: 'bg-gradient-to-br from-[#FFD6E0] via-[#FFE4B8] to-[#FFC4A8] dark:from-[#5D2940] dark:via-[#5C3D26] dark:to-[#5A2D28]',
    orbA: 'bg-[#FFF5D6]/80 dark:bg-[#FFD6E0]/20',
    orbB: 'bg-[#FF9BB8]/45 dark:bg-[#FF8C66]/20',
    spark: 'text-[#14141F]/65 dark:text-[#FFE4B8]/80',
  },
  'lavender-cloud': {
    bg: 'bg-gradient-to-br from-[#E4D9FF] via-[#F7D9F2] to-[#D9EAFF] dark:from-[#362861] dark:via-[#512953] dark:to-[#243B5E]',
    orbA: 'bg-[#FFFFFF]/70 dark:bg-[#E4D9FF]/20',
    orbB: 'bg-[#B99BFF]/40 dark:bg-[#F7D9F2]/18',
    spark: 'text-[#14141F]/65 dark:text-[#DDD6FE]/80',
  },
  'mint-studio': {
    bg: 'bg-gradient-to-br from-[#CFFAE8] via-[#FFF3C4] to-[#D8F3FF] dark:from-[#174638] dark:via-[#4A401D] dark:to-[#1B3E52]',
    orbA: 'bg-[#FFFFFF]/70 dark:bg-[#CFFAE8]/18',
    orbB: 'bg-[#6EE7B7]/45 dark:bg-[#7DD3FC]/20',
    spark: 'text-[#14141F]/65 dark:text-[#A7F3D0]/80',
  },
  'butter-pop': {
    bg: 'bg-gradient-to-br from-[#FFF0B3] via-[#FFD6C9] to-[#FDE2FF] dark:from-[#54421A] dark:via-[#5B2E26] dark:to-[#4B2654]',
    orbA: 'bg-[#FFFFFF]/75 dark:bg-[#FFF0B3]/20',
    orbB: 'bg-[#FDBA74]/45 dark:bg-[#F5D0FE]/20',
    spark: 'text-[#14141F]/65 dark:text-[#FDE68A]/80',
  },
  'sky-candy': {
    bg: 'bg-gradient-to-br from-[#D4F0FF] via-[#E7DDFF] to-[#FFDCE8] dark:from-[#1A3D57] dark:via-[#362B61] dark:to-[#56253E]',
    orbA: 'bg-[#FFFFFF]/75 dark:bg-[#D4F0FF]/20',
    orbB: 'bg-[#93C5FD]/45 dark:bg-[#FBCFE8]/20',
    spark: 'text-[#14141F]/65 dark:text-[#BAE6FD]/80',
  },
};

export const TAG_PALETTE_CLASSES = [
  'bg-[#FCE7F3] text-[#14141F] dark:bg-[#4A1E3B] dark:text-[#FBCFE8]',
  'bg-[#EDE9FE] text-[#14141F] dark:bg-[#2F2359] dark:text-[#DDD6FE]',
  'bg-[#DCFCE7] text-[#14141F] dark:bg-[#163F2E] dark:text-[#A7F3D0]',
  'bg-[#FEF3C7] text-[#14141F] dark:bg-[#4A3815] dark:text-[#FDE68A]',
  'bg-[#FFE4D6] text-[#14141F] dark:bg-[#4E261A] dark:text-[#FED7AA]',
  'bg-[#E0F2FE] text-[#14141F] dark:bg-[#193552] dark:text-[#BAE6FD]',
] as const;

export function getTagClassName(label: string, indexFallback = 0): string {
  const clean = label.trim().toLowerCase();
  if (!clean) return TAG_PALETTE_CLASSES[indexFallback % TAG_PALETTE_CLASSES.length];
  let hash = 0;
  for (let i = 0; i < clean.length; i++) {
    hash = (hash * 31 + clean.charCodeAt(i)) >>> 0;
  }
  return TAG_PALETTE_CLASSES[hash % TAG_PALETTE_CLASSES.length];
}

export function getBannerPresetClass(presetId?: string): {
  bg: string;
  orbA: string;
  orbB: string;
  spark: string;
} {
  if (presetId && presetId in BANNER_PRESET_CLASSES) {
    return BANNER_PRESET_CLASSES[presetId as BannerPresetId];
  }
  return BANNER_PRESET_CLASSES['peach-fizz'];
}

interface ProfileIdentityCardProps {
  displayName: string;
  username: string;
  bio: string;
  avatarUrl: string;
  bannerUrl?: string;
  bannerPreset?: BannerPresetId;
  locationLabel?: string;
  interestTags: string[];
  age: number;
  yearsOldLabel: string;
  rankLabel: string;
  isCertified: boolean;
  vibeurCertifiedLabel: string;
  vibeurBadgeAria: string;
  editButtonLabel?: string;
  onEditClick?: () => void;
  previewBadgeLabel?: string;
  canHover?: boolean;
  footer?: ReactNode;
}

export function ProfileIdentityCard({
  displayName,
  username,
  bio,
  avatarUrl,
  bannerUrl,
  bannerPreset = 'peach-fizz',
  locationLabel,
  interestTags,
  age,
  yearsOldLabel,
  rankLabel,
  isCertified,
  vibeurCertifiedLabel,
  vibeurBadgeAria,
  editButtonLabel,
  onEditClick,
  previewBadgeLabel,
  canHover = false,
  footer,
}: ProfileIdentityCardProps) {
  const presetVisual = getBannerPresetClass(bannerPreset);
  const trimmedLocation = locationLabel?.trim() ?? '';
  const hasBannerImage = Boolean(bannerUrl?.trim());

  return (
    <section className="vibe-card relative overflow-hidden rounded-2xl bg-[#FFFDF9] dark:bg-[#18162A]">
      {/* Customizable Banner */}
      <div
        data-testid="profile-banner"
        data-banner-preset={bannerPreset}
        className={`relative h-28 sm:h-36 w-full overflow-hidden border-b-2 border-[#14141F] dark:border-white/15 ${
          hasBannerImage ? 'bg-[#FAF6F0] dark:bg-[#1D1B2E]' : presetVisual.bg
        }`}
      >
        {hasBannerImage ? (
          <img
            src={bannerUrl}
            alt=""
            className="w-full h-full object-cover"
            loading="lazy"
            decoding="async"
          />
        ) : (
          <div aria-hidden="true" className="absolute inset-0 pointer-events-none overflow-hidden">
            <div
              className={`absolute -top-8 -left-6 w-32 h-32 rounded-full border-2 border-[#14141F]/15 dark:border-white/15 ${presetVisual.orbA}`}
            />
            <div
              className={`absolute -bottom-10 right-10 w-36 h-36 rounded-full border-2 border-[#14141F]/15 dark:border-white/15 ${presetVisual.orbB}`}
            />
            <div className="absolute top-4 right-5 flex items-center gap-1.5 opacity-80">
              <Sparkles className={`w-4 h-4 ${presetVisual.spark}`} />
            </div>
          </div>
        )}

        {previewBadgeLabel && (
          <span className="absolute top-3 left-3 px-2.5 py-1 rounded-lg border-2 border-[#14141F] bg-[#FFFDF9] text-[#14141F] text-[11px] font-bold shadow-[2px_2px_0_#14141F]">
            {previewBadgeLabel}
          </span>
        )}
      </div>

      {/* Body with overlapping avatar */}
      <div className="px-5 sm:px-6 pb-6">
        <div className="relative flex flex-wrap items-end justify-between gap-3 -mt-10 sm:-mt-12 mb-4">
          <div className="relative shrink-0">
            <SafeImage
              src={avatarUrl}
              alt={displayName}
              className="w-20 h-20 sm:w-24 sm:h-24 rounded-full object-cover border-[3px] border-[#14141F] dark:border-white/30 bg-[#FAF6F0] dark:bg-[#17152B] shadow-[3px_3px_0_#14141F] dark:shadow-[3px_3px_0_rgba(0,0,0,0.6)]"
            />
          </div>

          {onEditClick && editButtonLabel && (
            <motion.button
              type="button"
              whileHover={canHover ? { y: -1 } : undefined}
              whileTap={{ scale: 0.96 }}
              transition={SPRING_SNAPPY}
              onClick={onEditClick}
              className="vibe-btn-brutal min-h-[44px] px-4 py-2 rounded-xl bg-[#FFE4B8] dark:bg-[#2F2359] text-[#14141F] dark:text-[#F5F3FF] text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer touch-manipulation active:scale-95"
            >
              <Pencil className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{editButtonLabel}</span>
            </motion.button>
          )}
        </div>

        <div className="space-y-2.5">
          <div className="space-y-1">
            <h2 className="font-display text-xl sm:text-2xl font-bold flex items-center gap-2 flex-wrap">
              <span>{displayName}</span>
              <VibeurBadge
                certified={isCertified}
                showLabel={isCertified}
                label={vibeurCertifiedLabel}
                size="md"
                ariaLabel={vibeurBadgeAria}
              />
              <span className="font-sans text-sm font-medium text-slate-600 dark:text-slate-400">
                @{username}
              </span>
            </h2>

            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
              <span>
                {age} {yearsOldLabel}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-medium">{rankLabel}</span>
              {trimmedLocation && (
                <>
                  <span aria-hidden="true">·</span>
                  <span
                    data-testid="profile-location"
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg border-[1.5px] border-[#14141F] dark:border-white/20 bg-[#FAF6F0] dark:bg-[#25223C] text-[#14141F] dark:text-slate-100 font-semibold shadow-[1.5px_1.5px_0_#14141F] dark:shadow-none"
                  >
                    <MapPin className="w-3 h-3 shrink-0 text-[#FF5A5F] dark:text-[#FF8C66]" aria-hidden="true" />
                    <span>{trimmedLocation}</span>
                  </span>
                </>
              )}
            </div>
          </div>

          {bio.trim() && (
            <p
              data-testid="profile-bio"
              className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed whitespace-pre-line"
            >
              {bio}
            </p>
          )}

          {interestTags.length > 0 && (
            <div
              data-testid="profile-interest-tags"
              className="flex flex-wrap gap-2 pt-1.5"
            >
              {interestTags.map((tag, idx) => (
                <span
                  key={`${tag.toLowerCase()}-${idx}`}
                  className={`inline-flex items-center px-2.5 py-1 rounded-lg border-[1.5px] border-[#14141F] dark:border-white/20 text-xs font-bold shadow-[2px_2px_0_#14141F] dark:shadow-[2px_2px_0_rgba(0,0,0,0.45)] ${getTagClassName(
                    tag,
                    idx
                  )}`}
                >
                  {tag}
                </span>
              ))}
            </div>
          )}
        </div>

        {footer && <div className="mt-5">{footer}</div>}
      </div>
    </section>
  );
}
