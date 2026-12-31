import React, { useState, useMemo } from 'react';
import { FolderGit2, SlidersHorizontal, ArrowUpDown, PlusSquare } from 'lucide-react';
import type { CommentsByPost, CommunityPost, DevRankingEntry, PostComment } from '../types/domain';
import RetroWindow from '../components/RetroWindow';
import SocialPostCard from '../components/SocialPostCard';

const EMPTY_COMMENTS: PostComment[] = [];

type ProjectSortOrder = 'recientes' | 'prestigio' | 'ia';

export interface ProyectosPageProps {
  posts: CommunityPost[];
  rankingDevs: DevRankingEntry[];
  miUsuarioNombre: string;
  filtroCategoria: string;
  setFiltroCategoria: (cat: string) => void;
  categoriasDisponibles: string[];
  soloDisponibles: boolean;
  setSoloDisponibles: (val: boolean) => void;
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

export default function ProyectosPage({
  posts,
  rankingDevs,
  miUsuarioNombre,
  filtroCategoria,
  setFiltroCategoria,
  categoriasDisponibles,
  soloDisponibles,
  setSoloDisponibles,
  onAbrirPerfil,
  onVotar,
  comentariosPorPost,
  onAddComentario,
  guardados,
  onToggleGuardar,
  onCompartir,
  onEliminar,
  onIrAMuro,
}: ProyectosPageProps) {
  const [orden, setOrden] = useState<ProjectSortOrder>('recientes');

  const proyectosOrdenados = useMemo(() => {
    const lista = [...posts];
    if (orden === 'prestigio') {
      lista.sort((a, b) => (b.prestigio || 0) - (a.prestigio || 0));
    } else if (orden === 'ia') {
      lista.sort((a, b) => (b.auditoria?.score || 0) - (a.auditoria?.score || 0));
    }
    return lista;
  }, [posts, orden]);

  return (
    <div className="space-y-5">
      <RetroWindow
        title="VITRINA DE PROYECTOS Y DEMOS"
        headerBg="#313E5E"
        rightSlot={
          <button
            type="button"
            onClick={onIrAMuro}
            className="retro-btn-sm bg-[#E6A13C] text-[#2B2638] px-2.5 py-1 font-pixel text-[9px] inline-flex items-center gap-1 cursor-pointer"
          >
            <PlusSquare className="w-3 h-3" />
            SUBIR PROYECTO
          </button>
        }
      >
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <h1 className="dp-anim-clip font-pixel text-lg sm:text-2xl text-[var(--text-main)] flex items-center gap-2">
              <FolderGit2 className="w-6 h-6 text-[#2E8B75]" />
              <span>PORTAFOLIO INTERACTIVO DE LA COMUNIDAD</span>
            </h1>
            <p className="text-xs sm:text-sm text-[var(--text-muted)] max-w-2xl">
              Explora herramientas, arquitecturas y demos descargables creadas por desarrolladores.
              Evalúa su calidad técnica, deja comentarios y guarda tus favoritos.
            </p>
          </div>
          <div className="retro-inset px-4 py-2 text-center shrink-0">
            <span className="font-pixel text-[9px] text-[var(--text-muted)] block">
              CATÁLOGO VISIBLE
            </span>
            <span className="font-pixel text-lg text-[#2E8B75]">{proyectosOrdenados.length}</span>
          </div>
        </div>
      </RetroWindow>

      <div className="retro-window p-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="font-pixel text-[9px] text-[var(--text-muted)] inline-flex items-center gap-1 mr-1">
            <SlidersHorizontal className="w-3.5 h-3.5" />
            ESPECIALIDAD:
          </span>
          {categoriasDisponibles.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setFiltroCategoria(cat)}
              className={`retro-btn-sm px-2.5 py-1 font-pixel text-[9px] cursor-pointer ${
                filtroCategoria === cat
                  ? 'bg-[#2E8B75] text-[#FBF8F1]'
                  : 'bg-[var(--bg-inset)] text-[var(--text-main)]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <label className="retro-inset px-2.5 py-1.5 flex items-center gap-2 text-xs font-medium cursor-pointer select-none">
            <input
              type="checkbox"
              checked={soloDisponibles}
              onChange={(e) => setSoloDisponibles(e.target.checked)}
              className="accent-[#2E8B75] w-4 h-4"
            />
            <span>Solo autores contratables</span>
          </label>

          <div className="flex items-center gap-1.5 retro-inset px-2.5 py-1">
            <ArrowUpDown className="w-3.5 h-3.5 text-[#5C4B8A] shrink-0" />
            <select
              value={orden}
              onChange={(e) => setOrden(e.target.value as ProjectSortOrder)}
              aria-label="Ordenar proyectos"
              className="bg-[var(--bg-inset)] text-[var(--text-main)] text-xs font-semibold focus:outline-none cursor-pointer pr-1"
            >
              <option value="recientes">Más recientes</option>
              <option value="prestigio">Mayor prestigio (XP)</option>
              <option value="ia">Mejor puntuación IA</option>
            </select>
          </div>
        </div>
      </div>

      {proyectosOrdenados.length === 0 ? (
        <RetroWindow title="SIN COINCIDENCIAS" headerBg="#D95B43">
          <div className="py-10 text-center space-y-2">
            <p className="font-pixel text-xs">NO SE ENCONTRARON PROYECTOS EN ESTA CATEGORÍA</p>
            <p className="text-xs text-[var(--text-muted)]">
              Prueba seleccionando otra especialidad o publica un nuevo proyecto desde el Muro.
            </p>
          </div>
        </RetroWindow>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
          {proyectosOrdenados.map((post, idx) => {
            const devInfo = rankingDevs.find((d) => d.autor === post.autor) || {
              xp: post.prestigio || 0,
            };
            return (
              <SocialPostCard
                key={post.id}
                post={post}
                devXp={devInfo.xp}
                index={idx}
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
      )}
    </div>
  );
}
