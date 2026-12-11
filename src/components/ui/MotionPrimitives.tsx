import { ReactNode } from 'react';
import { motion } from 'motion/react';

export const EASE_SMOOTH = [0.16, 1, 0.3, 1] as const;

export const SPRING_ORGANIC = {
  type: 'spring',
  stiffness: 380,
  damping: 26,
} as const;

export const SPRING_SNAPPY = SPRING_ORGANIC;

export const SPRING_SHEET = {
  type: 'spring',
  stiffness: 380,
  damping: 26,
  mass: 0.9,
} as const;

export const STAGGER_CONTAINER = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.05,
      delayChildren: 0,
    },
  },
} as const;

export const STAGGER_ITEM = {
  hidden: { opacity: 0, y: 16 },
  visible: {
    opacity: 1,
    y: 0,
    transition: SPRING_ORGANIC,
  },
} as const;

interface AnimatedSectionProps {
  children: ReactNode;
  className?: string;
}

export function AnimatedPillarView({ children, className = '' }: AnimatedSectionProps) {
  return <div className={className}>{children}</div>;
}
