import React, { useEffect, useState } from 'react';
import { Check, Palette, RotateCcw, Sparkles, Frame, X } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { AvatarCosmetics } from '../types/domain';
import PixelAvatar from './PixelAvatar';
import {
  ARMOR_COLORS,
  AVATAR_ACCESSORIES,
  AVATAR_FRAMES,
  DEFAULT_COSMETICS,
  PORTRAIT_BACKGROUNDS,
  getFrameMeta,
} from '../utils/cosmetics';

type CustomizerTabId = 'colores' | 'accesorios' | 'marcos';

const TABS: Array<{ id: CustomizerTabId; label: string; short: string; icon: LucideIcon }> = [
  { id: 'colores', label: '1. Armadura & Fondo', short: '1. Color', icon: Palette },
  { id: 'accesorios', label: '2. Accesorios (8)', short: '2. Accesorios', icon: Sparkles },
  { id: 'marcos', label: '3. Marcos (4)', short: '3. Marcos', icon: Frame },
];

function useIsDesktop(): boolean {
  const query = '(min-width: 1024px)';
  const [isDesktop, setIsDesktop] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia(query).matches : true,
  );
  useEffect(() => {
    const mql = window.matchMedia(query);
    const onChange = (e: MediaQueryListEvent) => setIsDesktop(e.matches);
    mql.addEventListener('change', onChange);
    return () => mql.removeEventListener('change', onChange);
  }, []);
  return isDesktop;
}

function EquippedTag() {
  return (
    <span className="font-pixel text-[7px] px-1 py-0.5 bg-[#2B2638] text-[#FBF8F1] border border-[#2B2638] shrink-0">
      EQUIPADO
    </span>
  );
}

function SummaryCell({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-[var(--bg-card)] border border-[var(--border-ink)] px-2 py-1 min-w-0">
      <span className="font-pixel text-[7px] text-[var(--text-muted)] block">{label}</span>
      <span className="font-mono-tech text-[10px] font-semibold truncate block">{value}</span>
    </div>
  );
}

export interface AvatarCustomizerProps {
  avatarName: string;
  initialCosmetics?: Partial<AvatarCosmetics> | null;
  onSave: (cosmetics: AvatarCosmetics) => void;
  onCancel?: () => void;
}

