import { Bike, Footprints } from 'lucide-react';
import type { ActivityType } from '../types/challenge';

interface ActivityIconProps {
  type: ActivityType;
  className?: string;
  strokeWidth?: number;
}

/**
 * Custom crisp single-weight icons for running and treadmill paired with
 * Lucide icons for cycling and walking so all 4 sports are instantly distinct.
 */
export function ActivityIcon({ type, className = 'w-5 h-5', strokeWidth = 1.9 }: ActivityIconProps) {
  if (type === 'bici') {
    return <Bike className={className} strokeWidth={strokeWidth} aria-hidden="true" />;
  }

  if (type === 'caminata') {
    return <Footprints className={className} strokeWidth={strokeWidth} aria-hidden="true" />;
  }

  if (type === 'correr') {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
        className={className}
        aria-hidden="true"
      >
        <circle cx="15" cy="4.5" r="2" />
        <path d="m7 17 3.5-4.5 2.5 2 3-4.5" />
        <path d="m9 9 3.5-1.5 2.5 3.5 3 .5" />
        <path d="m11 14 2.5 4.5-1.5 3" />
        <path d="m6.5 11.5 2.5-2.5" />
      </svg>
    );
  }

  // Cinta (Treadmill)
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M16 4h3l-2.5 11" />
      <path d="M14.5 7.5H18" />
      <rect x="3" y="15" width="17" height="3.5" rx="1.75" />
      <path d="M6.5 18.5 5 20.5" />
      <path d="M17.5 18.5 19 20.5" />
      <path d="M6.5 12h4" />
      <path d="M4.5 9h5" />
    </svg>
  );
}
