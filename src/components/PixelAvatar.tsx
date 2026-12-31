import React, { useMemo } from 'react';
import type { AccessoryId, AvatarCosmetics } from '../types/domain';
import {
  ARMOR_COLORS,
  PORTRAIT_BACKGROUNDS,
  getFrameMeta,
  useCosmeticsResolver,
} from '../utils/cosmetics';

const SPRITE_COLORS = ['#313E5E', '#E6A13C', '#D95B43', '#2E8B75', '#5C4B8A'];

function hashString(str: string): number {
  let hash = 2166136261;
  for (let i = 0; i < str.length; i += 1) {
    hash ^= str.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function PixelAccessory({ accessory }: { accessory: AccessoryId }) {
  switch (accessory) {
    case 'visor':
      return (
        <g>
          <rect x="2" y="6" width="12" height="1" fill="#2B2638" />
          <rect x="2" y="7" width="12" height="2" fill="#2B2638" />
          <rect x="3" y="7" width="4" height="2" fill="#2E8B75" />
          <rect x="9" y="7" width="4" height="2" fill="#2E8B75" />
          <rect x="4" y="7" width="2" height="1" fill="#E6A13C" />
          <rect x="10" y="7" width="2" height="1" fill="#E6A13C" />
        </g>
      );
    case 'headphones':
      return (
        <g>
          <rect x="3" y="1" width="10" height="1" fill="#2B2638" />
          <rect x="2" y="2" width="2" height="3" fill="#313E5E" />
          <rect x="12" y="2" width="2" height="3" fill="#313E5E" />
          <rect x="0" y="5" width="2" height="5" fill="#2B2638" />
          <rect x="0" y="6" width="2" height="3" fill="#D95B43" />
          <rect x="1" y="7" width="1" height="1" fill="#E6A13C" />
          <rect x="14" y="5" width="2" height="5" fill="#2B2638" />
          <rect x="14" y="6" width="2" height="3" fill="#D95B43" />
          <rect x="14" y="7" width="1" height="1" fill="#E6A13C" />
        </g>
      );
    case 'crown':
      return (
        <g>
          <rect x="4" y="0" width="1" height="1" fill="#E6A13C" />
          <rect x="7" y="0" width="2" height="1" fill="#E6A13C" />
          <rect x="11" y="0" width="1" height="1" fill="#E6A13C" />
          <rect x="4" y="1" width="8" height="2" fill="#E6A13C" />
          <rect x="7" y="1" width="2" height="1" fill="#D95B43" />
          <rect x="5" y="1" width="1" height="1" fill="#FBF8F1" />
          <rect x="3" y="2" width="10" height="1" fill="#2B2638" opacity="0.35" />
        </g>
      );
    case 'cap':
      return (
        <g>
          <rect x="7" y="0" width="2" height="1" fill="#D95B43" />
          <rect x="3" y="1" width="9" height="2" fill="#313E5E" />
          <rect x="6" y="1" width="4" height="2" fill="#FBF8F1" />
          <rect x="2" y="2" width="11" height="2" fill="#313E5E" />
          <rect x="2" y="3" width="9" height="1" fill="#2B2638" />
          <rect x="11" y="3" width="5" height="1" fill="#D95B43" />
        </g>
      );
    case 'bandana':
      return (
        <g>
          <rect x="2" y="3" width="12" height="2" fill="#D95B43" />
          <rect x="6" y="3" width="4" height="2" fill="#EDE5D5" />
          <rect x="7" y="3" width="2" height="1" fill="#313E5E" />
          <rect x="14" y="3" width="1" height="2" fill="#D95B43" />
          <rect x="15" y="4" width="1" height="2" fill="#D95B43" />
          <rect x="14" y="6" width="1" height="1" fill="#D95B43" />
        </g>
      );
    case 'antenna':
      return (
        <g>
          <rect x="7" y="0" width="2" height="1" fill="#D95B43" className="dp-antenna-blink" />
          <rect x="7" y="1" width="2" height="2" fill="#2B2638" />
          <rect x="6" y="2" width="4" height="1" fill="#313E5E" />
          <rect x="5" y="0" width="1" height="1" fill="#E6A13C" />
          <rect x="10" y="0" width="1" height="1" fill="#E6A13C" />
        </g>
      );
    case 'halo':
      return (
        <g>
          <rect x="4" y="0" width="8" height="1" fill="#E6A13C" />
          <rect x="3" y="1" width="2" height="1" fill="#E6A13C" />
          <rect x="11" y="1" width="2" height="1" fill="#E6A13C" />
          <rect x="5" y="1" width="6" height="1" fill="#FBF8F1" opacity="0.7" />
          <rect x="1" y="1" width="1" height="1" fill="#E6A13C" />
          <rect x="14" y="1" width="1" height="1" fill="#E6A13C" />
        </g>
      );
    default:
      return null;
  }
}

export interface PixelAvatarProps {
  name?: string;
  size?: number;
  className?: string;
  cosmetics?: Partial<AvatarCosmetics> | null;
}

const PixelAvatar = React.memo(function PixelAvatar({
  name = 'Player1',
  size = 48,
  className = '',
  cosmetics,
}: PixelAvatarProps) {
  const { resolveCosmetics } = useCosmeticsResolver();
  const activeCosmetics = cosmetics !== undefined ? cosmetics : resolveCosmetics(name);

  const { bg, fg, accent, cells, accessory, frameClass } = useMemo(() => {
    const clean = (name || 'Player1').trim().toLowerCase();
    const h = hashString(clean);
    const defaultPrimary = SPRITE_COLORS[h % SPRITE_COLORS.length];
    const defaultSecondary = SPRITE_COLORS[(h + 2) % SPRITE_COLORS.length];
    const defaultBg = h % 2 === 0 ? '#EDE5D5' : '#FBF8F1';

    const customArmor = ARMOR_COLORS.find((c) => c.id === activeCosmetics?.armorColor)?.hex;
    const customBg = PORTRAIT_BACKGROUNDS.find((b) => b.id === activeCosmetics?.bgTone)?.hex;

    const resolvedBg = customBg || defaultBg;
    let resolvedFg = customArmor || defaultPrimary;
    let resolvedAccent = defaultSecondary;

    if (resolvedFg.toLowerCase() === resolvedBg.toLowerCase()) {
      resolvedFg = resolvedBg === '#313E5E' ? '#E6A13C' : '#FBF8F1';
    }
    if (resolvedAccent.toLowerCase() === resolvedBg.toLowerCase() || resolvedAccent === resolvedFg) {
      resolvedAccent =
        resolvedBg === '#2B2638' || resolvedBg === '#313E5E' ? '#E6A13C' : '#2B2638';
    }

    const grid: Array<{ x: number; y: number; type: number }> = [];
    for (let y = 0; y < 6; y += 1) {
      for (let x = 0; x < 3; x += 1) {
        const bit = ((h >> ((y * 3 + x) % 24)) ^ (y + x)) & 1;
        const isEye = y === 2 && x === 1;
        const filled = isEye ? 2 : bit === 1 || (y === 3 && x === 2) ? 1 : 0;
        if (filled > 0) {
          grid.push({ x, y, type: filled });
          grid.push({ x: 5 - x, y, type: filled });
        }
      }
    }

    const frameMeta = getFrameMeta(activeCosmetics?.frame);

    return {
      bg: resolvedBg,
      fg: resolvedFg,
      accent: resolvedAccent,
      cells: grid,
      accessory: (activeCosmetics?.accessory || 'none') as AccessoryId,
      frameClass: frameMeta.avatarClass,
    };
  }, [name, activeCosmetics]);

  return (
    <div
      style={{ width: size, height: size, backgroundColor: bg }}
      className={`shrink-0 overflow-hidden ${frameClass} ${className}`}
      title={`Avatar Pixel-Art de ${name}`}
    >
      <svg
        viewBox="0 0 16 16"
        width={size}
        height={size}
        className="pixel-svg w-full h-full block"
        aria-hidden="true"
      >
        <rect width="16" height="16" fill={bg} />
        {cells.map((c, idx) => (
          <rect
            key={idx}
            x={c.x * 2 + 2}
            y={c.y * 2 + 3}
            width="2"
            height="2"
            fill={c.type === 2 ? accent : fg}
          />
        ))}
        <PixelAccessory accessory={accessory} />
      </svg>
    </div>
  );
});

export default PixelAvatar;
