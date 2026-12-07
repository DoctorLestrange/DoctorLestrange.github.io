import type { AppCategory } from '../types/portfolio';

interface CategoryEmblemProps {
  category: AppCategory;
  className?: string;
}

export function CategoryEmblem({ category, className = 'w-5 h-5' }: CategoryEmblemProps) {
  switch (category) {
    case 'Security & Privacy':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.5" opacity="0.45" />
          <circle cx="12" cy="12" r="5" stroke="currentColor" strokeWidth="1.5" />
          <circle cx="12" cy="12" r="1.5" fill="currentColor" />
        </svg>
      );
    case 'Media & Vector':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <polygon points="12,3 21,19 3,19" stroke="currentColor" strokeWidth="1.5" opacity="0.55" />
          <polygon points="12,8 17.5,17.5 6.5,17.5" stroke="currentColor" strokeWidth="1.5" />
        </svg>
      );
    case 'Games & Education':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path
            d="M4 17V7h6v5h4V7h6v10h-6v-3h-4v3H4Z"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
        </svg>
      );
    case 'System Utilities':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <rect x="4" y="4" width="7" height="7" stroke="currentColor" strokeWidth="1.5" />
          <rect x="13" y="4" width="7" height="7" stroke="currentColor" strokeWidth="1.5" opacity="0.45" />
          <rect x="4" y="13" width="7" height="7" stroke="currentColor" strokeWidth="1.5" opacity="0.45" />
          <rect x="13" y="13" width="7" height="7" stroke="currentColor" strokeWidth="1.5" />
        </svg>
      );
    case 'Productivity':
    default:
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path d="M5 6h14M5 12h14M5 18h9" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          <circle cx="18" cy="18" r="2" stroke="currentColor" strokeWidth="1.5" />
        </svg>
      );
  }
}
