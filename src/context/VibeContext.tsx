import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { onAuthStateChanged, User as FirebaseUser } from 'firebase/auth';
import { auth } from '../firebase';
import { TranslationDictionary } from '../i18n/translations';
import { useI18n } from '../i18n/useI18n';
import {
  calculateCappedPostXp,
  getAgeGroup,
  getDayKey,
  getQuestXpReward,
  makeId,
  VIBEUR_CERTIFICATION_XP,
} from '../logic/vibeRules';
import { getAttachmentCloudFallbackBody } from '../logic/chatMedia';
import { useVibeStore } from '../services/useVibeStore';
import {
  cloudAdminSetContentStatus,
  cloudAdminSetQuestArchived,
  cloudAdminSetUserSuspended,
  cloudAdminUpdateReportStatus,
  cloudAwardUserXp,
  cloudCreateComment,
  cloudCreateDiscussion,
  cloudCreatePost,
  cloudCreateQuest,
  cloudCreateReport,
  cloudDeleteDirectMessage,
  cloudMarkDirectMessagesRead,
  cloudMarkNotificationsRead,
  cloudSendDirectMessage,
  CloudSyncSnapshot,
  cloudUpdateDiscussionReaction,
  cloudUpdatePostReaction,
  cloudUpdateQuestProgress,
  cloudUpdateUserProfileFields,
  cloudVotePoll,
  cloudVotePostPoll,
  createCloudUserAccount,
  fetchUserProfileIfExists,
  isFirebaseBootstrappedAdmin,
  signInWithGooglePopup,
  signOutFirebase,
  subscribeCloudVibeData,
} from '../services/vibeFirestore';
import {
  DirectMessageAttachment,
  Locale,
  LocalizedText,
  PillarId,
  PostAttachments,
  Profile,
  QuestDifficulty,
  QuestScope,
  QuestStatus,
  ReactionKind,
  ReportReason,
  ReportTargetType,
  SensitivityLevel,
  ThemeMode,
  VibeDemoState,
} from '../types/vibe';

export interface ReportTargetPayload {
  targetId: string;
  targetType: ReportTargetType;
  targetAuthorId: string;
  targetExcerpt: string;
}

export type CreateModalTab = 'post' | 'quest' | 'discussion';

export type AuthStatus = 'welcome' | 'authenticated' | 'guest';

const THEME_STORAGE_KEY = 'vibe_theme';
const AUTH_STORAGE_KEY = 'vibe_auth_status';

function getInitialTheme(): ThemeMode {
  if (typeof window !== 'undefined') {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'light' || saved === 'dark') {
      return saved;
    }
  }
  return 'light';
}

function getInitialAuthStatus(): AuthStatus {
  if (typeof window !== 'undefined') {
    const saved = window.localStorage.getItem(AUTH_STORAGE_KEY);
    if (saved === 'authenticated' || saved === 'guest') {
      return saved;
    }
  }
  return 'welcome';
}

export interface VibeContextValue {
  state: VibeDemoState;
  currentUser: Profile;
  userQuestProgress: Record<string, QuestStatus>;
  userReactions: Record<string, ReactionKind>;
  userPollVotes: Record<string, string>;
  pendingReportsCount: number;
  unreadDmCount: number;
  completedQuestsCount: number;
  userPostsCount: number;

  activePillar: PillarId;
  setActivePillar: (pillar: PillarId) => void;
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  selectedCommunityId: string;
  setSelectedCommunityId: (communityId: string) => void;
  theme: ThemeMode;
  toggleTheme: () => void;
  locale: Locale;
  toggleLocale: () => void;
  t: TranslationDictionary;
  localize: (text: LocalizedText | string) => string;

  createOpen: boolean;
  createInitialTab: CreateModalTab;
  openCreateFor: (tab: CreateModalTab) => void;
  closeCreate: () => void;

  reportTarget: ReportTargetPayload | null;
  setReportTarget: (payload: ReportTargetPayload | null) => void;
  contextDrawerOpen: boolean;
  openContextDrawer: () => void;
  closeContextDrawer: () => void;
  mobileChatOpen: boolean;
  setMobileChatOpen: (open: boolean) => void;
  toastMessage: string | null;
  showToast: (message: string) => void;

  authReady: boolean;
  authStatus: AuthStatus;
  firebaseUser: FirebaseUser | null;
  needsCloudOnboarding: boolean;
  isCloudConnected: boolean;
  signInWithGoogle: () => Promise<{ status: 'signed_in' | 'needs_profile' | 'error'; user?: FirebaseUser; errorCode?: string }>;
  signInWithProfile: (profileId: string) => void;
  registerAccount: (input: {
    displayName: string;
    username: string;
    birthDate: string;
    phoneNumber?: string;
    city: string;
    interests: string[];
  }) => Promise<{ ok: boolean; errorKey?: 'unsafeContactInfo' }>;
  continueAsGuest: () => void;
  signOutToWelcome: () => void;

