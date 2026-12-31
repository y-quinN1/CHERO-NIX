import React, { useState } from 'react';
import type { FormEvent } from 'react';
import {
  Users,
  MessageCircle,
  ThumbsUp,
  Send,
  UserPlus,
  Briefcase,
  Plus,
  BarChart3,
  Check,
} from 'lucide-react';
import type { CommunityDebate, CommunityPoll, DevRankingEntry } from '../types/domain';
import RetroWindow from '../components/RetroWindow';
import PixelAvatar from '../components/PixelAvatar';
import { calcularNivel } from '../utils/levels';

const INPUT_RETRO =
  'w-full bg-[var(--bg-inset)] border-2 border-[var(--border-ink)] px-3 py-2 text-xs sm:text-sm text-[var(--text-main)] placeholder:text-[var(--text-muted)] focus:outline-none focus:bg-[var(--bg-card)]';

export interface ComunidadPageProps {
  miUsuarioNombre: string;
  rankingDevs: DevRankingEntry[];
  seguidos: Record<string, boolean>;
  onToggleSeguir: (autor: string) => void;
  onAbrirPerfil: (autor: string) => void;
  debates: CommunityDebate[];
  misLikesDebates?: Record<string, boolean>;
  onCrearDebate: (payload: {
    autor: string;
    titulo: string;
    categoria: string;
    detalle: string;
  }) => void;
  onVotarDebate: (debateId: string) => void;
  onResponderDebate: (debateId: string, autor: string, texto: string) => void;
  poll: CommunityPoll;
  pollVotoUsuario: string | null;
  onVotarPoll: (optionId: string) => void;
}

