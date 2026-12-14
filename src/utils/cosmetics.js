import { createContext, useContext } from 'react';

export const COSMETICS_STORAGE_KEY = 'cheronix_avatar_cosmetics';

export const ARMOR_COLORS = [
  { id: 'auto', label: 'Automático', hex: null },
  { id: 'coral', label: 'Coral Sanwa', hex: '#D95B43' },
  { id: 'emerald', label: 'Esmeralda CRT', hex: '#2E8B75' },
  { id: 'purple', label: 'Púrpura SNES', hex: '#5C4B8A' },
  { id: 'indigo', label: 'Índigo Gabinete', hex: '#313E5E' },
  { id: 'amber', label: 'Ámbar Ficha', hex: '#E6A13C' },
];

export const PORTRAIT_BACKGROUNDS = [
  { id: 'auto', label: 'Automático', hex: null },
  { id: 'cream', label: 'Crema Carcasa', hex: '#EDE5D5' },
  { id: 'ivory', label: 'Marfil Cartucho', hex: '#FBF8F1' },
  { id: 'indigo', label: 'Índigo Gabinete', hex: '#313E5E' },
  { id: 'ink', label: 'Tinta Oscura', hex: '#2B2638' },
];

export const AVATAR_ACCESSORIES = [
  { id: 'none', label: 'Clásico', desc: 'Sin accesorio' },
  { id: 'visor', label: 'Visor Cyber', desc: 'Lentes 8-bit' },
  { id: 'headphones', label: 'Audífonos', desc: 'Dev Studio' },
  { id: 'crown', label: 'Corona', desc: 'High Score' },
  { id: 'cap', label: 'Gorra Retro', desc: 'Hacia atrás' },
  { id: 'bandana', label: 'Banda Ninja', desc: 'Hacker #D95B43' },
  { id: 'antenna', label: 'Antena Bot', desc: 'Luz ciborg' },
  { id: 'halo', label: 'Halo Código', desc: 'Aura dorada' },
];

export const AVATAR_FRAMES = [
  {
    id: 'default',
    label: 'Tinta Clásico',
    color: '#2B2638',
    avatarClass: 'border-2 border-[var(--border-ink)] shadow-[2px_2px_0px_var(--shadow-ink)]',
    cardClass: '',
    cardStyle: undefined,
  },
  {
    id: 'gold',
    label: 'Campeón Arcade',
    color: '#E6A13C',
    avatarClass:
      'border-2 border-[#E6A13C] ring-2 ring-[#2B2638] shadow-[3px_3px_0px_#E6A13C]',
    cardClass: 'ring-2 ring-[#E6A13C]',
    cardStyle: { borderColor: '#E6A13C', boxShadow: '4px 4px 0px #E6A13C' },
  },
  {
    id: 'crt',
    label: 'Terminal CRT',
    color: '#2E8B75',
    avatarClass:
      'border-2 border-[#2E8B75] ring-2 ring-[#2B2638] shadow-[3px_3px_0px_#2E8B75]',
    cardClass: 'ring-2 ring-[#2E8B75]',
    cardStyle: { borderColor: '#2E8B75', boxShadow: '4px 4px 0px #2E8B75' },
  },
  {
    id: 'snes',
    label: 'Consola 16-Bit',
    color: '#5C4B8A',
    avatarClass:
      'border-2 border-[#5C4B8A] ring-2 ring-[#2B2638] shadow-[3px_3px_0px_#5C4B8A]',
    cardClass: 'ring-2 ring-[#5C4B8A]',
    cardStyle: { borderColor: '#5C4B8A', boxShadow: '4px 4px 0px #5C4B8A' },
  },
];

export const DEFAULT_COSMETICS = {
  armorColor: 'auto',
  bgTone: 'auto',
  accessory: 'none',
  frame: 'default',
};

export function sanitizeCosmetics(raw) {
  if (!raw || typeof raw !== 'object') return { ...DEFAULT_COSMETICS };
  const validArmor = ARMOR_COLORS.some((c) => c.id === raw.armorColor) ? raw.armorColor : 'auto';
  const validBg = PORTRAIT_BACKGROUNDS.some((b) => b.id === raw.bgTone) ? raw.bgTone : 'auto';
  const validAcc = AVATAR_ACCESSORIES.some((a) => a.id === raw.accessory) ? raw.accessory : 'none';
  const validFrame = AVATAR_FRAMES.some((f) => f.id === raw.frame) ? raw.frame : 'default';
  return {
    armorColor: validArmor,
    bgTone: validBg,
    accessory: validAcc,
    frame: validFrame,
  };
}

export function readCosmeticsMap() {
  try {
    const raw = localStorage.getItem(COSMETICS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function writeCosmeticsMap(map) {
  try {
    localStorage.setItem(COSMETICS_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // ignore storage errors
  }
}

export function getFrameMeta(frameId) {
  return AVATAR_FRAMES.find((f) => f.id === frameId) || AVATAR_FRAMES[0];
}

export const CosmeticsContext = createContext({
  resolveCosmetics: () => null,
});

export function useCosmeticsResolver() {
  return useContext(CosmeticsContext);
}
