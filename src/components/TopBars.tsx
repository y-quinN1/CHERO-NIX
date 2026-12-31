import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Search,
  Sun,
  Moon,
  Home,
  FolderGit2,
  Users,
  Trophy,
  Flame,
  Bookmark,
  Bell,
  Check,
  LogIn,
  LogOut,
  LayoutDashboard,
  User,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type {
  AppNotification,
  DevRankingEntry,
  PageId,
  PublicAccountUser,
  ThemeMode,
} from '../types/domain';
import PixelAvatar from './PixelAvatar';
import BrandLogo from './BrandLogo';

const NAV_PAGES: Array<{ id: PageId; label: string; icon: LucideIcon }> = [
  { id: 'mi-perfil', label: 'Mi perfil', icon: User },
  { id: 'muro', label: 'Muro', icon: Home },
  { id: 'proyectos', label: 'Proyectos', icon: FolderGit2 },
  { id: 'comunidad', label: 'Comunidad', icon: Users },
  { id: 'clasificacion', label: 'Salón de la Fama', icon: Trophy },
  { id: 'retos', label: 'Retos', icon: Flame },
  { id: 'guardados', label: 'Guardados', icon: Bookmark },
];

export interface TopBarsProps {
  theme: ThemeMode;
  onToggleTheme: () => void;
  busqueda: string;
  setBusqueda: (q: string) => void;
  paginaActual: PageId;
  onNavegar: (pagina: PageId, param?: string | null) => void;
  miUsuario: DevRankingEntry;
  sessionUser: PublicAccountUser | null;
  onLogout: () => void;
  notificaciones: AppNotification[];
  onMarcarLeidas: () => void;
}