export default function ComunidadPage({
  miUsuarioNombre,
  rankingDevs,
  seguidos,
  onToggleSeguir,
  onAbrirPerfil,
  debates,
  misLikesDebates = {},
  onCrearDebate,
  onVotarDebate,
  onResponderDebate,
  poll,
  pollVotoUsuario,
  onVotarPoll,
}: ComunidadPageProps) {
  const [pestana, setPestana] = useState<'debates' | 'directorio'>('debates');
  const [soloContratables, setSoloContratables] = useState(false);

  const [nuevoTitulo, setNuevoTitulo] = useState('');
  const [nuevaCategoria, setNuevaCategoria] = useState('Arquitectura');
  const [nuevoDetalle, setNuevoDetalle] = useState('');
  const [respuestasTexto, setRespuestasTexto] = useState<Record<string, string>>({});

  const totalVotosPoll = poll.opciones.reduce((acc, o) => acc + o.votos, 0);
  const devsFiltrados = soloContratables
    ? rankingDevs.filter((d) => d.disponible)
    : rankingDevs;

  const handlePublicarDebate = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!nuevoTitulo.trim() || !nuevoDetalle.trim()) return;
    onCrearDebate({
      autor: miUsuarioNombre,
      titulo: nuevoTitulo.trim(),
      categoria: nuevaCategoria,
      detalle: nuevoDetalle.trim(),
    });
    setNuevoTitulo('');
    setNuevoDetalle('');
  };

  const handleEnviarRespuesta = (debateId: string, e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const texto = (respuestasTexto[debateId] || '').trim();
    if (!texto) return;
    onResponderDebate(debateId, miUsuarioNombre, texto);
    setRespuestasTexto((prev) => ({ ...prev, [debateId]: '' }));
  };

  return (
    <div className="space-y-5">
      <RetroWindow
        title="COMUNIDAD // DEBATES Y TALENTO"
        headerBg="#5C4B8A"
        rightSlot={
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setPestana('debates')}
              className={`retro-btn-sm px-2.5 py-1 font-pixel text-[9px] cursor-pointer ${
                pestana === 'debates'
                  ? 'bg-[#E6A13C] text-[#2B2638]'
                  : 'bg-[#FBF8F1] text-[#2B2638]'
              }`}
            >
              DEBATES ({debates.length})
            </button>
            <button
              type="button"
              onClick={() => setPestana('directorio')}
              className={`retro-btn-sm px-2.5 py-1 font-pixel text-[9px] cursor-pointer ${
                pestana === 'directorio'
                  ? 'bg-[#2E8B75] text-[#FBF8F1]'
                  : 'bg-[#FBF8F1] text-[#2B2638]'
              }`}
            >
              PROGRAMADORES ({rankingDevs.length})
            </button>
          </div>
        }
      >
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <h1 className="dp-anim-clip font-pixel text-lg sm:text-2xl flex items-center gap-2">
              <Users className="w-6 h-6 text-[#5C4B8A]" />
              <span>FORO TÉCNICO Y RED DE DESARROLLADORES</span>
            </h1>
            <p className="text-xs sm:text-sm text-[var(--text-muted)] mt-1">
              Discute decisiones de arquitectura, participa en encuestas semanales y conecta
              directamente con otros programadores.
            </p>
          </div>
        </div>
      </RetroWindow>

      {pestana === 'debates' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-8 space-y-5">
            <RetroWindow title="ABRIR NUEVO DEBATE TÉCNICO" headerBg="#2E8B75">
              <form onSubmit={handlePublicarDebate} className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <div className="sm:col-span-2">
                    <input
                      required
                      value={nuevoTitulo}
                      onChange={(e) => setNuevoTitulo(e.target.value)}
                      placeholder="Pregunta o tema de debate técnico..."
                      className={INPUT_RETRO}
                    />
                  </div>
                  <select
                    value={nuevaCategoria}
                    onChange={(e) => setNuevaCategoria(e.target.value)}
                    className={INPUT_RETRO}
                  >
                    <option>Arquitectura</option>
                    <option>Desarrollo Web</option>
                    <option>Calidad y Seguridad</option>
                    <option>Carrera Tech</option>
                    <option>Inteligencia Artificial</option>
                  </select>
                </div>

                <textarea
                  required
                  rows={2}
                  value={nuevoDetalle}
                  onChange={(e) => setNuevoDetalle(e.target.value)}
                  placeholder="Explica el contexto, disyuntiva o experiencia para abrir la conversación..."
                  className={INPUT_RETRO}
                />

                <div className="flex justify-end">
                  <button
                    type="submit"
                    className="retro-btn bg-[#E6A13C] text-[#2B2638] px-4 py-2 font-pixel text-[10px] inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    PUBLICAR DEBATE
                  </button>
                </div>
              </form>
            </RetroWindow>

            <div className="space-y-4">
              {debates.map((deb, idx) => (
                <RetroWindow
                  key={deb.id}
                  title={`DEBATE // ${deb.categoria}`}
                  headerBg="#313E5E"
                  lift
                  className="dp-anim-up"
                  style={{ animationDelay: `${idx * 70}ms` }}
                  rightSlot={
                    <span className="font-mono-tech text-[10px] text-[#EDE5D5]">{deb.hora}</span>
                  }
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-2.5">
                        <button
                          type="button"
                          onClick={() => onAbrirPerfil(deb.autor)}
                          className="cursor-pointer"
                        >
                          <PixelAvatar name={deb.autor} size={40} />
                        </button>
                        <div>
                          <button
                            type="button"
                            onClick={() => onAbrirPerfil(deb.autor)}
                            className="font-pixel text-xs hover:underline cursor-pointer"
                          >
                            {deb.autor}
                          </button>
                          <h2 className="font-bold text-sm sm:text-base mt-0.5">{deb.titulo}</h2>
                        </div>
                      </div>

                      {(() => {
                        const yaDioLike = Boolean(misLikesDebates[deb.id]);
                        return (
                          <button
                            type="button"
                            onClick={() => onVotarDebate(deb.id)}
                            aria-pressed={yaDioLike}
                            title={yaDioLike ? 'Quitar mi like' : 'Dar like a este debate'}
                            className={`retro-btn-sm px-2.5 py-1.5 font-pixel text-[10px] inline-flex items-center gap-1.5 shrink-0 cursor-pointer ${
                              yaDioLike
                                ? 'bg-[#E6A13C] text-[#2B2638]'
                                : 'bg-[#2E8B75] text-[#FBF8F1]'
                            }`}
                          >
                            {yaDioLike ? (
                              <Check className="w-3.5 h-3.5" />
                            ) : (
                              <ThumbsUp className="w-3.5 h-3.5" />
                            )}
                            <span>{deb.votos}</span>
                          </button>
                        );
                      })()}
                    </div>

                    <p className="text-xs sm:text-sm text-[var(--text-main)] leading-relaxed">
                      {deb.detalle}
                    </p>

                    <div className="retro-inset p-3 space-y-2.5">
                      <div className="flex items-center gap-1.5 font-pixel text-[9px] text-[var(--text-muted)]">
                        <MessageCircle className="w-3.5 h-3.5" />
                        <span>RESPUESTAS ({deb.respuestas.length})</span>
                      </div>

                      {deb.respuestas.map((r) => (
                        <div
                          key={r.id}
                          className="bg-[var(--bg-card)] border border-[var(--border-ink)] p-2.5 flex items-start gap-2.5"
                        >
                          <PixelAvatar name={r.autor} size={26} />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-2">
                              <button
                                type="button"
                                onClick={() => onAbrirPerfil(r.autor)}
                                className="font-pixel text-[9px] hover:underline cursor-pointer"
                              >
                                {r.autor}
                              </button>
                              <span className="font-mono-tech text-[10px] text-[var(--text-muted)]">
                                {r.hora}
                              </span>
                            </div>
                            <p className="text-xs mt-0.5">{r.texto}</p>
                          </div>
                        </div>
                      ))}

                      <form
                        onSubmit={(e) => handleEnviarRespuesta(deb.id, e)}
                        className="flex gap-2"
                      >
                        <input
                          required
                          value={respuestasTexto[deb.id] || ''}
                          onChange={(e) =>
                            setRespuestasTexto((prev) => ({
                              ...prev,
                              [deb.id]: e.target.value,
                            }))
                          }
                          placeholder={`Aportar opinión como ${miUsuarioNombre}...`}
                          className="flex-1 bg-[var(--bg-card)] border-2 border-[var(--border-ink)] px-2.5 py-1.5 text-xs focus:outline-none"
                        />
                        <button
                          type="submit"
                          className="retro-btn-sm bg-[#5C4B8A] text-[#FBF8F1] px-3 py-1.5 font-pixel text-[9px] inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Send className="w-3 h-3" />
                          RESPONDER
                        </button>
                      </form>
                    </div>
                  </div>
                </RetroWindow>
              ))}
            </div>
          </div>

          <div className="lg:col-span-4 space-y-5">
            <RetroWindow
              title="ENCUESTA EN VIVO"
              headerBg="#E6A13C"
              headerText="#2B2638"
              rightSlot={
                <span className="font-pixel text-[9px] px-1.5 py-0.5 bg-[#2B2638] text-[#FBF8F1]">
                  {totalVotosPoll} VOTOS
                </span>
              }
            >
              <div className="space-y-3">
                <div className="flex items-start gap-2">
                  <BarChart3 className="w-4 h-4 text-[#5C4B8A] shrink-0 mt-0.5" />
                  <p className="text-xs sm:text-sm font-bold">{poll.pregunta}</p>
                </div>
                <div className="space-y-2">
                  {poll.opciones.map((opt) => {
                    const pct =
                      totalVotosPoll > 0 ? Math.round((opt.votos / totalVotosPoll) * 100) : 0;
                    const isSelected = pollVotoUsuario === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => onVotarPoll(opt.id)}
                        className="retro-btn-sm w-full relative overflow-hidden p-2.5 text-left cursor-pointer bg-[var(--bg-inset)]"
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
                          <span className="font-pixel text-[10px]">{pct}%</span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </RetroWindow>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="retro-window p-3 flex flex-wrap items-center justify-between gap-3">
            <span className="font-pixel text-[10px]">
              DIRECTORIO DE DESARROLLADORES ({devsFiltrados.length})
            </span>
            <label className="retro-inset px-3 py-1.5 flex items-center gap-2 text-xs font-medium cursor-pointer select-none">
              <input
                type="checkbox"
                checked={soloContratables}
                onChange={(e) => setSoloContratables(e.target.checked)}
                className="accent-[#2E8B75] w-4 h-4"
              />
              <span>Mostrar solo disponibles para empleo</span>
            </label>
          </div>

          {devsFiltrados.length === 0 ? (
            <RetroWindow title="DIRECTORIO VACÍO" headerBg="#313E5E">
              <p className="text-xs text-[var(--text-muted)] py-6 text-center">
                No hay desarrolladores que coincidan con este filtro todavía.
              </p>
            </RetroWindow>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {devsFiltrados.map((dev, idx) => {
                const lvl = calcularNivel(dev.xp);
                const siguiendo = Boolean(seguidos[dev.autor]);
                return (
                  <RetroWindow
                    key={dev.autor}
                    title={`JUGADOR // #${String(idx + 1).padStart(2, '0')}`}
                    headerBg="#313E5E"
                    lift
                    className="dp-anim-up"
                    style={{ animationDelay: `${Math.min(idx * 55, 330)}ms` }}
                    rightSlot={
                      dev.disponible ? (
                        <span className="font-pixel text-[8px] px-1.5 py-0.5 bg-[#2E8B75] text-[#FBF8F1] border border-[#2B2638]">
                          CONTRATABLE
                        </span>
                      ) : null
                    }
                  >
                    <div className="space-y-3">
                      <div className="flex items-center gap-3">
                        <PixelAvatar name={dev.autor} size={52} />
                        <div className="min-w-0">
                          <button
                            type="button"
                            onClick={() => onAbrirPerfil(dev.autor)}
                            className="font-pixel text-xs sm:text-sm truncate block hover:underline cursor-pointer"
                          >
                            {dev.autor}
                          </button>
                          <p className="text-xs text-[var(--text-muted)] truncate">{dev.rol}</p>
                          <span
                            style={{ backgroundColor: lvl.badgeBg, color: lvl.badgeText }}
                            className="inline-block mt-1 font-pixel text-[9px] px-1.5 py-0.5 border border-[var(--border-ink)]"
                          >
                            Nv.{lvl.nivel} {lvl.titulo}
                          </span>
                        </div>
                      </div>

                      <div className="retro-inset p-2 flex items-center justify-between text-xs">
                        <span>{dev.proyectos.length} proyecto(s)</span>
                        <span className="font-pixel text-[11px] text-[#E6A13C]">{dev.xp} XP</span>
                      </div>

                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => onToggleSeguir(dev.autor)}
                          className={`retro-btn-sm flex-1 py-1.5 font-pixel text-[9px] inline-flex items-center justify-center gap-1 cursor-pointer ${
                            siguiendo
                              ? 'bg-[#5C4B8A] text-[#FBF8F1]'
                              : 'bg-[var(--bg-inset)] text-[var(--text-main)]'
                          }`}
                        >
                          <UserPlus className="w-3.5 h-3.5" />
                          {siguiendo ? 'SIGUIENDO' : 'SEGUIR'}
                        </button>
                        <button
                          type="button"
                          onClick={() => onAbrirPerfil(dev.autor)}
                          className="retro-btn-sm flex-1 py-1.5 bg-[#E6A13C] text-[#2B2638] font-pixel text-[9px] inline-flex items-center justify-center gap-1 cursor-pointer"
                        >
                          <Briefcase className="w-3.5 h-3.5" />
                          VER PERFIL
                        </button>
                      </div>
                    </div>
                  </RetroWindow>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
