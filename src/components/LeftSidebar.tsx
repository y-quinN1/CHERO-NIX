import React, { useState } from 'react';
import type { FormEvent } from 'react';
import {
  Home,
  FolderGit2,
  Users,
  Trophy,
  Flame,
  AlertTriangle,
  Bookmark,
  Briefcase,
  Pencil,
  Check,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { DevRankingEntry, PageId, PublicAccountUser } from '../types/domain';
import RetroWindow from './RetroWindow';
import PixelAvatar from './PixelAvatar';
import { calcularNivel } from '../utils/levels';

export interface LeftSidebarProps {
  miUsuario: DevRankingEntry;
  onActualizarAlias: (alias: string) => void;
  paginaActual: PageId;
  onNavegar: (pagina: PageId, param?: string | null) => void;
  counts: {
    total: number;
    devs: number;
    whitelist: number;
    retos: number;
    cuarentena: number;
  };
  seguidosCount: number;
  guardadosCount: number;
  sessionUser: PublicAccountUser | null;
}

export default function LeftSidebar({
  miUsuario,
  onActualizarAlias,
  paginaActual,
  onNavegar,
  counts,
  seguidosCount,
  guardadosCount,
  sessionUser,
}: LeftSidebarProps) {
  const [editandoAlias, setEditandoAlias] = useState(false);
  const [aliasInput, setAliasInput] = useState(miUsuario.autor);

  const lvl = calcularNivel(miUsuario.xp);

  const menuItems: Array<{
    id: PageId;
    label: string;
    icon: LucideIcon;
    count: number;
    bg: string;
    text: string;
  }> = [
    { id: 'muro', label: 'Muro Social', icon: Home, count: counts.total, bg: '#E6A13C', text: '#2B2638' },
    { id: 'proyectos', label: 'Proyectos', icon: FolderGit2, count: counts.total, bg: '#313E5E', text: '#FBF8F1' },
    { id: 'comunidad', label: 'Comunidad', icon: Users, count: counts.devs, bg: '#5C4B8A', text: '#FBF8F1' },
    { id: 'clasificacion', label: 'Salón de la Fama', icon: Trophy, count: counts.whitelist, bg: '#2E8B75', text: '#FBF8F1' },
    { id: 'retos', label: 'Retos Semanales', icon: Flame, count: counts.retos, bg: '#E6A13C', text: '#2B2638' },
    { id: 'cuarentena', label: 'Zona Cuarentena', icon: AlertTriangle, count: counts.cuarentena, bg: '#D95B43', text: '#FBF8F1' },
    { id: 'guardados', label: 'Guardados', icon: Bookmark, count: guardadosCount, bg: '#313E5E', text: '#FBF8F1' },
    { id: 'dashboard', label: 'Mi Panel', icon: Briefcase, count: sessionUser ? 1 : 0, bg: '#5C4B8A', text: '#FBF8F1' },
  ];

  const guardarAlias = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const limpio = aliasInput.trim();
    if (limpio) onActualizarAlias(limpio);
    setEditandoAlias(false);
  };

  return (
    <aside className="space-y-5 dp-anim-right" style={{ animationDelay: '90ms' }}>
      <RetroWindow
        title="TARJETA DE JUGADOR"
        headerBg="#5C4B8A"
        rightSlot={
          <span className="font-pixel text-[9px] px-1.5 py-0.5 bg-[#E6A13C] text-[#2B2638] border border-[#2B2638]">
            EN LÍNEA
          </span>
        }
      >
        <div className="space-y-3.5">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => onNavegar('perfil', miUsuario.autor)}
              className="cursor-pointer transition-transform hover:-translate-y-0.5"
            >
              <PixelAvatar name={miUsuario.autor} size={56} />
            </button>
            <div className="min-w-0 flex-1">
              {editandoAlias ? (
                <form onSubmit={guardarAlias} className="flex items-center gap-1">
                  <input
                    value={aliasInput}
                    onChange={(e) => setAliasInput(e.target.value)}
                    className="w-full bg-[var(--bg-inset)] border-2 border-[var(--border-ink)] px-2 py-1 text-xs font-semibold focus:outline-none"
                    autoFocus
                  />
                  <button
                    type="submit"
                    className="retro-btn-sm bg-[#2E8B75] text-[#FBF8F1] p-1 cursor-pointer"
                    title="Guardar alias"
                  >
                    <Check className="w-3.5 h-3.5" />
                  </button>
                </form>
              ) : (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => onNavegar('perfil', miUsuario.autor)}
                    className="font-pixel text-xs sm:text-sm truncate hover:underline cursor-pointer"
                  >
                    {miUsuario.autor}
                  </button>
                  {!sessionUser ? (
                    <button
                      type="button"
                      onClick={() => {
                        setAliasInput(miUsuario.autor);
                        setEditandoAlias(true);
                      }}
                      title="Cambiar mi alias"
                      className="text-[var(--text-muted)] hover:text-[var(--text-main)] cursor-pointer shrink-0"
                    >
                      <Pencil className="w-3 h-3" />
                    </button>
                  ) : null}
                </div>
              )}
              <p className="text-xs text-[var(--text-muted)] truncate mt-0.5">{miUsuario.rol}</p>
              <span
                style={{ backgroundColor: lvl.badgeBg, color: lvl.badgeText }}
                className="inline-block mt-1.5 font-pixel text-[9px] px-1.5 py-0.5 border border-[var(--border-ink)]"
              >
                Nv.{lvl.nivel} {lvl.titulo}
              </span>
            </div>
          </div>

          <div className="retro-inset p-2.5 space-y-1.5">
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-pixel text-[10px]">EXPERIENCIA: {miUsuario.xp} XP</span>
              <span className="font-pixel text-[9px] text-[var(--text-muted)]">{lvl.progreso}%</span>
            </div>
            <div className="w-full h-3 bg-[var(--bg-card)] border-2 border-[var(--border-ink)] overflow-hidden">
              <div
                style={{ width: `${lvl.progreso}%`, backgroundColor: '#2E8B75' }}
                className="h-full transition-all duration-300"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-1.5 text-center">
            <div className="retro-inset py-1.5 px-1">
              <span className="font-pixel text-xs block">{miUsuario.proyectos.length}</span>
              <span className="text-[10px] text-[var(--text-muted)]">Aportes</span>
            </div>
            <div className="retro-inset py-1.5 px-1">
              <span className="font-pixel text-xs block">{seguidosCount}</span>
              <span className="text-[10px] text-[var(--text-muted)]">Siguiendo</span>
            </div>
            <div className="retro-inset py-1.5 px-1">
              <span className="font-pixel text-xs block">{guardadosCount}</span>
              <span className="text-[10px] text-[var(--text-muted)]">Guardados</span>
            </div>
          </div>

          <div className="flex items-center justify-between gap-2">
            <span
              className={`inline-flex items-center gap-1 font-pixel text-[9px] px-2 py-1 border-2 border-[var(--border-ink)] ${
                miUsuario.disponible
                  ? 'bg-[#2E8B75] text-[#FBF8F1]'
                  : 'bg-[var(--bg-inset)] text-[var(--text-muted)]'
              }`}
            >
              <Briefcase className="w-3 h-3" />
              {miUsuario.disponible ? 'DISPONIBLE' : 'OCUPADO'}
            </span>
            <button
              type="button"
              onClick={() => onNavegar('perfil', miUsuario.autor)}
              className="retro-btn-sm bg-[#E6A13C] text-[#2B2638] px-2.5 py-1 font-pixel text-[9px] cursor-pointer"
            >
              MI PERFIL
            </button>
          </div>
        </div>
      </RetroWindow>

      <RetroWindow title="EXPLORAR LA RED" headerBg="#313E5E">
        <nav className="space-y-1.5">
          {menuItems.map(({ id, label, icon: Icon, count, bg, text }) => {
            const active = paginaActual === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onNavegar(id)}
                style={active ? { backgroundColor: bg, color: text } : undefined}
                className={`retro-btn-sm w-full px-3 py-2 flex items-center justify-between gap-2 text-left cursor-pointer ${
                  active ? '' : 'bg-[var(--bg-inset)] text-[var(--text-main)]'
                }`}
              >
                <span className="flex items-center gap-2 font-pixel text-[10px]">
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span>{label}</span>
                </span>
                <span className="font-pixel text-[9px] px-1.5 py-0.5 bg-[var(--bg-card)] text-[var(--text-main)] border border-[var(--border-ink)]">
                  {count}
                </span>
              </button>
            );
          })}
        </nav>
      </RetroWindow>
    </aside>
  );
}
