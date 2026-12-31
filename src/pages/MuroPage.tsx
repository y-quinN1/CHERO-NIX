import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Loader2,
  BarChart3,
  Check,
  Radio,
  Trophy,
  UserPlus,
  ArrowRight,
  Sparkles,
  X,
  WifiOff,
  RefreshCw,
} from 'lucide-react';
import type {
  CommentsByPost,
  CommunityPoll,
  CommunityPost,
  DevRankingEntry,
  PageId,
  PostComment,
  PostFormValues,
  PublicAccountUser,
} from '../types/domain';
import RetroWindow from '../components/RetroWindow';
import PixelAvatar from '../components/PixelAvatar';
import SocialPostCard from '../components/SocialPostCard';
import PostComposer from '../components/PostComposer';
import BrandLogo from '../components/BrandLogo';

const EMPTY_COMMENTS: PostComment[] = [];

export interface MuroPageProps {
  miUsuario: DevRankingEntry;
  sessionUser: PublicAccountUser | null;
  publicando: boolean;
  onCrear: (values: PostFormValues) => Promise<boolean>;
  cargando: boolean;
  errorRed: boolean;
  onReintentarCarga: () => void;
  postsFiltrados: CommunityPost[];
  rankingDevs: DevRankingEntry[];
  filtroCategoria: string;
  setFiltroCategoria: (cat: string) => void;
  categoriasDisponibles: string[];
  onAbrirPerfil: (autor: string) => void;
  onVotar: (id: string, delta: number, criterio: string) => void;
  comentariosPorPost: CommentsByPost;
  onAddComentario: (postId: string, autor: string, texto: string) => void;
  guardados: string[];
  onToggleGuardar: (postId: string) => void;
  onCompartir: (post: CommunityPost) => void;
  onEliminar: (post: CommunityPost) => void;
  seguidos: Record<string, boolean>;
  onToggleSeguir: (autor: string) => void;
  poll: CommunityPoll;
  pollVotoUsuario: string | null;
  onVotarPoll: (optionId: string) => void;
  onNavegar: (pagina: PageId, param?: string | null) => void;
}

