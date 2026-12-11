import { sanitizeUserText } from './vibeRules.ts';

export type BannerPresetId =
  | 'peach-fizz'
  | 'lavender-cloud'
  | 'mint-studio'
  | 'butter-pop'
  | 'sky-candy';

export interface BannerPreset {
  id: BannerPresetId;
  labelFr: string;
  labelEn: string;
  gradientCss: string;
  patternDotColor: string;
  previewBg: string;
}

export const BANNER_PRESETS: readonly BannerPreset[] = [
  {
    id: 'peach-fizz',
    labelFr: 'Pêche & Rose',
    labelEn: 'Peach & Rose',
    gradientCss: 'linear-gradient(135deg, #FFD6E0 0%, #FFE4B8 52%, #FFC4A8 100%)',
    patternDotColor: 'rgba(20, 20, 31, 0.12)',
    previewBg: '#FFD6E0',
  },
  {
    id: 'lavender-cloud',
    labelFr: 'Nuage Lavande',
    labelEn: 'Lavender Cloud',
    gradientCss: 'linear-gradient(135deg, #E4D9FF 0%, #F7D9F2 55%, #D9EAFF 100%)',
    patternDotColor: 'rgba(20, 20, 31, 0.11)',
    previewBg: '#E4D9FF',
  },
  {
    id: 'mint-studio',
    labelFr: 'Atelier Menthe',
    labelEn: 'Mint Studio',
    gradientCss: 'linear-gradient(135deg, #CFFAE8 0%, #FFF3C4 58%, #D8F3FF 100%)',
    patternDotColor: 'rgba(20, 20, 31, 0.11)',
    previewBg: '#CFFAE8',
  },
  {
    id: 'butter-pop',
    labelFr: 'Soleil Crème',
    labelEn: 'Butter Pop',
    gradientCss: 'linear-gradient(135deg, #FFF0B3 0%, #FFD6C9 52%, #FDE2FF 100%)',
    patternDotColor: 'rgba(20, 20, 31, 0.12)',
    previewBg: '#FFF0B3',
  },
  {
    id: 'sky-candy',
    labelFr: 'Ciel Pastel',
    labelEn: 'Sky Candy',
    gradientCss: 'linear-gradient(135deg, #D4F0FF 0%, #E7DDFF 50%, #FFDCE8 100%)',
    patternDotColor: 'rgba(20, 20, 31, 0.11)',
    previewBg: '#D4F0FF',
  },
] as const;

export const STUDIO_AVATAR_PRESETS = [
  {
    label: 'Maya',
    url: '/src/assets/images/avatar_maya_1796588028028.jpg',
  },
  {
    label: 'Léo',
    url: '/src/assets/images/avatar_leo_1796588028238.jpg',
  },
  {
    label: 'Sora',
    url: '/src/assets/images/avatar_sora_1796588028564.jpg',
  },
] as const;

export const SUGGESTED_INTEREST_TAGS: readonly { fr: string; en: string }[] = [
  { fr: 'Synthés', en: 'Synths' },
  { fr: 'Photo argentique', en: 'Film Photo' },
  { fr: 'Sérigraphie', en: 'Screenprint' },
  { fr: 'Skate', en: 'Skate' },
  { fr: 'Design UI', en: 'UI Design' },
  { fr: 'Vinyles', en: 'Vinyl' },
  { fr: 'Illustration', en: 'Illustration' },
  { fr: 'Cinéma indé', en: 'Indie Film' },
  { fr: 'Code créatif', en: 'Creative Code' },
  { fr: 'Fanzines', en: 'Zines' },
  { fr: 'Café & Balades', en: 'Coffee Walks' },
  { fr: 'Mode vintage', en: 'Vintage Style' },
];

export interface TagColorStyle {
  bg: string;
  darkBg: string;
  text: string;
  darkText: string;
}

