import { expect, test } from 'vitest';
import {
  calculateCappedPostXp,
  calculateLevelFromXp,
  calculatePollPercentages,
  canAccessContentForAge,
  canCreatePostWithinRateLimit,
  canModerate,
  canReceiveDirectMessage,
  evaluateUnlockedAchievements,
  formatRelativeTime,
  getAgeGroup,
  getDayKey,
  getLevelProgress,
  getQuestXpByDifficulty,
  hasSharedCommunity,
  isContentVisibleToUser,
  makeDmThreadId,
  makeId,
  sanitizeUserText,
  shouldShowInstallPrompt,
  validatePostInput,
  validateQuestInput,
} from './vibeRules';
import { Achievement, Profile } from '../types/vibe';

const adultUser: Profile = {
  id: 'u1',
  username: 'maya',
  displayName: 'Maya',
  birthDate: '2005-05-14',
  role: 'member',
  avatarUrl: '',
  bio: { fr: '', en: '' },
  city: 'Lyon',
  xp: 450,
  streakDays: 4,
  interests: [],
  joinedCommunityIds: ['c1'],
  friendIds: ['u2'],
  blockedUserIds: ['u_blocked'],
  dmPolicy: 'mutuals_only',
};

const minorUser: Profile = {
  ...adultUser,
  id: 'u2',
  username: 'leo',
  displayName: 'Léo',
  birthDate: '2010-08-22',
  friendIds: ['u1'],
  blockedUserIds: [],
  dmPolicy: 'restricted_minor',
};

const strangerAdult: Profile = {
  ...adultUser,
  id: 'u3',
  username: 'stranger',
  displayName: 'Alex',
  birthDate: '2002-03-10',
  friendIds: [],
  dmPolicy: 'community_members',
};

test('XP level curve calculates levels and progress accurately', () => {
  expect(calculateLevelFromXp(0)).toBe(1);
  expect(calculateLevelFromXp(100)).toBe(2);
  expect(calculateLevelFromXp(400)).toBe(3);

  const progress = getLevelProgress(250);
  expect(progress.level).toBe(2);
  expect(progress.currentLevelXp).toBe(100);
  expect(progress.nextLevelXp).toBe(400);
  expect(progress.xpIntoLevel).toBe(150);
  expect(progress.xpNeededForNext).toBe(150);
  expect(progress.percent).toBe(50);
});

test('quest XP scaling matches difficulty tiers', () => {
  expect(getQuestXpByDifficulty('easy')).toBe(60);
  expect(getQuestXpByDifficulty('medium')).toBe(120);
  expect(getQuestXpByDifficulty('hard')).toBe(220);
});

test('15-17 minor safety blocks mature 18+ discussions and stranger DMs', () => {
  expect(canAccessContentForAge('15-17', 'standard')).toBe(true);
  expect(canAccessContentForAge('15-17', 'mature_18_plus')).toBe(false);
  expect(canAccessContentForAge('18-30', 'mature_18_plus')).toBe(true);

  expect(canReceiveDirectMessage(strangerAdult, minorUser, true)).toBe(false);
  expect(canReceiveDirectMessage(adultUser, minorUser, false)).toBe(true);
  expect(
    canReceiveDirectMessage({ ...adultUser, id: 'u_blocked' }, adultUser, true)
  ).toBe(false);
});

test('content visibility respects status, blocks, and age sensitivity', () => {
  expect(
    isContentVisibleToUser({ authorId: 'u_blocked', status: 'active' }, adultUser)
  ).toBe(false);
  expect(
    isContentVisibleToUser({ authorId: 'u1', status: 'hidden' }, adultUser)
  ).toBe(false);
  expect(
    isContentVisibleToUser(
      { authorId: 'u1', status: 'active', sensitivity: 'mature_18_plus' },
      minorUser
    )
  ).toBe(false);
  expect(
    isContentVisibleToUser(
      { authorId: 'u1', status: 'active', sensitivity: 'standard' },
      minorUser
    )
  ).toBe(true);
});

