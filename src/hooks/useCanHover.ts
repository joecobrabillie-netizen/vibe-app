import { useEffect, useState } from 'react';

export function detectCanHover(
  matchMediaFn: ((query: string) => { matches: boolean }) | undefined =
    typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia.bind(window)
      : undefined
): boolean {
  if (!matchMediaFn) return false;
  return matchMediaFn('(hover: hover)').matches;
}

export function useCanHover(): boolean {
  const [canHover, setCanHover] = useState<boolean>(() => detectCanHover());

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return undefined;
    }

    const mq = window.matchMedia('(hover: hover)');
    setCanHover(mq.matches);

    const handleChange = (event: MediaQueryListEvent) => {
      setCanHover(event.matches);
    };

    if (typeof mq.addEventListener === 'function') {
      mq.addEventListener('change', handleChange);
      return () => mq.removeEventListener('change', handleChange);
    }

    mq.addListener(handleChange);
    return () => mq.removeListener(handleChange);
  }, []);

  return canHover;
}
