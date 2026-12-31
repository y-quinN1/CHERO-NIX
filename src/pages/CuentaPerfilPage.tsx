import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Award, FolderGit2 } from 'lucide-react';
import type { DashboardPayload } from '../types/domain';
import RetroWindow from '../components/RetroWindow';
import PixelAvatar from '../components/PixelAvatar';
import { api } from '../auth/api';
import { useAuth } from '../auth/useAuth';
import { calcularNivel } from '../utils/levels';
import { sanitizeSafeUrl } from '../utils/url';

export default function CuentaPerfilPage({ own = false }: { own?: boolean }) {
  const { username } = useParams<{ username?: string }>();
  const { user } = useAuth();
  const [data, setData] = useState<DashboardPayload | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    const target = own ? user?.username : username;
    if (!target) return;
    const path = own ? '/api/dashboard' : `/api/profiles/${encodeURIComponent(target)}`;
    api<DashboardPayload>(path)
      .then(setData)
      .catch((err: unknown) =>
        setError(err instanceof Error ? err.message : 'No se pudo cargar el perfil.'),
      );
  }, [own, username, user?.username]);

  if (error) {
    return (
      <RetroWindow title="PERFIL" headerBg="#D95B43">
        <p className="text-sm">{error}</p>
      </RetroWindow>
    );
  }
  if (!data) {
    return <p className="font-pixel text-xs">Cargando perfil…</p>;
  }

  const person = data.user;
  const lvl = calcularNivel(person.xp);

  return (
    <div className="space-y-5">
      {person.fictional ? (
        <div className="retro-inset p-3 text-xs">
          Portafolio gamificado de demostración. Proyectos, logros y experiencia son ficticios.
        </div>
      ) : null}

      <RetroWindow title={`PERFIL // ${person.username}`} headerBg="#5C4B8A">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <PixelAvatar name={person.displayName} size={84} />
            <div className="space-y-1">
              <h1 className="font-pixel text-xl">{person.displayName}</h1>
              <p className="text-xs text-[var(--text-muted)]">@{person.username}</p>
              <p className="text-sm max-w-xl">{person.bio}</p>
              <div className="flex flex-wrap gap-1.5 pt-1">
                {(person.specialties || []).map((item) => (
                  <span
                    key={item}
                    className="font-pixel text-[9px] px-2 py-0.5 bg-[#313E5E] text-[#FBF8F1] border border-[var(--border-ink)]"
                  >
                    {item}
                  </span>
                ))}
              </div>
            </div>
          </div>
          {own ? (
            <Link
              to="/perfil/editar"
              className="retro-btn bg-[#E6A13C] text-[#2B2638] px-4 py-2 font-pixel text-[10px]"
            >
              EDITAR
            </Link>
          ) : null}
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <span
            style={{ backgroundColor: lvl.badgeBg, color: lvl.badgeText }}
            className="font-pixel text-[10px] px-2 py-0.5 border border-[var(--border-ink)]"
          >
            Nv.{lvl.nivel} {lvl.titulo}
          </span>
          <span className="font-pixel text-[10px] px-2 py-0.5 bg-[#E6A13C] text-[#2B2638] border border-[var(--border-ink)]">
            {person.xp} XP
          </span>
          <span className="font-pixel text-[10px] px-2 py-0.5 border border-[var(--border-ink)]">
            {person.accountLabel}
          </span>
        </div>
        <div className="mt-3 retro-inset p-3">
          <div className="flex justify-between font-pixel text-[10px] mb-1">
            <span>
              Siguiente nivel {lvl.nivel + 1} · {lvl.xpFaltante} XP
            </span>
            <span>{lvl.progreso}%</span>
          </div>
          <div className="w-full h-3 bg-[var(--bg-card)] border-2 border-[var(--border-ink)]">
            <div style={{ width: `${lvl.progreso}%` }} className="h-full bg-[#E6A13C]" />
          </div>
        </div>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {(person.technologies || []).map((tech) => (
            <span key={tech} className="text-[11px] px-2 py-0.5 retro-inset">
              {tech}
            </span>
          ))}
        </div>
      </RetroWindow>

      <RetroWindow title="PROYECTOS PUBLICADOS" headerBg="#2E8B75">
        <div className="space-y-2">
          {data.projects.map((project) => {
            const safeDemoUrl = sanitizeSafeUrl(project.demoUrl);
            return (
              <article key={project.id} className="retro-inset p-3 text-sm space-y-1">
                <h2 className="font-pixel text-[11px] flex items-center gap-1.5">
                  <FolderGit2 className="w-4 h-4" />
                  {project.title}
                </h2>
                <p className="text-xs">{project.description}</p>
                <p className="text-[11px] text-[var(--text-muted)]">
                  {project.category} · {project.stack} · {project.status} ·{' '}
                  {new Date(project.date).toLocaleDateString('es-MX')}
                </p>
                {safeDemoUrl ? (
                  <a
                    href={safeDemoUrl}
                    className="text-[11px] underline"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Demo
                  </a>
                ) : null}
              </article>
            );
          })}
        </div>
      </RetroWindow>

      <RetroWindow title="INSIGNIAS Y LOGROS" headerBg="#313E5E">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {data.achievements.map((item) => (
            <div key={item.id} className="retro-inset p-2 text-xs flex gap-2">
              <Award className="w-4 h-4 text-[#E6A13C]" />
              <div>
                <p className="font-pixel text-[10px]">{item.title}</p>
                <p>{item.description}</p>
              </div>
            </div>
          ))}
        </div>
      </RetroWindow>

      <RetroWindow title="ACTIVIDAD RECIENTE" headerBg="#D95B43">
        <ul className="space-y-1.5 text-xs">
          {data.activity.map((item) => (
            <li key={item.id} className="retro-inset p-2">
              {item.text}
            </li>
          ))}
        </ul>
      </RetroWindow>
    </div>
  );
}