test('poll percentage math handles zero and populated votes', () => {
  const empty = calculatePollPercentages([
    { id: 'a', label: { fr: 'A', en: 'A' }, votes: 0 },
    { id: 'b', label: { fr: 'B', en: 'B' }, votes: 0 },
  ]);
  expect(empty.totalVotes).toBe(0);
  expect(empty.results.map((r) => r.percentage)).toEqual([0, 0]);

  const populated = calculatePollPercentages([
    { id: 'a', label: { fr: 'A', en: 'A' }, votes: 75 },
    { id: 'b', label: { fr: 'B', en: 'B' }, votes: 25 },
  ]);
  expect(populated.totalVotes).toBe(100);
  expect(populated.results[0].percentage).toBe(75);
  expect(populated.results[1].percentage).toBe(25);
});

test('achievements unlock based on XP, quests, and posts thresholds', () => {
  const badges: Achievement[] = [
    {
      id: 'b1',
      title: { fr: '1', en: '1' },
      description: { fr: '', en: '' },
      xpThreshold: 100,
      tier: 'bronze',
    },
    {
      id: 'b2',
      title: { fr: '2', en: '2' },
      description: { fr: '', en: '' },
      xpThreshold: 500,
      questsRequired: 2,
      postsRequired: 1,
      tier: 'gold',
    },
  ];
  expect(evaluateUnlockedAchievements(badges, 300, 1, 1)).toEqual(['b1']);
  expect(evaluateUnlockedAchievements(badges, 520, 2, 1)).toEqual(['b1', 'b2']);
});

test('form validation rejects empty or short post and quest inputs', () => {
  expect(validatePostInput('   ', 'c1').valid).toBe(false);
  expect(validatePostInput('short', 'c1').errorKey).toBe('minLength');
  expect(validatePostInput('Valid post content here', '').errorKey).toBe('selectCommunity');
  expect(validatePostInput('Valid post content here', 'c1').valid).toBe(true);

  expect(validateQuestInput('', 'Valid desc').valid).toBe(false);
  expect(validateQuestInput('Hey', 'Valid description here').errorKey).toBe('questTitleShort');
  expect(validateQuestInput('Valid title', 'Valid description here').valid).toBe(true);
});

test('PWA install prompt shows only when app is not installed and not dismissed', () => {
  expect(shouldShowInstallPrompt({ isInstalled: false, isDismissed: false })).toBe(true);
  expect(shouldShowInstallPrompt({ isInstalled: true, isDismissed: false })).toBe(false);
  expect(shouldShowInstallPrompt({ isInstalled: false, isDismissed: true })).toBe(false);
  expect(shouldShowInstallPrompt({ isInstalled: true, isDismissed: true })).toBe(false);
});

test('canModerate enforces role hierarchy: member refused, moderator accepted, admin non-suspendable', () => {
  const moderatorUser: Profile = {
    ...adultUser,
    id: 'u_mod_1',
    username: 'mod1',
    role: 'moderator',
  };
  const otherModerator: Profile = {
    ...adultUser,
    id: 'u_mod_2',
    username: 'mod2',
    role: 'moderator',
  };
  const adminUser: Profile = {
    ...adultUser,
    id: 'u_admin',
    username: 'sora',
    role: 'admin',
  };
  const suspendedMod: Profile = {
    ...moderatorUser,
    isSuspended: true,
  };

  // Standard member is refused on all moderation actions
  expect(canModerate(adultUser, 'hide_content')).toBe(false);
  expect(canModerate(adultUser, 'dismiss_report')).toBe(false);
  expect(canModerate(adultUser, 'restore_content')).toBe(false);
  expect(canModerate(adultUser, 'archive_quest')).toBe(false);
  expect(canModerate(adultUser, 'suspend_user', minorUser)).toBe(false);

  // Moderator is accepted for content moderation and suspending members
  expect(canModerate(moderatorUser, 'hide_content')).toBe(true);
  expect(canModerate(moderatorUser, 'dismiss_report')).toBe(true);
  expect(canModerate(moderatorUser, 'restore_content')).toBe(true);
  expect(canModerate(moderatorUser, 'archive_quest')).toBe(true);
  expect(canModerate(moderatorUser, 'suspend_user', minorUser)).toBe(true);

  // Moderator cannot suspend another moderator or an admin
  expect(canModerate(moderatorUser, 'suspend_user', otherModerator)).toBe(false);
  expect(canModerate(moderatorUser, 'suspend_user', adminUser)).toBe(false);

  // Admin can suspend a moderator, but an admin is never suspendable
  expect(canModerate(adminUser, 'suspend_user', moderatorUser)).toBe(true);
  expect(canModerate(adminUser, 'suspend_user', adminUser)).toBe(false);

  // Suspended moderators cannot moderate
  expect(canModerate(suspendedMod, 'hide_content')).toBe(false);
});

