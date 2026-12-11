import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const blueprintPath = path.resolve(process.cwd(), 'firebase-blueprint.json');
const rulesPath = path.resolve(process.cwd(), 'firestore.rules');

describe('Firestore Security Rules & Blueprint Invariants', () => {
  const blueprint = JSON.parse(fs.readFileSync(blueprintPath, 'utf8')) as {
    entities: Record<string, { properties: Record<string, { maxLength?: number; minLength?: number; pattern?: string }> }>;
    firestore: Record<string, { schema: { $ref: string } }>;
  };
  const rulesText = fs.readFileSync(rulesPath, 'utf8');

  it('covers every blueprint collection with an explicit match block and global default-deny', () => {
    expect(rulesText).toContain("rules_version = '2';");
    expect(rulesText).toContain('match /{document=**} {\n      allow read, write: if false;\n    }');

    expect(rulesText).toContain('match /admins/{userId}');
    expect(rulesText).toContain('match /users/{userId}');
    expect(rulesText).toContain('match /private/{docId}');
    expect(rulesText).toContain('match /questProgress/{questId}');
    expect(rulesText).toContain('match /notifications/{notificationId}');
    expect(rulesText).toContain('match /posts/{postId}');
    expect(rulesText).toContain('match /reactions/{userId}');
    expect(rulesText).toContain('match /comments/{commentId}');
    expect(rulesText).toContain('match /quests/{questId}');
    expect(rulesText).toContain('match /discussions/{discussionId}');
    expect(rulesText).toContain('match /polls/{pollId}/votes/{userId}');
    expect(rulesText).toContain('match /reports/{reportId}');
    expect(rulesText).toContain('match /moderationLogs/{logId}');
    expect(rulesText).toContain('match /directMessages/{messageId}');

    expect(Object.keys(blueprint.firestore).length).toBeGreaterThanOrEqual(14);
  });

  it('enforces PII isolation, non-blanket list queries, and static validation helpers', () => {
    // Public profile never holds phoneNumber, email, or birthDate
    const publicProfileProps = Object.keys(blueprint.entities.UserPublicProfile.properties);
    expect(publicProfileProps).not.toContain('phoneNumber');
    expect(publicProfileProps).not.toContain('email');
    expect(publicProfileProps).not.toContain('birthDate');

    // Private PII info contains sensitive fields
    const privateInfoProps = Object.keys(blueprint.entities.UserPrivateInfo.properties);
    expect(privateInfoProps).toContain('phoneNumber');
    expect(privateInfoProps).toContain('email');
    expect(privateInfoProps).toContain('birthDate');

    // Dirty dozen protections present in rules
    expect(rulesText).toContain("incoming().role == 'member'");
    expect(rulesText).toContain("data.dmPolicy == 'restricted_minor'");
    expect(rulesText).toContain('request.auth.token.email_verified == true');
    expect(rulesText).toContain('isValidId(');
    expect(rulesText).toContain('incoming().createdAt == request.time');
    expect(rulesText).toContain('incoming().updatedAt == request.time');
    expect(rulesText).not.toMatch(/allow\s+list\s*:\s*if\s*isSignedIn\(\)\s*;/);
  });

  it('synchronizes maxLength bounds between firebase-blueprint.json and firestore.rules', () => {
    expect(blueprint.entities.Post.properties.content.maxLength).toBe(600);
    expect(rulesText).toContain('data.content.size() <= 600');

    expect(blueprint.entities.Comment.properties.body.maxLength).toBe(400);
    expect(rulesText).toContain('data.body.size() <= 400');

    expect(blueprint.entities.UserPrivateInfo.properties.phoneNumber.maxLength).toBe(32);
    expect(rulesText).toContain('data.phoneNumber.size() <= 32');

    expect(blueprint.entities.DirectMessage.properties.body.maxLength).toBe(500);
    expect(rulesText).toContain('data.body.size() <= 500');
  });
});
