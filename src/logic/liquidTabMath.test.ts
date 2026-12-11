import { expect, test } from 'vitest';
import {
  doesVerticalDomeCoverTrack,
  getActiveDockIndex,
  getHorizontalPillTranslateCss,
  getHorizontalSlotWidthPercent,
  getVerticalDomeTranslateCss,
  getVerticalDomeTranslatePx,
  getVerticalPillTranslateCss,
} from './liquidTabMath';

const DOCK_TABS = ['vibe', 'sidequest', 'discover', 'unfiltered', 'profile', 'admin'] as const;

test('getActiveDockIndex matches all 6 vertical dock tabs in exact order and returns -1 for messages', () => {
  expect(getActiveDockIndex('vibe', DOCK_TABS)).toBe(0);
  expect(getActiveDockIndex('sidequest', DOCK_TABS)).toBe(1);
  expect(getActiveDockIndex('discover', DOCK_TABS)).toBe(2);
  expect(getActiveDockIndex('unfiltered', DOCK_TABS)).toBe(3);
  expect(getActiveDockIndex('profile', DOCK_TABS)).toBe(4);
  expect(getActiveDockIndex('admin', DOCK_TABS)).toBe(5);
  expect(getActiveDockIndex('messages', DOCK_TABS)).toBe(-1);
});

test('vertical sliding dome SVG spans the entire clipped track for all 6 tabs', () => {
  for (const slotHeight of [68, 74]) {
    for (let i = 0; i < DOCK_TABS.length; i += 1) {
      expect(doesVerticalDomeCoverTrack(i, DOCK_TABS.length, slotHeight)).toBe(true);
    }
  }
});

test('getVerticalDomeTranslatePx steps evenly by exact slot height', () => {
  const slot = 62;
  const positions = DOCK_TABS.map((_, i) => getVerticalDomeTranslatePx(i, DOCK_TABS.length, slot));
  for (let i = 1; i < positions.length; i += 1) {
    expect(positions[i] - positions[i - 1]).toBe(slot);
  }
});

test('vertical CSS helpers emit GPU-only translate3d transforms', () => {
  expect(getVerticalPillTranslateCss(4)).toBe('translate3d(0, 400%, 0)');
  expect(getVerticalDomeTranslateCss(2, 6)).toMatch(/^translate3d\(0, calc\(/);
});

test('horizontal mobile dock CSS helpers emit GPU-only translate3d transforms and exact 6-tab slot width', () => {
  expect(getHorizontalPillTranslateCss(0)).toBe('translate3d(0%, 0, 0)');
  expect(getHorizontalPillTranslateCss(3)).toBe('translate3d(300%, 0, 0)');
  expect(getHorizontalPillTranslateCss(-1)).toBe('translate3d(0%, 0, 0)');
  expect(getHorizontalSlotWidthPercent(6)).toBeCloseTo(16.6667, 3);
});