test('getAgeGroup computes exact age and ageGroup across birthday boundaries', () => {
  const beforeBirthday = new Date('2026-08-21T12:00:00Z');
  const onBirthday18 = new Date('2028-08-22T00:00:00Z');
  const dayBefore18 = new Date('2028-08-21T23:59:59Z');

  expect(getAgeGroup('2010-08-22', beforeBirthday)).toEqual({ age: 15, ageGroup: '15-17' });
  expect(getAgeGroup('2010-08-22', dayBefore18)).toEqual({ age: 17, ageGroup: '15-17' });
  expect(getAgeGroup('2010-08-22', onBirthday18)).toEqual({ age: 18, ageGroup: '18-30' });
  expect(getAgeGroup('2005-05-14', new Date('2026-12-08T00:00:00Z'))).toEqual({
    age: 21,
    ageGroup: '18-30',
  });
  // Invalid birthDate safely defaults to minor-protected
  expect(getAgeGroup('invalid-date', new Date('2026-12-08T00:00:00Z'))).toEqual({
    age: 0,
    ageGroup: '15-17',
  });
});

test('sanitizeUserText detects emails, phone numbers, and links without false positives on safe text', () => {
  const withEmail = sanitizeUserText('Contact me at maya.vibe@example.com ASAP');
  expect(withEmail.safe).toBe(false);
  expect(withEmail.detected).toEqual(['email']);
  expect(withEmail.sanitizedText).not.toContain('maya.vibe@example.com');

  const withPhone = sanitizeUserText('Call me on +33 6 12 34 56 78 tonight');
  expect(withPhone.safe).toBe(false);
  expect(withPhone.detected).toEqual(['phone']);

  const withLink = sanitizeUserText('Check out https://evil.example.org/join or discord.gg/abc');
  expect(withLink.safe).toBe(false);
  expect(withLink.detected).toEqual(['link']);

  const withAll = sanitizeUserText('Email a@b.co, visit vibe.app, call 06 11 22 33 44');
  expect(withAll.safe).toBe(false);
  expect(withAll.detected).toEqual(['email', 'link', 'phone']);

  // Safe social content: @handle, ISO date, BPM or numbers under 9 digits
  const safeText = sanitizeUserText('Session lo-fi à 90 BPM avec @leo le 2026-12-08 !');
  expect(safeText.safe).toBe(true);
  expect(safeText.detected).toEqual([]);
  expect(safeText.sanitizedText).toBe('Session lo-fi à 90 BPM avec @leo le 2026-12-08 !');
});

test('canCreatePostWithinRateLimit enforces maximum 5 posts per minute per user', () => {
  const baseNow = 1_000_000;
  const fourRecent = [baseNow - 5000, baseNow - 4000, baseNow - 3000, baseNow - 2000];
  expect(canCreatePostWithinRateLimit(fourRecent, baseNow)).toBe(true);

  const fiveRecent = [...fourRecent, baseNow - 1000];
  expect(canCreatePostWithinRateLimit(fiveRecent, baseNow)).toBe(false);

  // Older timestamp outside 60s window expires, freeing a slot
  const fourRecentPlusOneOld = [baseNow - 61_000, ...fourRecent];
  expect(canCreatePostWithinRateLimit(fourRecentPlusOneOld, baseNow)).toBe(true);
});

