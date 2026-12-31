import React, { useState } from 'react';
import type { FormEvent } from 'react';
import {
  ArrowLeft,
  UserPlus,
  Briefcase,
  Award,
  CheckCircle2,
  Send,
  FolderGit2,
} from 'lucide-react';
import type { CommentsByPost, CommunityPost, DevRankingEntry } from '../types/domain';
import RetroWindow from '../components/RetroWindow';
import PixelAvatar from '../components/PixelAvatar';
import SocialPostCard from '../components/SocialPostCard';
import { calcularNivel } from '../utils/levels';

export interface PerfilPageProps {
  dev: DevRankingEntry | null;
  miUsuarioNombre: string;
  seguido: boolean;
  onToggleSeguir: (autor: string) => void;
  onVolverMuro: () => void;
  onAbrirPerfil: (autor: string) => void;
  onVotar: (id: string, delta: number, criterio: string) => void;
  comentariosPorPost: CommentsByPost;
  onAddComentario: (postId: string, autor: string, texto: string) => void;
  guardados: string[];
  onToggleGuardar: (postId: string) => void;
  onCompartir: (post: CommunityPost) => void;
  onEliminar: (post: CommunityPost) => void;
  onEnviarMensajeLaboral: (destinatario: string, mensaje?: string) => void;
}

