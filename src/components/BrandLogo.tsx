import React from 'react';

interface BrandLogoProps {
  size?: number;
  className?: string;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({ size = 36, className = '' }) => {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="bb-logo-bg" x1="4" y1="4" x2="60" y2="60" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#172033" />
          <stop offset="100%" stopColor="#090D16" />
        </linearGradient>
        <linearGradient id="bb-logo-spark" x1="20" y1="44" x2="44" y2="20" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F59E0B" />
          <stop offset="100%" stopColor="#FDE047" />
        </linearGradient>
      </defs>

      {/* Outer tactical housing */}
      <rect
        x="2"
        y="2"
        width="60"
        height="60"
        rx="15"
        fill="url(#bb-logo-bg)"
        stroke="#334155"
        strokeWidth="2"
      />

      {/* Terminal caps */}
      <rect x="15" y="10" width="8" height="4" rx="1.5" fill="#475569" />
      <rect x="28" y="10" width="8" height="4" rx="1.5" fill="#475569" />
      <rect x="41" y="10" width="8" height="4" rx="1.5" fill="#475569" />

      <rect x="15" y="50" width="8" height="4" rx="1.5" fill="#475569" />
      <rect x="28" y="50" width="8" height="4" rx="1.5" fill="#475569" />
      <rect x="41" y="50" width="8" height="4" rx="1.5" fill="#475569" />

      {/* Blue wire */}
      <rect x="16.5" y="14" width="5" height="36" rx="2" fill="#2563EB" />
      <rect x="17.8" y="14" width="1.5" height="36" rx="0.75" fill="#60A5FA" opacity="0.6" />

      {/* Yellow wire (snipped) */}
      <rect x="29.5" y="14" width="5" height="13.5" rx="2" fill="#EAB308" />
      <rect x="30.8" y="14" width="1.5" height="13.5" rx="0.75" fill="#FEF08A" opacity="0.7" />
      <rect x="29.5" y="36.5" width="5" height="13.5" rx="2" fill="#EAB308" />
      <rect x="30.8" y="36.5" width="1.5" height="13.5" rx="0.75" fill="#FEF08A" opacity="0.7" />

      {/* Red wire */}
      <rect x="42.5" y="14" width="5" height="36" rx="2" fill="#E11D48" />
      <rect x="43.8" y="14" width="1.5" height="36" rx="0.75" fill="#FDA4AF" opacity="0.5" />

      {/* Snip slash & center spark */}
      <path d="M23 36.5L41 27.5" stroke="url(#bb-logo-spark)" strokeWidth="2.4" strokeLinecap="round" />
      <circle cx="32" cy="32" r="4" fill="#090D16" stroke="#F59E0B" strokeWidth="1.8" />
      <circle cx="32" cy="32" r="1.5" fill="#FEF08A" />
    </svg>
  );
};
