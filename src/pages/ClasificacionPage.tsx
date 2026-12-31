import React from 'react';
import { Trophy, Award, ArrowRight } from 'lucide-react';
import type { DevRankingEntry } from '../types/domain';
import RetroWindow from '../components/RetroWindow';
import PixelAvatar from '../components/PixelAvatar';
import { calcularNivel, RANGOS_GUIA } from '../utils/levels';

const PODIUM_STYLES = [
  { pos: '1.º', header: '#E6A13C', text: '#2B2638', label: 'CAMPEÓN ACTUAL' },
  { pos: '2.º', header: '#313E5E', text: '#FBF8F1', label: 'SUBCAMPEÓN' },
  { pos: '3.º', header: '#D95B43', text: '#FBF8F1', label: 'TERCER LUGAR' },
];

export interface ClasificacionPageProps {
  rankingDevs: DevRankingEntry[];
  onAbrirPerfil: (autor: string) => void;
}

export default function ClasificacionPage({ rankingDevs, onAbrirPerfil }: ClasificacionPageProps) {
  const top3 = rankingDevs.slice(0, 3);

  return (
    <div className="space-y-5">
      <RetroWindow title="SALÓN DE LA FAMA // CLASIFICACIÓN GLOBAL" headerBg="#313E5E">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <h1 className="dp-anim-clip font-pixel text-lg sm:text-2xl flex items-center gap-2">
              <Trophy className="w-6 h-6 text-[#E6A13C]" />
              <span>TABLA DE PRESTIGIO Y RANGOS</span>
            </h1>
            <p className="text-xs sm:text-sm text-[var(--text-muted)] mt-1">
              Cada proyecto aprobado, evaluación técnica y voto positivo de la comunidad suma puntos
              de experiencia (XP) verificables.
            </p>
          </div>
          <div className="retro-inset px-4 py-2 text-center shrink-0">
            <span className="font-pixel text-[9px] text-[var(--text-muted)] block">
              JUGADORES CLASIFICADOS
            </span>
            <span className="font-pixel text-lg text-[#E6A13C]">{rankingDevs.length}</span>
          </div>
        </div>
      </RetroWindow>

      {top3.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {top3.map((dev, idx) => {
            const st = PODIUM_STYLES[idx];
            const lvl = calcularNivel(dev.xp);
            return (
              <RetroWindow
                key={dev.autor}
                title={`${st.pos} // ${st.label}`}
                headerBg={st.header}
                headerText={st.text}
                lift
                className="dp-anim-up"
                style={{ animationDelay: `${idx * 80}ms` }}
              >
                <div className="flex flex-col items-center text-center space-y-3 py-1">
                  <PixelAvatar name={dev.autor} size={68} />
                  <div>
                    <button
                      type="button"
                      onClick={() => onAbrirPerfil(dev.autor)}
                      className="font-pixel text-sm hover:underline cursor-pointer"
                    >
                      {dev.autor}
                    </button>
                    <p className="text-xs text-[var(--text-muted)]">{dev.rol}</p>
                  </div>
                  <span
                    style={{ backgroundColor: lvl.badgeBg, color: lvl.badgeText }}
                    className="font-pixel text-[9px] px-2 py-0.5 border border-[var(--border-ink)]"
                  >
                    Nv.{lvl.nivel} {lvl.titulo}
                  </span>
                  <div className="w-full retro-inset p-2.5 flex items-center justify-between text-xs">
                    <span>{dev.proyectos.length} proyecto(s)</span>
                    <span className="font-pixel text-sm text-[#2E8B75]">{dev.xp} XP</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onAbrirPerfil(dev.autor)}
                    className="retro-btn-sm w-full py-1.5 bg-[var(--bg-inset)] font-pixel text-[9px] inline-flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <span>ABRIR PERFIL</span>
                    <ArrowRight className="w-3 h-3" />
                  </button>
                </div>
              </RetroWindow>
            );
          })}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-8">
          <RetroWindow title="CLASIFICACIÓN COMPLETA" headerBg="#2E8B75">
            {rankingDevs.length === 0 ? (
              <p className="text-xs text-[var(--text-muted)] py-6 text-center">
                Aún no hay desarrolladores registrados en la tabla.
              </p>
            ) : (
              <div className="space-y-2.5">
                {rankingDevs.map((dev, idx) => {
                  const lvl = calcularNivel(dev.xp);
                  return (
                    <button
                      key={dev.autor}
                      type="button"
                      onClick={() => onAbrirPerfil(dev.autor)}
                      className="retro-btn-sm w-full bg-[var(--bg-inset)] p-3 flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 text-left cursor-pointer"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="font-pixel text-xs px-2 py-1 bg-[#313E5E] text-[#FBF8F1] border border-[var(--border-ink)] shrink-0">
                          #{String(idx + 1).padStart(2, '0')}
                        </span>
                        <PixelAvatar name={dev.autor} size={36} />
                        <div className="min-w-0">
                          <p className="font-pixel text-xs truncate">{dev.autor}</p>
                          <p className="text-[11px] text-[var(--text-muted)] truncate">
                            {dev.rol} • {dev.proyectos.length} publicación(es)
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 w-full sm:w-auto justify-between sm:justify-end">
                        <span
                          style={{ backgroundColor: lvl.badgeBg, color: lvl.badgeText }}
                          className="font-pixel text-[9px] px-2 py-0.5 border border-[var(--border-ink)]"
                        >
                          Nv.{lvl.nivel} {lvl.titulo}
                        </span>
                        <span className="font-pixel text-xs text-[#E6A13C] shrink-0">
                          {dev.xp} XP
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </RetroWindow>
        </div>

        <div className="lg:col-span-4">
          <RetroWindow title="SISTEMA DE RANGOS" headerBg="#5C4B8A">
            <div className="space-y-2.5">
              {RANGOS_GUIA.map((r) => (
                <div key={r.nivel} className="retro-inset p-3 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      style={{ backgroundColor: r.color, color: r.text }}
                      className="font-pixel text-[9px] px-2 py-0.5 border border-[var(--border-ink)] inline-flex items-center gap-1"
                    >
                      <Award className="w-3 h-3" />
                      Nv.{r.nivel} {r.titulo}
                    </span>
                    <span className="font-pixel text-[9px] text-[var(--text-muted)]">
                      {r.minXp}+ XP
                    </span>
                  </div>
                  <p className="text-xs text-[var(--text-muted)] leading-snug">{r.desc}</p>
                </div>
              ))}
            </div>
          </RetroWindow>
        </div>
      </div>
    </div>
  );
}
