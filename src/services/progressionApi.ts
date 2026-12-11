import { auth } from '../firebase';
import type {
  CompletedQuestEntry,
  RealXpEventPayload,
  UnlockedBadgeRecord,
  XpHistoryEntry,
} from '../logic/progression';

const DEMO_PROFILE_IDS = new Set(['user_maya', 'user_leo', 'user_sora']);

export interface ProgressionSnapshotResponse {
  xpHistory: XpHistoryEntry[];
  completedQuests: CompletedQuestEntry[];
  unlockedBadges: UnlockedBadgeRecord[];
  totalRecordedXp: number;
}

const EMPTY_PROGRESSION: ProgressionSnapshotResponse = {
  xpHistory: [],
  completedQuests: [],
  unlockedBadges: [],
  totalRecordedXp: 0,
};

async function getAuthHeaders(isAuthed: boolean): Promise<Record<string, string> | null> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (isAuthed) {
    const user = auth.currentUser;
    if (!user) return null;
    const token = await user.getIdToken();
    headers.Authorization = `Bearer ${token}`;
  }
  return headers;
}

function getEndpointBase(profileId: string, isAuthed: boolean): string | null {
  if (isAuthed) return '/api/progression/me';
  if (DEMO_PROFILE_IDS.has(profileId)) {
    return `/api/progression/demo/${encodeURIComponent(profileId)}`;
  }
  return null;
}

export async function fetchProgressionFromDb(
  profileId: string,
  isAuthed: boolean
): Promise<ProgressionSnapshotResponse> {
  const base = getEndpointBase(profileId, isAuthed);
  if (!base) return EMPTY_PROGRESSION;

  try {
    const headers = await getAuthHeaders(isAuthed);
    if (!headers) return EMPTY_PROGRESSION;

    const res = await fetch(base, { method: 'GET', headers });
    if (!res.ok) return EMPTY_PROGRESSION;
    const data = (await res.json()) as { progression?: ProgressionSnapshotResponse };
    return data.progression ?? EMPTY_PROGRESSION;
  } catch {
    return EMPTY_PROGRESSION;
  }
}

export async function recordXpEventInDb(
  profileId: string,
  payload: RealXpEventPayload,
  isAuthed: boolean
): Promise<ProgressionSnapshotResponse | null> {
  const base = getEndpointBase(profileId, isAuthed);
  if (!base) return null;

  try {
    const headers = await getAuthHeaders(isAuthed);
    if (!headers) return null;

    const res = await fetch(`${base}/events`, {
      method: 'POST',
      headers,
      body: JSON.stringify(payload),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { progression?: ProgressionSnapshotResponse };
    return data.progression ?? null;
  } catch {
    return null;
  }
}

export async function syncUnlockedBadgesToDb(
  profileId: string,
  badgeIds: string[],
  isAuthed: boolean
): Promise<UnlockedBadgeRecord[] | null> {
  const base = getEndpointBase(profileId, isAuthed);
  if (!base || badgeIds.length === 0) return null;

  try {
    const headers = await getAuthHeaders(isAuthed);
    if (!headers) return null;

    const res = await fetch(`${base}/badges`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ badgeIds }),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { unlockedBadges?: UnlockedBadgeRecord[] };
    return data.unlockedBadges ?? null;
  } catch {
    return null;
  }
}
