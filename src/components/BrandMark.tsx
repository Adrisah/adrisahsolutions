import { useState } from 'react';
import { ShieldCheck, Layers } from 'lucide-react';
import type { ServiceCategory } from '../shared/types.ts';

/**
 * Custom Adrisah Solutions stylized "A" logo with sweeping emerald ribbon
 * and subtle handshake motif inside, matching the provided brand identity.
 */
export function BrandLogo({
  size = 44,
}: {
  light?: boolean;
  size?: number;
}) {
  const width = Math.round(size * 1.25);
  return (
    <svg
      width={width}
      height={size}
      viewBox="0 0 80 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="shrink-0"
    >
      {/* Left & right navy legs of the A */}
      <path
        d="M8 58L31 8H45L68 58H55.5L47.8 40.5H28.2L20.5 58H8Z"
        fill="#003580"
      />
      {/* Inner white cutout triangle */}
      <path d="M31.5 32.5L38 17.5L44.5 32.5H31.5Z" fill="#FFFFFF" />
      {/* Subtle handshake arcs across the lower arch */}
      <path
        d="M27.5 47C31.5 42.5 35.5 43 38 46C40.5 43 44.5 42.5 48.5 47"
        stroke="#FFFFFF"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M32 50.5L36.5 53.5C37.4 54.1 38.6 54.1 39.5 53.5L44 50.5"
        stroke="#FFFFFF"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      {/* Dynamic emerald green swoosh wrapping the A */}
      <path
        d="M2 53C12 31 35 19 64 17C51 22 33 30 13 55C9.5 59.5 4.5 57.5 2 53Z"
        fill="#009A44"
      />
      <path
        d="M17 58C31 36 52 24 76 19C65 24 44 33 27 58H17Z"
        fill="#00B552"
        opacity="0.88"
      />
    </svg>
  );
}

export function BrandWordmark({
  size = 42,
  showDivider = false,
}: {
  size?: number;
  showDivider?: boolean;
}) {
  return (
    <div className="flex shrink-0 items-center gap-2.5 whitespace-nowrap">
      <BrandLogo size={size} />
      <div className="flex flex-col leading-[0.95]">
        <span className="font-display text-[17px] font-extrabold tracking-tight text-[#003580]">
          ADRISAH
        </span>
        <span className="font-display text-[15px] font-extrabold tracking-tight text-[#009A44]">
          SOLUTIONS
        </span>
      </div>
      {showDivider && (
        <span aria-hidden="true" className="ml-2 hidden h-8 w-px bg-slate-300 xl:block" />
      )}
    </div>
  );
}

export function SafeImage({
  src,
  alt,
  className = '',
  fallbackTitle,
  theme = 'photo',
}: {
  src?: string;
  alt: string;
  className?: string;
  fallbackTitle?: string;
  theme?: 'photo' | 'security' | 'creative';
}) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    if (theme === 'security') {
      return (
        <div
          className={`relative flex flex-col items-center justify-center overflow-hidden bg-[#002D72] text-white ${className}`}
          aria-label={alt}
        >
          <svg
            className="absolute inset-0 h-full w-full opacity-15"
            viewBox="0 0 400 300"
            fill="none"
            preserveAspectRatio="xMidYMid slice"
          >
            <path d="M0 60H400M0 120H400M0 180H400M0 240H400" stroke="#93C5FD" strokeWidth="1" />
            <path d="M80 0V300M160 0V300M240 0V300M320 0V300" stroke="#93C5FD" strokeWidth="1" />
            <circle cx="200" cy="150" r="88" stroke="#009A44" strokeWidth="1.5" />
            <circle cx="200" cy="150" r="56" stroke="#FFFFFF" strokeWidth="1" strokeDasharray="4 4" />
          </svg>
          <ShieldCheck className="relative h-12 w-12 text-emerald-400" strokeWidth={1.6} />
          {fallbackTitle && (
            <span className="relative mt-3 px-4 text-center text-xs font-medium tracking-wide text-slate-100">
              {fallbackTitle}
            </span>
          )}
        </div>
      );
    }
    return (
      <div
        className={`relative flex flex-col items-center justify-center overflow-hidden bg-[#003580] text-white ${className}`}
        aria-label={alt}
      >
        <svg
          className="absolute inset-0 h-full w-full opacity-20"
          viewBox="0 0 400 300"
          fill="none"
          preserveAspectRatio="xMidYMid slice"
        >
          <rect x="40" y="50" width="120" height="90" rx="10" stroke="#FFFFFF" strokeWidth="1.2" />
          <rect x="180" y="90" width="170" height="110" rx="10" stroke="#34D399" strokeWidth="1.5" />
          <path d="M70 220H320" stroke="#93C5FD" strokeWidth="1.2" />
          <circle cx="310" cy="60" r="24" stroke="#34D399" strokeWidth="1.2" />
        </svg>
        <Layers className="relative h-11 w-11 text-emerald-300" strokeWidth={1.6} />
        {fallbackTitle && (
          <span className="relative mt-3 px-4 text-center text-xs font-medium tracking-wide text-slate-100">
            {fallbackTitle}
          </span>
        )}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}

export function CategoryVisual({
  category,
  className = '',
}: {
  category: ServiceCategory;
  className?: string;
}) {
  return (
    <SafeImage
      src={category.imageUrl}
      alt={category.name}
      className={className}
      theme={category.visualTheme}
      fallbackTitle={category.name}
    />
  );
}
