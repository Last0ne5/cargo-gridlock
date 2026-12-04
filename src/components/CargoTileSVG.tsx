import React from 'react';
import { CargoColorId, ContainerSkinId, RibStyle } from '../types/game';

interface CargoTileSVGProps {
  colorId: CargoColorId;
  ribStyle: RibStyle;
  skinId?: ContainerSkinId;
  isAnchorCrate?: boolean;
  isTelegraphClear?: boolean;
  isGhostPreview?: boolean;
  isNearMissHighlight?: boolean;
  sizeClass?: string;
}

type TilePalette = {
  base: string;
  border: string;
  ribDark: string;
  ribLight: string;
  cornerMetal: string;
  glow: string;
};

const COLOR_MAP: Record<CargoColorId, TilePalette> = {
  CYAN: {
    base: '#0284C7',
    border: '#38BDF8',
    ribDark: '#0369A1',
    ribLight: '#7DD3FC',
    cornerMetal: '#E2E8F0',
    glow: 'rgba(56, 189, 248, 0.45)',
  },
  AMBER: {
    base: '#D97706',
    border: '#FBBF24',
    ribDark: '#B45309',
    ribLight: '#FDE68A',
    cornerMetal: '#F1F5F9',
    glow: 'rgba(251, 191, 36, 0.45)',
  },
  RUST: {
    base: '#DC2626',
    border: '#F87171',
    ribDark: '#991B1B',
    ribLight: '#FCA5A5',
    cornerMetal: '#E2E8F0',
    glow: 'rgba(248, 113, 113, 0.45)',
  },
  EMERALD: {
    base: '#059669',
    border: '#34D399',
    ribDark: '#065F46',
    ribLight: '#A7F3D0',
    cornerMetal: '#E2E8F0',
    glow: 'rgba(52, 211, 153, 0.45)',
  },
  VIOLET: {
    base: '#7C3AED',
    border: '#A78BFA',
    ribDark: '#5B21B6',
    ribLight: '#DDD6FE',
    cornerMetal: '#E2E8F0',
    glow: 'rgba(167, 139, 250, 0.45)',
  },
  TITANIUM: {
    base: '#475569',
    border: '#94A3B8',
    ribDark: '#334155',
    ribLight: '#CBD5E1',
    cornerMetal: '#F8FAFC',
    glow: 'rgba(203, 213, 225, 0.45)',
  },
};

function resolvePalette(
  colorId: CargoColorId,
  skinId: ContainerSkinId,
  isAnchorCrate: boolean
): TilePalette {
  // Section 4: Gold Anchor Crates always render as a golden ISO container with anchor stencilled on the side
  if (isAnchorCrate || skinId === 'skin_gold') {
    return {
      base: '#D97706',
      border: '#FDE047',
      ribDark: '#92400E',
      ribLight: '#FEF08A',
      cornerMetal: '#FEF9C3',
      glow: 'rgba(250, 204, 21, 0.65)',
    };
  }
  if (skinId === 'skin_arctic') {
    return {
      base: '#0369A1',
      border: '#67E8F9',
      ribDark: '#0C4A6E',
      ribLight: '#CFFAFE',
      cornerMetal: '#ECFEFF',
      glow: 'rgba(103, 232, 249, 0.55)',
    };
  }
  if (skinId === 'skin_rust') {
    return {
      base: '#9A3412',
      border: '#FB923C',
      ribDark: '#7C2D12',
      ribLight: '#FDBA74',
      cornerMetal: '#D6D3D1',
      glow: 'rgba(251, 146, 60, 0.45)',
    };
  }
  if (skinId === 'skin_hazmat') {
    return {
      base: '#CA8A04',
      border: '#FACC15',
      ribDark: '#713F12',
      ribLight: '#FEF08A',
      cornerMetal: '#1E293B',
      glow: 'rgba(250, 204, 21, 0.5)',
    };
  }
  if (skinId === 'skin_titanium') {
    return {
      base: '#334155',
      border: '#CBD5E1',
      ribDark: '#1E293B',
      ribLight: '#F1F5F9',
      cornerMetal: '#38BDF8',
      glow: 'rgba(148, 163, 184, 0.55)',
    };
  }
  return COLOR_MAP[colorId] || COLOR_MAP.CYAN;
}

