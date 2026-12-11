import { describe, expect, it } from 'vitest';
import { DEMO_SEED_STATE } from '../data/demoSeed';
import { EMOJI_CATEGORIES, searchEmojiCatalog } from '../components/messages/emojiCatalog';
import {
  AUDIO_MIME_CANDIDATES,
  detectSupportedAudioMimeType,
  extractFileExtension,
  formatDuration,
  formatFileSize,
  generateSimulatedWaveform,
  normalizeWaveform,
  toggleMessageReactionMap,
} from './chatMedia';
import { sendDirectMessageState, toggleDirectMessageReactionState } from './storeState';

describe('chatMedia pure utilities', () => {
  it('formats durations as m:ss cleanly', () => {
    expect(formatDuration(0)).toBe('0:00');
    expect(formatDuration(4)).toBe('0:04');
    expect(formatDuration(65)).toBe('1:05');
    expect(formatDuration(-3)).toBe('0:00');
  });

  it('formats file sizes in French and English', () => {
    expect(formatFileSize(512, 'fr')).toBe('512 o');
    expect(formatFileSize(1536, 'fr')).toBe('1,5 Ko');
    expect(formatFileSize(2.5 * 1024 * 1024, 'fr')).toBe('2,5 Mo');
    expect(formatFileSize(1536, 'en')).toBe('1.5 KB');
  });

  it('extracts uppercase file extensions with fallback', () => {
    expect(extractFileExtension('maquette-vibe.pdf')).toBe('PDF');
    expect(extractFileExtension('brief.final.docx')).toBe('DOCX');
    expect(extractFileExtension('README')).toBe('FILE');
  });

  it('toggles message reactions immutably per user and prunes empty keys', () => {
    const added = toggleMessageReactionMap(undefined, '🔥', 'user_maya');
    expect(added).toEqual({ '🔥': ['user_maya'] });

    const secondUser = toggleMessageReactionMap(added, '🔥', 'user_sora');
    expect(secondUser).toEqual({ '🔥': ['user_maya', 'user_sora'] });

    const removedMaya = toggleMessageReactionMap(secondUser, '🔥', 'user_maya');
    expect(removedMaya).toEqual({ '🔥': ['user_sora'] });

    const pruned = toggleMessageReactionMap(removedMaya, '🔥', 'user_sora');
    expect(pruned).toEqual({});
  });

  it('detects supported audio MIME types in strict priority order for Chrome, Android, and iOS Safari', () => {
    expect(AUDIO_MIME_CANDIDATES).toEqual([
      'audio/webm;codecs=opus',
      'audio/webm',
      'audio/mp4',
      'audio/aac',
    ]);

    // Desktop Chrome / Android Chrome -> audio/webm;codecs=opus
    expect(
      detectSupportedAudioMimeType((mime) => mime === 'audio/webm;codecs=opus' || mime === 'audio/webm')
    ).toBe('audio/webm;codecs=opus');

    // Fallback to plain audio/webm
    expect(detectSupportedAudioMimeType((mime) => mime === 'audio/webm')).toBe('audio/webm');

    // iOS Safari -> audio/mp4
    expect(detectSupportedAudioMimeType((mime) => mime === 'audio/mp4' || mime === 'audio/aac')).toBe(
      'audio/mp4'
    );

    // Fallback to audio/aac
    expect(detectSupportedAudioMimeType((mime) => mime === 'audio/aac')).toBe('audio/aac');

    // None supported -> undefined (MediaRecorder default without mimeType option)
    expect(detectSupportedAudioMimeType(() => false)).toBeUndefined();
  });

  it('normalizes waveform samples into bounded bar amplitudes', () => {
    const bars = normalizeWaveform([0.1, 0.9, 0.5, 0.8], 8);
    expect(bars).toHaveLength(8);
    expect(bars.every((v) => v >= 0.18 && v <= 1)).toBe(true);

    const sim = generateSimulatedWaveform(42, 26);
    expect(sim).toHaveLength(26);
  });

  it('supports French emoji search and all 7 categories', () => {
    expect(EMOJI_CATEGORIES.map((c) => c.labelFr)).toEqual([
      'Sourires',
      'Gestes',
      'Cœurs',
      'Fête',
      'Objets',
      'Symboles',
      'Drapeaux',
    ]);
    const fireResults = searchEmojiCatalog('feu');
    expect(fireResults.some((e) => e.emoji === '🔥')).toBe(true);

    const franceResults = searchEmojiCatalog('france');
    expect(franceResults.some((e) => e.emoji === '🇫🇷')).toBe(true);

    const smileyOnly = searchEmojiCatalog('', 'smileys');
    expect(smileyOnly.every((e) => e.category === 'smileys')).toBe(true);
    expect(smileyOnly.length).toBeGreaterThan(50);
  });

  it('allows sending attachment-only direct messages and toggling DM reactions in storeState', () => {
    const afterVoice = sendDirectMessageState(
      DEMO_SEED_STATE,
      'user_sora',
      '',
      Date.now(),
      'dm_voice_test',
      {
        kind: 'audio',
        url: 'blob:https://vibe.app/voice-note-1',
        durationSec: 3,
        waveform: generateSimulatedWaveform(7, 26),
        mimeType: 'audio/mp4',
      }
    );

    const voiceMsg = afterVoice.directMessages.find((m) => m.id === 'dm_voice_test');
    expect(voiceMsg).toBeDefined();
    expect(voiceMsg?.attachment?.kind).toBe('audio');
    if (voiceMsg?.attachment?.kind === 'audio') {
      expect(voiceMsg.attachment.mimeType).toBe('audio/mp4');
    }
    expect(voiceMsg?.body).toBe('');

    const afterReact = toggleDirectMessageReactionState(afterVoice, 'dm_voice_test', '❤️');
    expect(afterReact.directMessages.find((m) => m.id === 'dm_voice_test')?.reactions).toEqual({
      '❤️': [DEMO_SEED_STATE.currentUserId],
    });

    const afterUnreact = toggleDirectMessageReactionState(afterReact, 'dm_voice_test', '❤️');
    expect(afterUnreact.directMessages.find((m) => m.id === 'dm_voice_test')?.reactions).toEqual(
      {}
    );
  });
});
