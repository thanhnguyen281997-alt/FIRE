import React from 'react';
import { ToolId } from '../types/game';

interface ToolIconProps {
  id: ToolId;
  className?: string;
}

export const ToolIcon: React.FC<ToolIconProps> = ({ id, className = 'w-6 h-6' }) => {
  switch (id) {
    case 'hand':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
          <path d="M18 11V6a2 2 0 0 0-4 0v4" />
          <path d="M14 10V4a2 2 0 0 0-4 0v6" />
          <path d="M10 10.5V5a2 2 0 0 0-4 0v9" />
          <path d="M6 12.5a2 2 0 0 0-3.5 1.3L4 19a4 4 0 0 0 3.8 3h6.4a4 4 0 0 0 3.8-2.9L19.5 13a2 2 0 0 0-1.5-2Z" />
        </svg>
      );
    case 'co2':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
          <rect x="6" y="8" width="8" height="13" rx="2.5" />
          <path d="M10 8V5" />
          <path d="M7.5 5h5" />
          <path d="M10 6h4l3-1v4l-3-1" />
          <path d="M17 5l4-1.5v7L17 9" />
          <path d="M8 14h4" />
        </svg>
      );
    case 'abc':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
          <rect x="5.5" y="8" width="8.5" height="13" rx="2.5" />
          <path d="M9.75 8V4.5" />
          <path d="M7.5 4.5h5" />
          <circle cx="9.75" cy="12" r="1.6" />
          <path d="M14 7c3.5 0 5 2 5 6.5V18" />
          <path d="M17.5 18h3" />
        </svg>
      );
    case 'lid':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
          <path d="M9.5 10a2.5 2.5 0 0 1 5 0" />
          <path d="M3 16c1.5-4.2 5-6 9-6s7.5 1.8 9 6" />
          <path d="M2 16h20" />
          <path d="M5 18.5h14" />
        </svg>
      );
    case 'wet_cloth':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
          <path d="M5 6h14v11a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6Z" />
          <path d="M5 10h14" />
          <path d="M8 15h8" />
          <path d="M12 2.5c0 0 2 1.8 2 3a2 2 0 0 1-4 0c0-1.2 2-3 2-3Z" />
        </svg>
      );
    case 'breaker':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
          <rect x="4" y="3" width="16" height="18" rx="2" />
          <rect x="8.5" y="7" width="7" height="10" rx="1" />
          <path d="M8.5 12h7" />
          <path d="M12 12v3" />
        </svg>
      );
    case 'water':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
          <path d="M5 8h14l-1.5 11.5a2 2 0 0 1-2 1.5H8.5a2 2 0 0 1-2-1.5L5 8Z" />
          <path d="M7.5 8a4.5 4.5 0 0 1 9 0" />
          <path d="M6.5 12.5c1.8 1 3.7 1 5.5 0s3.7-1 5.5 0" />
        </svg>
      );
  }
};
