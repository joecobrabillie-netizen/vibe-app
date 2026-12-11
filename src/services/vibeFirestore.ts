import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  Unsubscribe,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { signInWithPopup, signOut, User as FirebaseUser } from 'firebase/auth';
import { auth, db, googleProvider, handleFirestoreError, OperationType } from '../firebase';
import { getAgeGroup, makeDmThreadId, makeId, MAX_DM_BODY_LENGTH } from '../logic/vibeRules';
import {
  AppNotification,
  Comment,
  DirectMessage,
  DiscussionTopic,
  ModerationLog,
  Post,
  PostAttachments,
  Profile,
  Quest,
  QuestDifficulty,
  QuestScope,
  QuestStatus,
  ReactionKind,
  Report,
  ReportReason,
  ReportTargetType,
  SensitivityLevel,
} from '../types/vibe';

export const BOOTSTRAPPED_ADMIN_EMAIL = 'joecobrabillie@gmail.com';

export interface CloudSyncSnapshot {
  users: Profile[];
  posts: Post[];
  comments: Comment[];
  quests: Quest[];
  discussions: DiscussionTopic[];
  reports: Report[];
  moderationLogs: ModerationLog[];
  questProgress: Record<string, QuestStatus>;
  notifications: AppNotification[];
  pollVotes: Record<string, string>;
  postReactions: Record<string, ReactionKind>;
  directMessages: DirectMessage[];
  cloudUserIds: Set<string>;
  cloudPostIds: Set<string>;
  cloudCommentIds: Set<string>;
  cloudQuestIds: Set<string>;
  cloudDiscussionIds: Set<string>;
  cloudReportIds: Set<string>;
  cloudDirectMessageIds: Set<string>;
}

function toIsoString(value: unknown): string {
  if (value instanceof Timestamp) {
    return value.toDate().toISOString();
  }
  if (
    value &&
    typeof value === 'object' &&
    'toDate' in value &&
    typeof (value as { toDate: () => Date }).toDate === 'function'
  ) {
    return (value as { toDate: () => Date }).toDate().toISOString();
  }
  if (typeof value === 'string') return value;
  return new Date().toISOString();
}

function clampUsername(raw: string, fallbackUid: string): string {
  const cleaned = raw
    .trim()
    .toLowerCase()
    .replace(/^@+/, '')
    .replace(/[^a-z0-9._-]/g, '')
    .slice(0, 32);
  if (cleaned.length >= 3) return cleaned;
  return `viber.${fallbackUid.slice(0, 6).toLowerCase()}`;
}

function syntheticBirthDateFromAge(age: number): string {
  const clampedAge = Math.max(15, Math.min(30, Math.round(age || 20)));
  const year = new Date().getUTCFullYear() - clampedAge;
  return `${year}-05-14`;
}

export function isFirebaseBootstrappedAdmin(user: FirebaseUser | null): boolean {
  return Boolean(
    user &&
      user.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL &&
      user.emailVerified
  );
}

export async function signInWithGooglePopup(): Promise<FirebaseUser> {
  const result = await signInWithPopup(auth, googleProvider);
  return result.user;
}

export async function signOutFirebase(): Promise<void> {
  if (auth.currentUser) {
    await signOut(auth);
  }
}