export default function AvatarCustomizer({
  avatarName,
  initialCosmetics,
  onSave,
  onCancel,
}: AvatarCustomizerProps) {
  const isDesktop = useIsDesktop();
  const [draft, setDraft] = useState<AvatarCosmetics>(() => ({
    ...DEFAULT_COSMETICS,
    ...(initialCosmetics || {}),
  }));
  const [activeTab, setActiveTab] = useState<CustomizerTabId>('colores');
  const [equipFlash, setEquipFlash] = useState<{ id: number; label: string } | null>(null);

  useEffect(() => {
    if (!equipFlash) return undefined;
    const timer = setTimeout(() => setEquipFlash(null), 700);
    return () => clearTimeout(timer);
  }, [equipFlash]);

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && onCancel) onCancel();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [onCancel]);

  const armorChoices = ARMOR_COLORS.filter((c) => c.id !== 'auto');
  const bgChoices = PORTRAIT_BACKGROUNDS.filter((b) => b.id !== 'auto');
  const frameMeta = getFrameMeta(draft.frame);
  const currentArmor = ARMOR_COLORS.find((c) => c.id === draft.armorColor) || ARMOR_COLORS[0];
  const currentBg =
    PORTRAIT_BACKGROUNDS.find((b) => b.id === draft.bgTone) || PORTRAIT_BACKGROUNDS[0];
  const currentAccessory =
    AVATAR_ACCESSORIES.find((a) => a.id === draft.accessory) || AVATAR_ACCESSORIES[0];

  const applyCosmetic = (patch: Partial<AvatarCosmetics>, label: string) => {
    setDraft((prev) => ({ ...prev, ...patch }));
    setEquipFlash({ id: Date.now(), label });
  };

  const handleReset = () => {
    setDraft({ ...DEFAULT_COSMETICS });
    setEquipFlash({ id: Date.now(), label: 'Clásico' });
  };

  const optionBtn = (active: boolean, activeClass: string) =>
    `retro-btn-sm p-2.5 flex items-center justify-between gap-2 text-left cursor-pointer ${
      active ? activeClass : 'bg-[var(--bg-card)] text-[var(--text-main)]'
    }`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Personalizar aspecto del avatar"
    >
      <button
        type="button"
        aria-label="Cerrar editor de aspecto"
        onClick={onCancel}
        className="absolute inset-0 bg-[#2B2638]/70 retro-crt-bg opacity-95 cursor-default"
      />

      <section className="dp-anim-modal relative retro-window w-full max-w-5xl max-h-[94vh] flex flex-col overflow-hidden">
        <header className="bg-[#5C4B8A] text-[#FBF8F1] px-3 py-2 border-b-2 border-[var(--border-ink)] flex items-center justify-between gap-2 select-none shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <span className="inline-flex items-center gap-1 shrink-0" aria-hidden="true">
              <span className="w-2.5 h-2.5 bg-[#D95B43] border border-[#2B2638] inline-block" />
              <span className="w-2.5 h-2.5 bg-[#E6A13C] border border-[#2B2638] inline-block" />
              <span className="w-2.5 h-2.5 bg-[#2E8B75] border border-[#2B2638] inline-block" />
            </span>
            <span className="font-pixel text-[10px] sm:text-xs tracking-wide uppercase truncate">
              PERSONALIZAR ASPECTO // AVATAR Y COSMÉTICOS
            </span>
          </div>
          <div className="flex-1 h-2.5 retro-titlebar-stripes opacity-55 hidden sm:block mx-2" />
          <button
            type="button"
            onClick={onCancel}
            className="retro-btn-sm bg-[#FBF8F1] text-[#2B2638] px-2 py-0.5 font-pixel text-[9px] inline-flex items-center gap-1 cursor-pointer shrink-0"
          >
            <X className="w-3 h-3" />
            CERRAR
          </button>
        </header>

        <div className="flex-1 min-h-0 flex flex-col lg:flex-row">
          <aside className="shrink-0 lg:w-[320px] p-3 sm:p-4 border-b-2 lg:border-b-0 lg:border-r-2 border-[var(--border-ink)] bg-[var(--bg-card)] flex flex-col gap-3">
            <div
              style={frameMeta.cardStyle}
              className={`retro-inset p-3 lg:p-4 flex flex-row lg:flex-col items-center gap-3 lg:text-center transition-all duration-200 ${frameMeta.cardClass}`}
            >
              <div
                className={`p-1 shrink-0 transition-transform duration-200 ${
                  equipFlash ? 'scale-105 ring-2 ring-[#E6A13C]' : 'scale-100'
                }`}
              >
                <PixelAvatar name={avatarName} size={isDesktop ? 140 : 84} cosmetics={draft} />
              </div>

              <div className="flex-1 min-w-0 w-full space-y-2">
                <div className="flex flex-wrap items-center lg:justify-center gap-1.5">
                  <span className="font-pixel text-[8px] px-1.5 py-0.5 bg-[#313E5E] text-[#FBF8F1] border border-[var(--border-ink)]">
                    VISTA PREVIA EN VIVO
                  </span>
                  <span
                    aria-live="polite"
                    className={`font-pixel text-[8px] px-1.5 py-0.5 border border-[var(--border-ink)] transition-all duration-200 ${
                      equipFlash
                        ? 'bg-[#E6A13C] text-[#2B2638] scale-105'
                        : 'bg-[#2E8B75] text-[#FBF8F1]'
                    }`}
                  >
                    {equipFlash ? `★ ${equipFlash.label.toUpperCase()}` : '✓ EQUIPADO'}
                  </span>
                </div>

                <p className="font-pixel text-xs sm:text-sm text-[var(--text-main)] truncate">
                  {avatarName}
                </p>

                <div className="grid grid-cols-2 gap-1.5 text-left">
                  <SummaryCell label="ARMADURA" value={currentArmor.label} />
                  <SummaryCell label="FONDO" value={currentBg.label} />
                  <SummaryCell label="ACCESORIO" value={currentAccessory.label} />
                  <SummaryCell label="MARCO" value={frameMeta.label} />
                </div>
              </div>
            </div>

            <div className="flex gap-2 lg:mt-auto">
              <button
                type="button"
                onClick={handleReset}
                className="retro-btn-sm bg-[var(--bg-inset)] px-3 py-2.5 font-pixel text-[9px] inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                CLÁSICO
              </button>
              <button
                type="button"
                onClick={() => onSave(draft)}
                className="retro-btn flex-1 bg-[#2E8B75] text-[#FBF8F1] px-4 py-2.5 font-pixel text-[10px] inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Check className="w-4 h-4" />
                GUARDAR ASPECTO
              </button>
            </div>
          </aside>

          <div className="flex-1 min-h-0 min-w-0 flex flex-col">
            <div className="shrink-0 px-3 sm:px-4 pt-3 sm:pt-4 pb-2 flex gap-2 overflow-x-auto">
              {TABS.map(({ id, label, short, icon: Icon }) => {
                const active = activeTab === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setActiveTab(id)}
                    aria-pressed={active}
                    className={`retro-btn-sm px-3 py-2 font-pixel text-[9px] sm:text-[10px] inline-flex items-center gap-1.5 cursor-pointer shrink-0 ${
                      active
                        ? 'bg-[#E6A13C] text-[#2B2638]'
                        : 'bg-[var(--bg-inset)] text-[var(--text-main)]'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">{label}</span>
                    <span className="sm:hidden">{short}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto px-3 sm:px-4 pb-4">
              <div className="retro-inset p-3 sm:p-4 space-y-4">
                {activeTab === 'colores' && (
                  <>
                    <div className="space-y-2">
                      <p className="font-pixel text-[10px] text-[var(--text-main)] flex items-center gap-1.5">
                        <Palette className="w-3.5 h-3.5 text-[#E6A13C]" />
                        COLOR DE ARMADURA / TRAJE (5)
                      </p>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                        {armorChoices.map((color) => {
                          const active = draft.armorColor === color.id;
                          return (
                            <button
                              key={color.id}
                              type="button"
                              onClick={() => applyCosmetic({ armorColor: color.id }, color.label)}
                              className={optionBtn(active, 'bg-[#E6A13C] text-[#2B2638]')}
                            >
                              <span className="flex items-center gap-2 min-w-0">
                                <span
                                  style={{ backgroundColor: color.hex || undefined }}
                                  className="w-5 h-5 border-2 border-[#2B2638] shrink-0"
                                />
                                <span className="font-pixel text-[9px] leading-tight truncate">
                                  {color.label}
                                </span>
                              </span>
                              {active && <EquippedTag />}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="space-y-2 pt-3 border-t-2 border-[var(--border-ink)]">
                      <p className="font-pixel text-[10px] text-[var(--text-main)]">
                        FONDO DEL RETRATO (4)
                      </p>
                      <div className="grid grid-cols-2 gap-2">
                        {bgChoices.map((bgOpt) => {
                          const active = draft.bgTone === bgOpt.id;
                          return (
                            <button
                              key={bgOpt.id}
                              type="button"
                              onClick={() => applyCosmetic({ bgTone: bgOpt.id }, bgOpt.label)}
                              className={optionBtn(active, 'bg-[#E6A13C] text-[#2B2638]')}
                            >
                              <span className="flex items-center gap-2 min-w-0">
                                <span
                                  style={{ backgroundColor: bgOpt.hex || undefined }}
                                  className="w-5 h-5 border-2 border-[#2B2638] shrink-0"
                                />
                                <span className="font-pixel text-[9px] leading-tight truncate">
                                  {bgOpt.label}
                                </span>
                              </span>
                              {active && <EquippedTag />}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </>
                )}

                {activeTab === 'accesorios' && (
                  <div className="space-y-2">
                    <p className="font-pixel text-[10px] text-[var(--text-main)] flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-[#5C4B8A]" />
                      ACCESORIOS PIXEL-ART (8)
                    </p>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {AVATAR_ACCESSORIES.map((acc) => {
                        const active = draft.accessory === acc.id;
                        return (
                          <button
                            key={acc.id}
                            type="button"
                            onClick={() => applyCosmetic({ accessory: acc.id }, acc.label)}
                            className={`retro-btn-sm p-2 flex flex-col items-center text-center gap-1.5 cursor-pointer ${
                              active
                                ? 'bg-[#2E8B75] text-[#FBF8F1]'
                                : 'bg-[var(--bg-card)] text-[var(--text-main)]'
                            }`}
                          >
                            <PixelAvatar
                              name={avatarName}
                              size={44}
                              cosmetics={{ ...draft, accessory: acc.id, frame: 'default' }}
                            />
                            <span className="font-pixel text-[9px] block truncate w-full">
                              {acc.label}
                            </span>
                            {active ? (
                              <span className="font-pixel text-[7px] px-1 py-0.5 bg-[#E6A13C] text-[#2B2638] border border-[#2B2638]">
                                EQUIPADO
                              </span>
                            ) : (
                              <span className="text-[10px] block truncate w-full text-[var(--text-muted)]">
                                {acc.desc}
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {activeTab === 'marcos' && (
                  <div className="space-y-2">
                    <p className="font-pixel text-[10px] text-[var(--text-main)] flex items-center gap-1.5">
                      <Frame className="w-3.5 h-3.5 text-[#2E8B75]" />
                      MARCO DE TARJETA Y AVATAR (4)
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {AVATAR_FRAMES.map((frame) => {
                        const active = draft.frame === frame.id;
                        return (
                          <button
                            key={frame.id}
                            type="button"
                            onClick={() => applyCosmetic({ frame: frame.id }, frame.label)}
                            className={`retro-btn-sm p-3 flex items-center justify-between gap-3 text-left cursor-pointer ${
                              active
                                ? 'bg-[#313E5E] text-[#FBF8F1]'
                                : 'bg-[var(--bg-card)] text-[var(--text-main)]'
                            }`}
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <PixelAvatar
                                name={avatarName}
                                size={44}
                                cosmetics={{ ...draft, frame: frame.id }}
                              />
                              <div className="min-w-0">
                                <span className="font-pixel text-[9px] block truncate">
                                  {frame.label}
                                </span>
                                <span
                                  className={`text-[11px] block ${
                                    active ? 'text-[#EDE5D5]' : 'text-[var(--text-muted)]'
                                  }`}
                                >
                                  Borde {frame.color}
                                </span>
                              </div>
                            </div>
                            {active && (
                              <span className="font-pixel text-[7px] px-1.5 py-0.5 bg-[#E6A13C] text-[#2B2638] border border-[#2B2638] shrink-0">
                                EQUIPADO
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
