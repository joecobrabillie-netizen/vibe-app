import type { AgeGroup, ReportReason, ReportTargetType } from '../types/vibe.ts';
import { getAgeGroup } from './vibeRules.ts';

export type ProfileVisibility = 'public' | 'community_members' | 'mutuals_only' | 'private';
export type DmPolicy = 'mutuals_only' | 'community_members' | 'restricted_minor' | 'nobody';
export type CommentPolicy = 'everyone' | 'community_members' | 'mutuals_only' | 'nobody';
export type CommunitiesVisibility = 'public' | 'community_members' | 'mutuals_only' | 'private';

export interface NotificationPreferences {
  messages: boolean;
  comments: boolean;
  quests: boolean;
  community: boolean;
}

export interface UserSafetySettings {
  profileVisibility: ProfileVisibility;
  dmPolicy: DmPolicy;
  commentPolicy: CommentPolicy;
  communitiesVisibility: CommunitiesVisibility;
  notifications: NotificationPreferences;
}

export type SafetyAccessAction = 'view_profile' | 'send_dm' | 'comment_post' | 'view_communities';

export type SafetyDenialReason =
  | 'self_dm_forbidden'
  | 'user_suspended'
  | 'user_blocked'
  | 'minor_adult_dm_forbidden'
  | 'minor_dm_mutuals_only'
  | 'dm_disabled'
  | 'dm_mutuals_only'
  | 'dm_community_only'
  | 'profile_private'
  | 'profile_mutuals_only'
  | 'profile_community_only'
  | 'comments_disabled'
  | 'comments_mutuals_only'
  | 'comments_community_only'
  | 'communities_private'
  | 'communities_mutuals_only'
  | 'communities_community_only';

export interface SafetyAccessDecision {
  allowed: boolean;
  reason?: SafetyDenialReason;
}

export const PROFILE_VISIBILITY_VALUES: readonly ProfileVisibility[] = [
  'public',
  'community_members',
  'mutuals_only',
  'private',
];

export const DM_POLICY_VALUES: readonly DmPolicy[] = [
  'mutuals_only',
  'community_members',
  'restricted_minor',
  'nobody',
];

export const COMMENT_POLICY_VALUES: readonly CommentPolicy[] = [
  'everyone',
  'community_members',
  'mutuals_only',
  'nobody',
];

export const COMMUNITIES_VISIBILITY_VALUES: readonly CommunitiesVisibility[] = [
  'public',
  'community_members',
  'mutuals_only',
  'private',
];

const REPORT_REASON_SET = new Set<ReportReason>([
  'harassment',
  'spam',
  'unsafe_minor',
  'misinformation',
]);

const REPORT_TARGET_TYPE_SET = new Set<ReportTargetType>([
  'post',
  'comment',
  'poll',
  'discussion',
  'user',
]);

export const DEMO_AUTHORITATIVE_BIRTHDATES: Record<string, string> = {
  user_maya: '2005-05-14',
  user_leo: '2010-08-22',
  user_sora: '2002-03-10',
};

export function getDefaultSafetySettings(
  ageGroup: AgeGroup,
  preferredDmPolicy?: DmPolicy
): UserSafetySettings {
  if (ageGroup === '15-17') {
    return {
      profileVisibility: 'mutuals_only',
      dmPolicy: preferredDmPolicy === 'nobody' ? 'nobody' : 'restricted_minor',
      commentPolicy: 'mutuals_only',
      communitiesVisibility: 'mutuals_only',
      notifications: {
        messages: true,
        comments: true,
        quests: true,
        community: true,
      },
    };
  }

  const adultDm: DmPolicy =
    preferredDmPolicy === 'community_members' || preferredDmPolicy === 'nobody'
      ? preferredDmPolicy
      : 'mutuals_only';

  return {
    profileVisibility: 'community_members',
    dmPolicy: adultDm,
    commentPolicy: 'community_members',
    communitiesVisibility: 'community_members',
    notifications: {
      messages: true,
      comments: true,
      quests: true,
      community: true,
    },
  };
}