export default function MuroPage({
  miUsuario,
  sessionUser,
  publicando,
  onCrear,
  cargando,
  errorRed,
  onReintentarCarga,
  postsFiltrados,
  rankingDevs,
  filtroCategoria,
  setFiltroCategoria,
  categoriasDisponibles,
  onAbrirPerfil,
  onVotar,
  comentariosPorPost,
  onAddComentario,
  guardados,
  onToggleGuardar,
  onCompartir,
  onEliminar,
  seguidos,
  onToggleSeguir,
  poll,
  pollVotoUsuario,
  onVotarPoll,
  onNavegar,
}: MuroPageProps) {
  const [mostrarBienvenida, setMostrarBienvenida] = useState(() => {
    try {
      return localStorage.getItem('cheronix_welcome_dismissed') !== '1';
    } catch {
      return true;
    }
  });

  const ocultarBienvenida = () => {
    setMostrarBienvenida(false);
    try {
      localStorage.setItem('cheronix_welcome_dismissed', '1');
    } catch {
      // ignore
    }
  };

  const totalVotosPoll = poll.opciones.reduce((acc, o) => acc + o.votos, 0);

  return (
    <div className="space-y-5">
      {mostrarBienvenida && (
        <div className="retro-window overflow-hidden">
          <div className="bg-[#313E5E] text-[#FBF8F1] px-3.5 py-2 border-b-2 border-[var(--border-ink)] flex items-center justify-between gap-2">
            <span className="font-pixel text-[10px] inline-flex items-center gap-1.5 text-[#E6A13C]">
              <Sparkles className="w-3.5 h-3.5" />
              BIENVENIDO A CHERO-NIX
            </span>
            <button
              type="button"
              onClick={ocultarBienvenida}
              aria-label="Cerrar mensaje de bienvenida"
              className="text-[#EDE5D5]/80 hover:text-[#FBF8F1] p-0.5 cursor-pointer"
              title="Ocultar aviso"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="p-3.5 sm:p-4 flex flex-col md:flex-row md:items-center justify-between gap-3 bg-[var(--bg-card)]">
            <div className="flex items-center gap-3 max-w-2xl">
              <BrandLogo className="w-7 h-7 border border-[var(--border-ink)] bg-[#1D1A29]" />
              <p className="text-xs sm:text-sm text-[var(--text-main)]">
                Comparte lo que estás construyendo, explora proyectos de la comunidad y sube de
                nivel con tus aportes.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {sessionUser ? (
                <button
                  type="button"
                  onClick={() => onNavegar('mi-perfil')}
                  className="retro-btn-sm bg-[#2E8B75] text-[#FBF8F1] px-3 py-1.5 font-pixel text-[9px] inline-flex items-center gap-1.5 cursor-pointer"
                >
                  IR A MI PERFIL ({sessionUser.username})
                </button>
              ) : (
                <Link
                  to="/demo"
                  className="retro-btn-sm bg-[#2E8B75] text-[#FBF8F1] px-3 py-1.5 font-pixel text-[9px] inline-flex items-center gap-1.5"
                >
                  PROBAR CUENTA DEMO
                </Link>
              )}
              <button
                type="button"
                onClick={() => onNavegar('retos')}
                className="retro-btn-sm bg-[#E6A13C] text-[#2B2638] px-3 py-1.5 font-pixel text-[9px] cursor-pointer"
              >
                VER RETOS
              </button>
            </div>
          </div>
        </div>
      )}

      {errorRed && (
        <div
          role="alert"
          className="retro-window p-3 border-2 border-[#D95B43] flex flex-wrap items-center justify-between gap-3"
        >
          <div className="flex items-center gap-2.5 text-xs sm:text-sm">
            <WifiOff className="w-4 h-4 text-[#D95B43] shrink-0" />
            <span>
              <strong>Sin conexión con AWS Lambda:</strong> estás viendo el catálogo local de
              respaldo. Verifica tu internet para sincronizar o publicar en vivo.
            </span>
          </div>
          <button
            type="button"
            onClick={onReintentarCarga}
            disabled={cargando}
            className="retro-btn-sm bg-[#E6A13C] text-[#2B2638] px-3 py-1 font-pixel text-[9px] inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
          >
            <RefreshCw className={`w-3 h-3 ${cargando ? 'animate-spin' : ''}`} />
            REINTENTAR
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div
          className={
            rankingDevs.length > 0
              ? 'lg:col-span-8 space-y-5 min-w-0'
              : 'lg:col-span-12 max-w-4xl w-full mx-auto space-y-5 min-w-0'
          }
        >
          {rankingDevs.length > 0 && (
            <RetroWindow
              title="DESARROLLADORES DESTACADOS HOY"
              headerBg="#313E5E"
              rightSlot={
                <button
                  type="button"
                  onClick={() => onNavegar('comunidad')}
                  className="font-pixel text-[9px] text-[#E6A13C] hover:underline cursor-pointer"
                >
                  VER TODOS →
                </button>
              }
              bodyClassName="p-3"
            >
              <div className="flex gap-3 overflow-x-auto pb-1">
                {rankingDevs.slice(0, 12).map((dev, i) => (
                  <button
                    key={dev.autor}
                    type="button"
                    onClick={() => onAbrirPerfil(dev.autor)}
                    className="retro-btn-sm bg-[var(--bg-inset)] px-3 py-2 flex flex-col items-center gap-1.5 min-w-[96px] shrink-0 cursor-pointer"
                  >
                    <div className="relative">
                      <PixelAvatar name={dev.autor} size={42} />
                      <span className="absolute -top-1.5 -right-2 font-pixel text-[8px] px-1 bg-[#E6A13C] text-[#2B2638] border border-[var(--border-ink)]">
                        #{i + 1}
                      </span>
                    </div>
                    <span className="font-pixel text-[9px] truncate max-w-[84px] text-[var(--text-main)]">
                      {dev.autor}
                    </span>
                    <span className="font-mono-tech text-[10px] text-[#2E8B75] font-bold">
                      {dev.xp} XP
                    </span>
                  </button>
                ))}
              </div>
            </RetroWindow>
          )}

          <PostComposer
            defaultAutor={miUsuario.autor}
            defaultRol={miUsuario.rol}
            defaultDisponible={miUsuario.disponible}
            publicando={publicando}
            onCrear={onCrear}
          />

          <div className="flex flex-wrap items-center justify-between gap-2 retro-window p-2.5">
            <div className="flex flex-wrap items-center gap-1.5">
              {categoriasDisponibles.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setFiltroCategoria(cat)}
                  className={`retro-btn-sm px-2.5 py-1 font-pixel text-[9px] cursor-pointer ${
                    filtroCategoria === cat
                      ? 'bg-[#5C4B8A] text-[#FBF8F1]'
                      : 'bg-[var(--bg-inset)] text-[var(--text-main)]'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
            <span className="font-mono-tech text-[11px] text-[var(--text-muted)]">
              {postsFiltrados.length} publicación(es)
            </span>
          </div>

          {cargando ? (
            <RetroWindow title="SINCRONIZANDO MURO..." headerBg="#313E5E">
              <div className="py-10 text-center space-y-2">
                <Loader2 className="w-6 h-6 animate-spin mx-auto text-[#E6A13C]" />
                <p className="font-pixel text-xs">CARGANDO PUBLICACIONES DE LA COMUNIDAD...</p>
              </div>
            </RetroWindow>
          ) : postsFiltrados.length === 0 ? (
            <RetroWindow title="SIN PUBLICACIONES" headerBg="#D95B43">
              <div className="py-8 text-center space-y-2">
                <p className="font-pixel text-xs">NO HAY PUBLICACIONES CON ESE FILTRO</p>
                <p className="text-xs text-[var(--text-muted)]">
                  Limpia la búsqueda o comparte el primer proyecto en el cuadro superior.
                </p>
              </div>
            </RetroWindow>
          ) : (
            <div className="space-y-5">
              {postsFiltrados.map((post, idx) => {
                const devInfo = rankingDevs.find((d) => d.autor === post.autor) || {
                  xp: post.prestigio || 0,
                };
                return (
                  <SocialPostCard
                    key={post.id}
                    post={post}
                    devXp={devInfo.xp}
                    index={idx}
                    miUsuarioNombre={miUsuario.autor}
                    onAbrirPerfil={onAbrirPerfil}
                    onVotar={onVotar}
                    comentarios={comentariosPorPost[post.id] || EMPTY_COMMENTS}
                    onAddComentario={onAddComentario}
                    guardado={guardados.includes(post.id)}
                    onToggleGuardar={onToggleGuardar}
                    onCompartir={onCompartir}
                    onEliminar={onEliminar}
                  />
                );
              })}
            </div>
          )}
        </div>

        {rankingDevs.length > 0 && (
          <aside className="lg:col-span-4 space-y-5">
            <RetroWindow
              title="PROGRAMADORES EN LÍNEA"
              headerBg="#2E8B75"
              rightSlot={
                <span className="font-pixel text-[9px] px-1.5 py-0.5 bg-[#FBF8F1] text-[#2B2638] border border-[#2B2638] inline-flex items-center gap-1">
                  <Radio className="w-2.5 h-2.5 text-[#D95B43]" />
                  ACTIVOS
                </span>
              }
            >
              <div className="space-y-2 max-h-[360px] overflow-y-auto pr-1">
                {rankingDevs.slice(0, 12).map((dev) => {
                  const siguiendo = Boolean(seguidos[dev.autor]);
                  const stack = (dev.proyectos[0]?.stack || dev.rol || 'Software')
                    .split(',')[0]
                    .trim();
                  return (
                    <div
                      key={dev.autor}
                      className="retro-inset p-2 flex items-center justify-between gap-2"
                    >
                      <button
                        type="button"
                        onClick={() => onAbrirPerfil(dev.autor)}
                        className="flex items-center gap-2 min-w-0 text-left cursor-pointer group"
                      >
                        <PixelAvatar name={dev.autor} size={32} />
                        <div className="min-w-0">
                          <p className="font-pixel text-[10px] truncate group-hover:underline">
                            {dev.autor}
                          </p>
                          <p className="text-[11px] text-[var(--text-muted)] truncate">
                            Trabajando en {stack}
                          </p>
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() => onToggleSeguir(dev.autor)}
                        className={`retro-btn-sm px-2 py-1 font-pixel text-[8px] shrink-0 cursor-pointer inline-flex items-center gap-1 ${
                          siguiendo
                            ? 'bg-[#5C4B8A] text-[#FBF8F1]'
                            : 'bg-[#E6A13C] text-[#2B2638]'
                        }`}
                      >
                        <UserPlus className="w-2.5 h-2.5" />
                        {siguiendo ? 'SIGUIENDO' : 'SEGUIR'}
                      </button>
                    </div>
                  );
                })}
              </div>
            </RetroWindow>

            <RetroWindow
              title="ENCUESTA EN VIVO"
              headerBg="#5C4B8A"
              rightSlot={
                <span className="font-pixel text-[9px] px-1.5 py-0.5 bg-[#E6A13C] text-[#2B2638] border border-[#2B2638]">
                  {totalVotosPoll} VOTOS
                </span>
              }
            >
              <div className="space-y-2.5">
                <div className="flex items-start gap-2">
                  <BarChart3 className="w-4 h-4 text-[#E6A13C] shrink-0 mt-0.5" />
                  <p className="text-xs font-bold leading-snug">{poll.pregunta}</p>
                </div>
                <div className="space-y-1.5">
                  {poll.opciones.map((opt) => {
                    const pct =
                      totalVotosPoll > 0 ? Math.round((opt.votos / totalVotosPoll) * 100) : 0;
                    const isSelected = pollVotoUsuario === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => onVotarPoll(opt.id)}
                        className="retro-btn-sm w-full relative overflow-hidden p-2 text-left cursor-pointer bg-[var(--bg-inset)]"
                      >
                        <div
                          style={{
                            width: `${pct}%`,
                            backgroundColor: isSelected ? '#2E8B75' : '#5C4B8A',
                            opacity: 0.24,
                          }}
                          className="absolute inset-y-0 left-0 transition-all duration-300"
                        />
                        <div className="relative flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold flex items-center gap-1.5">
                            {isSelected && <Check className="w-3.5 h-3.5 text-[#2E8B75]" />}
                            {opt.label}
                          </span>
                          <span className="font-pixel text-[10px] shrink-0">{pct}%</span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </RetroWindow>

            <RetroWindow
              title="LÍDERES DE LA SEMANA"
              headerBg="#313E5E"
              rightSlot={
                <span className="font-pixel text-[8px] px-1.5 py-0.5 bg-[#2E8B75] text-[#FBF8F1] border border-[#2B2638]">
                  EN VIVO
                </span>
              }
            >
              <div className="space-y-2">
                {rankingDevs.slice(0, 3).map((dev, idx) => (
                  <button
                    key={dev.autor}
                    type="button"
                    onClick={() => onAbrirPerfil(dev.autor)}
                    className="retro-btn-sm w-full bg-[var(--bg-inset)] p-2 flex items-center justify-between gap-2 text-left cursor-pointer"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-pixel text-[10px] px-1.5 py-0.5 bg-[#E6A13C] text-[#2B2638] border border-[var(--border-ink)]">
                        #{idx + 1}
                      </span>
                      <span className="font-pixel text-[10px] truncate">{dev.autor}</span>
                    </div>
                    <span className="font-pixel text-[10px] text-[#2E8B75] shrink-0 flex items-center gap-1">
                      <Trophy className="w-3 h-3 text-[#E6A13C]" />
                      {dev.xp} XP
                    </span>
                  </button>
                ))}

                <button
                  type="button"
                  onClick={() => onNavegar('clasificacion')}
                  className="retro-btn-sm w-full mt-1 py-2 bg-[#5C4B8A] text-[#FBF8F1] font-pixel text-[9px] flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <span>VER SALÓN DE LA FAMA</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </RetroWindow>
          </aside>
        )}
      </div>
    </div>
  );
}
