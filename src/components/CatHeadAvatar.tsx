import React from 'react';
import { shouldShowPinkSignatureBow } from '../engine/catOutfitShopEngine';
import { CatOutfitId, CatPersonaId } from '../types/learning';

interface CatHeadAvatarProps {
  role: 'companion' | 'user';
  persona?: CatPersonaId;
  equippedOutfits?: CatOutfitId[];
  animateState?: 'idle' | 'speaking' | 'thinking';
  reducedMotion?: boolean;
  size?: 'sm' | 'md';
  className?: string;
}

export const CatHeadAvatar: React.FC<CatHeadAvatarProps> = ({
  role,
  persona = 'classic',
  equippedOutfits = [],
  animateState = 'idle',
  reducedMotion = false,
  size = 'md',
  className = '',
}) => {
  const isCompanion = role === 'companion';
  const isPink = !isCompanion && persona === 'pink-teacher';
  const outfitSet = new Set(isCompanion ? [] : equippedOutfits);

  const furBase = isCompanion ? '#F3A85A' : isPink ? '#FAD2E1' : '#FFFBF5';
  const furShade = isCompanion ? '#D68234' : isPink ? '#F09BB9' : '#1E293B';
  const innerEar = isCompanion ? '#F8C99A' : isPink ? '#FF9EB5' : '#F6B8C4';
  const noseColor = isCompanion ? '#9A4B1B' : isPink ? '#E15B88' : '#EA7C8E';

  const hasGlasses =
    !isCompanion &&
    (outfitSet.has('professor-set') ||
      outfitSet.has('pilot-goggles') ||
      outfitSet.has('star-shades') ||
      outfitSet.has('neon-visor') ||
      outfitSet.has('detective-loupe'));
  const hasStarCrown = !isCompanion && outfitSet.has('star-crown');
  const hasWizardHat = !isCompanion && outfitSet.has('wizard-hat');
  const hasBeret = !isCompanion && outfitSet.has('beret');
  const hasHeadphones = !isCompanion && outfitSet.has('headphones');
  const hasBunnyEars = !isCompanion && outfitSet.has('bunny-ears');
  const hasChefHat = !isCompanion && outfitSet.has('chef-hat');
  const hasAstroHelmet = !isCompanion && outfitSet.has('astro-helmet');
  const hasPropeller = !isCompanion && outfitSet.has('propeller-beanie');
  const hasRomanCrest = !isCompanion && outfitSet.has('roman-crest');
  const hasPinkBow =
    !isCompanion &&
    shouldShowPinkSignatureBow(persona, equippedOutfits);
  const hasBowtie =
    !isCompanion && (outfitSet.has('professor-set') || outfitSet.has('dapper-bowtie'));
  const hasScarf = !isCompanion && outfitSet.has('mint-scarf');

  const boxSize = size === 'sm' ? 'w-7 h-7' : 'w-8 h-8';
  const shouldAnimateBob = !reducedMotion && animateState !== 'idle';

  return (
    <div
      data-testid={`cat-avatar-${role}`}
      data-animate-state={animateState}
      className={`relative inline-flex items-center justify-center shrink-0 rounded-full border ${
        isCompanion
          ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800/70'
          : isPink
            ? 'bg-rose-50 dark:bg-rose-950/35 border-rose-200 dark:border-rose-800/70'
            : 'bg-emerald-50 dark:bg-emerald-950/45 border-emerald-200 dark:border-emerald-800/70'
      } ${boxSize} ${shouldAnimateBob ? 'catenglish-avatar-bob' : ''} ${className}`}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 40 40"
        className="w-full h-full overflow-visible"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        {/* Astro helmet subtle bubble */}
        {hasAstroHelmet && (
          <circle
            cx="20"
            cy="21"
            r="16.5"
            fill="#E0F2FE"
            fillOpacity="0.45"
            stroke="#38BDF8"
            strokeWidth="1.4"
          />
        )}

        {/* Bunny ears override/add-on */}
        {hasBunnyEars && (
          <g>
            <ellipse cx="14" cy="7" rx="3" ry="7.5" fill="#FFF" stroke="#E2E8F0" strokeWidth="1.2" />
            <ellipse cx="14" cy="7.5" rx="1.4" ry="4.8" fill="#F9A8D4" />
            <ellipse cx="26" cy="7" rx="3" ry="7.5" fill="#FFF" stroke="#E2E8F0" strokeWidth="1.2" />
            <ellipse cx="26" cy="7.5" rx="1.4" ry="4.8" fill="#F9A8D4" />
          </g>
        )}

        {/* Left & Right Cat Ears */}
        <path
          d="M9 17 L10.5 7.5 L17.5 13 Z"
          fill={isCompanion ? '#D9772B' : isPink ? '#F5A6C3' : '#1E293B'}
          stroke="#0F172A"
          strokeOpacity="0.16"
          strokeWidth="1"
          strokeLinejoin="round"
        />
        <path d="M10.8 15 L11.5 9.8 L15.5 13 Z" fill={innerEar} />

        <path
          d="M31 17 L29.5 7.5 L22.5 13 Z"
          fill={isCompanion ? '#D9772B' : isPink ? '#F5A6C3' : furBase}
          stroke="#0F172A"
          strokeOpacity="0.16"
          strokeWidth="1"
          strokeLinejoin="round"
        />
        <path d="M29.2 15 L28.5 9.8 L24.5 13 Z" fill={innerEar} />

        {/* Headphones band */}
        {hasHeadphones && (
          <g>
            <path d="M8.5 21 C8.5 11.5 31.5 11.5 31.5 21" stroke="#334155" strokeWidth="2.4" fill="none" />
            <rect x="6" y="18" width="4" height="7.5" rx="2" fill="#34D399" stroke="#0F172A" strokeWidth="0.9" />
            <rect x="30" y="18" width="4" height="7.5" rx="2" fill="#34D399" stroke="#0F172A" strokeWidth="0.9" />
          </g>
        )}

        {/* Head circle */}
        <ellipse
          cx="20"
          cy="22"
          rx="12.5"
          ry="11"
          fill={furBase}
          stroke="#0F172A"
          strokeOpacity="0.18"
          strokeWidth="1.1"
        />

        {/* Subtle classic patch or ginger forehead stripes */}
        {!isCompanion && !isPink && (
          <path
            d="M10 17.5 C12 13 16 12.5 17.5 15.5 C16.5 18.5 13 20 9.5 19.5 Z"
            fill={furShade}
            fillOpacity="0.88"
          />
        )}
        {isCompanion && (
          <g stroke="#C26A22" strokeWidth="1.3" strokeLinecap="round">
            <path d="M20 12.5 V15.2" />
            <path d="M17 13.2 L17.8 15.4" />
            <path d="M23 13.2 L22.2 15.4" />
          </g>
        )}

        {/* Headgear */}
        {hasWizardHat && (
          <g>
            <ellipse cx="20" cy="12" rx="11.5" ry="2.4" fill="#4338CA" />
            <path d="M13 11.5 L20.5 1.5 L27 11.5 Z" fill="#4F46E5" />
            <circle cx="20" cy="7.5" r="1.3" fill="#FDE047" />
          </g>
        )}
        {hasStarCrown && (
          <path
            d="M13.5 12 L15 6.5 L18 9.5 L20 5.5 L22 9.5 L25 6.5 L26.5 12 Z"
            fill="#FACC15"
            stroke="#CA8A04"
            strokeWidth="0.9"
            strokeLinejoin="round"
          />
        )}
        {hasBeret && (
          <g>
            <ellipse cx="21" cy="10.5" rx="9" ry="3.2" fill="#E11D48" transform="rotate(-10 21 10.5)" />
            <path d="M20 7.2 L20.6 5.5" stroke="#9F1239" strokeWidth="1.4" strokeLinecap="round" />
          </g>
        )}
        {hasChefHat && (
          <g>
            <rect x="14" y="8.5" width="12" height="4" rx="1" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1" />
            <circle cx="16" cy="7" r="3.4" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="0.9" />
            <circle cx="20" cy="6" r="3.8" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="0.9" />
            <circle cx="24" cy="7" r="3.4" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="0.9" />
          </g>
        )}
        {hasPropeller && (
          <g>
            <path d="M13 12.5 C13 8 27 8 27 12.5 Z" fill="#3B82F6" />
            <line x1="20" y1="8.5" x2="20" y2="6" stroke="#1E293B" strokeWidth="1.2" />
            <ellipse cx="20" cy="6" rx="5.5" ry="1.2" fill="#FACC15" />
          </g>
        )}
        {hasRomanCrest && (
          <path d="M16 11 C17 5.5 23 5.5 24 11 Z" fill="#DC2626" stroke="#FACC15" strokeWidth="1.1" />
        )}
        {hasPinkBow && (
          <g transform="translate(26.5, 11) rotate(14)">
            <path d="M0 0 L-4 -2.6 L-4 2.6 Z" fill="#F43F5E" />
            <path d="M0 0 L4 -2.6 L4 2.6 Z" fill="#F43F5E" />
            <circle cx="0" cy="0" r="1.4" fill="#FFE4E6" />
          </g>
        )}

        {/* Cheeks */}
        <ellipse cx="12.5" cy="24.5" rx="2.1" ry="1.2" fill="#FDA4AF" fillOpacity="0.65" />
        <ellipse cx="27.5" cy="24.5" rx="2.1" ry="1.2" fill="#FDA4AF" fillOpacity="0.65" />

        {/* Eyes */}
        <circle cx="15.5" cy="21" r="1.8" fill="#0F172A" />
        <circle cx="15" cy="20.4" r="0.6" fill="#FFFFFF" />
        <circle cx="24.5" cy="21" r="1.8" fill="#0F172A" />
        <circle cx="24" cy="20.4" r="0.6" fill="#FFFFFF" />

        {/* Glasses / Visor */}
        {hasGlasses && (
          <g stroke={outfitSet.has('neon-visor') ? '#06B6D4' : '#334155'} strokeWidth="1.3">
            <rect
              x="12.4"
              y="18.6"
              width="6.2"
              height="4.6"
              rx="1.6"
              fill={outfitSet.has('star-shades') ? '#0F172A' : '#FFFFFF'}
              fillOpacity={outfitSet.has('star-shades') ? 0.55 : 0.25}
            />
            <rect
              x="21.4"
              y="18.6"
              width="6.2"
              height="4.6"
              rx="1.6"
              fill={outfitSet.has('star-shades') ? '#0F172A' : '#FFFFFF'}
              fillOpacity={outfitSet.has('star-shades') ? 0.55 : 0.25}
            />
            <line x1="18.6" y1="20.8" x2="21.4" y2="20.8" />
          </g>
        )}

        {/* Nose + Mouth */}
        <polygon points="18.8,23.2 21.2,23.2 20,24.6" fill={noseColor} />
        {animateState === 'speaking' ? (
          <ellipse cx="20" cy="26.5" rx="1.8" ry="1.4" fill="#FB7185" stroke="#0F172A" strokeWidth="0.9" />
        ) : (
          <path
            d="M17.5 25.8 Q18.8 27.1 20 25.5 Q21.2 27.1 22.5 25.8"
            stroke="#334155"
            strokeWidth="1.2"
            strokeLinecap="round"
            fill="none"
          />
        )}

        {/* Neckwear */}
        {hasScarf && (
          <path d="M12 31.5 Q20 34 28 31.5" stroke="#34D399" strokeWidth="3.2" strokeLinecap="round" />
        )}
        {hasBowtie && (
          <g transform="translate(20, 33.2)">
            <path d="M0 0 L-3.8 -2 L-3.8 2 Z" fill="#0F766E" />
            <path d="M0 0 L3.8 -2 L3.8 2 Z" fill="#0F766E" />
            <circle cx="0" cy="0" r="1.1" fill="#99F6E4" />
          </g>
        )}
      </svg>
    </div>
  );
};
