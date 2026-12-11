import test from 'node:test';
import assert from 'node:assert/strict';
import {
  clampSafetySettingsForAge,
  evaluateSafetyAccess,
  getDefaultSafetySettings,
  validateAndEnforceSafetySettings,
  validateSafetyReportPayload,
} from './safetyPolicy.ts';

const TEST_NOW = new Date('2026-06-01T12:00:00.000Z');

test('minors (15-17) cannot bypass age restrictions on DM, profile visibility, comments, or communities', () => {
  const dmBypass = validateAndEnforceSafetySettings(
    { dmPolicy: 'community_members' },
    '15-17'
  );
  assert.equal(dmBypass.ok, false);
  if (!dmBypass.ok) assert.equal(dmBypass.code, 'minor_restriction_violation');

  const dmAdultMutuals = validateAndEnforceSafetySettings(
    { dmPolicy: 'mutuals_only' },
    '15-17'
  );
  assert.equal(dmAdultMutuals.ok, false);
  if (!dmAdultMutuals.ok) assert.equal(dmAdultMutuals.code, 'minor_restriction_violation');

  const publicProfileBypass = validateAndEnforceSafetySettings(
    { profileVisibility: 'public' },
    '15-17'
  );
  assert.equal(publicProfileBypass.ok, false);

  const openCommentsBypass = validateAndEnforceSafetySettings(
    { commentPolicy: 'everyone' },
    '15-17'
  );
  assert.equal(openCommentsBypass.ok, false);

  const publicCommunitiesBypass = validateAndEnforceSafetySettings(
    { communitiesVisibility: 'public' },
    '15-17'
  );
  assert.equal(publicCommunitiesBypass.ok, false);

  // Valid strict choices for minors succeed
  const validMinor = validateAndEnforceSafetySettings(
    {
      profileVisibility: 'private',
      dmPolicy: 'nobody',
      commentPolicy: 'mutuals_only',
      communitiesVisibility: 'private',
      notifications: { messages: false, comments: true, quests: true, community: false },
    },
    '15-17'
  );
  assert.equal(validMinor.ok, true);
  if (validMinor.ok) {
    assert.equal(validMinor.settings.dmPolicy, 'nobody');
    assert.equal(validMinor.settings.notifications.messages, false);
  }
});

test('adult <-> minor direct messages are ALWAYS forbidden regardless of settings, friendship, or communities', () => {
  const adult = {
    id: 'user_adult',
    birthDate: '2004-01-10',
    blockedUserIds: [],
    settings: getDefaultSafetySettings('18-30', 'community_members'),
  };
  const minor = {
    id: 'user_minor',
    birthDate: '2010-08-22',
    blockedUserIds: [],
    settings: getDefaultSafetySettings('15-17', 'restricted_minor'),
  };

  // Adult -> Minor (even if mutual friends & shared community!)
  const adultToMinor = evaluateSafetyAccess({
    action: 'send_dm',
    actor: adult,
    target: minor,
    hasSharedCommunity: true,
    isMutualFriend: true,
    now: TEST_NOW,
  });
  assert.equal(adultToMinor.allowed, false);
  assert.equal(adultToMinor.reason, 'minor_adult_dm_forbidden');

  // Minor -> Adult (even if mutual friends & shared community!)
  const minorToAdult = evaluateSafetyAccess({
    action: 'send_dm',
    actor: minor,
    target: adult,
    hasSharedCommunity: true,
    isMutualFriend: true,
    now: TEST_NOW,
  });
  assert.equal(minorToAdult.allowed, false);
  assert.equal(minorToAdult.reason, 'minor_adult_dm_forbidden');

  // Minor <-> Minor mutual friends IS allowed when restricted_minor
  const minorPeer = {
    id: 'user_minor_2',
    birthDate: '2010-02-01',
    blockedUserIds: [],
    settings: getDefaultSafetySettings('15-17', 'restricted_minor'),
  };
  const minorToMinorFriend = evaluateSafetyAccess({
    action: 'send_dm',
    actor: minor,
    target: minorPeer,
    hasSharedCommunity: false,
    isMutualFriend: true,
    now: TEST_NOW,
  });
  assert.equal(minorToMinorFriend.allowed, true);

  // Minor <-> Minor non-mutual stranger is STILL blocked
  const minorToMinorStranger = evaluateSafetyAccess({
    action: 'send_dm',
    actor: minor,
    target: minorPeer,
    hasSharedCommunity: true,
    isMutualFriend: false,
    now: TEST_NOW,
  });
  assert.equal(minorToMinorStranger.allowed, false);
  assert.equal(minorToMinorStranger.reason, 'minor_dm_mutuals_only');
});