/**
 * Forces non-bypassable minor safety invariants on any loaded settings object.
 */
export function clampSafetySettingsForAge(
  settings: UserSafetySettings,
  ageGroup: AgeGroup
): UserSafetySettings {
  if (ageGroup !== '15-17') {
    return {
      ...settings,
      dmPolicy: settings.dmPolicy === 'restricted_minor' ? 'mutuals_only' : settings.dmPolicy,
      notifications: { ...settings.notifications },
    };
  }

  return {
    profileVisibility:
      settings.profileVisibility === 'public' ? 'community_members' : settings.profileVisibility,
    dmPolicy: settings.dmPolicy === 'nobody' ? 'nobody' : 'restricted_minor',
    commentPolicy:
      settings.commentPolicy === 'everyone' ? 'community_members' : settings.commentPolicy,
    communitiesVisibility:
      settings.communitiesVisibility === 'public'
        ? 'community_members'
        : settings.communitiesVisibility,
    notifications: { ...settings.notifications },
  };
}

export type SafetyValidationResult =
  | { ok: true; settings: UserSafetySettings }
  | { ok: false; code: 'invalid_payload' | 'minor_restriction_violation'; error: string };

/**
 * Server-side & client-side validator for safety settings updates.
 * Rejects any attempt by a minor (15-17) to bypass minor-protection ceilings.
 */
export function validateAndEnforceSafetySettings(
  raw: unknown,
  ageGroup: AgeGroup,
  existing?: UserSafetySettings
): SafetyValidationResult {
  if (!raw || typeof raw !== 'object') {
    return { ok: false, code: 'invalid_payload', error: 'Invalid safety settings payload.' };
  }

  const input = raw as Record<string, unknown>;
  const base = existing
    ? clampSafetySettingsForAge(existing, ageGroup)
    : getDefaultSafetySettings(ageGroup);

  const profileVisibility =
    input.profileVisibility !== undefined ? input.profileVisibility : base.profileVisibility;
  const dmPolicy = input.dmPolicy !== undefined ? input.dmPolicy : base.dmPolicy;
  const commentPolicy =
    input.commentPolicy !== undefined ? input.commentPolicy : base.commentPolicy;
  const communitiesVisibility =
    input.communitiesVisibility !== undefined
      ? input.communitiesVisibility
      : base.communitiesVisibility;

  if (
    typeof profileVisibility !== 'string' ||
    !PROFILE_VISIBILITY_VALUES.includes(profileVisibility as ProfileVisibility)
  ) {
    return { ok: false, code: 'invalid_payload', error: 'Invalid profileVisibility value.' };
  }

  if (typeof dmPolicy !== 'string' || !DM_POLICY_VALUES.includes(dmPolicy as DmPolicy)) {
    return { ok: false, code: 'invalid_payload', error: 'Invalid dmPolicy value.' };
  }

  if (
    typeof commentPolicy !== 'string' ||
    !COMMENT_POLICY_VALUES.includes(commentPolicy as CommentPolicy)
  ) {
    return { ok: false, code: 'invalid_payload', error: 'Invalid commentPolicy value.' };
  }

  if (
    typeof communitiesVisibility !== 'string' ||
    !COMMUNITIES_VISIBILITY_VALUES.includes(communitiesVisibility as CommunitiesVisibility)
  ) {
    return { ok: false, code: 'invalid_payload', error: 'Invalid communitiesVisibility value.' };
  }

  let notifications: NotificationPreferences = { ...base.notifications };
  if (input.notifications !== undefined) {
    if (!input.notifications || typeof input.notifications !== 'object') {
      return { ok: false, code: 'invalid_payload', error: 'Invalid notifications object.' };
    }
    const n = input.notifications as Record<string, unknown>;
    for (const key of ['messages', 'comments', 'quests', 'community'] as const) {
      if (n[key] !== undefined && typeof n[key] !== 'boolean') {
        return {
          ok: false,
          code: 'invalid_payload',
          error: `Invalid notifications.${key} boolean.`,
        };
      }
    }
    notifications = {
      messages: typeof n.messages === 'boolean' ? n.messages : base.notifications.messages,
      comments: typeof n.comments === 'boolean' ? n.comments : base.notifications.comments,
      quests: typeof n.quests === 'boolean' ? n.quests : base.notifications.quests,
      community: typeof n.community === 'boolean' ? n.community : base.notifications.community,
    };
  }

  // HARD NON-BYPASSABLE MINOR PROTECTION CHECK
  if (ageGroup === '15-17') {
    if (dmPolicy !== 'restricted_minor' && dmPolicy !== 'nobody') {
      return {
        ok: false,
        code: 'minor_restriction_violation',
        error: 'Minors (15-17) cannot enable open or adult direct messaging.',
      };
    }
    if (profileVisibility === 'public') {
      return {
        ok: false,
        code: 'minor_restriction_violation',
        error: 'Minors (15-17) cannot set profile visibility to public.',
      };
    }
    if (commentPolicy === 'everyone') {
      return {
        ok: false,
        code: 'minor_restriction_violation',
        error: 'Minors (15-17) cannot allow open comments from everyone.',
      };
    }
    if (communitiesVisibility === 'public') {
      return {
        ok: false,
        code: 'minor_restriction_violation',
        error: 'Minors (15-17) cannot set communities visibility to public.',
      };
    }
  }

  return {
    ok: true,
    settings: clampSafetySettingsForAge(
      {
        profileVisibility: profileVisibility as ProfileVisibility,
        dmPolicy: dmPolicy as DmPolicy,
        commentPolicy: commentPolicy as CommentPolicy,
        communitiesVisibility: communitiesVisibility as CommunitiesVisibility,
        notifications,
      },
      ageGroup
    ),
  };
}

