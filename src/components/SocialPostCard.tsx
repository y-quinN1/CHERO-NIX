import React, { useState } from 'react';
import type { FormEvent } from 'react';
import {
  ExternalLink,
  Sparkles,
  Award,
  Zap,
  Shield,
  ThumbsUp,
  AlertTriangle,
  MessageSquare,
  Send,
  Bookmark,
  Share2,
  Trash2,
  Terminal,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { CommunityPost, PostComment } from '../types/domain';
import RetroWindow from './RetroWindow';
import PixelAvatar from './PixelAvatar';
import { calcularNivel } from '../utils/levels';
import { sanitizeSafeUrl } from '../utils/url';
import { isMeaningfulProjectUrl } from '../utils/technicalAudit';

const REACTIONS: Array<{
  label: string;
  delta: number;
  criterio: string;
  icon: LucideIcon;
  bg: string;
  text: string;
}> = [
  {
    label: '+15 Innovación',
    delta: 15,
    criterio: 'Innovación',
    icon: Zap,
    bg: '#2E8B75',
    text: '#FBF8F1',
  },
  {
    label: '+15 Arquitectura',
    delta: 15,
    criterio: 'Arquitectura y Seguridad',
    icon: Shield,
    bg: '#313E5E',
    text: '#FBF8F1',
  },
  {
    label: '+1 Experiencia',
    delta: 1,
    criterio: 'Experiencia de Usuario',
    icon: ThumbsUp,
    bg: '#E6A13C',
    text: '#2B2638',
  },
  {
    label: '-15 Fallo',
    delta: -15,
    criterio: 'Fallo o Riesgo',
    icon: AlertTriangle,
    bg: '#D95B43',
    text: '#FBF8F1',
  },
];

export interface SocialPostCardProps {
  post: CommunityPost;
  devXp: number;
  index?: number;
  miUsuarioNombre?: string;
  onAbrirPerfil: (autor: string) => void;
  onVotar: (id: string, delta: number, criterio: string) => void;
  comentarios?: PostComment[];
  onAddComentario: (postId: string, autor: string, texto: string) => void;
  guardado?: boolean;
  onToggleGuardar: (postId: string) => void;
  onCompartir: (post: CommunityPost) => void;
  onEliminar?: (post: CommunityPost) => void;
  compact?: boolean;
}

const SocialPostCard = React.memo(function SocialPostCard({
  post,
  devXp,
  index = 0,
  miUsuarioNombre = 'Invitado_Dev',
  onAbrirPerfil,
  onVotar,
  comentarios = [],
  onAddComentario,
  guardado = false,
  onToggleGuardar,
  onCompartir,
  onEliminar,
  compact = false,
}: SocialPostCardProps) {
  const [mostrarComentarios, setMostrarComentarios] = useState(!compact);
  const [mostrarSnippet, setMostrarSnippet] = useState(false);
  const [confirmarBorrado, setConfirmarBorrado] = useState(false);
  const [textoComentario, setTextoComentario] = useState('');

  const lvl = calcularNivel(devXp);
  const scoreIa = Number(post.auditoria?.score ?? 75);
  const esListaBlanca = (post.prestigio || 0) >= 60 && scoreIa >= 60;
  const badgeEstado = esListaBlanca
    ? 'LISTA BLANCA'
    : post.auditoria?.estado || 'CUARENTENA';
  const rawSafeUrl = sanitizeSafeUrl(post.url_descarga);
  const safeUrl = isMeaningfulProjectUrl(rawSafeUrl) && rawSafeUrl ? rawSafeUrl : '';
  const esMio =
    Boolean(post.creadoEnEsteNavegador) ||
    String(post.autor || '').trim().toLowerCase() ===
      String(miUsuarioNombre || '').trim().toLowerCase() ||
    (() => {
      try {
        const misIds = JSON.parse(localStorage.getItem('cheronix_my_post_ids') || '{}') as Record<
          string,
          boolean
        >;
        return Boolean(post.id && misIds[post.id]);
      } catch {
        return false;
      }
    })();
  const puedeEliminar =
    Boolean(onEliminar) &&
    (esMio || Boolean(post.esEjemplo) || String(post.id || '').startsWith('seed-'));
  const tags = (post.stack || 'Software, Código Abierto')
    .split(',')
    .map((t) => t.trim())
    .filter(Boolean);

  const handleSubmitComment = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!textoComentario.trim()) return;
    onAddComentario(post.id, miUsuarioNombre || 'Invitado_Dev', textoComentario.trim());
    setTextoComentario('');
  };

  return (
    <RetroWindow
      title={`PUBLICACIÓN #${String(index + 1).padStart(2, '0')} // ${post.rol || 'Proyecto'}`}
      headerBg={esListaBlanca ? '#313E5E' : '#D95B43'}
      lift
      className="dp-anim-up"
      style={{ animationDelay: `${Math.min(index * 65, 390)}ms` }}
      rightSlot={
        <span
          style={{
            backgroundColor: esListaBlanca ? '#2E8B75' : '#2B2638',
            color: '#FBF8F1',
          }}
          className="font-pixel text-[9px] px-2 py-0.5 border border-[#2B2638]"
        >
          {badgeEstado}
        </span>
      }
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => onAbrirPerfil(post.autor)}
              className="cursor-pointer transition-transform hover:-translate-y-0.5"
              title={`Ver perfil de ${post.autor}`}
            >
              <PixelAvatar name={post.autor} size={48} />
            </button>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => onAbrirPerfil(post.autor)}
                  className="font-pixel text-xs sm:text-sm hover:underline cursor-pointer text-[var(--text-main)]"
                >
                  {post.autor}
                </button>
                <span
                  style={{ backgroundColor: lvl.badgeBg, color: lvl.badgeText }}
                  className="font-pixel text-[9px] px-1.5 py-0.5 border border-[var(--border-ink)]"
                >
                  Nv.{lvl.nivel} {lvl.titulo}
                </span>
                {post.disponible && (
                  <span className="font-pixel text-[9px] px-1.5 py-0.5 bg-[#2E8B75] text-[#FBF8F1] border border-[var(--border-ink)]">
                    CONTRATABLE
                  </span>
                )}
                {post.esEjemplo && (
                  <span className="font-pixel text-[8px] px-1.5 py-0.5 bg-[var(--bg-inset)] text-[var(--text-muted)] border border-[var(--border-ink)]">
                    DEMO COMUNIDAD
                  </span>
                )}
              </div>
              <p className="text-xs text-[var(--text-muted)] mt-0.5">
                Categoría: <strong>{post.rol || 'Desarrollo'}</strong>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onToggleGuardar(post.id)}
              title={guardado ? 'Quitar de guardados' : 'Guardar publicación'}
              className={`retro-btn-sm p-2 cursor-pointer ${
                guardado
                  ? 'bg-[#E6A13C] text-[#2B2638]'
                  : 'bg-[var(--bg-inset)] text-[var(--text-main)]'
              }`}
            >
              <Bookmark className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onCompartir(post)}
              title="Compartir publicación"
              className="retro-btn-sm bg-[var(--bg-inset)] text-[var(--text-main)] p-2 cursor-pointer"
            >
              <Share2 className="w-3.5 h-3.5" />
            </button>
            {puedeEliminar &&
              onEliminar &&
              (confirmarBorrado ? (
                <div className="inline-flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => onEliminar(post)}
                    className="retro-btn-sm bg-[#D95B43] text-[#FBF8F1] px-2 py-1.5 font-pixel text-[8px] cursor-pointer"
                    title="Confirmar eliminación"
                  >
                    ¿BORRAR?
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmarBorrado(false)}
                    className="retro-btn-sm bg-[var(--bg-inset)] text-[var(--text-muted)] px-1.5 py-1.5 font-pixel text-[8px] cursor-pointer"
                    title="Cancelar"
                  >
                    NO
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmarBorrado(true)}
                  title={esMio ? 'Eliminar mi publicación' : 'Ocultar publicación de ejemplo'}
                  className="retro-btn-sm bg-[var(--bg-inset)] hover:bg-[#D95B43] hover:text-[#FBF8F1] text-[var(--text-main)] p-2 cursor-pointer transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              ))}
            <div className="retro-inset px-3 py-1 text-right">
              <span className="font-pixel text-[8px] text-[var(--text-muted)] block">
                PRESTIGIO
              </span>
              <span className="font-pixel text-xs sm:text-sm text-[#E6A13C]">
                {post.prestigio || 0} XP
              </span>
            </div>
          </div>
        </div>

        <div className="space-y-2.5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <h2 className="font-pixel text-sm sm:text-base leading-snug text-[var(--text-main)]">
              {post.titulo}
            </h2>
            {safeUrl ? (
              <a
                href={safeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="retro-btn-sm bg-[#E6A13C] text-[#2B2638] px-3 py-1.5 font-pixel text-[10px] inline-flex items-center gap-1.5 shrink-0"
              >
                <span>ABRIR REPO / DEMO</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            ) : post.snippet ? (
              <button
                type="button"
                onClick={() => setMostrarSnippet((prev) => !prev)}
                className="retro-btn-sm bg-[#313E5E] text-[#FBF8F1] px-3 py-1.5 font-pixel text-[9px] inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
              >
                <Terminal className="w-3.5 h-3.5 text-[#E6A13C]" />
                <span>{mostrarSnippet ? 'OCULTAR SNIPPET' : 'VER SNIPPET'}</span>
              </button>
            ) : null}
          </div>

          <p className="text-sm leading-relaxed whitespace-pre-line text-[var(--text-main)]">
            {post.descripcion || post.codigo}
          </p>

          {mostrarSnippet && post.snippet && (
            <div className="border-2 border-[var(--border-ink)] bg-[#1D1A29] text-[#FBF8F1] overflow-hidden">
              <div className="px-2.5 py-1 bg-[#313E5E] border-b border-[var(--border-ink)] font-pixel text-[8px] text-[#E6A13C]">
                VISTA RÁPIDA DE EJECUCIÓN
              </div>
              <pre className="p-2.5 overflow-x-auto font-mono-tech text-[11px] leading-snug m-0">
                <code>{post.snippet}</code>
              </pre>
            </div>
          )}

          <div className="flex flex-wrap gap-1.5 pt-1">
            {tags.map((tag, i) => (
              <span
                key={i}
                className="font-mono-tech text-[11px] px-2 py-0.5 bg-[var(--bg-inset)] border border-[var(--border-ink)] text-[var(--text-main)]"
              >
                #{tag}
              </span>
            ))}
          </div>
        </div>

        {(() => {
          const audit = post.auditoria || {
            score: esListaBlanca ? 82 : 58,
            insignia: esListaBlanca ? 'Constructor Verificado' : 'En Revisión',
            estado: badgeEstado,
            diagnostico:
              'Evaluación automática basada en claridad arquitectónica, tecnologías declaradas y enlace verificable.',
          };
          const scoreNum = Math.max(0, Math.min(100, Number(audit.score) || 0));
          const scoreColor =
            scoreNum >= 80 ? '#2E8B75' : scoreNum >= 60 ? '#E6A13C' : '#D95B43';

          return (
            <div className="retro-inset p-3.5 space-y-2.5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1.5 min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-pixel text-[10px] px-2 py-0.5 bg-[#5C4B8A] text-[#FBF8F1] border border-[var(--border-ink)] inline-flex items-center gap-1">
                      <Sparkles className="w-3 h-3 text-[#E6A13C]" />
                      REVISIÓN TÉCNICA IA
                    </span>
                    <span className="font-pixel text-[9px] px-2 py-0.5 bg-[#E6A13C] text-[#2B2638] border border-[var(--border-ink)] inline-flex items-center gap-1">
                      <Award className="w-3 h-3" />
                      {audit.insignia || 'Constructor Verificado'}
                    </span>
                  </div>
                  <p className="text-xs text-[var(--text-main)] leading-relaxed">
                    <strong className="font-semibold">Diagnóstico:</strong>{' '}
                    {audit.diagnostico ||
                      'Análisis técnico completado sobre descripción, stack y repositorio.'}
                  </p>
                </div>

                <div className="shrink-0 bg-[var(--bg-card)] border-2 border-[var(--border-ink)] px-3.5 py-2 text-center shadow-[2px_2px_0px_var(--shadow-ink)] min-w-[96px]">
                  <span className="font-pixel text-[9px] text-[var(--text-muted)] block">
                    PUNTAJE IA
                  </span>
                  <span style={{ color: scoreColor }} className="font-pixel text-base">
                    {scoreNum}/100
                  </span>
                </div>
              </div>

              <div className="w-full h-2 bg-[var(--bg-card)] border border-[var(--border-ink)] overflow-hidden">
                <div
                  style={{ width: `${scoreNum}%`, backgroundColor: scoreColor }}
                  className="h-full transition-all duration-300"
                />
              </div>
            </div>
          );
        })()}

        <div className="pt-3 border-t-2 border-[var(--border-ink)] flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-1.5">
            {REACTIONS.map(({ label, delta, criterio, icon: Icon, bg, text }) => (
              <button
                key={label}
                type="button"
                onClick={() => onVotar(post.id, delta, criterio)}
                style={{ backgroundColor: bg, color: text }}
                className="retro-btn-sm px-2.5 py-1.5 font-pixel text-[9px] inline-flex items-center gap-1 cursor-pointer"
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{label}</span>
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setMostrarComentarios((prev) => !prev)}
            className="retro-btn-sm bg-[var(--bg-inset)] text-[var(--text-main)] px-2.5 py-1.5 font-pixel text-[9px] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <MessageSquare className="w-3.5 h-3.5" />
            <span>COMENTAR ({comentarios.length})</span>
          </button>
        </div>

        {mostrarComentarios && (
          <div className="retro-inset p-3 space-y-2.5">
            {comentarios.length > 0 ? (
              <div className="space-y-2 max-h-44 overflow-y-auto pr-1">
                {comentarios.map((c) => (
                  <div
                    key={c.id}
                    className="bg-[var(--bg-card)] border border-[var(--border-ink)] p-2.5 flex items-start gap-2.5"
                  >
                    <PixelAvatar name={c.autor} size={28} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => onAbrirPerfil(c.autor)}
                          className="font-pixel text-[10px] text-[var(--text-main)] hover:underline cursor-pointer"
                        >
                          {c.autor}
                        </button>
                        <span className="font-mono-tech text-[10px] text-[var(--text-muted)]">
                          {c.fecha}
                        </span>
                      </div>
                      <p className="text-xs text-[var(--text-main)] mt-0.5 break-words">
                        {c.texto}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-[var(--text-muted)]">
                Aún no hay comentarios. ¡Sé el primero en opinar sobre este trabajo!
              </p>
            )}

            <form onSubmit={handleSubmitComment} className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                required
                value={textoComentario}
                onChange={(e) => setTextoComentario(e.target.value)}
                placeholder={`Comentar como ${miUsuarioNombre}...`}
                className="flex-1 bg-[var(--bg-card)] border-2 border-[var(--border-ink)] px-2.5 py-1.5 text-xs text-[var(--text-main)] placeholder:text-[var(--text-muted)] focus:outline-none"
              />
              <button
                type="submit"
                className="retro-btn-sm bg-[#313E5E] text-[#FBF8F1] px-3 py-1.5 font-pixel text-[9px] inline-flex items-center justify-center gap-1 cursor-pointer shrink-0"
              >
                <Send className="w-3 h-3" />
                PUBLICAR
              </button>
            </form>
          </div>
        )}
      </div>
    </RetroWindow>
  );
});

export default SocialPostCard;