  switchDemoProfile: (profileId: string) => void;
  resetDemoData: () => void;
  grantDemoXp: (amount: number) => void;
  vibeurCelebrationOpen: boolean;
  dismissVibeurCelebration: () => void;
  joinQuest: (questId: string) => void;
  completeQuest: (questId: string) => void;
  createQuest: (input: {
    title: string;
    description: string;
    scope: QuestScope;
    difficulty: QuestDifficulty;
    category: string;
  }) => void;
  toggleCommunityMembership: (communityId: string) => void;
  createPost: (
    body: string,
    communityId: string,
    sensitivity?: SensitivityLevel,
    attachments?: PostAttachments
  ) => { ok: boolean; errorKey?: 'unsafeContactInfo' | 'rateLimitReached' };
  votePostPoll: (postId: string, optionId: string) => void;
  reactToTarget: (
    targetType: 'post' | 'discussion',
    targetId: string,
    kind: ReactionKind
  ) => void;
  reactToPost: (postId: string, kind: ReactionKind) => void;
  addComment: (
    targetId: string,
    targetType: 'post' | 'discussion',
    body: string
  ) => { ok: boolean; errorKey?: 'unsafeContactInfo' };
  votePoll: (pollId: string, optionId: string) => void;
  reactToDiscussion: (discussionId: string, kind: ReactionKind) => void;
  createDiscussion: (
    title: string,
    prompt: string,
    sensitivity: SensitivityLevel
  ) => { ok: boolean; errorKey?: 'unsafeContactInfo' };
  toggleInterest: (interestId: string) => void;
  updateDmPolicy: (policy: 'mutuals_only' | 'community_members') => void;
  blockUser: (targetUserId: string) => void;
  unblockUser: (targetUserId: string) => void;
  submitReport: (input: {
    targetId: string;
    targetType: ReportTargetType;
    targetAuthorId: string;
    targetExcerpt: string;
    reason: ReportReason;
    details: string;
  }) => void;
  resolveReportHide: (reportId: string) => void;
  dismissReport: (reportId: string) => void;
  toggleUserSuspension: (userId: string) => void;
  restoreContent: (
    targetType: 'post' | 'discussion' | 'comment' | 'poll',
    targetId: string
  ) => void;
  toggleArchiveQuest: (questId: string) => void;
  markNotificationsRead: () => void;
  sendDirectMessage: (
    recipientId: string,
    body: string,
    attachment?: DirectMessageAttachment
  ) => { ok: boolean; errorKey?: 'unsafeContactInfo' | 'dmNotAllowed' | 'requiredText' };
  markDmThreadRead: (partnerId: string) => void;
  deleteDirectMessage: (messageId: string) => void;
  toggleDirectMessageReaction: (messageId: string, emoji: string) => void;
}

const VibeContext = createContext<VibeContextValue | null>(null);