export interface SafetyAccessParticipant {
  id: string;
  birthDate: string;
  isSuspended?: boolean;
  blockedUserIds: string[];
  settings?: UserSafetySettings;
  dmPolicy?: DmPolicy;
}

export interface EvaluateSafetyAccessInput {
  action: SafetyAccessAction;
  actor: SafetyAccessParticipant;
  target: SafetyAccessParticipant;
  hasSharedCommunity: boolean;
  isMutualFriend: boolean;
  now?: Date;
}

/**
 * Authoritative access decision used identically on server (/api/safety/enforce) and client.
 * Enforces bidirectional blocks, suspension, privacy policies, and the HARD minor <-> adult DM wall.
 */
export function evaluateSafetyAccess(input: EvaluateSafetyAccessInput): SafetyAccessDecision {
  const { action, actor, target, hasSharedCommunity, isMutualFriend, now = new Date() } = input;

  if (actor.isSuspended || target.isSuspended) {
    return { allowed: false, reason: 'user_suspended' };
  }

  if (actor.id === target.id) {
    if (action === 'send_dm') {
      return { allowed: false, reason: 'self_dm_forbidden' };
    }
    return { allowed: true };
  }

  // Bidirectional block check
  if (
    actor.blockedUserIds.includes(target.id) ||
    target.blockedUserIds.includes(actor.id)
  ) {
    return { allowed: false, reason: 'user_blocked' };
  }

  const actorAgeGroup = getAgeGroup(actor.birthDate, now).ageGroup;
  const targetAgeGroup = getAgeGroup(target.birthDate, now).ageGroup;
  const targetSettings = clampSafetySettingsForAge(
    target.settings ?? getDefaultSafetySettings(targetAgeGroup, target.dmPolicy),
    targetAgeGroup
  );

  if (action === 'send_dm') {
    // HARD INVARIANT: Never allow minor (15-17) <-> adult (18-30) direct messaging under any circumstance
    if (actorAgeGroup !== targetAgeGroup) {
      return { allowed: false, reason: 'minor_adult_dm_forbidden' };
    }

    if (targetSettings.dmPolicy === 'nobody') {
      return { allowed: false, reason: 'dm_disabled' };
    }

    if (targetAgeGroup === '15-17' || targetSettings.dmPolicy === 'restricted_minor') {
      return isMutualFriend
        ? { allowed: true }
        : { allowed: false, reason: 'minor_dm_mutuals_only' };
    }

    if (targetSettings.dmPolicy === 'mutuals_only') {
      return isMutualFriend
        ? { allowed: true }
        : { allowed: false, reason: 'dm_mutuals_only' };
    }

    if (targetSettings.dmPolicy === 'community_members') {
      return isMutualFriend || hasSharedCommunity
        ? { allowed: true }
        : { allowed: false, reason: 'dm_community_only' };
    }

    return { allowed: false, reason: 'dm_disabled' };
  }

  if (action === 'comment_post') {
    if (targetSettings.commentPolicy === 'nobody') {
      return { allowed: false, reason: 'comments_disabled' };
    }
    if (targetSettings.commentPolicy === 'mutuals_only') {
      return isMutualFriend
        ? { allowed: true }
        : { allowed: false, reason: 'comments_mutuals_only' };
    }
    if (targetSettings.commentPolicy === 'community_members') {
      return isMutualFriend || hasSharedCommunity
        ? { allowed: true }
        : { allowed: false, reason: 'comments_community_only' };
    }
    // 'everyone' (only valid for adults due to clamping)
    return { allowed: true };
  }

  if (action === 'view_profile') {
    if (targetSettings.profileVisibility === 'private') {
      return { allowed: false, reason: 'profile_private' };
    }
    if (targetSettings.profileVisibility === 'mutuals_only') {
      return isMutualFriend
        ? { allowed: true }
        : { allowed: false, reason: 'profile_mutuals_only' };
    }
    if (targetSettings.profileVisibility === 'community_members') {
      return isMutualFriend || hasSharedCommunity
        ? { allowed: true }
        : { allowed: false, reason: 'profile_community_only' };
    }
    return { allowed: true };
  }

  if (action === 'view_communities') {
    if (targetSettings.communitiesVisibility === 'private') {
      return { allowed: false, reason: 'communities_private' };
    }
    if (targetSettings.communitiesVisibility === 'mutuals_only') {
      return isMutualFriend
        ? { allowed: true }
        : { allowed: false, reason: 'communities_mutuals_only' };
    }
    if (targetSettings.communitiesVisibility === 'community_members') {
      return isMutualFriend || hasSharedCommunity
        ? { allowed: true }
        : { allowed: false, reason: 'communities_community_only' };
    }
    return { allowed: true };
  }

  return { allowed: false, reason: 'profile_private' };
}

