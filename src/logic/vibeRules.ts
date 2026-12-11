import {
  Achievement,
  AgeGroup,
  DailyXpCounter,
  Locale,
  ModerationLog,
  PollOption,
  Profile,
  QuestDifficulty,
  SensitivityLevel,
  UserRole,
} from '../types/vibe';

export interface LevelProgress {
  level: number;
  currentLevelXp: number;
  nextLevelXp: number;
  xpIntoLevel: number;
  xpNeededForNext: number;
  percent: number;
}

export function calculateLevelFromXp(xp: number): number {
  const safeXp = Math.max(0, Math.floor(xp));
  return Math.floor(Math.sqrt(safeXp / 100)) + 1;
}

export function getXpFloorForLevel(level: number): number {
  const safeLevel = Math.max(1, Math.floor(level));
  return (safeLevel - 1) * (safeLevel - 1) * 100;
}

export function getLevelProgress(xp: number): LevelProgress {
  const safeXp = Math.max(0, Math.floor(xp));
  const level = calculateLevelFromXp(safeXp);
  const currentLevelXp = getXpFloorForLevel(level);
  const nextLevelXp = getXpFloorForLevel(level + 1);
  const span = Math.max(1, nextLevelXp - currentLevelXp);
  const xpIntoLevel = safeXp - currentLevelXp;
  const xpNeededForNext = nextLevelXp - safeXp;
  const percent = Math.min(100, Math.max(0, Math.round((xpIntoLevel / span) * 100)));

  return {
    level,
    currentLevelXp,
    nextLevelXp,
    xpIntoLevel,
    xpNeededForNext,
    percent,
  };
}

export function getQuestXpByDifficulty(difficulty: QuestDifficulty): number {
  switch (difficulty) {
    case 'easy':
      return 60;
    case 'medium':
      return 120;
    case 'hard':
      return 220;
  }
}

export function evaluateUnlockedAchievements(
  achievements: Achievement[],
  xp: number,
  completedQuestsCount: number,
  postsCount: number
): string[] {
  return achievements
    .filter((badge) => {
      const xpOk = badge.xpThreshold !== undefined ? xp >= badge.xpThreshold : true;
      const questsOk =
        badge.questsRequired !== undefined ? completedQuestsCount >= badge.questsRequired : true;
      const postsOk = badge.postsRequired !== undefined ? postsCount >= badge.postsRequired : true;
      return xpOk && questsOk && postsOk;
    })
    .map((badge) => badge.id);
}

/**
 * Safety & Age-Based Access Rules (15-17 Minor Protection)
 */
export function getAgeGroup(
  birthDate: string,
  now: Date = new Date()
): { age: number; ageGroup: AgeGroup } {
  const parts = birthDate.split('-').map(Number);
  const birthYear = parts[0];
  const birthMonth = parts[1];
  const birthDay = parts[2];

  if (
    parts.length !== 3 ||
    !Number.isInteger(birthYear) ||
    !Number.isInteger(birthMonth) ||
    !Number.isInteger(birthDay)
  ) {
    return { age: 0, ageGroup: '15-17' };
  }

  const currentYear = now.getUTCFullYear();
  const currentMonth = now.getUTCMonth() + 1;
  const currentDay = now.getUTCDate();

  let age = currentYear - birthYear;
  if (currentMonth < birthMonth || (currentMonth === birthMonth && currentDay < birthDay)) {
    age -= 1;
  }
  const safeAge = Math.max(0, age);
  return {
    age: safeAge,
    ageGroup: safeAge < 18 ? '15-17' : '18-30',
  };
}

export function canAccessContentForAge(
  ageGroup: AgeGroup,
  sensitivity: SensitivityLevel
): boolean {
  if (sensitivity === 'mature_18_plus' && ageGroup === '15-17') {
    return false;
  }
  return true;
}

export function canReceiveDirectMessage(
  sender: Profile,
  recipient: Profile,
  hasSharedCommunity: boolean,
  now: Date = new Date()
): boolean {
  if (sender.isSuspended || recipient.isSuspended) return false;
  if (recipient.blockedUserIds.includes(sender.id)) return false;
  if (sender.blockedUserIds.includes(recipient.id)) return false;

  const { ageGroup } = getAgeGroup(recipient.birthDate, now);

  // Never allow open messaging from strangers to 15-17 minors
  if (ageGroup === '15-17') {
    return recipient.friendIds.includes(sender.id);
  }

  if (recipient.dmPolicy === 'mutuals_only') {
    return recipient.friendIds.includes(sender.id);
  }
  if (recipient.dmPolicy === 'community_members') {
    return recipient.friendIds.includes(sender.id) || hasSharedCommunity;
  }
  return false;
}

