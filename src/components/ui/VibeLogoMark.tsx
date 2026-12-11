import { useId } from 'react';

interface VibeLogoMarkProps {
  className?: string;
}

export function VibeLogoMark({ className = 'w-8 h-8' }: VibeLogoMarkProps) {
  const uid = useId().replace(/:/g, '');
  const c1Id = `vibe-c1-${uid}`;
  const c2Id = `vibe-c2-${uid}`;

  return (
    <svg
      viewBox="0 0 36 34"
      fill="none"
      aria-hidden="true"
      className={`shrink-0 drop-shadow-[0_0_8px_rgba(139,107,255,0.45)] ${className}`}
    >
      <defs>
        <clipPath id={c1Id}>
          <circle cx="13" cy="12" r="9.2" />
        </clipPath>
        <clipPath id={c2Id}>
          <circle cx="23" cy="12" r="9.2" />
        </clipPath>
      </defs>

      {/* Base 3 Spheres: Violet, Mint Cyan, Coral Pink */}
      <circle cx="13" cy="12" r="9.2" fill="#8B6BFF" />
      <circle cx="23" cy="12" r="9.2" fill="#4CF5DC" />
      <circle cx="18" cy="21" r="9.2" fill="#FF6B8B" />

      {/* Pairwise Intersections */}
      <circle cx="23" cy="12" r="9.2" fill="#BFFCF6" clipPath={`url(#${c1Id})`} />
      <circle cx="18" cy="21" r="9.2" fill="#F8B6EC" clipPath={`url(#${c1Id})`} />
      <circle cx="18" cy="21" r="9.2" fill="#FFE0D6" clipPath={`url(#${c2Id})`} />

      {/* Luminous White Triple-Overlap Center */}
      <g clipPath={`url(#${c1Id})`}>
        <circle cx="18" cy="21" r="9.2" fill="#FFFFFF" clipPath={`url(#${c2Id})`} />
      </g>
    </svg>
  );
}