export interface SafetyReportInputPayload {
  targetId: string;
  targetType: ReportTargetType;
  targetAuthorId: string;
  targetExcerpt: string;
  reason: ReportReason;
  details: string;
}

export function validateSafetyReportPayload(
  raw: unknown
): { ok: true; value: SafetyReportInputPayload } | { ok: false; error: string } {
  if (!raw || typeof raw !== 'object') {
    return { ok: false, error: 'Invalid report payload.' };
  }
  const r = raw as Record<string, unknown>;
  const targetId = typeof r.targetId === 'string' ? r.targetId.trim().slice(0, 120) : '';
  const targetAuthorId =
    typeof r.targetAuthorId === 'string' ? r.targetAuthorId.trim().slice(0, 120) : '';
  const targetType = r.targetType as ReportTargetType;
  const reason = r.reason as ReportReason;
  const targetExcerpt =
    typeof r.targetExcerpt === 'string' ? r.targetExcerpt.trim().slice(0, 240) : '';
  const details = typeof r.details === 'string' ? r.details.trim().slice(0, 500) : '';

  if (!targetId || !targetAuthorId) {
    return { ok: false, error: 'Missing report target.' };
  }
  if (!REPORT_TARGET_TYPE_SET.has(targetType)) {
    return { ok: false, error: 'Invalid report targetType.' };
  }
  if (!REPORT_REASON_SET.has(reason)) {
    return { ok: false, error: 'Invalid report reason.' };
  }

  return {
    ok: true,
    value: {
      targetId,
      targetType,
      targetAuthorId,
      targetExcerpt,
      reason,
      details,
    },
  };
}