test('bidirectional blocks, profile visibility, comment policy, and communities visibility are enforced', () => {
  const actor = {
    id: 'u1',
    birthDate: '2003-01-01',
    blockedUserIds: [],
  };
  const target = {
    id: 'u2',
    birthDate: '2002-05-05',
    blockedUserIds: [],
    settings: {
      profileVisibility: 'mutuals_only' as const,
      dmPolicy: 'nobody' as const,
      commentPolicy: 'nobody' as const,
      communitiesVisibility: 'private' as const,
      notifications: { messages: true, comments: true, quests: true, community: true },
    },
  };

  assert.equal(
    evaluateSafetyAccess({
      action: 'send_dm',
      actor,
      target,
      hasSharedCommunity: true,
      isMutualFriend: true,
      now: TEST_NOW,
    }).reason,
    'dm_disabled'
  );

  assert.equal(
    evaluateSafetyAccess({
      action: 'comment_post',
      actor,
      target,
      hasSharedCommunity: true,
      isMutualFriend: true,
      now: TEST_NOW,
    }).reason,
    'comments_disabled'
  );

  assert.equal(
    evaluateSafetyAccess({
      action: 'view_communities',
      actor,
      target,
      hasSharedCommunity: true,
      isMutualFriend: true,
      now: TEST_NOW,
    }).reason,
    'communities_private'
  );

  assert.equal(
    evaluateSafetyAccess({
      action: 'view_profile',
      actor,
      target,
      hasSharedCommunity: true,
      isMutualFriend: false,
      now: TEST_NOW,
    }).reason,
    'profile_mutuals_only'
  );

  assert.equal(
    evaluateSafetyAccess({
      action: 'view_profile',
      actor,
      target,
      hasSharedCommunity: false,
      isMutualFriend: true,
      now: TEST_NOW,
    }).allowed,
    true
  );

  // Bidirectional block overrides everything
  const blockedDecision = evaluateSafetyAccess({
    action: 'view_profile',
    actor,
    target: { ...target, blockedUserIds: ['u1'] },
    hasSharedCommunity: true,
    isMutualFriend: true,
    now: TEST_NOW,
  });
  assert.equal(blockedDecision.allowed, false);
  assert.equal(blockedDecision.reason, 'user_blocked');
});

test('clampSafetySettingsForAge safely clamps legacy unsafe rows for minors', () => {
  const clamped = clampSafetySettingsForAge(
    {
      profileVisibility: 'public',
      dmPolicy: 'community_members',
      commentPolicy: 'everyone',
      communitiesVisibility: 'public',
      notifications: { messages: true, comments: false, quests: true, community: true },
    },
    '15-17'
  );
  assert.equal(clamped.profileVisibility, 'community_members');
  assert.equal(clamped.dmPolicy, 'restricted_minor');
  assert.equal(clamped.commentPolicy, 'community_members');
  assert.equal(clamped.communitiesVisibility, 'community_members');
  assert.equal(clamped.notifications.comments, false);
});

test('validateSafetyReportPayload validates reasons and target types strictly', () => {
  const valid = validateSafetyReportPayload({
    targetId: 'user_sora',
    targetType: 'user',
    targetAuthorId: 'user_sora',
    targetExcerpt: 'Sora (@sora.mod)',
    reason: 'harassment',
    details: 'Messages répétés non désirés',
  });
  assert.equal(valid.ok, true);

  const invalidReason = validateSafetyReportPayload({
    targetId: 'user_sora',
    targetType: 'user',
    targetAuthorId: 'user_sora',
    reason: 'unknown_reason',
  });
  assert.equal(invalidReason.ok, false);
});
