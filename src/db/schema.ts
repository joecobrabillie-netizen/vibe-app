import {
  boolean,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from 'drizzle-orm/pg-core';

export const userProfiles = pgTable('user_profiles', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  username: text('username').notNull(),
  displayName: text('display_name').notNull(),
  bio: text('bio').notNull().default(''),
  avatarUrl: text('avatar_url').notNull().default(''),
  bannerUrl: text('banner_url').notNull().default(''),
  bannerPreset: text('banner_preset').notNull().default('peach-fizz'),
  locationLabel: text('location_label').notNull().default(''),
  interestTags: jsonb('interest_tags').$type<string[]>().notNull().default([]),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const xpEvents = pgTable(
  'xp_events',
  {
    id: serial('id').primaryKey(),
    uid: text('uid').notNull(),
    actionType: text('action_type').notNull(),
    sourceId: text('source_id').notNull(),
    labelFr: text('label_fr').notNull(),
    labelEn: text('label_en').notNull(),
    xpAmount: integer('xp_amount').notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('xp_events_uid_action_source_idx').on(
      table.uid,
      table.actionType,
      table.sourceId
    ),
  ]
);

export const completedQuests = pgTable(
  'completed_quests',
  {
    id: serial('id').primaryKey(),
    uid: text('uid').notNull(),
    questId: text('quest_id').notNull(),
    titleFr: text('title_fr').notNull(),
    titleEn: text('title_en').notNull(),
    scope: text('scope').notNull(),
    difficulty: text('difficulty').notNull(),
    category: text('category').notNull().default(''),
    xpAwarded: integer('xp_awarded').notNull(),
    completedAt: timestamp('completed_at').defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('completed_quests_uid_quest_idx').on(table.uid, table.questId),
  ]
);

export const userBadges = pgTable(
  'user_badges',
  {
    id: serial('id').primaryKey(),
    uid: text('uid').notNull(),
    badgeId: text('badge_id').notNull(),
    rarity: text('rarity').notNull(),
    unlockedAt: timestamp('unlocked_at').defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('user_badges_uid_badge_idx').on(table.uid, table.badgeId),
  ]
);

export const userSafetySettings = pgTable('user_safety_settings', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  birthDate: text('birth_date').notNull().default(''),
  profileVisibility: text('profile_visibility').notNull().default('community_members'),
  dmPolicy: text('dm_policy').notNull().default('mutuals_only'),
  commentPolicy: text('comment_policy').notNull().default('community_members'),
  communitiesVisibility: text('communities_visibility').notNull().default('community_members'),
  notifyMessages: boolean('notify_messages').notNull().default(true),
  notifyComments: boolean('notify_comments').notNull().default(true),
  notifyQuests: boolean('notify_quests').notNull().default(true),
  notifyCommunity: boolean('notify_community').notNull().default(true),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const userBlocks = pgTable(
  'user_blocks',
  {
    id: serial('id').primaryKey(),
    uid: text('uid').notNull(),
    blockedUserId: text('blocked_user_id').notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('user_blocks_uid_blocked_idx').on(table.uid, table.blockedUserId),
  ]
);

export const safetyReports = pgTable('safety_reports', {
  id: serial('id').primaryKey(),
  reporterUid: text('reporter_uid').notNull(),
  targetId: text('target_id').notNull(),
  targetType: text('target_type').notNull(),
  targetAuthorId: text('target_author_id').notNull(),
  targetExcerpt: text('target_excerpt').notNull().default(''),
  reason: text('reason').notNull(),
  details: text('details').notNull().default(''),
  status: text('status').notNull().default('pending'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export type UserProfileRow = typeof userProfiles.$inferSelect;
export type NewUserProfileRow = typeof userProfiles.$inferInsert;
export type XpEventRow = typeof xpEvents.$inferSelect;
export type CompletedQuestRow = typeof completedQuests.$inferSelect;
export type UserBadgeRow = typeof userBadges.$inferSelect;
export type UserSafetySettingsRow = typeof userSafetySettings.$inferSelect;
export type UserBlockRow = typeof userBlocks.$inferSelect;
export type SafetyReportRow = typeof safetyReports.$inferSelect;
