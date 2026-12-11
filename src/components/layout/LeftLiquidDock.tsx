import { ReactNode, useRef, useState } from 'react';
import { Settings, Smile, Swords } from 'lucide-react';
import { useVibe } from '../../context/VibeContext';
import {
  getActiveDockIndex,
  getVerticalDomeTranslateCss,
  getVerticalPillTranslateCss,
  VERTICAL_SVG_HEIGHT,
} from '../../logic/liquidTabMath';
import { PillarId } from '../../types/vibe';

function VibeTargetIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <circle cx="12" cy="12" r="8.25" stroke="currentColor" strokeWidth="1.75" />
      <circle cx="12" cy="12" r="4.3" fill="currentColor" />
    </svg>
  );
}

function FourPointStarIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M12 3.2C12.7 8.4 15.6 11.3 20.8 12C15.6 12.7 12.7 15.6 12 20.8C11.3 15.6 8.4 12.7 3.2 12C8.4 11.3 11.3 8.4 12 3.2Z" />
    </svg>
  );
}

function QuestionMarkIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M9.2 8.75C9.2 7.1 10.45 5.9 12.1 5.9C13.75 5.9 15 7.05 15 8.6C15 9.95 14.15 10.75 13 11.45C12.2 11.95 11.9 12.45 11.9 13.45V14.2"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <circle cx="11.95" cy="17.7" r="1.25" fill="currentColor" />
    </svg>
  );
}

type DockIconComponent = (props: { className?: string; strokeWidth?: number }) => ReactNode;

const DOCK_TABS: readonly {
  id: PillarId;
  icon: DockIconComponent;
}[] = [
  { id: 'vibe', icon: VibeTargetIcon },
  {
    id: 'sidequest',
    icon: ({ className, strokeWidth }) => (
      <Swords className={className} strokeWidth={strokeWidth} aria-hidden="true" />
    ),
  },
  { id: 'discover', icon: FourPointStarIcon },
  { id: 'unfiltered', icon: QuestionMarkIcon },
  {
    id: 'profile',
    icon: ({ className, strokeWidth }) => (
      <Smile className={className} strokeWidth={strokeWidth} aria-hidden="true" />
    ),
  },
  {
    id: 'admin',
    icon: ({ className, strokeWidth }) => (
      <Settings className={className} strokeWidth={strokeWidth} aria-hidden="true" />
    ),
  },
];

const DOCK_TAB_IDS: readonly PillarId[] = DOCK_TABS.map((tab) => tab.id);