test('isContentVisibleToUser hides deleted comments and blocked authors across comments and discussions', () => {
  expect(
    isContentVisibleToUser({ authorId: 'u_blocked', status: 'active' }, adultUser)
  ).toBe(false);
  expect(
    isContentVisibleToUser({ authorId: 'u2', status: 'deleted' }, adultUser)
  ).toBe(false);
  expect(
    isContentVisibleToUser({ authorId: 'u2', status: 'active' }, adultUser)
  ).toBe(true);
});

test('makeId generates unique prefixed UUID identifiers', () => {
  const id1 = makeId('post');
  const id2 = makeId('post');
  expect(id1).not.toBe(id2);
  expect(id1).toMatch(/^post_[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i);
  expect(makeId('comm')).toMatch(/^comm_[0-9a-f-]{36}$/i);
});

test('calculateCappedPostXp caps daily XP at 100 per day and resets on a new day', () => {
  const day1 = getDayKey(Date.UTC(2026, 11, 8, 10, 0, 0));
  const day2 = getDayKey(Date.UTC(2026, 11, 9, 10, 0, 0));

  let counter = calculateCappedPostXp(undefined, day1);
  expect(counter.awardedXp).toBe(25);
  expect(counter.nextCounter).toEqual({ date: day1, xp: 25 });

  counter = calculateCappedPostXp({ date: day1, xp: 75 }, day1);
  expect(counter.awardedXp).toBe(25);
  expect(counter.nextCounter).toEqual({ date: day1, xp: 100 });

  const capped = calculateCappedPostXp(counter.nextCounter, day1);
  expect(capped.awardedXp).toBe(0);
  expect(capped.nextCounter).toEqual({ date: day1, xp: 100 });

  const nextDay = calculateCappedPostXp(capped.nextCounter, day2);
  expect(nextDay.awardedXp).toBe(25);
  expect(nextDay.nextCounter).toEqual({ date: day2, xp: 25 });
});

test('formatRelativeTime formats ISO timestamps using Intl.RelativeTimeFormat in FR and EN', () => {
  const now = new Date('2026-12-08T12:00:00.000Z');
  const expected = (value: number, unit: Intl.RelativeTimeFormatUnit, locale: 'fr' | 'en') =>
    new Intl.RelativeTimeFormat(locale, { numeric: 'auto', style: 'short' }).format(value, unit);

  expect(formatRelativeTime('2026-12-08T12:00:00.000Z', 'fr', now)).toBe(
    expected(0, 'second', 'fr')
  );
  expect(formatRelativeTime('2026-12-08T12:00:00.000Z', 'en', now)).toBe(
    expected(0, 'second', 'en')
  );
  expect(formatRelativeTime('2026-12-08T11:25:00.000Z', 'fr', now)).toBe(
    expected(-35, 'minute', 'fr')
  );
  expect(formatRelativeTime('2026-12-08T10:00:00.000Z', 'en', now)).toBe(
    expected(-2, 'hour', 'en')
  );
  expect(formatRelativeTime('2026-12-07T12:00:00.000Z', 'fr', now)).toBe(
    expected(-1, 'day', 'fr')
  );
  expect(formatRelativeTime('not-a-date', 'fr', now)).toBe('not-a-date');
});

test('makeDmThreadId produces deterministic sorted thread IDs and hasSharedCommunity checks overlap', () => {
  expect(makeDmThreadId('user_sora', 'user_maya')).toBe('user_maya__user_sora');
  expect(makeDmThreadId('user_maya', 'user_sora')).toBe('user_maya__user_sora');
  expect(makeDmThreadId('user_a@bad', 'user_b!')).toBe('user_abad__user_b');

  expect(hasSharedCommunity(adultUser, minorUser)).toBe(true);
  expect(
    hasSharedCommunity(adultUser, { joinedCommunityIds: ['comm_other'] })
  ).toBe(false);
});