export default function PerfilPage({
  dev,
  miUsuarioNombre,
  seguido,
  onToggleSeguir,
  onVolverMuro,
  onAbrirPerfil,
  onVotar,
  comentariosPorPost,
  onAddComentario,
  guardados,
  onToggleGuardar,
  onCompartir,
  onEliminar,
  onEnviarMensajeLaboral,
}: PerfilPageProps) {
  const [tab, setTab] = useState<'publicaciones' | 'insignias'>('publicaciones');
  const [mostrarFormularioOferta, setMostrarFormularioOferta] = useState(false);
  const [mensajeOferta, setMensajeOferta] = useState('');
  const [ofertaEnviada, setOfertaEnviada] = useState('');

  if (!dev) {
    return (
      <RetroWindow title="PERFIL NO ENCONTRADO" headerBg="#D95B43">
        <div className="py-10 text-center space-y-3">
          <p className="font-pixel text-xs">ESTE JUGADOR AÚN NO TIENE PUBLICACIONES</p>
          <button
            type="button"
            onClick={onVolverMuro}
            className="retro-btn-sm bg-[#E6A13C] text-[#2B2638] px-4 py-2 font-pixel text-[10px] cursor-pointer"
          >
            ← VOLVER AL MURO
          </button>
        </div>
      </RetroWindow>
    );
  }

  const lvl = calcularNivel(dev.xp);
  const insignias = dev.insignias || [];

  const handleSubmitOferta = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!mensajeOferta.trim()) return;
    onEnviarMensajeLaboral(dev.autor, mensajeOferta.trim());
    setOfertaEnviada(`Propuesta enviada a ${dev.autor}: "${mensajeOferta.trim()}"`);
    setMensajeOferta('');
    setMostrarFormularioOferta(false);
  };

  return (
    <div className="space-y-5">
      <div>
        <button
          type="button"
          onClick={onVolverMuro}
          className="retro-btn-sm bg-[var(--bg-card)] px-3 py-1.5 font-pixel text-[10px] inline-flex items-center gap-1.5 cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          VOLVER AL MURO
        </button>
      </div>

      <RetroWindow
        title={`PERFIL DE DESARROLLADOR // ${dev.autor}`}
        headerBg="#5C4B8A"
        rightSlot={
          <span
            className={`font-pixel text-[9px] px-2 py-0.5 border border-[#2B2638] ${
              dev.disponible
                ? 'bg-[#2E8B75] text-[#FBF8F1]'
                : 'bg-[#EDE5D5] text-[#2B2638]'
            }`}
          >
            {dev.disponible ? 'DISPONIBLE PARA EMPLEO' : 'EN PROYECTO ACTUAL'}
          </span>
        }
      >
        <div className="space-y-5">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
            <div className="flex items-center gap-4">
              <PixelAvatar name={dev.autor} size={84} />
              <div className="space-y-1.5">
                <h1 className="dp-anim-clip font-pixel text-lg sm:text-2xl text-[var(--text-main)]">
                  {dev.autor}
                </h1>
                <p className="text-xs sm:text-sm text-[var(--text-muted)]">
                  Especialidad principal: <strong>{dev.rol}</strong>
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    style={{ backgroundColor: lvl.badgeBg, color: lvl.badgeText }}
                    className="font-pixel text-[10px] px-2 py-0.5 border border-[var(--border-ink)]"
                  >
                    Nv.{lvl.nivel} {lvl.titulo}
                  </span>
                  <span className="font-pixel text-[10px] px-2 py-0.5 bg-[#E6A13C] text-[#2B2638] border border-[var(--border-ink)]">
                    {dev.xp} XP TOTAL
                  </span>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={() => onToggleSeguir(dev.autor)}
                className={`retro-btn px-4 py-2 font-pixel text-[10px] inline-flex items-center gap-1.5 cursor-pointer ${
                  seguido
                    ? 'bg-[#5C4B8A] text-[#FBF8F1]'
                    : 'bg-[var(--bg-inset)] text-[var(--text-main)]'
                }`}
              >
                <UserPlus className="w-4 h-4" />
                {seguido ? 'SIGUIENDO ✓' : 'SEGUIR PERFIL'}
              </button>

              <button
                type="button"
                onClick={() => setMostrarFormularioOferta((prev) => !prev)}
                className="retro-btn bg-[#2E8B75] text-[#FBF8F1] px-4 py-2 font-pixel text-[10px] inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Briefcase className="w-4 h-4" />
                ENVIAR PROPUESTA LABORAL
              </button>
            </div>
          </div>

          <div className="retro-inset p-3 space-y-1.5">
            <div className="flex justify-between font-pixel text-[10px]">
              <span>PROGRESO AL SIGUIENTE RANGO</span>
              <span className="text-[#2E8B75]">{lvl.progreso}%</span>
            </div>
            <div className="w-full h-3.5 bg-[var(--bg-card)] border-2 border-[var(--border-ink)]">
              <div
                style={{ width: `${lvl.progreso}%`, backgroundColor: '#E6A13C' }}
                className="h-full transition-all duration-300"
              />
            </div>
          </div>

          {mostrarFormularioOferta && (
            <form onSubmit={handleSubmitOferta} className="retro-inset p-3.5 space-y-2.5">
              <label className="font-pixel text-[10px] block">
                MENSAJE DE CONTACTO O PROPUESTA PARA {dev.autor.toUpperCase()}
              </label>
              <textarea
                required
                rows={2}
                value={mensajeOferta}
                onChange={(e) => setMensajeOferta(e.target.value)}
                placeholder="Describe el proyecto, rol, modalidad o enlace de contacto..."
                className="w-full bg-[var(--bg-card)] border-2 border-[var(--border-ink)] p-2.5 text-xs sm:text-sm focus:outline-none"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setMostrarFormularioOferta(false)}
                  className="retro-btn-sm bg-[var(--bg-card)] px-3 py-1.5 font-pixel text-[9px] cursor-pointer"
                >
                  CANCELAR
                </button>
                <button
                  type="submit"
                  className="retro-btn-sm bg-[#2E8B75] text-[#FBF8F1] px-3 py-1.5 font-pixel text-[9px] inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  ENVIAR MENSAJE
                </button>
              </div>
            </form>
          )}

          {ofertaEnviada && (
            <div className="retro-inset p-3 bg-[#2E8B75]/15 flex items-center gap-2 text-xs font-medium">
              <CheckCircle2 className="w-4 h-4 text-[#2E8B75] shrink-0" />
              <span>{ofertaEnviada}</span>
            </div>
          )}

          <div className="flex flex-wrap gap-2 pt-2 border-t-2 border-[var(--border-ink)]">
            <button
              type="button"
              onClick={() => setTab('publicaciones')}
              className={`retro-btn-sm px-3 py-1.5 font-pixel text-[10px] inline-flex items-center gap-1.5 cursor-pointer ${
                tab === 'publicaciones'
                  ? 'bg-[#E6A13C] text-[#2B2638]'
                  : 'bg-[var(--bg-inset)] text-[var(--text-main)]'
              }`}
            >
              <FolderGit2 className="w-3.5 h-3.5" />
              PUBLICACIONES ({dev.proyectos.length})
            </button>
            <button
              type="button"
              onClick={() => setTab('insignias')}
              className={`retro-btn-sm px-3 py-1.5 font-pixel text-[10px] inline-flex items-center gap-1.5 cursor-pointer ${
                tab === 'insignias'
                  ? 'bg-[#E6A13C] text-[#2B2638]'
                  : 'bg-[var(--bg-inset)] text-[var(--text-main)]'
              }`}
            >
              <Award className="w-3.5 h-3.5" />
              INSIGNIAS ({insignias.length})
            </button>
          </div>
        </div>
      </RetroWindow>

      {tab === 'publicaciones' ? (
        dev.proyectos.length === 0 ? (
          <RetroWindow title="SIN PUBLICACIONES AÚN" headerBg="#313E5E">
            <p className="text-xs text-[var(--text-muted)] py-6 text-center">
              Este desarrollador todavía no ha publicado proyectos en el muro.
            </p>
          </RetroWindow>
        ) : (
          <div className="space-y-5">
            {dev.proyectos.map((post, idx) => (
              <SocialPostCard
                key={post.id}
                post={post}
                devXp={dev.xp}
                index={idx}
                miUsuarioNombre={miUsuarioNombre}
                onAbrirPerfil={onAbrirPerfil}
                onVotar={onVotar}
                comentarios={comentariosPorPost[post.id] || []}
                onAddComentario={onAddComentario}
                guardado={guardados.includes(post.id)}
                onToggleGuardar={onToggleGuardar}
                onCompartir={onCompartir}
                onEliminar={onEliminar}
              />
            ))}
          </div>
        )
      ) : (
        <RetroWindow title="VITRINA DE INSIGNIAS OBTENIDAS" headerBg="#313E5E">
          {insignias.length === 0 ? (
            <p className="text-xs text-[var(--text-muted)] py-6 text-center">
              Las insignias se desbloquean al superar las revisiones técnicas de cada proyecto.
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
              {insignias.map((insignia, i) => (
                <div key={i} className="retro-inset p-3 flex items-center gap-2.5">
                  <span className="p-2 bg-[#E6A13C] text-[#2B2638] border border-[var(--border-ink)]">
                    <Award className="w-4 h-4" />
                  </span>
                  <div>
                    <p className="font-pixel text-[10px]">{insignia}</p>
                    <p className="text-[11px] text-[var(--text-muted)]">
                      Mérito técnico verificado
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </RetroWindow>
      )}
    </div>
  );
}