export function VibeProvider({ children }: { children: ReactNode }) {
  const [activePillar, setActivePillar] = useState<PillarId>('vibe');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCommunityId, setSelectedCommunityId] = useState<string>('all');
  const [authStatus, setAuthStatus] = useState<AuthStatus>(getInitialAuthStatus);
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [needsCloudOnboarding, setNeedsCloudOnboarding] = useState(false);
  const [ownCloudBirthDate, setOwnCloudBirthDate] = useState<string | undefined>(undefined);
  const [theme, setTheme] = useState<ThemeMode>(getInitialTheme);
  const [createOpen, setCreateOpen] = useState(false);
  const [createInitialTab, setCreateInitialTab] = useState<CreateModalTab>('post');
  const [reportTarget, setReportTarget] = useState<ReportTargetPayload | null>(null);
  const [contextDrawerOpen, setContextDrawerOpen] = useState(false);
  const [mobileChatOpen, setMobileChatOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [vibeurCelebrationOpen, setVibeurCelebrationOpen] = useState(false);

  const cloudSnapshotRef = useRef<CloudSyncSnapshot | null>(null);

  const { locale, toggleLocale, t, localize } = useI18n();
  const store = useVibeStore();

  const isCloudConnected = Boolean(firebaseUser && !needsCloudOnboarding);

  // Firebase Auth Readiness Gate
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (!user) {
        setNeedsCloudOnboarding(false);
        setOwnCloudBirthDate(undefined);
        cloudSnapshotRef.current = null;
        setAuthReady(true);
        return;
      }

      try {
        const lookup = await fetchUserProfileIfExists(user.uid);
        if (lookup.exists && lookup.profile) {
          setOwnCloudBirthDate(lookup.profile.birthDate);
          store.upsertCloudProfile(lookup.profile);
          setNeedsCloudOnboarding(false);
          setAuthStatus('authenticated');
        } else {
          setNeedsCloudOnboarding(true);
          setAuthStatus('welcome');
        }
      } catch (err) {
        console.error('Auth profile check failed:', err);
      } finally {
        setAuthReady(true);
      }
    });

    return unsubscribe;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Live Firestore Subscription (strictly gated on authReady & signed-in user)
  useEffect(() => {
    if (!authReady || !firebaseUser || needsCloudOnboarding) return;
    const isAdminUser =
      isFirebaseBootstrappedAdmin(firebaseUser) ||
      store.currentUser.role === 'admin';

    const unsubscribe = subscribeCloudVibeData(
      firebaseUser.uid,
      isAdminUser,
      ownCloudBirthDate,
      (snapshot) => {
        cloudSnapshotRef.current = snapshot;
        store.mergeCloudSnapshot(firebaseUser.uid, snapshot);
      }
    );

    return unsubscribe;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authReady, firebaseUser?.uid, needsCloudOnboarding, ownCloudBirthDate]);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    window.localStorage.setItem(THEME_STORAGE_KEY, theme);
  }, [theme]);

  useEffect(() => {
    if (authStatus === 'welcome') {
      window.localStorage.removeItem(AUTH_STORAGE_KEY);
    } else {
      window.localStorage.setItem(AUTH_STORAGE_KEY, authStatus);
    }
  }, [authStatus]);

  useEffect(() => {
    if (activePillar !== 'messages') {
      setMobileChatOpen(false);
    }
  }, [activePillar]);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(null), 3200);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  const openCreateFor = useCallback((tab: CreateModalTab) => {
    setCreateInitialTab(tab);
    setCreateOpen(true);
  }, []);

  const closeCreate = useCallback(() => {
    setCreateOpen(false);
  }, []);

  const openContextDrawer = useCallback(() => {
    setContextDrawerOpen(true);
  }, []);

  const closeContextDrawer = useCallback(() => {
    setContextDrawerOpen(false);
  }, []);

  const showToast = useCallback((message: string) => {
    setToastMessage(message);
  }, []);

  const prevUserXpRef = useRef<{ id: string; xp: number }>({
    id: store.currentUser.id,
    xp: store.currentUser.xp,
  });

  useEffect(() => {
    const prev = prevUserXpRef.current;
    if (
      prev.id === store.currentUser.id &&
      prev.xp < VIBEUR_CERTIFICATION_XP &&
      store.currentUser.xp >= VIBEUR_CERTIFICATION_XP
    ) {
      setVibeurCelebrationOpen(true);
    }
    prevUserXpRef.current = { id: store.currentUser.id, xp: store.currentUser.xp };
  }, [store.currentUser.id, store.currentUser.xp]);

  const dismissVibeurCelebration = useCallback(() => {
    setVibeurCelebrationOpen(false);
  }, []);

  const grantDemoXp = useCallback(
    (amount: number) => {
      store.grantDemoXp(amount);
      if (firebaseUser && !needsCloudOnboarding) {
        void cloudAwardUserXp(firebaseUser.uid, store.currentUser.xp + amount);
      }
    },
    [store, firebaseUser, needsCloudOnboarding]
  );

  const signInWithGoogle = useCallback(async () => {
    try {
      const user = await signInWithGooglePopup();
      setFirebaseUser(user);
      const lookup = await fetchUserProfileIfExists(user.uid);
      if (lookup.exists && lookup.profile) {
        setOwnCloudBirthDate(lookup.profile.birthDate);
        store.upsertCloudProfile(lookup.profile);
        setNeedsCloudOnboarding(false);
        setAuthStatus('authenticated');
        setActivePillar('vibe');
        setToastMessage(t.auth.welcomeToast);
        return { status: 'signed_in' as const, user };
      }
      setNeedsCloudOnboarding(true);
      return { status: 'needs_profile' as const, user };
    } catch (error) {
      const code =
        error && typeof error === 'object' && 'code' in error
          ? String((error as { code: unknown }).code)
          : undefined;
      return { status: 'error' as const, errorCode: code };
    }
  }, [store, t.auth.welcomeToast]);

  const signInWithProfile = useCallback(
    (profileId: string) => {
      store.switchDemoProfile(profileId);
      setAuthStatus('authenticated');
      setActivePillar('vibe');
      setToastMessage(t.auth.welcomeToast);
    },
    [store, t.auth.welcomeToast]
  );

  const registerAccount = useCallback(
    async (input: {
      displayName: string;
      username: string;
      birthDate: string;
      phoneNumber?: string;
      city: string;
      interests: string[];
    }): Promise<{ ok: boolean; errorKey?: 'unsafeContactInfo' }> => {
      if (firebaseUser) {
        const isMinor = getAgeGroup(input.birthDate).ageGroup === '15-17';
        const starterCommunities = store.state.communities
          .filter((c) => (isMinor ? c.isMinorSafe : true))
          .slice(0, 2)
          .map((c) => c.id);

        const cloudProfile = await createCloudUserAccount(firebaseUser, {
          displayName: input.displayName,
          username: input.username,
          birthDate: input.birthDate,
          phoneNumber: input.phoneNumber || '00000000',
          city: input.city,
          interests: input.interests,
          starterCommunities,
        });

        setOwnCloudBirthDate(input.birthDate);
        store.upsertCloudProfile(cloudProfile);
        setNeedsCloudOnboarding(false);
        setAuthStatus('authenticated');
        setActivePillar('vibe');
        setToastMessage(t.auth.welcomeToast);
        return { ok: true };
      }

      const res = store.registerProfile(input);
      if (res.ok) {
        setAuthStatus('authenticated');
        setActivePillar('vibe');
        setToastMessage(t.auth.welcomeToast);
      }
      return res;
    },
    [firebaseUser, store, t.auth.welcomeToast]
  );

  const continueAsGuest = useCallback(() => {
    setAuthStatus('guest');
    setActivePillar('vibe');
    setToastMessage(t.auth.guestToast);
  }, [t.auth.guestToast]);

  const signOutToWelcome = useCallback(() => {
    void signOutFirebase();
    setContextDrawerOpen(false);
    setNeedsCloudOnboarding(false);
    setAuthStatus('welcome');
  }, []);

  // --- Cloud-Synced Mutations ---
  const createPost = useCallback(
    (
      body: string,
      communityId: string,
      sensitivity: SensitivityLevel = 'standard',
      attachments?: PostAttachments
    ): { ok: boolean; errorKey?: 'unsafeContactInfo' | 'rateLimitReached' } => {
      const postId = makeId('post');
      const res = store.createPost(body, communityId, sensitivity, postId, attachments);
      if (res.ok && firebaseUser && !needsCloudOnboarding) {
        const isMinor = getAgeGroup(store.currentUser.birthDate).ageGroup === '15-17';
        const effectiveSens: SensitivityLevel = isMinor ? 'standard' : sensitivity;
        const dayKey = getDayKey(Date.now());
        const { awardedXp } = calculateCappedPostXp(
          store.state.dailyPostXp[store.currentUser.id],
          dayKey
        );
        void cloudCreatePost(firebaseUser.uid, postId, communityId, body, effectiveSens, attachments);
        if (awardedXp > 0) {
          void cloudAwardUserXp(firebaseUser.uid, store.currentUser.xp + awardedXp);
        }
      }
      return res;
    },
    [store, firebaseUser, needsCloudOnboarding]
  );

  const votePostPoll = useCallback(
    (postId: string, optionId: string) => {
      const post = store.state.posts.find((p) => p.id === postId);
      const prevVote = store.state.pollVotes[store.currentUser.id]?.[postId] ?? null;
      store.votePostPoll(postId, optionId);
      if (
        post?.pollOptions &&
        post.pollOptions.length === 2 &&
        prevVote !== optionId &&
        firebaseUser &&
        !needsCloudOnboarding
      ) {
        const nextVotes = post.pollOptions.map((opt) => {
          if (opt.id === optionId) return opt.votes + 1;
          if (prevVote && opt.id === prevVote) return Math.max(0, opt.votes - 1);
          return opt.votes;
        });
        const inCloud = Boolean(cloudSnapshotRef.current?.cloudPostIds.has(postId));
        void cloudVotePostPoll(postId, nextVotes[0], nextVotes[1], inCloud);
      }
    },
    [store, firebaseUser, needsCloudOnboarding]
  );

  const addComment = useCallback(
    (
      targetId: string,
      targetType: 'post' | 'discussion',
      body: string
    ): { ok: boolean; errorKey?: 'unsafeContactInfo' } => {
      const commentId = makeId('comm');
      const res = store.addComment(targetId, targetType, body, commentId);
      if (res.ok && firebaseUser && !needsCloudOnboarding) {
        void cloudCreateComment(firebaseUser.uid, commentId, targetId, targetType, body);
      }
      return res;
    },
    [store, firebaseUser, needsCloudOnboarding]
  );

  const reactToTarget = useCallback(
    (targetType: 'post' | 'discussion', targetId: string, kind: ReactionKind) => {
      const uid = store.currentUser.id;
      const prevReaction = store.state.reactions[uid]?.[targetId] ?? null;
      const nextKind = prevReaction === kind ? null : kind;

      if (targetType === 'post') {
        const post = store.state.posts.find((p) => p.id === targetId);
        if (post && firebaseUser && !needsCloudOnboarding) {
          const nextCounts = { ...post.reactions };
          if (prevReaction === kind) {
            nextCounts[kind] = Math.max(0, nextCounts[kind] - 1);
          } else {
            if (prevReaction) nextCounts[prevReaction] = Math.max(0, nextCounts[prevReaction] - 1);
            nextCounts[kind] += 1;
          }
          const inCloud = Boolean(cloudSnapshotRef.current?.cloudPostIds.has(targetId));
          void cloudUpdatePostReaction(firebaseUser.uid, targetId, nextCounts, nextKind, inCloud);
        }
      } else {
        const disc = store.state.discussions.find((d) => d.id === targetId);
        if (disc && firebaseUser && !needsCloudOnboarding) {
          const nextCounts = { ...disc.reactions };
          if (prevReaction === kind) {
            nextCounts[kind] = Math.max(0, nextCounts[kind] - 1);
          } else {
            if (prevReaction) nextCounts[prevReaction] = Math.max(0, nextCounts[prevReaction] - 1);
            nextCounts[kind] += 1;
          }
          const inCloud = Boolean(cloudSnapshotRef.current?.cloudDiscussionIds.has(targetId));
          void cloudUpdateDiscussionReaction(targetId, nextCounts, inCloud);
        }
      }

      store.reactToTarget(targetType, targetId, kind);
    },
    [store, firebaseUser, needsCloudOnboarding]
  );

  const reactToPost = useCallback(
    (postId: string, kind: ReactionKind) => {
      reactToTarget('post', postId, kind);
    },
    [reactToTarget]
  );

  const reactToDiscussion = useCallback(
    (discussionId: string, kind: ReactionKind) => {
      reactToTarget('discussion', discussionId, kind);
    },
    [reactToTarget]
  );

  const createQuest = useCallback(
    (input: {
      title: string;
      description: string;
      scope: QuestScope;
      difficulty: QuestDifficulty;
      category: string;
    }) => {
      const questId = makeId('quest');
      store.createQuest({ ...input, id: questId });
      if (firebaseUser && !needsCloudOnboarding) {
        const xpReward = getQuestXpReward(input.scope, input.difficulty);
        void cloudCreateQuest(firebaseUser.uid, questId, { ...input, xpReward });
        void cloudUpdateQuestProgress(firebaseUser.uid, questId, 'joined', false);
      }
    },
    [store, firebaseUser, needsCloudOnboarding]
  );

  const joinQuest = useCallback(
    (questId: string) => {
      const quest = store.state.quests.find((q) => q.id === questId);
      const currentStatus = store.state.questProgress[store.currentUser.id]?.[questId] ?? 'open';
      store.joinQuest(questId);
      if (quest && currentStatus === 'open' && firebaseUser && !needsCloudOnboarding) {
        const inCloud = Boolean(cloudSnapshotRef.current?.cloudQuestIds.has(questId));
        void cloudUpdateQuestProgress(
          firebaseUser.uid,
          questId,
          'joined',
          inCloud,
          quest.participantsCount + 1
        );
      }
    },
    [store, firebaseUser, needsCloudOnboarding]
  );

  const completeQuest = useCallback(
    (questId: string) => {
      const quest = store.state.quests.find((q) => q.id === questId);
      const currentStatus = store.state.questProgress[store.currentUser.id]?.[questId] ?? 'open';
      store.completeQuest(questId);
      if (quest && currentStatus !== 'completed' && firebaseUser && !needsCloudOnboarding) {
        const inCloud = Boolean(cloudSnapshotRef.current?.cloudQuestIds.has(questId));
        const nextParticipants =
          currentStatus === 'open' ? quest.participantsCount + 1 : undefined;
        void cloudUpdateQuestProgress(
          firebaseUser.uid,
          questId,
          'completed',
          inCloud,
          nextParticipants,
          store.currentUser.xp + quest.xpReward
        );
      }
    },
    [store, firebaseUser, needsCloudOnboarding]
  );

  const createDiscussion = useCallback(
    (
      title: string,
      prompt: string,
      sensitivity: SensitivityLevel
    ): { ok: boolean; errorKey?: 'unsafeContactInfo' } => {
      const discId = makeId('disc');
      const res = store.createDiscussion(title, prompt, sensitivity, discId);
      if (res.ok && firebaseUser && !needsCloudOnboarding) {
        const isMinor = getAgeGroup(store.currentUser.birthDate).ageGroup === '15-17';
        void cloudCreateDiscussion(
          firebaseUser.uid,
          discId,
          title,
          prompt,
          isMinor ? 'standard' : sensitivity
        );
      }
      return res;
    },
    [store, firebaseUser, needsCloudOnboarding]
  );

  const votePoll = useCallback(
    (pollId: string, optionId: string) => {
      store.votePoll(pollId, optionId);
      if (firebaseUser && !needsCloudOnboarding) {
        void cloudVotePoll(firebaseUser.uid, pollId, optionId);
      }
    },
    [store, firebaseUser, needsCloudOnboarding]
  );

  const toggleInterest = useCallback(
    (interestId: string) => {
      const exists = store.currentUser.interests.includes(interestId);
      const next = exists
        ? store.currentUser.interests.filter((id) => id !== interestId)
        : [...store.currentUser.interests, interestId];
      store.toggleInterest(interestId);
      if (firebaseUser && !needsCloudOnboarding && next.length >= 1) {
        void cloudUpdateUserProfileFields(firebaseUser.uid, { interests: next });
      }
    },
    [store, firebaseUser, needsCloudOnboarding]
  );

  const toggleCommunityMembership = useCallback(
    (communityId: string) => {
      const isMember = store.currentUser.joinedCommunityIds.includes(communityId);
      const next = isMember
        ? store.currentUser.joinedCommunityIds.filter((id) => id !== communityId)
        : [...store.currentUser.joinedCommunityIds, communityId];
      store.toggleCommunityMembership(communityId);
      if (firebaseUser && !needsCloudOnboarding) {
        void cloudUpdateUserProfileFields(firebaseUser.uid, { joinedCommunityIds: next });
      }
    },
    [store, firebaseUser, needsCloudOnboarding]
  );

  const updateDmPolicy = useCallback(
    (policy: 'mutuals_only' | 'community_members') => {
      const isMinor = getAgeGroup(store.currentUser.birthDate).ageGroup === '15-17';
      const effectivePolicy = isMinor ? 'restricted_minor' : policy;
      store.updateDmPolicy(policy);
      if (firebaseUser && !needsCloudOnboarding) {
        void cloudUpdateUserProfileFields(firebaseUser.uid, { dmPolicy: effectivePolicy });
      }
    },
    [store, firebaseUser, needsCloudOnboarding]
  );

  const blockUser = useCallback(
    (targetUserId: string) => {
      if (targetUserId === store.currentUser.id) return;
      const next = store.currentUser.blockedUserIds.includes(targetUserId)
        ? store.currentUser.blockedUserIds
        : [...store.currentUser.blockedUserIds, targetUserId];
      store.blockUser(targetUserId);
      if (firebaseUser && !needsCloudOnboarding) {
        void cloudUpdateUserProfileFields(firebaseUser.uid, { blockedUserIds: next });
      }
    },
    [store, firebaseUser, needsCloudOnboarding]
  );

  const unblockUser = useCallback(
    (targetUserId: string) => {
      const next = store.currentUser.blockedUserIds.filter((id) => id !== targetUserId);
      store.unblockUser(targetUserId);
      if (firebaseUser && !needsCloudOnboarding) {
        void cloudUpdateUserProfileFields(firebaseUser.uid, { blockedUserIds: next });
      }
    },
    [store, firebaseUser, needsCloudOnboarding]
  );

  const submitReport = useCallback(
    (input: {
      targetId: string;
      targetType: ReportTargetType;
      targetAuthorId: string;
      targetExcerpt: string;
      reason: ReportReason;
      details: string;
    }) => {
      const reportId = makeId('rep');
      store.submitReport({ ...input, id: reportId });
      if (firebaseUser && !needsCloudOnboarding) {
        void cloudCreateReport(firebaseUser.uid, reportId, input);
      }
    },
    [store, firebaseUser, needsCloudOnboarding]
  );

  const markNotificationsRead = useCallback(() => {
    const unreadIds = store.state.notifications
      .filter((n) => !n.read && !n.id.startsWith('notif_'))
      .map((n) => n.id);
    store.markNotificationsRead();
    if (firebaseUser && !needsCloudOnboarding && unreadIds.length > 0) {
      void cloudMarkNotificationsRead(firebaseUser.uid, unreadIds);
    }
  }, [store, firebaseUser, needsCloudOnboarding]);

  const resolveReportHide = useCallback(
    (reportId: string) => {
      const report = store.state.reports.find((r) => r.id === reportId);
      store.resolveReportHide(reportId);
      if (
        report &&
        firebaseUser &&
        !needsCloudOnboarding &&
        cloudSnapshotRef.current?.cloudReportIds.has(reportId)
      ) {
        void cloudAdminUpdateReportStatus(
          firebaseUser.uid,
          reportId,
          'resolved_hidden',
          'hide_content',
          report.targetExcerpt || report.targetId,
          report.reason
        );
      }
    },
    [store, firebaseUser, needsCloudOnboarding]
  );

  const dismissReport = useCallback(
    (reportId: string) => {
      const report = store.state.reports.find((r) => r.id === reportId);
      store.dismissReport(reportId);
      if (
        report &&
        firebaseUser &&
        !needsCloudOnboarding &&
        cloudSnapshotRef.current?.cloudReportIds.has(reportId)
      ) {
        void cloudAdminUpdateReportStatus(
          firebaseUser.uid,
          reportId,
          'dismissed',
          'dismiss_report',
          report.targetExcerpt || report.targetId,
          'No violation found'
        );
      }
    },
    [store, firebaseUser, needsCloudOnboarding]
  );

  const toggleUserSuspension = useCallback(
    (userId: string) => {
      const target = store.state.profiles.find((p) => p.id === userId);
      store.toggleUserSuspension(userId);
      if (
        target &&
        firebaseUser &&
        !needsCloudOnboarding &&
        cloudSnapshotRef.current?.cloudUserIds.has(userId)
      ) {
        void cloudAdminSetUserSuspended(
          firebaseUser.uid,
          userId,
          !target.isSuspended,
          target.displayName,
          target.isSuspended ? 'Account reactivated' : 'Preventive suspension'
        );
      }
    },
    [store, firebaseUser, needsCloudOnboarding]
  );

  const restoreContent = useCallback(
    (targetType: 'post' | 'discussion' | 'comment' | 'poll', targetId: string) => {
      store.restoreContent(targetType, targetId);
      if (firebaseUser && !needsCloudOnboarding && targetType !== 'poll') {
        const col =
          targetType === 'post'
            ? 'posts'
            : targetType === 'discussion'
            ? 'discussions'
            : 'comments';
        const hasCloudDoc =
          (col === 'posts' && cloudSnapshotRef.current?.cloudPostIds.has(targetId)) ||
          (col === 'discussions' && cloudSnapshotRef.current?.cloudDiscussionIds.has(targetId)) ||
          (col === 'comments' && cloudSnapshotRef.current?.cloudCommentIds.has(targetId));
        if (hasCloudDoc) {
          void cloudAdminSetContentStatus(
            firebaseUser.uid,
            col,
            targetId,
            'active',
            'restore_content',
            targetId,
            'Restored by moderator'
          );
        }
      }
    },
    [store, firebaseUser, needsCloudOnboarding]
  );

  const toggleArchiveQuest = useCallback(
    (questId: string) => {
      const quest = store.state.quests.find((q) => q.id === questId);
      store.toggleArchiveQuest(questId);
      if (
        quest &&
        firebaseUser &&
        !needsCloudOnboarding &&
        cloudSnapshotRef.current?.cloudQuestIds.has(questId)
      ) {
        void cloudAdminSetQuestArchived(
          firebaseUser.uid,
          questId,
          !quest.isArchived,
          typeof quest.title === 'string' ? quest.title : quest.title.fr,
          quest.isArchived ? 'Reactivated' : 'Archived by moderation'
        );
      }
    },
    [store, firebaseUser, needsCloudOnboarding]
  );

  const sendDirectMessage = useCallback(
    (
      recipientId: string,
      body: string,
      attachment?: DirectMessageAttachment
    ): { ok: boolean; errorKey?: 'unsafeContactInfo' | 'dmNotAllowed' | 'requiredText' } => {
      const msgId = makeId('dm');
      const res = store.sendDirectMessage(recipientId, body, msgId, attachment);
      if (res.ok && firebaseUser && !needsCloudOnboarding) {
        const cloudBody =
          body.trim() || (attachment ? getAttachmentCloudFallbackBody(attachment) : '');
        if (cloudBody) {
          void cloudSendDirectMessage(firebaseUser.uid, msgId, recipientId, cloudBody);
        }
      }
      return res;
    },
    [store, firebaseUser, needsCloudOnboarding]
  );

  const markDmThreadRead = useCallback(
    (partnerId: string) => {
      const cloudUnreadIds = store.state.directMessages
        .filter(
          (m) =>
            m.status === 'active' &&
            m.senderId === partnerId &&
            m.recipientId === store.currentUser.id &&
            !m.read &&
            cloudSnapshotRef.current?.cloudDirectMessageIds.has(m.id)
        )
        .map((m) => m.id);
      store.markDmThreadRead(partnerId);
      if (firebaseUser && !needsCloudOnboarding && cloudUnreadIds.length > 0) {
        void cloudMarkDirectMessagesRead(cloudUnreadIds);
      }
    },
    [store, firebaseUser, needsCloudOnboarding]
  );

  const deleteDirectMessage = useCallback(
    (messageId: string) => {
      store.deleteDirectMessage(messageId);
      if (
        firebaseUser &&
        !needsCloudOnboarding &&
        cloudSnapshotRef.current?.cloudDirectMessageIds.has(messageId)
      ) {
        void cloudDeleteDirectMessage(messageId);
      }
    },
    [store, firebaseUser, needsCloudOnboarding]
  );

  const toggleDirectMessageReaction = useCallback(
    (messageId: string, emoji: string) => {
      store.toggleDirectMessageReaction(messageId, emoji);
    },
    [store]
  );

  const userQuestProgress = useMemo(
    () => store.state.questProgress[store.currentUser.id] ?? {},
    [store.state.questProgress, store.currentUser.id]
  );
  const userReactions = useMemo(
    () => store.state.reactions[store.currentUser.id] ?? {},
    [store.state.reactions, store.currentUser.id]
  );
  const userPollVotes = useMemo(
    () => store.state.pollVotes[store.currentUser.id] ?? {},
    [store.state.pollVotes, store.currentUser.id]
  );

  const pendingReportsCount = useMemo(
    () => store.state.reports.filter((r) => r.status === 'pending').length,
    [store.state.reports]
  );
  const unreadDmCount = useMemo(
    () =>
      store.state.directMessages.filter(
        (m) =>
          m.status === 'active' &&
          m.recipientId === store.currentUser.id &&
          !m.read
      ).length,
    [store.state.directMessages, store.currentUser.id]
  );
  const completedQuestsCount = useMemo(
    () => store.state.quests.filter((q) => userQuestProgress[q.id] === 'completed').length,
    [store.state.quests, userQuestProgress]
  );
  const userPostsCount = useMemo(
    () =>
      store.state.posts.filter(
        (p) => p.authorId === store.currentUser.id && p.status === 'active'
      ).length,
    [store.state.posts, store.currentUser.id]
  );

  const value: VibeContextValue = useMemo(
    () => ({
      state: store.state,
      currentUser: store.currentUser,
      userQuestProgress,
      userReactions,
      userPollVotes,
      pendingReportsCount,
      unreadDmCount,
      completedQuestsCount,
      userPostsCount,
      activePillar,
      setActivePillar,
      searchQuery,
      setSearchQuery,
      selectedCommunityId,
      setSelectedCommunityId,
      theme,
      toggleTheme,
      locale,
      toggleLocale,
      t,
      localize,
      createOpen,
      createInitialTab,
      openCreateFor,
      closeCreate,
      reportTarget,
      setReportTarget,
      contextDrawerOpen,
      openContextDrawer,
      closeContextDrawer,
      mobileChatOpen,
      setMobileChatOpen,
      toastMessage,
      showToast,
      authReady,
      authStatus,
      firebaseUser,
      needsCloudOnboarding,
      isCloudConnected,
      signInWithGoogle,
      signInWithProfile,
      registerAccount,
      continueAsGuest,
      signOutToWelcome,
      switchDemoProfile: store.switchDemoProfile,
      resetDemoData: store.resetDemoData,
      grantDemoXp,
      vibeurCelebrationOpen,
      dismissVibeurCelebration,
      joinQuest,
      completeQuest,
      createQuest,
      toggleCommunityMembership,
      createPost,
      votePostPoll,
      reactToTarget,
      reactToPost,
      addComment,
      votePoll,
      reactToDiscussion,
      createDiscussion,
      toggleInterest,
      updateDmPolicy,
      blockUser,
      unblockUser,
      submitReport,
      resolveReportHide,
      dismissReport,
      toggleUserSuspension,
      restoreContent,
      toggleArchiveQuest,
      markNotificationsRead,
      sendDirectMessage,
      markDmThreadRead,
      deleteDirectMessage,
      toggleDirectMessageReaction,
    }),
    [
      store,
      userQuestProgress,
      userReactions,
      userPollVotes,
      pendingReportsCount,
      unreadDmCount,
      completedQuestsCount,
      userPostsCount,
      activePillar,
      searchQuery,
      selectedCommunityId,
      theme,
      toggleTheme,
      locale,
      toggleLocale,
      t,
      localize,
      createOpen,
      createInitialTab,
      openCreateFor,
      closeCreate,
      reportTarget,
      contextDrawerOpen,
      openContextDrawer,
      closeContextDrawer,
      mobileChatOpen,
      toastMessage,
      showToast,
      authReady,
      authStatus,
      firebaseUser,
      needsCloudOnboarding,
      isCloudConnected,
      signInWithGoogle,
      signInWithProfile,
      registerAccount,
      continueAsGuest,
      signOutToWelcome,
      grantDemoXp,
      vibeurCelebrationOpen,
      dismissVibeurCelebration,
      joinQuest,
      completeQuest,
      createQuest,
      toggleCommunityMembership,
      createPost,
      votePostPoll,
      reactToTarget,
      reactToPost,
      addComment,
      votePoll,
      reactToDiscussion,
      createDiscussion,
      toggleInterest,
      updateDmPolicy,
      blockUser,
      unblockUser,
      submitReport,
      resolveReportHide,
      dismissReport,
      toggleUserSuspension,
      restoreContent,
      toggleArchiveQuest,
      markNotificationsRead,
      sendDirectMessage,
      markDmThreadRead,
      deleteDirectMessage,
      toggleDirectMessageReaction,
    ]
  );

  return <VibeContext.Provider value={value}>{children}</VibeContext.Provider>;
}

export function useVibe(): VibeContextValue {
  const ctx = useContext(VibeContext);
  if (!ctx) {
    throw new Error('useVibe must be used within a VibeProvider');
  }
  return ctx;
}
