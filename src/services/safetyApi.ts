import type { User as FirebaseUser } from 'firebase/auth';
import type {
  SafetyAccessAction,
  SafetyAccessDecision,
  SafetyReportInputPayload,
  UserSafetySettings,
} from '../logic/safetyPolicy';
import type { AgeGroup } from '../types/vibe';

export interface SafetySnapshotDto {
  settings: UserSafetySettings;
  blockedUserIds: string[];
  ageGroup: AgeGroup;
  reportsCount: number;
}

const DEMO_PROFILE_IDS = new Set(['user_maya', 'user_leo', 'user_sora']);

async function buildSafetyEndpoint(
  firebaseUser: FirebaseUser | null,
  profileId: string,
  suffix = ''
): Promise<{ url: string; headers: Record<string, string> } | null> {
  if (firebaseUser) {
    const token = await firebaseUser.getIdToken();
    return {
      url: `/api/safety/me${suffix}`,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
    };
  }
  if (DEMO_PROFILE_IDS.has(profileId)) {
    return {
      url: `/api/safety/demo/${encodeURIComponent(profileId)}${suffix}`,
      headers: {
        'Content-Type': 'application/json',
      },
    };
  }
  return null;
}

export async function fetchSafetyFromDb(
  firebaseUser: FirebaseUser | null,
  profileId: string
): Promise<SafetySnapshotDto | null> {
  try {
    const endpoint = await buildSafetyEndpoint(firebaseUser, profileId);
    if (!endpoint) return null;
    const res = await fetch(endpoint.url, { method: 'GET', headers: endpoint.headers });
    if (!res.ok) return null;
    const data = (await res.json()) as { safety?: SafetySnapshotDto };
    return data.safety ?? null;
  } catch {
    return null;
  }
}

export async function saveSafetySettingsToDb(
  firebaseUser: FirebaseUser | null,
  profileId: string,
  patch: Partial<UserSafetySettings> & { birthDate?: string }
): Promise<
  | { ok: true; safety: SafetySnapshotDto }
  | { ok: false; code?: string; error: string }
> {
  try {
    const endpoint = await buildSafetyEndpoint(firebaseUser, profileId);
    if (!endpoint) {
      return { ok: false, error: 'No backend target available.' };
    }
    const res = await fetch(endpoint.url, {
      method: 'PUT',
      headers: endpoint.headers,
      body: JSON.stringify(patch),
    });
    const data = (await res.json().catch(() => ({}))) as {
      safety?: SafetySnapshotDto;
      code?: string;
      error?: string;
    };
    if (!res.ok || !data.safety) {
      return {
        ok: false,
        code: data.code,
        error: data.error || 'Unable to save safety settings.',
      };
    }
    return { ok: true, safety: data.safety };
  } catch {
    return { ok: false, error: 'Network error while saving safety settings.' };
  }
}

export async function blockUserInDb(
  firebaseUser: FirebaseUser | null,
  profileId: string,
  targetUserId: string
): Promise<SafetySnapshotDto | null> {
  try {
    const endpoint = await buildSafetyEndpoint(firebaseUser, profileId, '/block');
    if (!endpoint) return null;
    const res = await fetch(endpoint.url, {
      method: 'POST',
      headers: endpoint.headers,
      body: JSON.stringify({ targetUserId }),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { safety?: SafetySnapshotDto };
    return data.safety ?? null;
  } catch {
    return null;
  }
}

export async function unblockUserInDb(
  firebaseUser: FirebaseUser | null,
  profileId: string,
  targetUserId: string
): Promise<SafetySnapshotDto | null> {
  try {
    const endpoint = await buildSafetyEndpoint(
      firebaseUser,
      profileId,
      `/block/${encodeURIComponent(targetUserId)}`
    );
    if (!endpoint) return null;
    const res = await fetch(endpoint.url, {
      method: 'DELETE',
      headers: endpoint.headers,
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { safety?: SafetySnapshotDto };
    return data.safety ?? null;
  } catch {
    return null;
  }
}

export async function submitSafetyReportToDb(
  firebaseUser: FirebaseUser | null,
  profileId: string,
  payload: SafetyReportInputPayload
): Promise<boolean> {
  try {
    const endpoint = await buildSafetyEndpoint(firebaseUser, profileId, '/reports');
    if (!endpoint) return false;
    const res = await fetch(endpoint.url, {
      method: 'POST',
      headers: endpoint.headers,
      body: JSON.stringify(payload),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function enforceSafetyPolicyOnServer(params: {
  action: SafetyAccessAction;
  actorId: string;
  targetId: string;
  hasSharedCommunity: boolean;
  isMutualFriend: boolean;
  firebaseUser?: FirebaseUser | null;
}): Promise<SafetyAccessDecision> {
  try {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (params.firebaseUser) {
      const token = await params.firebaseUser.getIdToken();
      headers.Authorization = `Bearer ${token}`;
    }
    const res = await fetch('/api/safety/enforce', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        action: params.action,
        actorId: params.actorId,
        targetId: params.targetId,
        hasSharedCommunity: params.hasSharedCommunity,
        isMutualFriend: params.isMutualFriend,
      }),
    });
    const data = (await res.json().catch(() => ({}))) as SafetyAccessDecision;
    return {
      allowed: Boolean(res.ok && data.allowed),
      reason: data.reason,
    };
  } catch {
    return { allowed: true };
  }
}
