import test from 'node:test';
import assert from 'node:assert/strict';
import {
  hasProfileDraftChanges,
  isSafeProfileImageUrl,
  normalizeInterestTags,
  normalizeUsernameInput,
  ProfileCustomizationDraft,
  validateBroadLocation,
  validateProfileCustomizationDraft,
} from './profileCustomization';
import { updateProfileCustomizationState } from './storeState';
import { DEMO_SEED_STATE } from '../data/demoSeed';

const BASE_DRAFT: ProfileCustomizationDraft = {
  username: 'maya.studio',
  displayName: 'Maya',
  bio: 'Passionnée de synthés et de photo argentique.',
  avatarUrl: '/src/assets/images/avatar_maya_1796588028028.jpg',
  bannerUrl: '',
  bannerPreset: 'mint-studio',
  locationLabel: 'Lyon, France',
  interestTags: ['Synthés', 'Vinyles'],
};

test('normalizeUsernameInput strips @ prefix, lowercases, and removes disallowed characters', () => {
  assert.equal(normalizeUsernameInput(' @Maya.Studio! 2026 '), 'maya.studio2026');
  assert.equal(normalizeUsernameInput('@@Sora_Admin'), 'sora_admin');
});

test('validateBroadLocation accepts optional empty value and broad city/region/country', () => {
  assert.deepEqual(validateBroadLocation(''), { ok: true, value: '' });
  assert.deepEqual(validateBroadLocation('   '), { ok: true, value: '' });
  assert.deepEqual(validateBroadLocation('Lyon, France'), { ok: true, value: 'Lyon, France' });
  assert.deepEqual(validateBroadLocation('Bretagne'), { ok: true, value: 'Bretagne' });
  assert.deepEqual(validateBroadLocation('Montréal, QC'), { ok: true, value: 'Montréal, QC' });
});

test('validateBroadLocation rejects precise street addresses, postal codes, and contact info', () => {
  assert.equal(validateBroadLocation('12 rue de la Paix').ok, false);
  assert.equal(validateBroadLocation('12 rue de la Paix').errorKey, 'preciseAddress');
  assert.equal(validateBroadLocation('75001 Paris').ok, false);
  assert.equal(validateBroadLocation('75001 Paris').errorKey, 'preciseAddress');
  assert.equal(validateBroadLocation('45 Avenue Victor Hugo').ok, false);
  assert.equal(validateBroadLocation('221B Baker Street').ok, false);
  assert.equal(validateBroadLocation('maya@example.com').errorKey, 'unsafeContactInfo');
});

test('normalizeInterestTags trims, deduplicates case-insensitively, filters unsafe tags, and caps at 10', () => {
  const tags = normalizeInterestTags([
    '  Synthés ',
    'synthés',
    'Vinyles',
    'contact@test.com',
    'Photo',
    'Skate',
    'Cinéma',
    'Design',
    'Café',
    'Fanzines',
    'Code',
    'Mode',
    'Sérigraphie',
    'ExtraTagOverLimit',
  ]);
  assert.equal(tags.length, 10);
  assert.equal(tags[0], 'Synthés');
  assert.equal(tags[1], 'Vinyles');
  assert.ok(!tags.includes('contact@test.com'));
  assert.ok(!tags.includes('ExtraTagOverLimit'));
});

test('isSafeProfileImageUrl allows relative paths, https URLs, and bounded data image URLs only', () => {
  assert.equal(isSafeProfileImageUrl(''), true);
  assert.equal(isSafeProfileImageUrl('/src/assets/images/avatar_maya_1796588028028.jpg'), true);
  assert.equal(isSafeProfileImageUrl('https://example.com/photo.jpg'), true);
  assert.equal(isSafeProfileImageUrl('data:image/jpeg;base64,/9j/4AAQSkZJRg=='), true);
  assert.equal(isSafeProfileImageUrl('javascript:alert(1)'), false);
  assert.equal(isSafeProfileImageUrl('data:text/html;base64,PHNjcmlwdD4='), false);
  assert.equal(isSafeProfileImageUrl('/../../etc/passwd'), false);
});

test('validateProfileCustomizationDraft sanitizes valid drafts and catches invalid fields', () => {
  const valid = validateProfileCustomizationDraft({
    ...BASE_DRAFT,
    username: '@Maya_Wave',
    locationLabel: 'Bordeaux, France',
    interestTags: ['Vinyles', 'vinyles', 'Synthwave'],
  });
  assert.equal(valid.ok, true);
  if (valid.ok) {
    assert.equal(valid.sanitized.username, 'maya_wave');
    assert.equal(valid.sanitized.locationLabel, 'Bordeaux, France');
    assert.deepEqual(valid.sanitized.interestTags, ['Vinyles', 'Synthwave']);
  }

  const badAddress = validateProfileCustomizationDraft({
    ...BASE_DRAFT,
    locationLabel: '18 rue des Lilas, 69001',
  });
  assert.deepEqual(badAddress, { ok: false, errorKey: 'preciseAddress' });

  const shortUsername = validateProfileCustomizationDraft({
    ...BASE_DRAFT,
    username: 'ab',
  });
  assert.deepEqual(shortUsername, { ok: false, errorKey: 'usernameInvalid' });

  const unsafeBio = validateProfileCustomizationDraft({
    ...BASE_DRAFT,
    bio: 'DM me at maya@vibe.fr',
  });
  assert.deepEqual(unsafeBio, { ok: false, errorKey: 'bioUnsafe' });
});

test('hasProfileDraftChanges detects banner, text, location, and tag modifications', () => {
  assert.equal(hasProfileDraftChanges(BASE_DRAFT, { ...BASE_DRAFT }), false);
  assert.equal(
    hasProfileDraftChanges(BASE_DRAFT, { ...BASE_DRAFT, bannerPreset: 'sky-candy' }),
    true
  );
  assert.equal(
    hasProfileDraftChanges(BASE_DRAFT, { ...BASE_DRAFT, interestTags: ['Synthés'] }),
    true
  );
});

test('updateProfileCustomizationState updates matching profile in store immutably', () => {
  const initial = structuredClone(DEMO_SEED_STATE);
  const updated = updateProfileCustomizationState(initial, 'user_maya', {
    username: 'maya.synth',
    displayName: 'Maya L.',
    bio: 'Nouvelle bio créative',
    avatarUrl: '/src/assets/images/avatar_sora_1796588028564.jpg',
    bannerUrl: '',
    bannerPreset: 'lavender-cloud',
    locationLabel: 'Nantes, France',
    interestTags: ['Vinyles', 'Photo argentique'],
  });

  const maya = updated.profiles.find((p) => p.id === 'user_maya');
  assert.ok(maya);
  assert.equal(maya.username, 'maya.synth');
  assert.equal(maya.displayName, 'Maya L.');
  assert.equal(maya.bio.fr, 'Nouvelle bio créative');
  assert.equal(maya.bannerPreset, 'lavender-cloud');
  assert.equal(maya.locationLabel, 'Nantes, France');
  assert.deepEqual(maya.interestTags, ['Vinyles', 'Photo argentique']);

  // Other profiles remain untouched
  const leo = updated.profiles.find((p) => p.id === 'user_leo');
  assert.equal(leo?.username, 'leo.skates');
});
