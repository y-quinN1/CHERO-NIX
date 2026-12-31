import React, { useMemo, useState } from 'react';
import {
  Flame,
  AlertTriangle,
  Bookmark,
  CheckCircle2,
  ArrowRight,
  ShieldCheck,
  PlusSquare,
  Search,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import type {
  CommentsByPost,
  CommunityPost,
  DevRankingEntry,
  EvaluatedChallenge,
  PageId,
  PostComment,
} from '../types/domain';
import RetroWindow from '../components/RetroWindow';
import SocialPostCard from '../components/SocialPostCard';

type ChallengeFilter = 'todos' | 'pendientes' | 'completados';

export interface RetosPageProps {
  evaluacionRetos?: EvaluatedChallenge[];
  onNavegar?: (pagina: PageId, param?: string | null) => void;
  onIrAMuro?: () => void;
}

export function RetosPage({ evaluacionRetos = [], onNavegar, onIrAMuro }: RetosPageProps) {
  const [filtro, setFiltro] = useState<ChallengeFilter>('todos');
  const totalRetos = evaluacionRetos.length || 1;
  const completadosCount = evaluacionRetos.filter((r) => r.completado).length;
  const pct = Math.round((completadosCount / totalRetos) * 100);

  const lista = evaluacionRetos.filter((r) => {
    if (filtro === 'pendientes') return !r.completado;
    if (filtro === 'completados') return r.completado;
    return true;
  });

  const irAAccion = (ruta?: PageId) => {
    if (onNavegar) {
      onNavegar(ruta || 'muro');
    } else if (onIrAMuro) {
      onIrAMuro();
    }
  };

  const filterButtons: Array<{ id: ChallengeFilter; label: string }> = [
    { id: 'todos', label: 'Todos los retos' },
    { id: 'pendientes', label: 'Pendientes' },
    { id: 'completados', label: 'Completados' },
  ];

  return (
    <div className="space-y-5">
      <RetroWindow
        title="MISIONES Y RETOS SEMANALES"
        headerBg="#5C4B8A"
        rightSlot={
          <span className="font-pixel text-[9px] px-2 py-0.5 bg-[#E6A13C] text-[#2B2638] border border-[#2B2638]">
            {completadosCount}/{evaluacionRetos.length} COMPLETADOS
          </span>
        }
      >
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <h1 className="dp-anim-clip font-pixel text-lg sm:text-2xl flex items-center gap-2">
              <Flame className="w-6 h-6 text-[#E6A13C]" />
              <span>TABLERO DE RETOS DE LA SEMANA</span>
            </h1>
            <p className="text-xs sm:text-sm text-[var(--text-muted)]">
              Los retos se validan automáticamente según tu actividad real: proyectos aprobados,
              comentarios técnicos y despliegues en la nube.
            </p>
          </div>
          <div className="w-full md:w-56 retro-inset p-3 space-y-1.5 shrink-0">
            <div className="flex justify-between font-pixel text-[9px]">
              <span>PROGRESO SEMANAL</span>
              <span className="text-[#2E8B75]">{pct}%</span>
            </div>
            <div className="w-full h-3 bg-[var(--bg-card)] border-2 border-[var(--border-ink)]">
              <div
                style={{ width: `${pct}%`, backgroundColor: '#2E8B75' }}
                className="h-full transition-all duration-300"
              />
            </div>
          </div>
        </div>
      </RetroWindow>

      <div className="flex flex-wrap items-center justify-between gap-2 retro-window p-3">
        <div className="flex flex-wrap gap-1.5">
          {filterButtons.map((b) => (
            <button
              key={b.id}
              type="button"
              onClick={() => setFiltro(b.id)}
              className={`retro-btn-sm px-3 py-1 font-pixel text-[9px] cursor-pointer ${
                filtro === b.id
                  ? 'bg-[#E6A13C] text-[#2B2638]'
                  : 'bg-[var(--bg-inset)] text-[var(--text-main)]'
              }`}
            >
              {b.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={onIrAMuro}
          className="retro-btn-sm bg-[#2E8B75] text-[#FBF8F1] px-3 py-1.5 font-pixel text-[9px] inline-flex items-center gap-1.5 cursor-pointer"
        >
          <PlusSquare className="w-3.5 h-3.5" />
          PUBLICAR PARA CUMPLIR RETO
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {lista.map((reto, idx) => {
          const done = Boolean(reto.completado);
          return (
            <RetroWindow
              key={reto.id}
              title={`RETO // ${reto.categoria}`}
              headerBg={done ? '#2E8B75' : '#313E5E'}
              lift
              className="dp-anim-up"
              style={{ animationDelay: `${idx * 70}ms` }}
              rightSlot={
                <span className="font-pixel text-[9px] px-1.5 py-0.5 bg-[#E6A13C] text-[#2B2638] border border-[#2B2638]">
                  {reto.recompensa}
                </span>
              }
            >
              <div className="space-y-3">
                <h2 className="font-pixel text-sm">{reto.titulo}</h2>
                <p className="text-xs sm:text-sm text-[var(--text-muted)] leading-relaxed">
                  {reto.desc}
                </p>

                {done ? (
                  <div
                    role="status"
                    className="w-full py-2 px-3 bg-[#2E8B75] text-[#FBF8F1] border-2 border-[var(--border-ink)] shadow-[2px_2px_0px_var(--shadow-ink)] font-pixel text-[10px] inline-flex items-center justify-center gap-2"
                  >
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>✓ COMPLETADO · +{reto.xp} XP ACREDITADOS</span>
                  </div>
                ) : (
                  <div className="space-y-2.5 pt-1">
                    <div className="retro-inset p-2.5 space-y-1.5">
                      <div className="flex items-center justify-between font-pixel text-[9px]">
                        <span className="text-[var(--text-muted)]">
                          PROGRESO: {reto.actual}/{reto.objetivo}
                        </span>
                        <span className="text-[#E6A13C]">{reto.porcentaje}%</span>
                      </div>
                      <div className="w-full h-3 bg-[var(--bg-card)] border-2 border-[var(--border-ink)] overflow-hidden">
                        <div
                          style={{ width: `${reto.porcentaje}%` }}
                          className="h-full bg-[#E6A13C] transition-all duration-300"
                        />
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => irAAccion(reto.accionRuta)}
                      className="retro-btn-sm w-full py-2 bg-[#E6A13C] text-[#2B2638] font-pixel text-[10px] inline-flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <span>{reto.accionLabel || 'IR A PUBLICAR'}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>
            </RetroWindow>
          );
        })}
      </div>
    </div>
  );
}

const ITEMS_PER_PAGE = 6;
const EMPTY_COMMENTS: PostComment[] = [];

export interface ListaFiltradaPageProps {
  modo: 'cuarentena' | 'guardados';
  posts: CommunityPost[];
  rankingDevs: DevRankingEntry[];
  miUsuarioNombre: string;
  onAbrirPerfil: (autor: string) => void;
  onVotar: (id: string, delta: number, criterio: string) => void;
  comentariosPorPost: CommentsByPost;
  onAddComentario: (postId: string, autor: string, texto: string) => void;
  guardados: string[];
  onToggleGuardar: (postId: string) => void;
  onCompartir: (post: CommunityPost) => void;
  onEliminar: (post: CommunityPost) => void;
  onIrAMuro: () => void;
}

export function ListaFiltradaPage({
  modo,
  posts,
  rankingDevs,
  miUsuarioNombre,
  onAbrirPerfil,
  onVotar,
  comentariosPorPost,
  onAddComentario,
  guardados,
  onToggleGuardar,
  onCompartir,
  onEliminar,
  onIrAMuro,
}: ListaFiltradaPageProps) {
  const esCuarentena = modo === 'cuarentena';
  const [filtroTexto, setFiltroTexto] = useState('');
  const [filtroRol, setFiltroRol] = useState('Todos');
  const [pagina, setPagina] = useState(1);

  const categorias = useMemo(() => {
    const set = new Set(['Todos']);
    posts.forEach((p) => {
      if (p.rol) set.add(p.rol);
    });
    return Array.from(set);
  }, [posts]);

  const filtrados = useMemo(() => {
    const q = filtroTexto.trim().toLowerCase();
    return posts.filter((p) => {
      if (filtroRol !== 'Todos' && p.rol !== filtroRol) return false;
      if (q) {
        const hay = `${p.titulo || ''} ${p.autor || ''} ${p.stack || ''} ${p.descripcion || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [posts, filtroTexto, filtroRol]);

  const totalPaginas = Math.max(1, Math.ceil(filtrados.length / ITEMS_PER_PAGE));
  const paginaSegura = Math.min(pagina, totalPaginas);
  const inicio = (paginaSegura - 1) * ITEMS_PER_PAGE;
  const visibles = filtrados.slice(inicio, inicio + ITEMS_PER_PAGE);

  return (
    <div className="space-y-5">
      <RetroWindow
        title={esCuarentena ? 'ZONA DE CUARENTENA TÉCNICA' : 'COLECCIÓN DE GUARDADOS'}
        headerBg={esCuarentena ? '#D95B43' : '#313E5E'}
      >
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <h1 className="dp-anim-clip font-pixel text-lg sm:text-2xl flex items-center gap-2">
              {esCuarentena ? (
                <AlertTriangle className="w-6 h-6 text-[#D95B43]" />
              ) : (
                <Bookmark className="w-6 h-6 text-[#E6A13C]" />
              )}
              <span>
                {esCuarentena
                  ? 'PROYECTOS EN REVISIÓN Y MEJORA'
                  : 'BIBLIOTECA DE PUBLICACIONES GUARDADAS'}
              </span>
            </h1>
            <p className="text-xs sm:text-sm text-[var(--text-muted)] mt-1">
              {esCuarentena
                ? 'Publicaciones con menos de 60 XP o con fallos reportados. Puedes comentar sugerencias o votar positivamente si ya fueron corregidas.'
                : 'Sección dedicada y paginada para organizar, buscar y revisar los proyectos que marcaste.'}
            </p>
          </div>
          <div className="retro-inset px-4 py-2 text-center shrink-0">
            <span className="font-pixel text-[9px] text-[var(--text-muted)] block">TOTAL</span>
            <span className="font-pixel text-lg text-[#2E8B75]">{posts.length}</span>
          </div>
        </div>
      </RetroWindow>

      {posts.length > 0 && (
        <div className="retro-window p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex items-center bg-[var(--bg-inset)] border-2 border-[var(--border-ink)] flex-1 max-w-md">
            <Search className="w-4 h-4 ml-2.5 text-[var(--text-muted)] shrink-0" />
            <input
              type="text"
              value={filtroTexto}
              onChange={(e) => {
                setFiltroTexto(e.target.value);
                setPagina(1);
              }}
              placeholder="Filtrar por título, stack o autor..."
              className="w-full bg-transparent px-2.5 py-1.5 text-xs sm:text-sm text-[var(--text-main)] placeholder:text-[var(--text-muted)] focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {categorias.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  setFiltroRol(cat);
                  setPagina(1);
                }}
                className={`retro-btn-sm px-2.5 py-1 font-pixel text-[9px] cursor-pointer ${
                  filtroRol === cat
                    ? 'bg-[#2E8B75] text-[#FBF8F1]'
                    : 'bg-[var(--bg-inset)] text-[var(--text-main)]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>
      )}

      {posts.length === 0 ? (
        <RetroWindow title={esCuarentena ? 'SIN ALERTAS' : 'COLECCIÓN VACÍA'} headerBg="#2E8B75">
          <div className="py-10 text-center space-y-3">
            {esCuarentena ? (
              <ShieldCheck className="w-8 h-8 text-[#2E8B75] mx-auto" />
            ) : (
              <Bookmark className="w-8 h-8 text-[#E6A13C] mx-auto" />
            )}
            <p className="font-pixel text-xs">
              {esCuarentena
                ? '¡ECOSISTEMA LIMPIO! NO HAY PROYECTOS EN CUARENTENA'
                : 'AÚN NO HAS GUARDADO PUBLICACIONES'}
            </p>
            <button
              type="button"
              onClick={onIrAMuro}
              className="retro-btn-sm bg-[#E6A13C] text-[#2B2638] px-4 py-2 font-pixel text-[10px] cursor-pointer"
            >
              EXPLORAR EL MURO
            </button>
          </div>
        </RetroWindow>
      ) : visibles.length === 0 ? (
        <RetroWindow title="SIN RESULTADOS" headerBg="#313E5E">
          <div className="py-8 text-center space-y-2">
            <p className="font-pixel text-xs">NINGÚN GUARDADO COINCIDE CON ESE FILTRO</p>
            <button
              type="button"
              onClick={() => {
                setFiltroTexto('');
                setFiltroRol('Todos');
                setPagina(1);
              }}
              className="retro-btn-sm bg-[#E6A13C] text-[#2B2638] px-3 py-1.5 font-pixel text-[9px] cursor-pointer"
            >
              LIMPIAR FILTROS
            </button>
          </div>
        </RetroWindow>
      ) : (
        <div className="space-y-5">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
            {visibles.map((post, idx) => {
              const devInfo = rankingDevs.find((d) => d.autor === post.autor) || {
                xp: post.prestigio || 0,
              };
              return (
                <SocialPostCard
                  key={post.id}
                  post={post}
                  devXp={devInfo.xp}
                  index={inicio + idx}
                  miUsuarioNombre={miUsuarioNombre}
                  onAbrirPerfil={onAbrirPerfil}
                  onVotar={onVotar}
                  comentarios={comentariosPorPost[post.id] || EMPTY_COMMENTS}
                  onAddComentario={onAddComentario}
                  guardado={guardados.includes(post.id)}
                  onToggleGuardar={onToggleGuardar}
                  onCompartir={onCompartir}
                  onEliminar={onEliminar}
                  compact
                />
              );
            })}
          </div>

          {totalPaginas > 1 && (
            <div className="retro-window p-3 flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                disabled={paginaSegura <= 1}
                onClick={() => {
                  setPagina((p) => Math.max(1, p - 1));
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="retro-btn-sm bg-[var(--bg-inset)] text-[var(--text-main)] px-3 py-1.5 font-pixel text-[9px] inline-flex items-center gap-1 cursor-pointer disabled:opacity-45"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                ANTERIOR
              </button>
              <span className="font-pixel text-[10px] text-[var(--text-muted)]">
                PÁGINA {paginaSegura} DE {totalPaginas} ({filtrados.length} RESULTADOS)
              </span>
              <button
                type="button"
                disabled={paginaSegura >= totalPaginas}
                onClick={() => {
                  setPagina((p) => Math.min(totalPaginas, p + 1));
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="retro-btn-sm bg-[#E6A13C] text-[#2B2638] px-3 py-1.5 font-pixel text-[9px] inline-flex items-center gap-1 cursor-pointer disabled:opacity-45"
              >
                SIGUIENTE
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