export async function fetchUserProfileIfExists(
  uid: string
): Promise<{ exists: boolean; profile?: Profile }> {
  const path = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    if (!snap.exists()) {
      return { exists: false };
    }
    const data = snap.data();
    let birthDate = syntheticBirthDateFromAge(Number(data.age) || 20);

    try {
      const privSnap = await getDoc(doc(db, 'users', uid, 'private', 'info'));
      if (privSnap.exists()) {
        const priv = privSnap.data();
        if (typeof priv.birthDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(priv.birthDate)) {
          birthDate = priv.birthDate;
        }
      }
    } catch {
      // Private doc optional on initial read
    }

    const emailVerifiedAdmin =
      auth.currentUser?.uid === uid && isFirebaseBootstrappedAdmin(auth.currentUser);

    return {
      exists: true,
      profile: {
        id: String(data.uid || uid),
        username: String(data.username || clampUsername('', uid)),
        displayName: String(data.displayName || 'Viber'),
        birthDate,
        role: emailVerifiedAdmin ? 'admin' : (data.role as Profile['role']) || 'member',
        avatarUrl:
          String(data.avatarUrl || '') ||
          '/src/assets/images/avatar_maya_1796588028028.jpg',
        bio: {
          fr: String(data.bioFr || ''),
          en: String(data.bioEn || ''),
        },
        city: String(data.city || 'Paris'),
        xp: Number(data.xp ?? 50),
        streakDays: Number(data.streakDays ?? 1),
        interests: Array.isArray(data.interests) ? data.interests.map(String) : ['int_music', 'int_design'],
        joinedCommunityIds: Array.isArray(data.joinedCommunityIds)
          ? data.joinedCommunityIds.map(String)
          : [],
        friendIds: [],
        blockedUserIds: Array.isArray(data.blockedUserIds)
          ? data.blockedUserIds.map(String)
          : [],
        dmPolicy: (data.dmPolicy as Profile['dmPolicy']) || 'mutuals_only',
        isSuspended: Boolean(data.isSuspended),
      },
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function createCloudUserAccount(
  user: FirebaseUser,
  input: {
    displayName: string;
    username: string;
    birthDate: string;
    phoneNumber: string;
    city: string;
    interests: string[];
    starterCommunities: string[];
  }
): Promise<Profile> {
  const uid = user.uid;
  const cleanDisplayName = input.displayName.trim().slice(0, 60) || 'Viber';
  const cleanUsername = clampUsername(input.username, uid);
  const cleanCity = (input.city.trim() || 'Paris').slice(0, 60);
  const { age, ageGroup } = getAgeGroup(input.birthDate);
  const clampedAge = Math.max(15, Math.min(30, age));
  const isMinor = ageGroup === '15-17';
  const dmPolicy = isMinor ? 'restricted_minor' : 'mutuals_only';
  const cleanInterests = input.interests
    .map((id) => id.trim().slice(0, 40))
    .filter(Boolean)
    .slice(0, 10);
  const finalInterests =
    cleanInterests.length >= 2 ? cleanInterests : ['int_music', 'int_design'];
  const cleanCommunities = input.starterCommunities.slice(0, 20);
  const cleanPhone = input.phoneNumber.trim().slice(0, 32) || '00000000';
  const cleanEmail = (user.email || '').trim().slice(0, 160);
  const avatarUrl = (
    user.photoURL && user.photoURL.length <= 300
      ? user.photoURL
      : '/src/assets/images/avatar_maya_1796588028028.jpg'
  ).slice(0, 300);

  const bioFr = `Nouveau membre VIBE à ${cleanCity}.`.slice(0, 240);
  const bioEn = `New VIBE member in ${cleanCity}.`.slice(0, 240);

  const batch = writeBatch(db);
  const userRef = doc(db, 'users', uid);
  const privRef = doc(db, 'users', uid, 'private', 'info');
  const welcomeNotifId = makeId('notif');
  const notifRef = doc(db, 'users', uid, 'notifications', welcomeNotifId);

  batch.set(userRef, {
    uid,
    username: cleanUsername,
    displayName: cleanDisplayName,
    age: clampedAge,
    ageGroup,
    role: 'member',
    avatarUrl,
    bioFr,
    bioEn,
    city: cleanCity,
    xp: 50,
    streakDays: 1,
    interests: finalInterests,
    joinedCommunityIds: cleanCommunities,
    blockedUserIds: [],
    dmPolicy,
    isSuspended: false,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  batch.set(privRef, {
    uid,
    birthDate: input.birthDate,
    phoneNumber: cleanPhone,
    email: cleanEmail,
    updatedAt: serverTimestamp(),
  });

  batch.set(notifRef, {
    userId: uid,
    messageFr: `Bienvenue sur VIBE, ${cleanDisplayName} ! (+50 XP de départ)`.slice(0, 240),
    messageEn: `Welcome to VIBE, ${cleanDisplayName}! (+50 starter XP)`.slice(0, 240),
    read: false,
    createdAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${uid}`);
  }

  return {
    id: uid,
    username: cleanUsername,
    displayName: cleanDisplayName,
    birthDate: input.birthDate,
    role: isFirebaseBootstrappedAdmin(user) ? 'admin' : 'member',
    avatarUrl,
    bio: { fr: bioFr, en: bioEn },
    city: cleanCity,
    xp: 50,
    streakDays: 1,
    interests: finalInterests,
    joinedCommunityIds: cleanCommunities,
    friendIds: [],
    blockedUserIds: [],
    dmPolicy,
    isSuspended: false,
  };
}

export function subscribeCloudVibeData(
  uid: string,
  isAdminUser: boolean,
  ownBirthDate: string | undefined,
  onUpdate: (snapshot: CloudSyncSnapshot) => void
): () => void {
  const latest: CloudSyncSnapshot = {
    users: [],
    posts: [],
    comments: [],
    quests: [],
    discussions: [],
    reports: [],
    moderationLogs: [],
    questProgress: {},
    notifications: [],
    pollVotes: {},
    postReactions: {},
    directMessages: [],
    cloudUserIds: new Set(),
    cloudPostIds: new Set(),
    cloudCommentIds: new Set(),
    cloudQuestIds: new Set(),
    cloudDiscussionIds: new Set(),
    cloudReportIds: new Set(),
    cloudDirectMessageIds: new Set(),
  };

  const emit = () => {
    onUpdate({
      ...latest,
      cloudUserIds: new Set(latest.cloudUserIds),
      cloudPostIds: new Set(latest.cloudPostIds),
      cloudCommentIds: new Set(latest.cloudCommentIds),
      cloudQuestIds: new Set(latest.cloudQuestIds),
      cloudDiscussionIds: new Set(latest.cloudDiscussionIds),
      cloudReportIds: new Set(latest.cloudReportIds),
      cloudDirectMessageIds: new Set(latest.cloudDirectMessageIds),
    });
  };

  const unsubscribers: Unsubscribe[] = [];

  // 1. Users
  const usersQuery = isAdminUser
    ? query(collection(db, 'users'), limit(50))
    : query(collection(db, 'users'), where('isSuspended', '==', false), limit(50));
  unsubscribers.push(
    onSnapshot(
      usersQuery,
      (snap) => {
        const ids = new Set<string>();
        latest.users = snap.docs.map((d) => {
          const data = d.data();
          const id = String(data.uid || d.id);
          ids.add(id);
          const isSelf = id === uid;
          return {
            id,
            username: String(data.username || clampUsername('', id)),
            displayName: String(data.displayName || 'Viber'),
            birthDate:
              isSelf && ownBirthDate
                ? ownBirthDate
                : syntheticBirthDateFromAge(Number(data.age) || 20),
            role:
              isSelf && isAdminUser
                ? 'admin'
                : (data.role as Profile['role']) || 'member',
            avatarUrl:
              String(data.avatarUrl || '') ||
              '/src/assets/images/avatar_maya_1796588028028.jpg',
            bio: {
              fr: String(data.bioFr || ''),
              en: String(data.bioEn || ''),
            },
            city: String(data.city || 'Paris'),
            xp: Number(data.xp ?? 50),
            streakDays: Number(data.streakDays ?? 1),
            interests: Array.isArray(data.interests) ? data.interests.map(String) : [],
            joinedCommunityIds: Array.isArray(data.joinedCommunityIds)
              ? data.joinedCommunityIds.map(String)
              : [],
            friendIds: [],
            blockedUserIds: Array.isArray(data.blockedUserIds)
              ? data.blockedUserIds.map(String)
              : [],
            dmPolicy: (data.dmPolicy as Profile['dmPolicy']) || 'mutuals_only',
            isSuspended: Boolean(data.isSuspended),
          };
        });
        latest.cloudUserIds = ids;
        emit();
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'users')
    )
  );

  // 2. Posts
  const postsQuery = isAdminUser
    ? query(collection(db, 'posts'), limit(50))
    : query(collection(db, 'posts'), where('status', '==', 'active'), limit(50));
  unsubscribers.push(
    onSnapshot(
      postsQuery,
      (snap) => {
        const ids = new Set<string>();
        latest.posts = snap.docs
          .map((d) => {
            const data = d.data();
            ids.add(d.id);
            const hasPoll =
              typeof data.pollOptionA === 'string' &&
              typeof data.pollOptionB === 'string' &&
              data.pollOptionA.trim().length > 0 &&
              data.pollOptionB.trim().length > 0;
            return {
              id: d.id,
              authorId: String(data.authorId || ''),
              communityId: String(data.communityId || 'comm_synth'),
              content: String(data.content || ''),
              imageUrl: data.imageUrl ? String(data.imageUrl) : undefined,
              audioBpm: typeof data.audioBpm === 'number' ? data.audioBpm : undefined,
              audioLabel: data.audioLabel ? String(data.audioLabel) : undefined,
              linkedQuestId: data.linkedQuestId ? String(data.linkedQuestId) : undefined,
              linkedQuestXp: typeof data.linkedQuestXp === 'number' ? data.linkedQuestXp : undefined,
              pollOptions: hasPoll
                ? [
                    {
                      id: 'opt_a',
                      label: String(data.pollOptionA),
                      votes: Number(data.pollVotesA ?? 0),
                    },
                    {
                      id: 'opt_b',
                      label: String(data.pollOptionB),
                      votes: Number(data.pollVotesB ?? 0),
                    },
                  ]
                : undefined,
              createdAt: toIsoString(data.createdAt),
              reactions: {
                spark: Number(data.reactionsSpark ?? 0),
                clap: Number(data.reactionsClap ?? 0),
                fire: Number(data.reactionsFire ?? 0),
              },
              sensitivity: (data.sensitivity as SensitivityLevel) || 'standard',
              status: (data.status as Post['status']) || 'active',
            };
          })
          .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
        latest.cloudPostIds = ids;
        emit();
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'posts')
    )
  );

  // 3. Comments
  const commentsQuery = isAdminUser
    ? query(collection(db, 'comments'), limit(100))
    : query(collection(db, 'comments'), where('status', '==', 'active'), limit(100));
  unsubscribers.push(
    onSnapshot(
      commentsQuery,
      (snap) => {
        const ids = new Set<string>();
        latest.comments = snap.docs
          .map((d) => {
            const data = d.data();
            ids.add(d.id);
            return {
              id: d.id,
              targetId: String(data.targetId || ''),
              targetType: (data.targetType as Comment['targetType']) || 'post',
              authorId: String(data.authorId || ''),
              body: String(data.body || ''),
              createdAt: toIsoString(data.createdAt),
              status: (data.status as Comment['status']) || 'active',
            };
          })
          .sort((a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt));
        latest.cloudCommentIds = ids;
        emit();
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'comments')
    )
  );

  // 4. Quests
  const questsQuery = isAdminUser
    ? query(collection(db, 'quests'), limit(50))
    : query(collection(db, 'quests'), where('isArchived', '==', false), limit(50));
  unsubscribers.push(
    onSnapshot(
      questsQuery,
      (snap) => {
        const ids = new Set<string>();
        latest.quests = snap.docs.map((d) => {
          const data = d.data();
          ids.add(d.id);
          return {
            id: d.id,
            title: String(data.title || ''),
            description: String(data.description || ''),
            scope: (data.scope as QuestScope) || 'daily',
            difficulty: (data.difficulty as QuestDifficulty) || 'easy',
            xpReward: Number(data.xpReward ?? 60),
            creatorId: String(data.creatorId || ''),
            participantsCount: Number(data.participantsCount ?? 1),
            category: String(data.category || 'Community'),
            deadlineLabel: { fr: 'Active', en: 'Active' },
            isArchived: Boolean(data.isArchived),
          };
        });
        latest.cloudQuestIds = ids;
        emit();
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'quests')
    )
  );

  // 5. Discussions
  const discussionsQuery = isAdminUser
    ? query(collection(db, 'discussions'), limit(50))
    : query(collection(db, 'discussions'), where('status', '==', 'active'), limit(50));
  unsubscribers.push(
    onSnapshot(
      discussionsQuery,
      (snap) => {
        const ids = new Set<string>();
        latest.discussions = snap.docs
          .map((d) => {
            const data = d.data();
            ids.add(d.id);
            return {
              id: d.id,
              authorId: String(data.authorId || ''),
              title: String(data.title || ''),
              prompt: String(data.prompt || ''),
              sensitivity: (data.sensitivity as SensitivityLevel) || 'standard',
              isModerated: Boolean(data.isModerated ?? true),
              createdAt: toIsoString(data.createdAt),
              reactions: {
                spark: Number(data.reactionsSpark ?? 0),
                clap: Number(data.reactionsClap ?? 0),
                fire: Number(data.reactionsFire ?? 0),
              },
              status: (data.status as DiscussionTopic['status']) || 'active',
            };
          })
          .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
        latest.cloudDiscussionIds = ids;
        emit();
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'discussions')
    )
  );

  // 6. Per-user Quest Progress
  const questProgressQuery = query(
    collection(db, 'users', uid, 'questProgress'),
    where('userId', '==', uid),
    limit(50)
  );
  unsubscribers.push(
    onSnapshot(
      questProgressQuery,
      (snap) => {
        const map: Record<string, QuestStatus> = {};
        for (const d of snap.docs) {
          const data = d.data();
          const status = data.status as QuestStatus;
          if (status === 'open' || status === 'joined' || status === 'completed') {
            map[String(data.questId || d.id)] = status;
          }
        }
        latest.questProgress = map;
        emit();
      },
      (error) => handleFirestoreError(error, OperationType.LIST, `users/${uid}/questProgress`)
    )
  );

  // 7. Per-user Notifications
  const notifQuery = query(
    collection(db, 'users', uid, 'notifications'),
    where('userId', '==', uid),
    limit(30)
  );
  unsubscribers.push(
    onSnapshot(
      notifQuery,
      (snap) => {
        latest.notifications = snap.docs
          .map((d) => {
            const data = d.data();
            return {
              id: d.id,
              message: {
                fr: String(data.messageFr || ''),
                en: String(data.messageEn || ''),
              },
              createdAt: toIsoString(data.createdAt),
              read: Boolean(data.read),
            };
          })
          .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
        emit();
      },
      (error) => handleFirestoreError(error, OperationType.LIST, `users/${uid}/notifications`)
    )
  );

  // 8. Reports (strictly reporter-scoped unless admin)
  const reportsQuery = isAdminUser
    ? query(collection(db, 'reports'), limit(50))
    : query(collection(db, 'reports'), where('reporterId', '==', uid), limit(30));
  unsubscribers.push(
    onSnapshot(
      reportsQuery,
      (snap) => {
        const ids = new Set<string>();
        latest.reports = snap.docs
          .map((d) => {
            const data = d.data();
            ids.add(d.id);
            return {
              id: d.id,
              reporterId: String(data.reporterId || ''),
              targetId: String(data.targetId || ''),
              targetType: (data.targetType as ReportTargetType) || 'post',
              targetAuthorId: String(data.targetAuthorId || ''),
              targetExcerpt: String(data.targetExcerpt || ''),
              reason: (data.reason as ReportReason) || 'spam',
              details: String(data.details || ''),
              createdAt: toIsoString(data.createdAt),
              status: (data.status as Report['status']) || 'pending',
            };
          })
          .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
        latest.cloudReportIds = ids;
        emit();
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'reports')
    )
  );

  // 9. Admin Moderation Logs
  if (isAdminUser) {
    const logsQuery = query(collection(db, 'moderationLogs'), limit(30));
    unsubscribers.push(
      onSnapshot(
        logsQuery,
        (snap) => {
          latest.moderationLogs = snap.docs
            .map((d) => {
              const data = d.data();
              return {
                id: d.id,
                moderatorId: String(data.moderatorId || ''),
                action: (data.action as ModerationLog['action']) || 'hide_content',
                targetLabel: String(data.targetLabel || ''),
                reason: String(data.reason || ''),
                createdAt: toIsoString(data.createdAt),
              };
            })
            .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
          emit();
        },
        (error) => handleFirestoreError(error, OperationType.LIST, 'moderationLogs')
      )
    );
  }

  // 10. Private Direct Messages (strictly participant-scoped)
  const dmQuery = query(
    collection(db, 'directMessages'),
    where('participants', 'array-contains', uid),
    limit(100)
  );
  unsubscribers.push(
    onSnapshot(
      dmQuery,
      (snap) => {
        const ids = new Set<string>();
        latest.directMessages = snap.docs
          .map((d) => {
            const data = d.data();
            ids.add(d.id);
            return {
              id: d.id,
              threadId: String(data.threadId || ''),
              senderId: String(data.senderId || ''),
              recipientId: String(data.recipientId || ''),
              body: String(data.body || ''),
              createdAt: toIsoString(data.createdAt),
              read: Boolean(data.read),
              status: (data.status as DirectMessage['status']) || 'active',
            };
          })
          .sort((a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt));
        latest.cloudDirectMessageIds = ids;
        emit();
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'directMessages')
    )
  );

  return () => {
    for (const unsub of unsubscribers) {
      unsub();
    }
  };
}

// --- Cloud Mutation Helpers ---

export async function cloudCreatePost(
  uid: string,
  postId: string,
  communityId: string,
  content: string,
  sensitivity: SensitivityLevel,
  attachments?: PostAttachments
): Promise<void> {
  const path = `posts/${postId}`;
  try {
    const payload: Record<string, unknown> = {
      authorId: uid,
      communityId: communityId.slice(0, 64),
      content: content.trim().slice(0, 600),
      reactionsSpark: 0,
      reactionsClap: 0,
      reactionsFire: 0,
      sensitivity,
      status: 'active',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (attachments?.imageUrl) {
      payload.imageUrl = attachments.imageUrl.slice(0, 300);
    }
    if (typeof attachments?.audioBpm === 'number' && attachments.audioBpm > 0) {
      payload.audioBpm = Math.max(60, Math.min(200, Math.round(attachments.audioBpm)));
      const labelStr =
        typeof attachments.audioLabel === 'string'
          ? attachments.audioLabel.trim().slice(0, 80)
          : '';
      payload.audioLabel = labelStr || 'Session Audio';
    }
    if (attachments?.linkedQuestId) {
      payload.linkedQuestId = attachments.linkedQuestId.slice(0, 128);
      if (typeof attachments.linkedQuestXp === 'number') {
        payload.linkedQuestXp = Math.max(0, Math.min(500, Math.round(attachments.linkedQuestXp)));
      }
    }
    if (attachments?.pollOptions && attachments.pollOptions.length === 2) {
      payload.pollOptionA = attachments.pollOptions[0].label.trim().slice(0, 80);
      payload.pollOptionB = attachments.pollOptions[1].label.trim().slice(0, 80);
      payload.pollVotesA = 0;
      payload.pollVotesB = 0;
    }

    await setDoc(doc(db, 'posts', postId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function cloudVotePostPoll(
  postId: string,
  votesA: number,
  votesB: number,
  postExistsInCloud: boolean
): Promise<void> {
  if (!postExistsInCloud) return;
  try {
    await updateDoc(doc(db, 'posts', postId), {
      pollVotesA: Math.max(0, votesA),
      pollVotesB: Math.max(0, votesB),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `posts/${postId}`);
  }
}

export async function cloudAwardUserXp(uid: string, nextXp: number): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      xp: Math.max(0, Math.min(1000000, Math.round(nextXp))),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function cloudCreateComment(
  uid: string,
  commentId: string,
  targetId: string,
  targetType: 'post' | 'discussion',
  body: string
): Promise<void> {
  const path = `comments/${commentId}`;
  try {
    await setDoc(doc(db, 'comments', commentId), {
      targetId: targetId.slice(0, 128),
      targetType,
      authorId: uid,
      body: body.trim().slice(0, 400),
      status: 'active',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function cloudUpdatePostReaction(
  uid: string,
  postId: string,
  nextCounts: Record<ReactionKind, number>,
  nextKind: ReactionKind | null,
  postExistsInCloud: boolean
): Promise<void> {
  if (!postExistsInCloud) return;
  try {
    await updateDoc(doc(db, 'posts', postId), {
      reactionsSpark: Math.max(0, nextCounts.spark),
      reactionsClap: Math.max(0, nextCounts.clap),
      reactionsFire: Math.max(0, nextCounts.fire),
      updatedAt: serverTimestamp(),
    });
    const reactRef = doc(db, 'posts', postId, 'reactions', uid);
    if (nextKind) {
      await setDoc(reactRef, {
        userId: uid,
        kind: nextKind,
        updatedAt: serverTimestamp(),
      });
    } else {
      await deleteDoc(reactRef).catch(() => undefined);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `posts/${postId}`);
  }
}

export async function cloudUpdateDiscussionReaction(
  discussionId: string,
  nextCounts: Record<ReactionKind, number>,
  discExistsInCloud: boolean
): Promise<void> {
  if (!discExistsInCloud) return;
  try {
    await updateDoc(doc(db, 'discussions', discussionId), {
      reactionsSpark: Math.max(0, nextCounts.spark),
      reactionsClap: Math.max(0, nextCounts.clap),
      reactionsFire: Math.max(0, nextCounts.fire),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `discussions/${discussionId}`);
  }
}

export async function cloudCreateQuest(
  uid: string,
  questId: string,
  input: {
    title: string;
    description: string;
    scope: QuestScope;
    difficulty: QuestDifficulty;
    xpReward: number;
    category: string;
  }
): Promise<void> {
  const path = `quests/${questId}`;
  try {
    await setDoc(doc(db, 'quests', questId), {
      title: input.title.trim().slice(0, 120),
      description: input.description.trim().slice(0, 400),
      scope: input.scope,
      difficulty: input.difficulty,
      xpReward: input.xpReward,
      creatorId: uid,
      participantsCount: 1,
      category: input.category.trim().slice(0, 60) || 'Community',
      isArchived: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function cloudUpdateQuestProgress(
  uid: string,
  questId: string,
  status: QuestStatus,
  questExistsInCloud: boolean,
  nextParticipantsCount?: number,
  nextUserXp?: number
): Promise<void> {
  const path = `users/${uid}/questProgress/${questId}`;
  try {
    await setDoc(doc(db, 'users', uid, 'questProgress', questId), {
      userId: uid,
      questId: questId.slice(0, 128),
      status,
      updatedAt: serverTimestamp(),
    });
    if (questExistsInCloud && typeof nextParticipantsCount === 'number') {
      await updateDoc(doc(db, 'quests', questId), {
        participantsCount: Math.max(0, nextParticipantsCount),
        updatedAt: serverTimestamp(),
      });
    }
    if (typeof nextUserXp === 'number') {
      await cloudAwardUserXp(uid, nextUserXp);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function cloudCreateDiscussion(
  uid: string,
  discussionId: string,
  title: string,
  prompt: string,
  sensitivity: SensitivityLevel
): Promise<void> {
  const path = `discussions/${discussionId}`;
  try {
    await setDoc(doc(db, 'discussions', discussionId), {
      authorId: uid,
      title: title.trim().slice(0, 140),
      prompt: prompt.trim().slice(0, 500),
      sensitivity,
      isModerated: true,
      reactionsSpark: 0,
      reactionsClap: 0,
      reactionsFire: 0,
      status: 'active',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function cloudVotePoll(
  uid: string,
  pollId: string,
  optionId: string
): Promise<void> {
  const path = `polls/${pollId}/votes/${uid}`;
  try {
    await setDoc(doc(db, 'polls', pollId, 'votes', uid), {
      userId: uid,
      pollId: pollId.slice(0, 128),
      optionId: optionId.slice(0, 64),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function cloudUpdateUserProfileFields(
  uid: string,
  fields: Partial<{
    username: string;
    displayName: string;
    bioFr: string;
    bioEn: string;
    city: string;
    avatarUrl: string;
    interests: string[];
    joinedCommunityIds: string[];
    blockedUserIds: string[];
    dmPolicy: 'mutuals_only' | 'community_members' | 'restricted_minor';
  }>
): Promise<void> {
  const path = `users/${uid}`;
  try {
    const payload: Record<string, unknown> = { updatedAt: serverTimestamp() };
    if (fields.username && fields.username.length >= 3 && fields.username.length <= 32) {
      payload.username = fields.username;
    }
    if (fields.displayName && fields.displayName.length >= 2 && fields.displayName.length <= 60) {
      payload.displayName = fields.displayName;
    }
    if (typeof fields.bioFr === 'string') payload.bioFr = fields.bioFr.slice(0, 240);
    if (typeof fields.bioEn === 'string') payload.bioEn = fields.bioEn.slice(0, 240);
    if (fields.city && fields.city.trim().length >= 1) payload.city = fields.city.trim().slice(0, 60);
    if (fields.avatarUrl && fields.avatarUrl.length <= 300) {
      payload.avatarUrl = fields.avatarUrl;
    }
    if (fields.interests) payload.interests = fields.interests.slice(0, 10);
    if (fields.joinedCommunityIds) {
      payload.joinedCommunityIds = fields.joinedCommunityIds.slice(0, 20);
    }
    if (fields.blockedUserIds) {
      payload.blockedUserIds = fields.blockedUserIds.slice(0, 100);
    }
    if (fields.dmPolicy) payload.dmPolicy = fields.dmPolicy;
    await updateDoc(doc(db, 'users', uid), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function cloudCreateReport(
  uid: string,
  reportId: string,
  input: {
    targetId: string;
    targetType: ReportTargetType;
    targetAuthorId: string;
    targetExcerpt: string;
    reason: ReportReason;
    details: string;
  }
): Promise<void> {
  const path = `reports/${reportId}`;
  try {
    await setDoc(doc(db, 'reports', reportId), {
      reporterId: uid,
      targetId: input.targetId.slice(0, 128),
      targetType: input.targetType,
      targetAuthorId: input.targetAuthorId.slice(0, 128),
      targetExcerpt: input.targetExcerpt.slice(0, 160),
      reason: input.reason,
      details: input.details.trim().slice(0, 400),
      status: 'pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function cloudMarkNotificationsRead(
  uid: string,
  notificationIds: string[]
): Promise<void> {
  if (notificationIds.length === 0) return;
  try {
    const batch = writeBatch(db);
    for (const id of notificationIds.slice(0, 30)) {
      batch.update(doc(db, 'users', uid, 'notifications', id), { read: true });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${uid}/notifications`);
  }
}

// --- Admin Cloud Operations ---

export async function cloudAdminUpdateReportStatus(
  moderatorUid: string,
  reportId: string,
  status: 'resolved_hidden' | 'dismissed',
  action: ModerationLog['action'],
  targetLabel: string,
  reason: string
): Promise<void> {
  try {
    await updateDoc(doc(db, 'reports', reportId), {
      status,
      updatedAt: serverTimestamp(),
    });
    const logId = makeId('log');
    await setDoc(doc(db, 'moderationLogs', logId), {
      moderatorId: moderatorUid,
      action,
      targetLabel: targetLabel.slice(0, 140),
      reason: reason.slice(0, 240),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `reports/${reportId}`);
  }
}

export async function cloudAdminSetContentStatus(
  moderatorUid: string,
  collectionName: 'posts' | 'discussions' | 'comments',
  docId: string,
  status: 'active' | 'hidden',
  action: ModerationLog['action'],
  targetLabel: string,
  reason: string
): Promise<void> {
  try {
    await updateDoc(doc(db, collectionName, docId), {
      status,
      updatedAt: serverTimestamp(),
    });
    const logId = makeId('log');
    await setDoc(doc(db, 'moderationLogs', logId), {
      moderatorId: moderatorUid,
      action,
      targetLabel: targetLabel.slice(0, 140),
      reason: reason.slice(0, 240),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `${collectionName}/${docId}`);
  }
}

export async function cloudAdminSetUserSuspended(
  moderatorUid: string,
  targetUserId: string,
  isSuspended: boolean,
  targetLabel: string,
  reason: string
): Promise<void> {
  try {
    await updateDoc(doc(db, 'users', targetUserId), {
      isSuspended,
      updatedAt: serverTimestamp(),
    });
    const logId = makeId('log');
    await setDoc(doc(db, 'moderationLogs', logId), {
      moderatorId: moderatorUid,
      action: isSuspended ? 'suspend_user' : 'unsuspend_user',
      targetLabel: targetLabel.slice(0, 140),
      reason: reason.slice(0, 240),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${targetUserId}`);
  }
}

export async function cloudAdminSetQuestArchived(
  moderatorUid: string,
  questId: string,
  isArchived: boolean,
  targetLabel: string,
  reason: string
): Promise<void> {
  try {
    await updateDoc(doc(db, 'quests', questId), {
      isArchived,
      updatedAt: serverTimestamp(),
    });
    const logId = makeId('log');
    await setDoc(doc(db, 'moderationLogs', logId), {
      moderatorId: moderatorUid,
      action: 'archive_quest',
      targetLabel: targetLabel.slice(0, 140),
      reason: reason.slice(0, 240),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `quests/${questId}`);
  }
}

// --- Direct Messages Cloud Operations ---

export async function cloudSendDirectMessage(
  senderId: string,
  messageId: string,
  recipientId: string,
  body: string
): Promise<void> {
  const path = `directMessages/${messageId}`;
  try {
    await setDoc(doc(db, 'directMessages', messageId), {
      threadId: makeDmThreadId(senderId, recipientId),
      senderId,
      recipientId: recipientId.slice(0, 128),
      participants: [senderId, recipientId.slice(0, 128)],
      body: body.trim().slice(0, MAX_DM_BODY_LENGTH),
      read: false,
      status: 'active',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function cloudMarkDirectMessagesRead(messageIds: string[]): Promise<void> {
  if (messageIds.length === 0) return;
  try {
    const batch = writeBatch(db);
    for (const id of messageIds.slice(0, 50)) {
      batch.update(doc(db, 'directMessages', id), {
        read: true,
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, 'directMessages');
  }
}

export async function cloudDeleteDirectMessage(messageId: string): Promise<void> {
  const path = `directMessages/${messageId}`;
  try {
    await updateDoc(doc(db, 'directMessages', messageId), {
      status: 'deleted',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}