export const INTEREST_TAG_PALETTE: readonly TagColorStyle[] = [
  { bg: '#FCE7F3', darkBg: '#4A1E3B', text: '#14141F', darkText: '#FBCFE8' },
  { bg: '#EDE9FE', darkBg: '#2F2359', text: '#14141F', darkText: '#DDD6FE' },
  { bg: '#DCFCE7', darkBg: '#163F2E', text: '#14141F', darkText: '#A7F3D0' },
  { bg: '#FEF3C7', darkBg: '#4A3815', text: '#14141F', darkText: '#FDE68A' },
  { bg: '#FFE4D6', darkBg: '#4E261A', text: '#14141F', darkText: '#FED7AA' },
  { bg: '#E0F2FE', darkBg: '#193552', text: '#14141F', darkText: '#BAE6FD' },
];

export const MAX_INTEREST_TAGS = 10;
export const MAX_TAG_LENGTH = 26;
export const MAX_BIO_LENGTH = 240;
export const MAX_LOCATION_LENGTH = 48;
export const MAX_DATA_URL_LENGTH = 450_000;

export function getBannerPreset(presetId?: string): BannerPreset {
  return (
    BANNER_PRESETS.find((preset) => preset.id === presetId) ?? BANNER_PRESETS[0]
  );
}

export function getTagColorStyle(label: string, indexFallback = 0): TagColorStyle {
  const clean = label.trim().toLowerCase();
  if (!clean) return INTEREST_TAG_PALETTE[indexFallback % INTEREST_TAG_PALETTE.length];
  let hash = 0;
  for (let i = 0; i < clean.length; i++) {
    hash = (hash * 31 + clean.charCodeAt(i)) >>> 0;
  }
  return INTEREST_TAG_PALETTE[hash % INTEREST_TAG_PALETTE.length];
}

export function normalizeUsernameInput(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/^@+/, '')
    .replace(/[^a-z0-9._-]/g, '')
    .slice(0, 32);
}

export function normalizeInterestTags(tags: string[]): string[] {
  const seen = new Set<string>();
  const result: string[] = [];

  for (const raw of tags) {
    const cleaned = raw.trim().replace(/\s+/g, ' ').slice(0, MAX_TAG_LENGTH);
    if (!cleaned) continue;
    if (!sanitizeUserText(cleaned).safe) continue;
    const key = cleaned.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(cleaned);
    if (result.length >= MAX_INTEREST_TAGS) break;
  }

  return result;
}

const STREET_KEYWORD_REGEX =
  /\b(rue|avenue|ave|av\.|boulevard|bd|blvd|all[ée]e|impasse|chemin|place|square|quai|route|cours|passage|street|st\.|road|rd\.|lane|ln\.|drive|dr\.|apt\.?|appartement|b[âa]timent|escalier|etage|[ée]tage)\b/i;

const HOUSE_NUMBER_REGEX = /^\s*\d{1,5}[a-z]?\s*,?\s+/i;
const POSTAL_CODE_REGEX = /\b\d{4,6}\b/;

/**
 * Validates an optional broad location (city, region, or country only).
 * Rejects street numbers, street keywords, postal codes, and contact info
 * so precise addresses are never saved or exposed.
 */
export function validateBroadLocation(raw: string): {
  ok: boolean;
  value: string;
  errorKey?: 'preciseAddress' | 'unsafeContactInfo';
} {
  const value = raw.trim().replace(/\s+/g, ' ').slice(0, MAX_LOCATION_LENGTH);
  if (!value) {
    return { ok: true, value: '' };
  }
  if (!sanitizeUserText(value).safe) {
    return { ok: false, value, errorKey: 'unsafeContactInfo' };
  }
  if (
    HOUSE_NUMBER_REGEX.test(value) ||
    STREET_KEYWORD_REGEX.test(value) ||
    POSTAL_CODE_REGEX.test(value)
  ) {
    return { ok: false, value, errorKey: 'preciseAddress' };
  }
  return { ok: true, value };
}