export function LeftLiquidDock() {
  const { activePillar, setActivePillar, t, pendingReportsCount, theme } = useVibe();
  const [movePulse, setMovePulse] = useState(0);
  const lastActiveRef = useRef<PillarId>(activePillar);

  const activeIndex = getActiveDockIndex(activePillar, DOCK_TAB_IDS);
  const hasActiveDockTab = activeIndex >= 0;
  const isDark = theme === 'dark';

  const surfaceColor = isDark ? '#18162A' : '#FFFFFF';
  const borderColor = isDark ? 'rgba(255, 255, 255, 0.16)' : '#14141F';

  const labels: Record<string, string> = {
    vibe: t.nav.vibe,
    sidequest: t.nav.sidequest,
    discover: t.nav.discover,
    unfiltered: t.nav.unfiltered,
    profile: t.nav.profile,
    admin: t.nav.admin,
  };

  const handleSelectTab = (id: PillarId) => {
    if (lastActiveRef.current !== id) {
      lastActiveRef.current = id;
      setMovePulse((count) => count + 1);
    }
    setActivePillar(id);
  };

  return (
    <nav
      aria-label={t.nav.primaryNavLabel}
      className="vertical-liquid-dock fixed left-0 top-14 bottom-0 z-30 w-[76px] sm:w-[88px] bg-white dark:bg-[#18162A] select-none transition-colors duration-200"
    >
      {/* Seamless top & bottom right-edge border lines connecting with TopNav's 2px border */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-0 right-0 h-4 w-[2px] bg-[#14141F] dark:bg-white/15"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-[calc(16px+6*var(--vdock-slot))] bottom-0 right-0 w-[2px] bg-[#14141F] dark:bg-white/15"
      />

      {/* Right-Edge Organic SVG Wave Track protruding smoothly toward content */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-4 h-[calc(6*var(--vdock-slot))] -right-[14px] w-[16px] overflow-hidden"
      >
        {hasActiveDockTab ? (
          <div
            className="relative w-[16px] liquid-gpu-layer"
            style={{
              height: `${VERTICAL_SVG_HEIGHT}px`,
              transform: getVerticalDomeTranslateCss(activeIndex, DOCK_TABS.length),
              transition: 'transform 0.5s cubic-bezier(0.34, 1.56, 0.64, 1)',
            }}
          >
            <svg
              width="16"
              height={VERTICAL_SVG_HEIGHT}
              viewBox={`0 0 16 ${VERTICAL_SVG_HEIGHT}`}
              fill="none"
              className="block"
            >
              <path
                d="M 0 468 L 1 468 C 1 484, 14 486, 14 500 C 14 514, 1 516, 1 532 L 0 532 Z"
                fill={surfaceColor}
              />
              <path
                d={`M 1 0 L 1 468 C 1 484, 14 486, 14 500 C 14 514, 1 516, 1 532 L 1 ${VERTICAL_SVG_HEIGHT}`}
                stroke={borderColor}
                strokeWidth="2"
              />
            </svg>
          </div>
        ) : (
          <div className="absolute top-0 bottom-0 left-0 w-[2px] bg-[#14141F] dark:bg-white/15" />
        )}
      </div>

      {/* Navigation Track starting cleanly below TopNav's black line */}
      <div className="relative pt-4 px-1.5">
        {/* Elastic Liquid Pill Indicator matching VIBE coral Neo-Brutalist theme */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-4 left-1.5 right-2 h-[var(--vdock-slot)] flex items-center justify-center liquid-gpu-layer"
          style={{
            transform: hasActiveDockTab
              ? getVerticalPillTranslateCss(activeIndex)
              : 'translate3d(-12px, 0, 0) scale3d(0.85, 0.85, 1)',
            opacity: hasActiveDockTab ? 1 : 0,
            transition:
              'transform 0.5s cubic-bezier(0.34, 1.56, 0.64, 1), opacity 180ms ease',
          }}
        >
          <span
            key={movePulse}
            className={`w-full h-[calc(100%-8px)] rounded-2xl bg-[#FF7A59] border-2 border-[#14141F] dark:border-white/25 shadow-[2px_2px_0_#14141F] dark:shadow-[2px_2px_0_rgba(0,0,0,0.6)] liquid-gpu-layer ${
              movePulse > 0 ? 'vertical-liquid-droplet-animate' : ''
            }`}
          />
        </div>

        {/* 6 Vertical Navigation Tabs in Exact Order */}
        <div className="relative z-10 flex flex-col">
          {DOCK_TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = activePillar === tab.id;
            const label = labels[tab.id];
            const showAdminBadge = tab.id === 'admin' && pendingReportsCount > 0;

            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => handleSelectTab(tab.id)}
                aria-current={isActive ? 'page' : undefined}
                aria-label={
                  showAdminBadge ? `${label} (${pendingReportsCount})` : label
                }
                className={`group relative flex flex-col items-center justify-center gap-1.5 h-[var(--vdock-slot)] w-full px-1 pr-1.5 rounded-2xl cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6E44FF] ${
                  isActive
                    ? 'text-[#14141F]'
                    : 'text-[#14141F]/65 hover:text-[#14141F] dark:text-slate-300/75 dark:hover:text-white'
                }`}
              >
                <span
                  className="relative inline-flex flex-col items-center justify-center gap-1.5 liquid-gpu-layer transition-colors duration-150"
                  style={{
                    transform: isActive
                      ? 'translate3d(1px, 0, 0)'
                      : 'translate3d(0, 0, 0)',
                    transition:
                      'transform 0.5s cubic-bezier(0.34, 1.56, 0.64, 1), color 180ms ease',
                  }}
                >
                  <Icon
                    className="w-5 h-5"
                    strokeWidth={isActive ? 2 : 1.65}
                  />
                  <span
                    className="text-[9.5px] sm:text-[11px] leading-none whitespace-nowrap tracking-tight"
                    style={{
                      fontWeight: isActive ? 700 : 600,
                    }}
                  >
                    {label}
                  </span>
                  {showAdminBadge && (
                    <span
                      aria-hidden="true"
                      className={`absolute -top-1 right-0 min-w-[14px] h-[14px] px-0.5 rounded-full text-[8px] font-mono font-bold tabular-nums flex items-center justify-center ${
                        isActive
                          ? 'bg-[#14141F] text-white'
                          : 'bg-[#FF7A59] text-[#14141F] border border-[#14141F]'
                      }`}
                    >
                      {pendingReportsCount}
                    </span>
                  )}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </nav>
  );
}