export const MAX_DM_BODY_LENGTH = 500;

export function hasSharedCommunity(
  userA: Pick<Profile, 'joinedCommunityIds'>,
  userB: Pick<Profile, 'joinedCommunityIds'>
): boolean {
  return userA.joinedCommunityIds.some((id) => userB.joinedCommunityIds.includes(id));
}

export function makeDmThreadId(userA: string, userB: string): string {
  const safeA = userA.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 60);
  const safeB = userB.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 60);
  return [safeA, safeB].sort().join('__').slice(0, 128);
}

export function isContentVisibleToUser<
  T extends { authorId?: string; status: string; sensitivity?: SensitivityLevel }
>(item: T, user: Profile, now: Date = new Date()): boolean {
  if (item.status !== 'active') return false;
  if (item.authorId && user.blockedUserIds.includes(item.authorId)) return false;
  const { ageGroup } = getAgeGroup(user.birthDate, now);
  if (item.sensitivity && !canAccessContentForAge(ageGroup, item.sensitivity)) {
    return false;
  }
  return true;
}

export interface PollPercentageOption {
  id: string;
  votes: number;
  percentage: number;
}

export function calculatePollPercentages(options: PollOption[]): {
  totalVotes: number;
  results: PollPercentageOption[];
} {
  const totalVotes = options.reduce((sum, opt) => sum + Math.max(0, opt.votes), 0);
  const results = options.map((opt) => ({
    id: opt.id,
    votes: Math.max(0, opt.votes),
    percentage: totalVotes === 0 ? 0 : Math.round((Math.max(0, opt.votes) / totalVotes) * 100),
  }));
  return { totalVotes, results };
}

export function validatePostInput(body: string, communityId: string): {
  valid: boolean;
  errorKey?: 'requiredText' | 'minLength' | 'selectCommunity';
} {
  const trimmed = body.trim();
  if (!trimmed) return { valid: false, errorKey: 'requiredText' };
  if (trimmed.length < 8) return { valid: false, errorKey: 'minLength' };
  if (!communityId) return { valid: false, errorKey: 'selectCommunity' };
  return { valid: true };
}

export function validateQuestInput(title: string, description: string): {
  valid: boolean;
  errorKey?: 'requiredText' | 'questTitleShort' | 'minLength';
} {
  const t = title.trim();
  const d = description.trim();
  if (!t || !d) return { valid: false, errorKey: 'requiredText' };
  if (t.length < 5) return { valid: false, errorKey: 'questTitleShort' };
  if (d.length < 8) return { valid: false, errorKey: 'minLength' };
  return { valid: true };
}

export function shouldShowInstallPrompt(params: {
  isInstalled: boolean;
  isDismissed: boolean;
}): boolean {
  return !params.isInstalled && !params.isDismissed;
}

export type ModerationAction = ModerationLog['action'];

export interface ModerationTarget {
  id?: string;
  role?: UserRole;
}

export function canModerate(
  actor: Pick<Profile, 'id' | 'role' | 'isSuspended'> | null | undefined,
  action: ModerationAction,
  target?: ModerationTarget | null
): boolean {
  if (!actor || actor.isSuspended) return false;
  if (actor.role !== 'moderator' && actor.role !== 'admin') return false;

  const isUserAction =
    action === 'suspend_user' ||
    action === 'unsuspend_user' ||
    (action === 'hide_content' && target?.role !== undefined);

  if (isUserAction) {
    if (!target) return false;
    if (target.id && target.id === actor.id) return false;
    if (target.role === 'admin') return false;
    if (target.role === 'moderator' && actor.role !== 'admin') return false;
  }

  return true;
}

export type SensitiveDataKind = 'email' | 'phone' | 'link';

export interface SanitizeTextResult {
  safe: boolean;
  detected: SensitiveDataKind[];
  sanitizedText: string;
}

const EMAIL_PATTERN = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/gi;
const LINK_PATTERN =
  /(?:https?:\/\/|www\.)[^\s]+|\b[a-zA-Z0-9-]+\.(?:com|fr|org|net|io|co|app|me|ly|gg|xyz|tv|be|ca|ch|de|uk|eu)(?:\/[^\s]*)?\b/gi;