const TopBars = React.memo(function TopBars({
  theme,
  onToggleTheme,
  busqueda,
  setBusqueda,
  paginaActual,
  onNavegar,
  miUsuario,
  sessionUser,
  onLogout,
  notificaciones,
  onMarcarLeidas,
}: TopBarsProps) {
  const [mostrarNotif, setMostrarNotif] = useState(false);
  const [localBusqueda, setLocalBusqueda] = useState(busqueda || '');
  const notifRef = useRef<HTMLDivElement | null>(null);
  const sinLeer = notificaciones.filter((n) => !n.leida).length;

  useEffect(() => {
    const timer = setTimeout(() => {
      setBusqueda(localBusqueda);
    }, 260);
    return () => clearTimeout(timer);
  }, [localBusqueda, setBusqueda]);

  useEffect(() => {
    if (!mostrarNotif) return undefined;
    const handlePointerDown = (event: MouseEvent) => {
      if (notifRef.current && event.target instanceof Node && !notifRef.current.contains(event.target)) {
        setMostrarNotif(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMostrarNotif(false);
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [mostrarNotif]);

  const toggleNotif = () => {
    const next = !mostrarNotif;
    setMostrarNotif(next);
    if (next && sinLeer > 0) {
      onMarcarLeidas();
    }
  };

  return (
    <div className="sticky top-0 z-30">
      <header className="bg-[#313E5E] text-[#FBF8F1] border-b-2 border-[var(--border-ink)] shadow-[0_3px_0px_var(--shadow-ink)]">
        <div className="max-w-[1440px] mx-auto px-3 sm:px-5 py-2.5 flex flex-wrap md:flex-nowrap items-center justify-between gap-2.5 sm:gap-4">
          <button
            type="button"
            onClick={() => onNavegar('muro')}
            className="flex items-center gap-2.5 text-left cursor-pointer group shrink-0 order-1"
          >
            <BrandLogo className="w-10 h-10 sm:w-11 sm:h-11 border-2 border-[#2B2638] shadow-[2px_2px_0px_#2B2638] bg-[#1D1A29] transition-transform group-hover:-translate-y-0.5" />
            <div>
              <div className="flex items-center gap-1.5">
                <span className="font-pixel text-sm sm:text-base tracking-wider text-[#FBF8F1]">
                  CHERO-NIX
                </span>
              </div>
              <p className="hidden sm:block text-[11px] text-[#EDE5D5]/85 font-medium">
                Red Social para Programadores
              </p>
            </div>
          </button>

          <div className="w-full md:w-auto md:flex-1 md:max-w-md md:mx-auto order-3 md:order-2">
            <div className="relative flex items-center bg-[#FBF8F1] text-[#2B2638] border-2 border-[#2B2638] shadow-[2px_2px_0px_#0F0E17]">
              <Search className="w-4 h-4 ml-2.5 text-[#5C4B8A] shrink-0" />
              <input
                type="text"
                value={localBusqueda}
                onChange={(e) => setLocalBusqueda(e.target.value)}
                placeholder="Buscar proyectos, tecnologías o devs..."
                className="w-full bg-transparent px-2.5 py-1.5 text-xs sm:text-sm font-medium text-[#2B2638] placeholder:text-[#5C5470] focus:outline-none"
              />
              {localBusqueda && (
                <button
                  type="button"
                  onClick={() => {
                    setLocalBusqueda('');
                    setBusqueda('');
                  }}
                  className="font-pixel text-[9px] px-2 py-1 text-[#D95B43] hover:underline cursor-pointer shrink-0"
                >
                  LIMPIAR
                </button>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0 order-2 md:order-3">
            <div ref={notifRef} className="relative">
              <button
                type="button"
                onClick={toggleNotif}
                aria-label="Ver notificaciones"
                aria-expanded={mostrarNotif}
                className="retro-btn-sm relative bg-[#5C4B8A] text-[#FBF8F1] p-1.5 cursor-pointer"
              >
                <Bell className="w-4 h-4" />
                {sinLeer > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 font-pixel text-[8px] px-1 bg-[#D95B43] text-[#FBF8F1] border border-[#2B2638]">
                    {sinLeer}
                  </span>
                )}
              </button>

              {mostrarNotif && (
                <div className="retro-window fixed left-3 right-3 top-20 sm:absolute sm:left-auto sm:right-0 sm:top-full sm:mt-2 sm:w-80 max-w-[calc(100vw-1.5rem)] z-50 overflow-hidden">
                  <div className="bg-[#313E5E] text-[#FBF8F1] px-3 py-2 border-b-2 border-[var(--border-ink)] flex items-center justify-between">
                    <span className="font-pixel text-[10px]">NOTIFICACIONES</span>
                    <button
                      type="button"
                      onClick={() => setMostrarNotif(false)}
                      className="font-pixel text-[9px] text-[#E6A13C] cursor-pointer"
                    >
                      CERRAR
                    </button>
                  </div>
                  <div className="max-h-64 overflow-y-auto divide-y-2 divide-[var(--border-ink)] bg-[var(--bg-card)]">
                    {notificaciones.length === 0 ? (
                      <p className="p-3 text-xs text-[var(--text-muted)]">
                        Sin avisos recientes. ¡Interactúa en el muro!
                      </p>
                    ) : (
                      notificaciones.slice(0, 6).map((n) => (
                        <div key={n.id} className="p-2.5 text-xs flex items-start gap-2">
                          <Check className="w-3.5 h-3.5 text-[#2E8B75] shrink-0 mt-0.5" />
                          <div className="min-w-0">
                            <p className="text-[var(--text-main)] leading-snug break-words">
                              {n.texto}
                            </p>
                            <span className="font-mono-tech text-[10px] text-[var(--text-muted)]">
                              {n.hora}
                            </span>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {sessionUser ? (
              <>
                <button
                  type="button"
                  onClick={() => onNavegar('mi-perfil')}
                  className={`retro-btn-sm px-2 py-1 font-pixel text-[9px] inline-flex items-center gap-1 cursor-pointer ${
                    paginaActual === 'mi-perfil'
                      ? 'bg-[#E6A13C] text-[#2B2638]'
                      : 'bg-[#FBF8F1] text-[#2B2638]'
                  }`}
                >
                  <LayoutDashboard className="w-3.5 h-3.5" />
                  <span className="hidden lg:inline">Mi panel</span>
                </button>
                <button
                  type="button"
                  onClick={() => onNavegar('mi-perfil')}
                  className={`retro-btn-sm px-2 py-1 flex items-center gap-1.5 cursor-pointer ${
                    paginaActual === 'mi-perfil'
                      ? 'bg-[#2E8B75] text-[#FBF8F1]'
                      : 'bg-[#FBF8F1] text-[#2B2638]'
                  }`}
                  title="Ir a mi perfil"
                >
                  <PixelAvatar name={sessionUser.displayName || miUsuario.autor} size={22} />
                  <span className="hidden sm:inline font-pixel text-[9px] max-w-[96px] truncate">
                    {sessionUser.username}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={onLogout}
                  className="retro-btn-sm px-2 py-1 bg-[#D95B43] text-[#FBF8F1] font-pixel text-[9px] inline-flex items-center gap-1 cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span className="hidden md:inline">Salir</span>
                </button>
              </>
            ) : (
              <Link
                to="/login"
                className="retro-btn-sm px-2.5 py-1.5 bg-[#E6A13C] text-[#2B2638] font-pixel text-[9px] inline-flex items-center gap-1"
              >
                <LogIn className="w-3.5 h-3.5" />
                ENTRAR
              </Link>
            )}

            <button
              type="button"
              onClick={onToggleTheme}
              aria-label="Alternar Modo Día y Modo Noche"
              className="retro-btn-sm px-2.5 py-1.5 font-pixel text-[10px] bg-[#EDE5D5] text-[#2B2638] flex items-center gap-1 cursor-pointer"
            >
              {theme === 'day' ? (
                <>
                  <Moon className="w-3.5 h-3.5 text-[#5C4B8A]" />
                  <span className="hidden sm:inline">Noche</span>
                </>
              ) : (
                <>
                  <Sun className="w-3.5 h-3.5 text-[#D95B43]" />
                  <span className="hidden sm:inline">Día</span>
                </>
              )}
            </button>
          </div>
        </div>

        <div className="border-t border-[#FBF8F1]/15 bg-[#28334E]">
          <nav
            aria-label="Navegación principal"
            className="max-w-[1440px] mx-auto px-3 sm:px-5 py-2 flex items-center gap-1.5 overflow-x-auto sm:flex-wrap"
          >
            {NAV_PAGES.map(({ id, label, icon: Icon }) => {
              const active = paginaActual === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onNavegar(id)}
                  aria-current={active ? 'page' : undefined}
                  className={`retro-btn-sm px-2.5 py-1.5 font-pixel text-[10px] inline-flex items-center gap-1.5 shrink-0 cursor-pointer ${
                    active
                      ? 'bg-[#E6A13C] text-[#2B2638]'
                      : 'bg-[#FBF8F1] text-[#2B2638]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{label}</span>
                </button>
              );
            })}
          </nav>
        </div>
      </header>
    </div>
  );
});

export default TopBars;