export function isSafeProfileImageUrl(raw: string): boolean {
  const value = raw.trim();
  if (!value) return true;
  if (value.startsWith('/')) {
    return value.length <= 300 && !value.includes('..');
  }
  if (value.startsWith('https://')) {
    return value.length <= 500;
  }
  if (/^data:image\/(jpeg|jpg|png|webp|gif);base64,[a-zA-Z0-9+/=]+$/.test(value)) {
    return value.length <= MAX_DATA_URL_LENGTH;
  }
  return false;
}

export interface ProfileCustomizationDraft {
  username: string;
  displayName: string;
  bio: string;
  avatarUrl: string;
  bannerUrl: string;
  bannerPreset: BannerPresetId;
  locationLabel: string;
  interestTags: string[];
}

export type ProfileValidationErrorKey =
  | 'usernameInvalid'
  | 'displayNameShort'
  | 'bioUnsafe'
  | 'preciseAddress'
  | 'unsafeContactInfo'
  | 'invalidImage';

export function validateProfileCustomizationDraft(
  draft: ProfileCustomizationDraft
): { ok: true; sanitized: ProfileCustomizationDraft } | { ok: false; errorKey: ProfileValidationErrorKey } {
  const cleanUsername = normalizeUsernameInput(draft.username);
  if (cleanUsername.length < 3 || cleanUsername.length > 32) {
    return { ok: false, errorKey: 'usernameInvalid' };
  }

  const cleanDisplayName = draft.displayName.trim().replace(/\s+/g, ' ').slice(0, 60);
  if (cleanDisplayName.length < 2) {
    return { ok: false, errorKey: 'displayNameShort' };
  }
  if (!sanitizeUserText(cleanDisplayName).safe) {
    return { ok: false, errorKey: 'unsafeContactInfo' };
  }

  const cleanBio = draft.bio.trim().slice(0, MAX_BIO_LENGTH);
  if (cleanBio && !sanitizeUserText(cleanBio).safe) {
    return { ok: false, errorKey: 'bioUnsafe' };
  }

  const locationCheck = validateBroadLocation(draft.locationLabel);
  if (!locationCheck.ok) {
    return { ok: false, errorKey: locationCheck.errorKey ?? 'preciseAddress' };
  }

  const cleanAvatar = draft.avatarUrl.trim();
  const cleanBanner = draft.bannerUrl.trim();
  if (!isSafeProfileImageUrl(cleanAvatar) || !isSafeProfileImageUrl(cleanBanner)) {
    return { ok: false, errorKey: 'invalidImage' };
  }

  const preset = getBannerPreset(draft.bannerPreset).id;
  const cleanTags = normalizeInterestTags(draft.interestTags);

  return {
    ok: true,
    sanitized: {
      username: cleanUsername,
      displayName: cleanDisplayName,
      bio: cleanBio,
      avatarUrl: cleanAvatar,
      bannerUrl: cleanBanner,
      bannerPreset: preset,
      locationLabel: locationCheck.value,
      interestTags: cleanTags,
    },
  };
}

export function hasProfileDraftChanges(
  initial: ProfileCustomizationDraft,
  current: ProfileCustomizationDraft
): boolean {
  return (
    initial.username.trim() !== current.username.trim() ||
    initial.displayName.trim() !== current.displayName.trim() ||
    initial.bio.trim() !== current.bio.trim() ||
    initial.avatarUrl.trim() !== current.avatarUrl.trim() ||
    initial.bannerUrl.trim() !== current.bannerUrl.trim() ||
    initial.bannerPreset !== current.bannerPreset ||
    initial.locationLabel.trim() !== current.locationLabel.trim() ||
    initial.interestTags.length !== current.interestTags.length ||
    initial.interestTags.some((tag, i) => tag !== current.interestTags[i])
  );
}
