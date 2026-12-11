import type {
  Comment,
  Community,
  DiscussionTopic,
  LocalizedText,
  PillarId,
  Post,
  Quest,
} from '../types/vibe.ts';
import type { CompletedQuestEntry, XpHistoryEntry } from './progression.ts';

export type ProfileSectionTab = 'publications' | 'activities' | 'badges' | 'communities';

export type UserActivityKind = 'post' | 'quest' | 'comment' | 'discussion';

export type UserActivityFilter = 'all' | UserActivityKind;

export interface UserActivityItem {
  id: string;
  kind: UserActivityKind;
  createdAt: string;
  titleFr: string;
  titleEn: string;
  subtitleFr?: string;
  subtitleEn?: string;
  xpAmount?: number;
  targetPillar: PillarId;
  targetCommunityId?: string;
}

function getLocalizedPair(value: LocalizedText | string): { fr: string; en: string } {
  if (typeof value === 'string') {
    return { fr: value, en: value };
  }
  return { fr: value.fr, en: value.en };
}

function truncateText(text: string, maxLength = 110): string {
  const clean = text.trim().replace(/\s+/g, ' ');
  if (clean.length <= maxLength) return clean;
  return `${clean.slice(0, maxLength - 1).trimEnd()}…`;
}

export function getUserPublications(posts: Post[], userId: string): Post[] {
  return posts
    .filter((post) => post.authorId === userId && post.status === 'active')
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

export function getUserJoinedCommunities(
  communities: Community[],
  joinedCommunityIds: string[]
): Community[] {
  if (joinedCommunityIds.length === 0) return [];
  const joinedSet = new Set(joinedCommunityIds);
  return communities.filter((community) => joinedSet.has(community.id));
}

export interface BuildUserActivityInput {
  userId: string;
  posts: Post[];
  comments: Comment[];
  discussions: DiscussionTopic[];
  quests: Quest[];
  communities: Community[];
  xpHistory: XpHistoryEntry[];
  completedQuestsHistory: CompletedQuestEntry[];
}

/**
 * Aggregates ONLY real user-generated activities from live state and persisted progression.
 * Never invents or pads synthetic items.
 */
export function buildUserActivityFeed(input: BuildUserActivityInput): UserActivityItem[] {
  const {
    userId,
    posts,
    comments,
    discussions,
    quests,
    communities,
    xpHistory,
    completedQuestsHistory,
  } = input;

  const communityMap = new Map<string, Community>();
  for (const community of communities) {
    communityMap.set(community.id, community);
  }

  const postMap = new Map<string, Post>();
  for (const post of posts) {
    postMap.set(post.id, post);
  }

  const discussionMap = new Map<string, DiscussionTopic>();
  for (const disc of discussions) {
    discussionMap.set(disc.id, disc);
  }

  const items: UserActivityItem[] = [];
  const coveredQuestIds = new Set<string>();
  const coveredPostIds = new Set<string>();

  // 1. Real XP events from PostgreSQL / current session
  for (const ev of xpHistory) {
    if (ev.actionType === 'quest_completed') {
      coveredQuestIds.add(ev.sourceId);
      items.push({
        id: `act_xp_${ev.id}`,
        kind: 'quest',
        createdAt: ev.createdAt,
        titleFr: ev.labelFr,
        titleEn: ev.labelEn,
        subtitleFr: 'Quête SIDEQUEST validée',
        subtitleEn: 'SIDEQUEST completed',
        xpAmount: ev.xpAmount,
        targetPillar: 'sidequest',
      });
    } else if (ev.actionType === 'post_published') {
      coveredPostIds.add(ev.sourceId);
      const matchingPost = postMap.get(ev.sourceId);
      const comm = matchingPost ? communityMap.get(matchingPost.communityId) : undefined;
      items.push({
        id: `act_xp_${ev.id}`,
        kind: 'post',
        createdAt: ev.createdAt,
        titleFr: truncateText(ev.labelFr),
        titleEn: truncateText(ev.labelEn),
        subtitleFr: comm ? `Publié dans ${comm.name.fr}` : 'Publication sur VIBE',
        subtitleEn: comm ? `Published in ${comm.name.en}` : 'Published on VIBE',
        xpAmount: ev.xpAmount,
        targetPillar: 'vibe',
        targetCommunityId: matchingPost?.communityId,
      });
    }
  }

  // 2. Real completed quests not already covered by xpHistory
  for (const cq of completedQuestsHistory) {
    if (coveredQuestIds.has(cq.questId)) continue;
    coveredQuestIds.add(cq.questId);
    items.push({
      id: `act_cq_${cq.id}`,
      kind: 'quest',
      createdAt: cq.completedAt,
      titleFr: cq.titleFr,
      titleEn: cq.titleEn,
      subtitleFr: cq.category ? `Quête réussie · ${cq.category}` : 'Quête réussie',
      subtitleEn: cq.category ? `Quest completed · ${cq.category}` : 'Quest completed',
      xpAmount: cq.xpAwarded,
      targetPillar: 'sidequest',
    });
  }

  // 3. Real active posts authored by the user not already represented by an xpEvent
  for (const post of posts) {
    if (post.authorId !== userId || post.status !== 'active') continue;
    if (coveredPostIds.has(post.id)) continue;
    const text = getLocalizedPair(post.content);
    const comm = communityMap.get(post.communityId);
    items.push({
      id: `act_post_${post.id}`,
      kind: 'post',
      createdAt: post.createdAt,
      titleFr: truncateText(text.fr),
      titleEn: truncateText(text.en),
      subtitleFr: comm ? `Publié dans ${comm.name.fr}` : 'Publication sur VIBE',
      subtitleEn: comm ? `Published in ${comm.name.en}` : 'Published on VIBE',
      targetPillar: 'vibe',
      targetCommunityId: post.communityId,
    });
  }

  // 4. Real active comments written by the user
  for (const comment of comments) {
    if (comment.authorId !== userId || comment.status !== 'active') continue;
    const targetPost = comment.targetType === 'post' ? postMap.get(comment.targetId) : undefined;
    const targetDisc =
      comment.targetType === 'discussion' ? discussionMap.get(comment.targetId) : undefined;
    const comm = targetPost ? communityMap.get(targetPost.communityId) : undefined;
    const discTitle = targetDisc ? getLocalizedPair(targetDisc.title) : null;

    items.push({
      id: `act_comment_${comment.id}`,
      kind: 'comment',
      createdAt: comment.createdAt,
      titleFr: truncateText(comment.body),
      titleEn: truncateText(comment.body),
      subtitleFr:
        comment.targetType === 'discussion'
          ? discTitle
            ? `Réponse dans « ${truncateText(discTitle.fr, 48)} »`
            : 'Réponse sur UNFILTERED'
          : comm
            ? `Commentaire dans ${comm.name.fr}`
            : 'Commentaire sur VIBE',
      subtitleEn:
        comment.targetType === 'discussion'
          ? discTitle
            ? `Reply in "${truncateText(discTitle.en, 48)}"`
            : 'Reply on UNFILTERED'
          : comm
            ? `Comment in ${comm.name.en}`
            : 'Comment on VIBE',
      targetPillar: comment.targetType === 'discussion' ? 'unfiltered' : 'vibe',
      targetCommunityId: targetPost?.communityId,
    });
  }

  // 5. Real active discussions created by the user on UNFILTERED
  for (const disc of discussions) {
    if (disc.authorId !== userId || disc.status !== 'active') continue;
    const title = getLocalizedPair(disc.title);
    items.push({
      id: `act_disc_${disc.id}`,
      kind: 'discussion',
      createdAt: disc.createdAt,
      titleFr: truncateText(title.fr),
      titleEn: truncateText(title.en),
      subtitleFr: 'Sujet lancé sur UNFILTERED',
      subtitleEn: 'Topic started on UNFILTERED',
      targetPillar: 'unfiltered',
    });
  }

  // 6. Real non-archived quests created by the user (only if not already in coveredQuestIds)
  for (const quest of quests) {
    if (quest.creatorId !== userId || quest.isArchived) continue;
    if (coveredQuestIds.has(quest.id)) continue;
    const title = getLocalizedPair(quest.title);
    // Quests don't store createdAt in seed type, so only include quests created during session (id prefix quest_custom or non-seed) OR mark them reliably
    if (!quest.id.startsWith('quest_')) continue;
    // Skip seed quests without real timestamp to avoid synthetic timestamps; include only session-created quests if they have numeric timestamp ids
    const tsMatch = /^quest_(\d+)_/.exec(quest.id);
    if (!tsMatch) continue;
    const createdIso = new Date(Number(tsMatch[1])).toISOString();
    items.push({
      id: `act_quest_created_${quest.id}`,
      kind: 'quest',
      createdAt: createdIso,
      titleFr: truncateText(title.fr),
      titleEn: truncateText(title.en),
      subtitleFr: `Quête créée · ${quest.category}`,
      subtitleEn: `Quest created · ${quest.category}`,
      targetPillar: 'sidequest',
    });
  }

  return items.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

export function filterUserActivities(
  items: UserActivityItem[],
  filter: UserActivityFilter
): UserActivityItem[] {
  if (filter === 'all') return items;
  return items.filter((item) => item.kind === filter);
}
