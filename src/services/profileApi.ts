import { auth } from '../firebase';
import type {
  BannerPresetId,
  ProfileCustomizationDraft,
  ProfileValidationErrorKey,
} from '../logic/profileCustomization';

export interface SavedProfilePayload {
  uid: string;
  username: string;
  displayName: string;
  bio: string;
  avatarUrl: string;
  bannerUrl: string;
  bannerPreset: BannerPresetId;
  locationLabel: string;
  interestTags: string[];
  updatedAt: string;
}

const DEMO_PROFILE_IDS = new Set(['user_maya', 'user_leo', 'user_sora']);

export function isSeededDemoProfileId(profileId: string): boolean {
  return DEMO_PROFILE_IDS.has(profileId);
}

async function getBearerHeaders(includeJson = false): Promise<Headers> {
  const headers = new Headers();
  if (includeJson) {
    headers.set('Content-Type', 'application/json');
  }
  await auth.authStateReady();
  const user = auth.currentUser;
  if (user) {
    const token = await user.getIdToken();
    headers.set('Authorization', `Bearer ${token}`);
  }
  return headers;
}

export async function fetchSavedProfileFromDb(
  profileId: string,
  isFirebaseAuthenticated: boolean
): Promise<SavedProfilePayload | null> {
  try {
    if (isFirebaseAuthenticated) {
      const headers = await getBearerHeaders(false);
      if (!headers.has('Authorization')) return null;
      const res = await fetch('/api/profile/me', { headers });
      if (!res.ok) return null;
      const json = (await res.json()) as { profile?: SavedProfilePayload | null };
      return json.profile ?? null;
    }

    if (isSeededDemoProfileId(profileId)) {
      const res = await fetch(`/api/profile/demo/${encodeURIComponent(profileId)}`);
      if (!res.ok) return null;
      const json = (await res.json()) as { profile?: SavedProfilePayload | null };
      return json.profile ?? null;
    }

    return null;
  } catch {
    return null;
  }
}

export async function saveProfileToDb(
  profileId: string,
  draft: ProfileCustomizationDraft,
  isFirebaseAuthenticated: boolean
): Promise<
  | { ok: true; profile: SavedProfilePayload }
  | { ok: false; errorKey?: ProfileValidationErrorKey; serverError?: string }
> {
  try {
    if (isFirebaseAuthenticated) {
      const headers = await getBearerHeaders(true);
      if (!headers.has('Authorization')) {
        return { ok: false, serverError: 'Authentication required.' };
      }
      const res = await fetch('/api/profile/me', {
        method: 'PUT',
        headers,
        body: JSON.stringify(draft),
      });
      const json = (await res.json().catch(() => ({}))) as {
        profile?: SavedProfilePayload;
        errorKey?: ProfileValidationErrorKey;
        error?: string;
      };
      if (!res.ok || !json.profile) {
        return {
          ok: false,
          errorKey: json.errorKey,
          serverError: json.error || 'Unable to save profile.',
        };
      }
      return { ok: true, profile: json.profile };
    }

    if (isSeededDemoProfileId(profileId)) {
      const res = await fetch(`/api/profile/demo/${encodeURIComponent(profileId)}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(draft),
      });
      const json = (await res.json().catch(() => ({}))) as {
        profile?: SavedProfilePayload;
        errorKey?: ProfileValidationErrorKey;
        error?: string;
      };
      if (!res.ok || !json.profile) {
        return {
          ok: false,
          errorKey: json.errorKey,
          serverError: json.error || 'Unable to save profile.',
        };
      }
      return { ok: true, profile: json.profile };
    }

    return { ok: false, serverError: 'Unsupported profile target.' };
  } catch (err) {
    return {
      ok: false,
      serverError: err instanceof Error ? err.message : 'Network error.',
    };
  }
}
