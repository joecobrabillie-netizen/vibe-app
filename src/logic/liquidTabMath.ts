import { PillarId } from '../types/vibe';

export const VERTICAL_SVG_HEIGHT = 1000;
export const VERTICAL_SVG_CENTER = 500;
export const VERTICAL_CORNER_INSET = 16;

export function getActiveDockIndex(
  activePillar: PillarId,
  tabIds: readonly PillarId[]
): number {
  return tabIds.indexOf(activePillar);
}

/**
 * Computes the vertical translation in pixels for the left-edge SVG wave
 * so the dome centered at VERTICAL_SVG_CENTER aligns with tab `index`
 * inside the clipped vertical track `[cornerInset, trackHeight + cornerInset]`.
 */
export function getVerticalDomeTranslatePx(
  index: number,
  tabCount: number,
  slotHeight: number,
  svgCenter: number = VERTICAL_SVG_CENTER
): number {
  const safeIndex = Math.max(0, Math.min(tabCount - 1, index));
  const tabCenterInTrack = (safeIndex + 0.5) * slotHeight;
  return tabCenterInTrack - svgCenter;
}

/**
 * Checks that the tall sliding SVG (`[offset, offset + svgHeight]`)
 * always spans the full clipped track `[0, tabCount * slotHeight]`.
 */
export function doesVerticalDomeCoverTrack(
  index: number,
  tabCount: number,
  slotHeight: number,
  svgHeight: number = VERTICAL_SVG_HEIGHT,
  svgCenter: number = VERTICAL_SVG_CENTER
): boolean {
  const offset = getVerticalDomeTranslatePx(index, tabCount, slotHeight, svgCenter);
  const trackHeight = tabCount * slotHeight;
  return offset <= 0 && offset + svgHeight >= trackHeight;
}

export function getVerticalDomeTranslateCss(
  index: number,
  tabCount: number,
  svgCenter: number = VERTICAL_SVG_CENTER
): string {
  const safeIndex = Math.max(0, Math.min(tabCount - 1, index));
  return `translate3d(0, calc(${safeIndex + 0.5} * var(--vdock-slot) - ${svgCenter}px), 0)`;
}

export function getVerticalPillTranslateCss(index: number): string {
  const safeIndex = Math.max(0, index);
  return `translate3d(0, ${safeIndex * 100}%, 0)`;
}

export function getHorizontalPillTranslateCss(index: number): string {
  const safeIndex = Math.max(0, index);
  return `translate3d(${safeIndex * 100}%, 0, 0)`;
}

export function getHorizontalSlotWidthPercent(tabCount: number): number {
  if (tabCount <= 0) return 100;
  return 100 / tabCount;
}