const PHONE_CANDIDATE_PATTERN = /(?:\+?\d|\(\d{2,4}\))[\d\s().-]{7,}\d/g;
const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export function sanitizeUserText(text: string): SanitizeTextResult {
  const detected: SensitiveDataKind[] = [];
  let sanitizedText = text;

  if (EMAIL_PATTERN.test(sanitizedText)) {
    detected.push('email');
    sanitizedText = sanitizedText.replace(EMAIL_PATTERN, '[redacted]');
  }
  EMAIL_PATTERN.lastIndex = 0;

  if (LINK_PATTERN.test(sanitizedText)) {
    detected.push('link');
    sanitizedText = sanitizedText.replace(LINK_PATTERN, '[redacted]');
  }
  LINK_PATTERN.lastIndex = 0;

  let hasPhone = false;
  sanitizedText = sanitizedText.replace(PHONE_CANDIDATE_PATTERN, (match) => {
    const trimmed = match.trim();
    const digitCount = trimmed.replace(/\D/g, '').length;
    if (digitCount >= 9 && !ISO_DATE_PATTERN.test(trimmed)) {
      hasPhone = true;
      return '[redacted]';
    }
    return match;
  });
  if (hasPhone) {
    detected.push('phone');
  }

  return {
    safe: detected.length === 0,
    detected,
    sanitizedText,
  };
}

export const POST_RATE_LIMIT_MAX = 5;
export const POST_RATE_LIMIT_WINDOW_MS = 60_000;

export function canCreatePostWithinRateLimit(
  timestamps: number[],
  now: number = Date.now(),
  maxPosts: number = POST_RATE_LIMIT_MAX,
  windowMs: number = POST_RATE_LIMIT_WINDOW_MS
): boolean {
  const recent = timestamps.filter((ts) => ts > now - windowMs);
  return recent.length < maxPosts;
}

export function makeId(prefix: string): string {
  return `${prefix}_${crypto.randomUUID()}`;
}

export const POST_XP_REWARD = 25;
export const DAILY_POST_XP_CAP = 100;

export function getDayKey(timestamp: number = Date.now()): string {
  return new Date(timestamp).toISOString().slice(0, 10);
}

export function calculateCappedPostXp(
  current: DailyXpCounter | undefined,
  dayKey: string,
  reward: number = POST_XP_REWARD,
  dailyCap: number = DAILY_POST_XP_CAP
): { awardedXp: number; nextCounter: DailyXpCounter } {
  const usedToday = current && current.date === dayKey ? Math.max(0, current.xp) : 0;
  const remaining = Math.max(0, dailyCap - usedToday);
  const awardedXp = Math.min(reward, remaining);
  return {
    awardedXp,
    nextCounter: {
      date: dayKey,
      xp: usedToday + awardedXp,
    },
  };
}

export function formatRelativeTime(
  iso: string,
  locale: Locale,
  now: Date = new Date()
): string {
  const targetMs = Date.parse(iso);
  if (Number.isNaN(targetMs)) {
    return iso;
  }

  const rtf = new Intl.RelativeTimeFormat(locale, { numeric: 'auto', style: 'short' });
  const diffSeconds = Math.round((targetMs - now.getTime()) / 1000);
  const absSeconds = Math.abs(diffSeconds);

  if (absSeconds < 10) {
    return rtf.format(0, 'second');
  }
  if (absSeconds < 45) {
    return rtf.format(diffSeconds, 'second');
  }

  const diffMinutes = Math.round(diffSeconds / 60);
  if (Math.abs(diffMinutes) < 60) {
    return rtf.format(diffMinutes, 'minute');
  }

  const diffHours = Math.round(diffSeconds / 3600);
  if (Math.abs(diffHours) < 24) {
    return rtf.format(diffHours, 'hour');
  }

  const diffDays = Math.round(diffSeconds / 86400);
  if (Math.abs(diffDays) < 30) {
    return rtf.format(diffDays, 'day');
  }

  const diffMonths = Math.round(diffDays / 30);
  if (Math.abs(diffMonths) < 12) {
    return rtf.format(diffMonths, 'month');
  }

  const diffYears = Math.round(diffDays / 365);
  return rtf.format(diffYears, 'year');
}

