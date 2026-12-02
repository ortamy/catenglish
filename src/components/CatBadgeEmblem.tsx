import React from 'react';

interface CatBadgeEmblemProps {
  badgeId: string;
  unlocked: boolean;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_CLASS_MAP: Record<NonNullable<CatBadgeEmblemProps['size']>, string> = {
  sm: 'w-9 h-9',
  md: 'w-16 h-16',
  lg: 'w-20 h-20',
};

function renderBadgeIllustration(badgeId: string): React.ReactNode {
  switch (badgeId) {
    case 'first-purr':
      return (
        <>
          <circle cx="32" cy="32" r="29" fill="#ECFDF5" stroke="#0F172A" strokeWidth="2.4" />
          <circle cx="32" cy="32" r="24" fill="#D1FAE5" />
          {/* Curled cat body */}
          <path
            d="M19 39C19 31.5 25 27 32.5 27C40 27 45 31.8 45 37.5C45 43.2 40.2 46 32.5 46C24.5 46 19 43.5 19 39Z"
            fill="#FFFFFF"
            stroke="#0F172A"
            strokeWidth="2.2"
          />
          {/* Cat head + ears */}
          <path
            d="M21 25L24.5 29.5C26 28.5 29 28.5 30.8 29.5L34 25V34.2C34 38 30.8 40.5 27.5 40.5C24.2 40.5 21 38 21 34.2V25Z"
            fill="#FFFFFF"
            stroke="#0F172A"
            strokeWidth="2.1"
            strokeLinejoin="round"
          />
          {/* Closed happy sleeping eyes */}
          <path d="M24 33.5C24.8 34.5 25.8 34.5 26.5 33.5" stroke="#0F172A" strokeWidth="1.7" strokeLinecap="round" />
          <path d="M28.5 33.5C29.3 34.5 30.3 34.5 31 33.5" stroke="#0F172A" strokeWidth="1.7" strokeLinecap="round" />
          {/* Cozy wrapped tail */}
          <path d="M43 40.5C46 39 46.5 34.5 43.5 33.5" stroke="#0F172A" strokeWidth="2.2" strokeLinecap="round" />
          {/* Purr waves + tiny heart */}
          <path d="M38 20.5C39.8 18.8 42.4 19 43.2 21C44 23 41.2 25.5 38 27.2C34.8 25.5 32 23 32.8 21C33.6 19 36.2 18.8 38 20.5Z" fill="#FB7185" stroke="#0F172A" strokeWidth="1.6" />
          <path d="M46 21C47.5 22.5 47.5 25 46 26.5" stroke="#059669" strokeWidth="2" strokeLinecap="round" />
        </>
      );

    case 'early-bird':
      return (
        <>
          <circle cx="32" cy="32" r="29" fill="#FFFBEB" stroke="#0F172A" strokeWidth="2.4" />
          <path d="M6 39C12 31 21 26 32 26C43 26 52 31 58 39" fill="#FEF3C7" />
          {/* Rising golden sun */}
          <circle cx="24" cy="27" r="8" fill="#F59E0B" stroke="#0F172A" strokeWidth="2" />
          <path d="M24 14V16.5M14.5 19.5L16.5 21.2M33.5 19.5L31.5 21.2" stroke="#D97706" strokeWidth="2" strokeLinecap="round" />
          {/* Ground hill */}
          <path d="M7.5 44C15 39 49 39 56.5 44C51.5 53.5 42.5 59 32 59C21.5 59 12.5 53.5 7.5 44Z" fill="#6ED3A7" stroke="#0F172A" strokeWidth="2.1" />
          {/* Perky cat silhouette watching bird */}
          <path
            d="M27 31L30.5 35C32 34.4 34 34.4 35.5 35L39 31V44H27V31Z"
            fill="#253248"
            stroke="#0F172A"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <circle cx="30.8" cy="37.5" r="1.2" fill="#FFFFFF" />
          <circle cx="35.2" cy="37.5" r="1.2" fill="#FFFFFF" />
          {/* Little morning bird perched on right */}
          <circle cx="46" cy="27.5" r="4" fill="#38BDF8" stroke="#0F172A" strokeWidth="1.8" />
          <path d="M49.5 27L52.5 28L49.5 29" fill="#F59E0B" stroke="#0F172A" strokeWidth="1.4" strokeLinejoin="round" />
          <path d="M42 29.5L39 32" stroke="#0F172A" strokeWidth="1.8" strokeLinecap="round" />
        </>
      );

    case 'spatial-whisker':
      return (
        <>
          <circle cx="32" cy="32" r="29" fill="#F0FDFA" stroke="#0F172A" strokeWidth="2.4" />
          {/* Isometric 3D Mint Box Back */}
          <polygon points="18,30 32,23 46,30 32,37" fill="#A7F3D0" stroke="#0F172A" strokeWidth="2" strokeLinejoin="round" />
          {/* Cat inside the box */}
          <path
            d="M24 20L27.5 23.5C29 22.8 35 22.8 36.5 23.5L40 20V33H24V20Z"
            fill="#FFFFFF"
            stroke="#0F172A"
            strokeWidth="2.1"
            strokeLinejoin="round"
          />
          <circle cx="29" cy="27" r="1.3" fill="#0F172A" />
          <circle cx="35" cy="27" r="1.3" fill="#0F172A" />
          {/* Isometric Box Front Faces */}
          <polygon points="18,30 32,37 32,51 18,44" fill="#6ED3A7" stroke="#0F172A" strokeWidth="2.1" strokeLinejoin="round" />
          <polygon points="46,30 32,37 32,51 46,44" fill="#34D399" stroke="#0F172A" strokeWidth="2.1" strokeLinejoin="round" />
          {/* Coordinate pin dot */}
          <circle cx="32" cy="14" r="2.5" fill="#0F172A" />
          <path d="M32 16.5V20" stroke="#0F172A" strokeWidth="1.8" strokeDasharray="2 2" />
        </>
      );

    case 'sharp-ears':
      return (
        <>
          <circle cx="32" cy="32" r="29" fill="#ECFDF5" stroke="#0F172A" strokeWidth="2.4" />
          {/* Acoustic rings */}
          <path d="M12 24C9.5 28.5 9.5 35.5 12 40" stroke="#10B981" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M16 27C14.3 30 14.3 34 16 37" stroke="#059669" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M52 24C54.5 28.5 54.5 35.5 52 40" stroke="#10B981" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M48 27C49.7 30 49.7 34 48 37" stroke="#059669" strokeWidth="2.2" strokeLinecap="round" />
          {/* Alert tall-eared cat face */}
          <path
            d="M21 16L27 24.5C28.5 24 35.5 24 37 24.5L43 16V37C43 43.2 38 47.5 32 47.5C26 47.5 21 43.2 21 37V16Z"
            fill="#FFFFFF"
            stroke="#0F172A"
            strokeWidth="2.3"
            strokeLinejoin="round"
          />
          <polygon points="23.5,20.5 26,24.5 23.5,26.5" fill="#6ED3A7" />
          <polygon points="40.5,20.5 38,24.5 40.5,26.5" fill="#6ED3A7" />
          <circle cx="27.5" cy="33.5" r="1.8" fill="#0F172A" />
          <circle cx="36.5" cy="33.5" r="1.8" fill="#0F172A" />
          <path d="M30 38L32 39.8L34 38" stroke="#0F172A" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
        </>
      );

    case 'grammar-guru':
      return (
        <>
          <circle cx="32" cy="32" r="29" fill="#EEF2FF" stroke="#0F172A" strokeWidth="2.4" />
          <circle cx="32" cy="32" r="24" fill="#1E293B" />
          {/* Golden 3D spatial axes crosshair */}
          <path d="M32 11V53M11 32H53" stroke="#64748B" strokeWidth="1.4" strokeDasharray="3 3" />
          <polygon points="48,14 49.8,18.2 54,20 49.8,21.8 48,26 46.2,21.8 42,20 46.2,18.2" fill="#FBBF24" />
          {/* Guru cat head */}
          <path
            d="M19 20L25.5 25C27.5 24 36.5 24 38.5 25L45 20V35.5C45 42.2 39.2 47 32 47C24.8 47 19 42.2 19 35.5V20Z"
            fill="#FFFFFF"
            stroke="#0F172A"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          {/* Guru golden spectacles */}
          <circle cx="26.5" cy="33" r="4.3" fill="#FEF3C7" stroke="#D97706" strokeWidth="2" />
          <circle cx="37.5" cy="33" r="4.3" fill="#FEF3C7" stroke="#D97706" strokeWidth="2" />
          <path d="M30.8 33H33.2" stroke="#D97706" strokeWidth="2" />
          <circle cx="26.5" cy="33" r="1.3" fill="#0F172A" />
          <circle cx="37.5" cy="33" r="1.3" fill="#0F172A" />
          {/* Mint vector tie */}
          <polygon points="32,42 27.5,48.5 32,51 36.5,48.5" fill="#6ED3A7" stroke="#0F172A" strokeWidth="1.6" />
        </>
      );

    case 'three-day-streak':
      return (
        <>
          <circle cx="32" cy="32" r="29" fill="#FFF1F2" stroke="#0F172A" strokeWidth="2.4" />
          {/* Flame crest aura */}
          <path
            d="M32 10C39 17 44 23 42.5 31C41 37.5 36.8 40 32 40C27.2 40 23 37.5 21.5 31C20 23 25 17 32 10Z"
            fill="#FDBA74"
            stroke="#0F172A"
            strokeWidth="2"
          />
          {/* Energetic streak cat face */}
          <path
            d="M23 23L27.5 26.5C29 25.8 35 25.8 36.5 26.5L41 23V34.5C41 39.2 37 42.5 32 42.5C27 42.5 23 39.2 23 34.5V23Z"
            fill="#FFFFFF"
            stroke="#0F172A"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <circle cx="28" cy="32.5" r="1.5" fill="#0F172A" />
          <circle cx="36" cy="32.5" r="1.5" fill="#0F172A" />
          <path d="M30.3 36.2L32 37.6L33.7 36.2" stroke="#0F172A" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
          {/* 3 Ascending Streak Chevrons */}
          <path d="M18 47L25 43L32 47L39 43L46 47" stroke="#F43F5E" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M21 52.5L26.5 49L32 52.5L37.5 49L43 52.5" stroke="#FB7185" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        </>
      );

    case 'all-age-scholar':
      return (
        <>
          <circle cx="32" cy="32" r="29" fill="#F0FDF4" stroke="#0F172A" strokeWidth="2.4" />
          {/* Compass Rose ring */}
          <circle cx="32" cy="32" r="21" fill="none" stroke="#6ED3A7" strokeWidth="2.5" strokeDasharray="5 4" />
          {/* Curious traveler cat */}
          <path
            d="M21 21L26.5 25.5C28.2 24.7 35.8 24.7 37.5 25.5L43 21V36.5C43 42.5 38 46.5 32 46.5C26 46.5 21 42.5 21 36.5V21Z"
            fill="#FFFFFF"
            stroke="#0F172A"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          {/* Navy patch */}
          <path d="M33 25C35.2 25.1 36.6 25.4 37.5 25.8L43 21.3V31C39.5 31.5 35.5 29.8 33 25Z" fill="#253248" />
          <circle cx="27" cy="33" r="1.6" fill="#0F172A" />
          <circle cx="37" cy="33" r="1.6" fill="#0F172A" />
          {/* Rolled trail map in front */}
          <rect x="20" y="40" width="24" height="7" rx="3.5" fill="#FEF3C7" stroke="#0F172A" strokeWidth="1.9" />
          <path d="M26 43.5H38" stroke="#059669" strokeWidth="1.8" strokeLinecap="round" />
        </>
      );

    case 'word-detective':
      return (
        <>
          <circle cx="32" cy="32" r="29" fill="#FEFCE8" stroke="#0F172A" strokeWidth="2.4" />
          {/* Detective magnifying glass lens */}
          <circle cx="29" cy="29" r="14" fill="#FFFFFF" stroke="#0F172A" strokeWidth="2.8" />
          <path d="M39.5 39.5L49 49" stroke="#0F172A" strokeWidth="4.5" strokeLinecap="round" />
          <path d="M39.5 39.5L49 49" stroke="#D97706" strokeWidth="2" strokeLinecap="round" />
          {/* Cat ears & eyes inside magnifier */}
          <path
            d="M21 24L24.5 27C26 26.2 32 26.2 33.5 27L37 24V33.5C37 37.4 33.4 40 29 40C24.6 40 21 37.4 21 33.5V24Z"
            fill="#FDE68A"
            stroke="#0F172A"
            strokeWidth="1.9"
            strokeLinejoin="round"
          />
          <circle cx="26" cy="32" r="1.4" fill="#0F172A" />
          <circle cx="32" cy="32" r="1.4" fill="#0F172A" />
          {/* Tiny clue paw print */}
          <circle cx="48" cy="21" r="2.2" fill="#059669" />
          <circle cx="44" cy="17.5" r="1.3" fill="#059669" />
          <circle cx="48" cy="16" r="1.3" fill="#059669" />
          <circle cx="52" cy="17.5" r="1.3" fill="#059669" />
        </>
      );

    case 'vocab-collector':
      return (
        <>
          <circle cx="32" cy="32" r="29" fill="#ECFEFF" stroke="#0F172A" strokeWidth="2.4" />
          {/* Fanned flashcards */}
          <rect x="16" y="20" width="20" height="26" rx="4" transform="rotate(-10 26 33)" fill="#A7F3D0" stroke="#0F172A" strokeWidth="2" />
          <rect x="26" y="19" width="20" height="26" rx="4" transform="rotate(8 36 32)" fill="#FFFFFF" stroke="#0F172A" strokeWidth="2" />
          {/* Card lines + miniature cat stamp */}
          <path d="M30 27H41M30 32H39" stroke="#0F172A" strokeWidth="1.9" strokeLinecap="round" />
          <circle cx="35.5" cy="39" r="3" fill="#6ED3A7" />
          {/* Cute cat paws holding stack bottom */}
          <ellipse cx="22" cy="46" rx="4.5" ry="3.2" fill="#FFFFFF" stroke="#0F172A" strokeWidth="2" />
          <ellipse cx="42" cy="46" rx="4.5" ry="3.2" fill="#FFFFFF" stroke="#0F172A" strokeWidth="2" />
        </>
      );

    case 'cat-chronicler':
      return (
        <>
          <circle cx="32" cy="32" r="29" fill="#FFF1F2" stroke="#0F172A" strokeWidth="2.4" />
          {/* Mood petals around */}
          <circle cx="20" cy="19" r="4" fill="#6ED3A7" stroke="#0F172A" strokeWidth="1.6" />
          <circle cx="44" cy="19" r="4" fill="#38BDF8" stroke="#0F172A" strokeWidth="1.6" />
          <circle cx="16" cy="41" r="3.5" fill="#FBBF24" stroke="#0F172A" strokeWidth="1.6" />
          <circle cx="48" cy="41" r="3.5" fill="#FB7185" stroke="#0F172A" strokeWidth="1.6" />
          {/* Expressive cat head */}
          <path
            d="M21 22L26.5 26.5C28.2 25.8 35.8 25.8 37.5 26.5L43 22V36.5C43 42.5 38 46.5 32 46.5C26 46.5 21 42.5 21 36.5V22Z"
            fill="#FFFFFF"
            stroke="#0F172A"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <circle cx="27" cy="34" r="1.7" fill="#0F172A" />
          <circle cx="37" cy="34" r="1.7" fill="#0F172A" />
          <path d="M29 39C30.5 41 33.5 41 35 39" stroke="#0F172A" strokeWidth="1.9" strokeLinecap="round" />
        </>
      );

    case 'upper-level-explorer':
      return (
        <>
          <circle cx="32" cy="32" r="29" fill="#F5F3FF" stroke="#0F172A" strokeWidth="2.4" />
          {/* Crescent moon */}
          <path d="M46 15C43.5 16 42 18.5 42.5 21.2C43 23.8 45.2 25.5 47.8 25.8C44.5 27.2 40.5 25.5 39.2 22C38 18.5 40 14.5 43.5 13.8C44.4 13.6 45.3 14.1 46 15Z" fill="#FBBF24" stroke="#0F172A" strokeWidth="1.4" />
          {/* Stepped B1-C2 mountain podium */}
          <path d="M14 48V40H23V34H32V28H46V48H14Z" fill="#C4B5FD" stroke="#0F172A" strokeWidth="2.1" strokeLinejoin="round" />
          {/* Summit cat */}
          <path
            d="M32 16L34.5 19H38.5L41 16V26H32V16Z"
            fill="#253248"
            stroke="#0F172A"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <circle cx="34.8" cy="21.5" r="1" fill="#FFFFFF" />
          <circle cx="38.2" cy="21.5" r="1" fill="#FFFFFF" />
        </>
      );

    case 'grammar-professor':
    default:
      return (
        <>
          <circle cx="32" cy="32" r="29" fill="#F1F5F9" stroke="#0F172A" strokeWidth="2.4" />
          <circle cx="32" cy="32" r="24" fill="#253248" />
          {/* Mortarboard graduation cap */}
          <polygon points="32,12 48,18 32,24 16,18" fill="#6ED3A7" stroke="#0F172A" strokeWidth="2" strokeLinejoin="round" />
          <path d="M46 19V27" stroke="#FBBF24" strokeWidth="2" strokeLinecap="round" />
          <circle cx="46" cy="28" r="1.8" fill="#FBBF24" />
          {/* Professor Whiskers face */}
          <path
            d="M21 24C21 22.8 43 22.8 43 24V37C43 43 38 47 32 47C26 47 21 43 21 37V24Z"
            fill="#FFFFFF"
            stroke="#0F172A"
            strokeWidth="2.1"
          />
          <circle cx="27" cy="33" r="3.6" fill="#E0F2FE" stroke="#0F172A" strokeWidth="1.8" />
          <circle cx="37" cy="33" r="3.6" fill="#E0F2FE" stroke="#0F172A" strokeWidth="1.8" />
          <path d="M30.6 33H33.4" stroke="#0F172A" strokeWidth="1.8" />
          {/* Signature mint bow tie */}
          <polygon points="32,46 25,43 25,49" fill="#6ED3A7" stroke="#0F172A" strokeWidth="1.5" strokeLinejoin="round" />
          <polygon points="32,46 39,43 39,49" fill="#6ED3A7" stroke="#0F172A" strokeWidth="1.5" strokeLinejoin="round" />
          <circle cx="32" cy="46" r="1.8" fill="#0F172A" />
        </>
      );
  }
}

export const CatBadgeEmblem: React.FC<CatBadgeEmblemProps> = ({
  badgeId,
  unlocked,
  size = 'md',
  className = '',
}) => {
  return (
    <div
      className={`relative inline-flex items-center justify-center shrink-0 transition-transform duration-200 ${
        SIZE_CLASS_MAP[size]
      } ${unlocked ? '' : 'grayscale opacity-55'} ${className}`}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-full drop-shadow-xs"
      >
        {renderBadgeIllustration(badgeId)}
      </svg>
    </div>
  );
};