export const CargoTileSVG: React.FC<CargoTileSVGProps> = ({
  colorId,
  ribStyle,
  skinId = 'skin_default',
  isAnchorCrate = false,
  isTelegraphClear = false,
  isGhostPreview = false,
  isNearMissHighlight = false,
  sizeClass = 'w-full h-full',
}) => {
  const palette = resolvePalette(colorId, skinId, isAnchorCrate);
  const effectiveRibStyle: RibStyle =
    skinId === 'skin_hazmat'
      ? 'HAZARD'
      : skinId === 'skin_titanium'
      ? 'TITANIUM'
      : ribStyle;

  return (
    <div
      className={`relative ${sizeClass} select-none transition-transform duration-150 ${
        isGhostPreview ? 'opacity-65 scale-95' : 'opacity-100'
      } ${isAnchorCrate ? 'animate-pulse' : ''}`}
      style={
        isAnchorCrate
          ? { filter: 'drop-shadow(0 0 6px rgba(251, 191, 36, 0.45))' }
          : undefined
      }
    >
      <svg
        viewBox="0 0 48 48"
        className="w-full h-full block overflow-visible"
        xmlns="http://www.w3.org/2000/svg"
      >
        {/* Outer machined ISO container frame */}
        <rect
          x="1.5"
          y="1.5"
          width="45"
          height="45"
          rx="5"
          fill={isTelegraphClear ? '#059669' : palette.base}
          stroke={
            isTelegraphClear
              ? '#34D399'
              : isNearMissHighlight || isAnchorCrate
              ? '#FACC15'
              : palette.border
          }
          strokeWidth={isTelegraphClear || isNearMissHighlight || isAnchorCrate ? '2.5' : '1.5'}
        />

        {/* Inner recessed industrial bay plate */}
        <rect
          x="5"
          y="5"
          width="38"
          height="38"
          rx="3"
          fill={isTelegraphClear ? '#065F46' : palette.ribDark}
        />

        {/* Surface Rib Architecture by RibStyle */}
        {effectiveRibStyle === 'CORRUGATED' && (
          <g opacity="0.88">
            <rect x="8" y="9" width="32" height="4" rx="1" fill={palette.base} />
            <rect x="8" y="9" width="32" height="1.2" fill={palette.ribLight} opacity="0.45" />
            <rect x="8" y="17" width="32" height="4" rx="1" fill={palette.base} />
            <rect x="8" y="17" width="32" height="1.2" fill={palette.ribLight} opacity="0.45" />
            <rect x="8" y="25" width="32" height="4" rx="1" fill={palette.base} />
            <rect x="8" y="25" width="32" height="1.2" fill={palette.ribLight} opacity="0.45" />
            <rect x="8" y="33" width="32" height="4" rx="1" fill={palette.base} />
            <rect x="8" y="33" width="32" height="1.2" fill={palette.ribLight} opacity="0.45" />
          </g>
        )}

        {effectiveRibStyle === 'TANK' && (
          <g>
            <circle
              cx="24"
              cy="24"
              r="13"
              fill={palette.base}
              stroke={palette.ribLight}
              strokeWidth="1.5"
              strokeOpacity="0.65"
            />
            <circle
              cx="24"
              cy="24"
              r="6"
              fill={palette.ribDark}
              stroke={palette.border}
              strokeWidth="1.2"
            />
            <line x1="11" y1="24" x2="18" y2="24" stroke={palette.ribLight} strokeWidth="1.5" />
            <line x1="30" y1="24" x2="37" y2="24" stroke={palette.ribLight} strokeWidth="1.5" />
            <line x1="24" y1="11" x2="24" y2="18" stroke={palette.ribLight} strokeWidth="1.5" />
            <line x1="24" y1="30" x2="24" y2="37" stroke={palette.ribLight} strokeWidth="1.5" />
          </g>
        )}

        {effectiveRibStyle === 'BATTERY' && (
          <g>
            <rect x="9" y="9" width="8" height="30" rx="1.5" fill={palette.base} />
            <rect x="20" y="9" width="8" height="30" rx="1.5" fill={palette.base} />
            <rect x="31" y="9" width="8" height="30" rx="1.5" fill={palette.base} />
            <rect x="10.5" y="12" width="5" height="3" fill={palette.ribLight} opacity="0.7" />
            <rect x="21.5" y="12" width="5" height="3" fill={palette.ribLight} opacity="0.7" />
            <rect x="32.5" y="12" width="5" height="3" fill={palette.ribLight} opacity="0.7" />
          </g>
        )}

        {effectiveRibStyle === 'HAZARD' && (
          <g>
            <rect x="8" y="8" width="32" height="32" rx="2" fill={palette.base} />
            <path
              d="M9 31 L31 9 M17 39 L39 17 M9 19 L19 9 M29 39 L39 29"
              stroke={palette.ribDark}
              strokeWidth="3.5"
              strokeLinecap="square"
            />
            <rect
              x="14"
              y="14"
              width="20"
              height="20"
              rx="2"
              fill={palette.ribDark}
              stroke={palette.ribLight}
              strokeWidth="1.2"
            />
          </g>
        )}

        {effectiveRibStyle === 'TITANIUM' && (
          <g>
            <rect
              x="10"
              y="10"
              width="28"
              height="28"
              rx="3"
              fill={palette.base}
              stroke={palette.ribLight}
              strokeWidth="1.2"
            />
            <polygon
              points="24,14 32,19 32,29 24,34 16,29 16,19"
              fill={palette.ribDark}
              stroke={palette.cornerMetal}
              strokeWidth="1.5"
            />
            <circle cx="24" cy="24" r="3.2" fill={palette.cornerMetal} />
          </g>
        )}

        {/* 4 Brushed Steel ISO Corner Castings (Twist-Lock Sockets) */}
        <g fill={palette.cornerMetal}>
          <rect x="2" y="2" width="7" height="7" rx="1.5" />
          <circle cx="5.5" cy="5.5" r="1.6" fill="#0F172A" />
          <rect x="39" y="2" width="7" height="7" rx="1.5" />
          <circle cx="42.5" cy="5.5" r="1.6" fill="#0F172A" />
          <rect x="2" y="39" width="7" height="7" rx="1.5" />
          <circle cx="5.5" cy="42.5" r="1.6" fill="#0F172A" />
          <rect x="39" y="39" width="7" height="7" rx="1.5" />
          <circle cx="42.5" cy="42.5" r="1.6" fill="#0F172A" />
        </g>

        {/* Gold Anchor Crate Stencilled Maritime Anchor Emblem */}
        {isAnchorCrate && (
          <g>
            <circle
              cx="24"
              cy="24"
              r="11.5"
              fill="#78350F"
              stroke="#FDE047"
              strokeWidth="1.8"
            />
            {/* Stencilled Anchor Icon */}
            <circle cx="24" cy="17.2" r="2" fill="none" stroke="#FEF08A" strokeWidth="1.8" />
            <line x1="24" y1="19.2" x2="24" y2="30.5" stroke="#FEF08A" strokeWidth="2" strokeLinecap="round" />
            <line x1="20.5" y1="22.2" x2="27.5" y2="22.2" stroke="#FEF08A" strokeWidth="1.8" strokeLinecap="round" />
            <path
              d="M18.2 26.5 C18.2 30.2 21 31.5 24 31.5 C27 31.5 29.8 30.2 29.8 26.5"
              fill="none"
              stroke="#FEF08A"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </g>
        )}

        {/* Telegraph Shipment Dispatch Emerald Lock Overlay */}
        {isTelegraphClear && (
          <g>
            <rect
              x="2"
              y="2"
              width="44"
              height="44"
              rx="5"
              fill="none"
              stroke="#A7F3D0"
              strokeWidth="2.5"
            />
            <circle cx="24" cy="24" r="7.5" fill="#10B981" stroke="#ECFDF5" strokeWidth="1.8" />
            <path
              d="M20.5 24.2 L23 26.8 L28 21.5"
              fill="none"
              stroke="#022C22"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>
        )}
      </svg>
    </div>
  );
};
