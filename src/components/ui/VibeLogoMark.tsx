interface VibeLogoMarkProps {
  className?: string;
}

export function VibeLogoMark({ className = 'w-8 h-8' }: VibeLogoMarkProps) {
  return (
    <img
      src="/vibe-icon.png"
      alt=""
      aria-hidden="true"
      decoding="async"
      className={`shrink-0 rounded-lg object-cover border-[1.5px] border-[#14141F] dark:border-white/25 bg-[#F7F4EE] shadow-[1.5px_1.5px_0_#14141F] dark:shadow-none ${className}`}
    />
  );
}
