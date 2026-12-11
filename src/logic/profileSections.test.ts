import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildUserActivityFeed,
  filterUserActivities,
  getUserJoinedCommunities,
  getUserPublications,
} from './profileSections.ts';
import type { Comment, Community, DiscussionTopic, Post, Quest } from '../types/vibe.ts';
import type { CompletedQuestEntry, XpHistoryEntry } from './progression.ts';

const COMMUNITIES: Community[] = [
  {
    id: 'comm_synth',
    slug: 'midnight-synths',
    name: { fr: 'Midnight Synths', en: 'Midnight Synths' },
    description: { fr: 'Synthés analogiques', en: 'Analog synths' },
    interestIds: ['int_music'],
    memberCount: 1420,
    isMinorSafe: true,
    accentColor: 'violet',
  },
  {
    id: 'comm_visuals',
    slug: 'atelier-print',
    name: { fr: 'Atelier Print', en: 'Print Lab' },
    description: { fr: 'Sérigraphie', en: 'Screenprint' },
    interestIds: ['int_design'],
    memberCount: 2180,
    isMinorSafe: true,
    accentColor: 'coral',
  },
];

test('getUserPublications returns only active posts authored by the user sorted newest-first', () => {
  const posts: Post[] = [
    {
      id: 'p1',
      authorId: 'u1',
      communityId: 'comm_synth',
      content: 'Older post',
      createdAt: '2026-01-01T10:00:00.000Z',
      reactions: { spark: 1, clap: 0, fire: 0 },
      sensitivity: 'standard',
      status: 'active',
    },
    {
      id: 'p2',
      authorId: 'u1',
      communityId: 'comm_synth',
      content: 'Hidden post',
      createdAt: '2026-01-03T10:00:00.000Z',
      reactions: { spark: 0, clap: 0, fire: 0 },
      sensitivity: 'standard',
      status: 'hidden',
    },
    {
      id: 'p3',
      authorId: 'u2',
      communityId: 'comm_synth',
      content: 'Other user post',
      createdAt: '2026-01-04T10:00:00.000Z',
      reactions: { spark: 0, clap: 0, fire: 0 },
      sensitivity: 'standard',
      status: 'active',
    },
    {
      id: 'p4',
      authorId: 'u1',
      communityId: 'comm_visuals',
      content: 'Newest post',
      createdAt: '2026-01-05T10:00:00.000Z',
      reactions: { spark: 2, clap: 1, fire: 0 },
      sensitivity: 'standard',
      status: 'active',
    },
  ];

  const result = getUserPublications(posts, 'u1');
  assert.deepEqual(
    result.map((p) => p.id),
    ['p4', 'p1']
  );
  assert.deepEqual(getUserPublications(posts, 'u_empty'), []);
});

test('getUserJoinedCommunities returns only joined communities and empty array when none joined', () => {
  assert.deepEqual(
    getUserJoinedCommunities(COMMUNITIES, ['comm_visuals']).map((c) => c.id),
    ['comm_visuals']
  );
  assert.deepEqual(getUserJoinedCommunities(COMMUNITIES, []), []);
});

test('buildUserActivityFeed returns empty array for user with no real activity', () => {
  const feed = buildUserActivityFeed({
    userId: 'u_new',
    posts: [],
    comments: [],
    discussions: [],
    quests: [],
    communities: COMMUNITIES,
    xpHistory: [],
    completedQuestsHistory: [],
  });
  assert.deepEqual(feed, []);
});

test('buildUserActivityFeed aggregates real activities newest-first and deduplicates xpHistory against posts and quests', () => {
  const posts: Post[] = [
    {
      id: 'post_1',
      authorId: 'u1',
      communityId: 'comm_synth',
      content: 'Session live analogique',
      createdAt: '2026-02-01T12:00:00.000Z',
      reactions: { spark: 3, clap: 0, fire: 1 },
      sensitivity: 'standard',
      status: 'active',
    },
    {
      id: 'post_2',
      authorId: 'u1',
      communityId: 'comm_visuals',
      content: 'Affiche sérigraphiée',
      createdAt: '2026-02-01T08:00:00.000Z',
      reactions: { spark: 1, clap: 0, fire: 0 },
      sensitivity: 'standard',
      status: 'active',
    },
  ];

  const comments: Comment[] = [
    {
      id: 'c1',
      targetId: 'post_1',
      targetType: 'post',
      authorId: 'u1',
      body: 'Super texture sonore !',
      createdAt: '2026-02-01T14:00:00.000Z',
      status: 'active',
    },
    {
      id: 'c_del',
      targetId: 'post_1',
      targetType: 'post',
      authorId: 'u1',
      body: 'Deleted comment',
      createdAt: '2026-02-01T15:00:00.000Z',
      status: 'deleted',
    },
  ];

  const discussions: DiscussionTopic[] = [
    {
      id: 'd1',
      authorId: 'u1',
      title: { fr: 'Synthés hardware vs VST', en: 'Hardware synths vs VST' },
      prompt: { fr: 'Vos avis ?', en: 'Thoughts?' },
      sensitivity: 'standard',
      isModerated: true,
      createdAt: '2026-02-01T13:00:00.000Z',
      reactions: { spark: 0, clap: 0, fire: 0 },
      status: 'active',
    },
  ];

  const xpHistory: XpHistoryEntry[] = [
    {
      id: 'xpe_1',
      actionType: 'post_published',
      sourceId: 'post_1',
      labelFr: 'Session live analogique',
      labelEn: 'Session live analogique',
      xpAmount: 25,
      createdAt: '2026-02-01T12:00:00.000Z',
    },
    {
      id: 'xpe_2',
      actionType: 'quest_completed',
      sourceId: 'quest_daily_1',
      labelFr: 'Lumière bleue',
      labelEn: 'Blue hour',
      xpAmount: 5,
      createdAt: '2026-02-01T16:00:00.000Z',
    },
  ];

  const completedQuestsHistory: CompletedQuestEntry[] = [
    {
      id: 'cq_1',
      questId: 'quest_daily_1',
      titleFr: 'Lumière bleue',
      titleEn: 'Blue hour',
      scope: 'daily',
      difficulty: 'easy',
      category: 'Photo',
      xpAwarded: 5,
      completedAt: '2026-02-01T16:00:00.000Z',
    },
  ];

  const quests: Quest[] = [];

  const feed = buildUserActivityFeed({
    userId: 'u1',
    posts,
    comments,
    discussions,
    quests,
    communities: COMMUNITIES,
    xpHistory,
    completedQuestsHistory,
  });

  // Should have 5 items (quest_daily_1 deduped, post_1 deduped, deleted comment excluded)
  assert.equal(feed.length, 5);
  assert.deepEqual(
    feed.map((item) => item.kind),
    ['quest', 'comment', 'discussion', 'post', 'post']
  );
  assert.equal(feed[0].xpAmount, 5);
  assert.equal(feed[3].xpAmount, 25);

  assert.equal(filterUserActivities(feed, 'post').length, 2);
  assert.equal(filterUserActivities(feed, 'comment').length, 1);
  assert.equal(filterUserActivities(feed, 'quest').length, 1);
  assert.equal(filterUserActivities(feed, 'discussion').length, 1);
});
