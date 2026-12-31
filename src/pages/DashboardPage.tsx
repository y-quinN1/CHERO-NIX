import React, { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Award, Flame, FolderGit2, Pencil } from 'lucide-react';
import type { DashboardPayload } from '../types/domain';
import RetroWindow from '../components/RetroWindow';
import PixelAvatar from '../components/PixelAvatar';
import { api } from '../auth/api';
import { useAuth } from '../auth/useAuth';
import { calcularNivel } from '../utils/levels';

export default function DashboardPage() {
  const { user, setUser } = useAuth();
  const [data, setData] = useState<DashboardPayload | null>(null);
  const [error, setError] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [stack, setStack] = useState('React, Node.js');
  const [category, setCategory] = useState('Full Stack');

  const load = async () => {
    try {
      const payload = await api<DashboardPayload>('/api/dashboard');
      setData(payload);
      setUser(payload.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo cargar el panel.');
    }
  };

  useEffect(() => {
    let active = true;
    api<DashboardPayload>('/api/dashboard')
      .then((payload) => {
        if (!active) return;
        setData(payload);
        setUser(payload.user);
      })
      .catch((err: unknown) => {
        if (active) setError(err instanceof Error ? err.message : 'No se pudo cargar el panel.');
      });
    return () => {
      active = false;
    };
  }, [setUser]);

  const lvl = calcularNivel(data?.user?.xp ?? user?.xp ?? 0);

  async function onCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    try {
      await api('/api/projects', {
        method: 'POST',
        body: { title, description, stack, category, status: 'publicado' },
      });
      setTitle('');
      setDescription('');
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo crear el proyecto.');
    }
  }

  async function removeProject(id: string) {
    try {
      await api(`/api/projects/${id}`, { method: 'DELETE' });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo eliminar el proyecto.');
    }
  }

  if (!data) {
    return <p className="font-pixel text-xs">{error || 'Cargando panel…'}</p>;
  }

  const { projects, achievements, challenges, xpHistory = [], activity } = data;
  const pending = challenges.filter((c) => c.status !== 'completed');

  return (
    <div className="space-y-5">
      {user?.isDemo ? (
        <div className="retro-inset p-3 text-xs">
          <strong>MODO CUENTA DEMO.</strong> Datos ficticios de dummy1. Los cambios viven solo en
          esta sesión sandbox y no alteran cuentas reales ni la plantilla.
        </div>
      ) : null}
      {error ? <p className="text-sm text-[#D95B43]">{error}</p> : null}

      <RetroWindow title="PANEL PERSONAL" headerBg="#313E5E">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <PixelAvatar name={data.user.displayName} size={64} />
            <div>
              <h1 className="font-pixel text-lg">{data.user.displayName}</h1>
              <p className="text-xs text-[var(--text-muted)]">@{data.user.username}</p>
              <span
                style={{ backgroundColor: lvl.badgeBg, color: lvl.badgeText }}
                className="inline-block mt-1 font-pixel text-[10px] px-2 py-0.5 border border-[var(--border-ink)]"
              >
                Nv.{lvl.nivel} {lvl.titulo}
              </span>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              to="/mi-perfil"
              className="retro-btn-sm bg-[#E6A13C] text-[#2B2638] px-3 py-2 font-pixel text-[10px]"
            >
              VER PERFIL
            </Link>
            <Link
              to="/perfil/editar"
              className="retro-btn-sm bg-[var(--bg-inset)] px-3 py-2 font-pixel text-[10px] inline-flex items-center gap-1"
            >
              <Pencil className="w-3.5 h-3.5" />
              EDITAR PERFIL
            </Link>
          </div>
        </div>
        <div className="mt-4 retro-inset p-3 space-y-1.5">
          <div className="flex justify-between font-pixel text-[10px]">
            <span>
              XP {lvl.xp} / {lvl.xpSiguiente} · faltan {lvl.xpFaltante}
            </span>
            <span>{lvl.progreso}%</span>
          </div>
          <div className="w-full h-3.5 bg-[var(--bg-card)] border-2 border-[var(--border-ink)]">
            <div style={{ width: `${lvl.progreso}%` }} className="h-full bg-[#2E8B75]" />
          </div>
        </div>
      </RetroWindow>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <RetroWindow title="MIS PROYECTOS" headerBg="#2E8B75">
          <form onSubmit={onCreate} className="space-y-2 mb-4">
            <input
              className="w-full border-2 border-[var(--border-ink)] bg-[var(--bg-inset)] px-2 py-1.5 text-sm"
              placeholder="Título"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
            <textarea
              className="w-full border-2 border-[var(--border-ink)] bg-[var(--bg-inset)] px-2 py-1.5 text-sm"
              placeholder="Descripción"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
            <div className="flex gap-2">
              <input
                className="flex-1 border-2 border-[var(--border-ink)] bg-[var(--bg-inset)] px-2 py-1.5 text-sm"
                value={stack}
                onChange={(e) => setStack(e.target.value)}
              />
              <select
                className="border-2 border-[var(--border-ink)] bg-[var(--bg-inset)] text-[var(--text-main)] px-2 text-sm"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                {['Full Stack', 'Backend', 'DevOps', 'SecOps', 'AWS'].map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </div>
            <button
              type="submit"
              className="retro-btn-sm bg-[#E6A13C] text-[#2B2638] px-3 py-1.5 font-pixel text-[10px] cursor-pointer"
            >
              PUBLICAR EN MI CUENTA
            </button>
          </form>
          <div className="space-y-2">
            {projects.map((project) => (
              <div key={project.id} className="retro-inset p-2.5 text-xs space-y-1">
                <div className="flex justify-between gap-2">
                  <p className="font-pixel text-[10px] flex items-center gap-1">
                    <FolderGit2 className="w-3.5 h-3.5" />
                    {project.title}
                  </p>
                  <button
                    type="button"
                    onClick={() => removeProject(project.id)}
                    className="text-[#D95B43] cursor-pointer"
                  >
                    Quitar
                  </button>
                </div>
                <p>{project.description}</p>
                <p className="text-[var(--text-muted)]">
                  {project.category} · {project.stack} · {project.status}
                </p>
              </div>
            ))}
          </div>
        </RetroWindow>

        <div className="space-y-5">
          <RetroWindow title="MIS LOGROS" headerBg="#5C4B8A">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {achievements.map((item) => (
                <div key={item.id} className="retro-inset p-2 text-xs flex gap-2">
                  <Award className="w-4 h-4 text-[#E6A13C] shrink-0" />
                  <div>
                    <p className="font-pixel text-[10px]">{item.title}</p>
                    <p className="text-[11px] text-[var(--text-muted)]">{item.description}</p>
                  </div>
                </div>
              ))}
              {achievements.length === 0 ? <p className="text-xs">Aún no hay logros.</p> : null}
            </div>
          </RetroWindow>

          <RetroWindow title="MIS RETOS" headerBg="#D95B43">
            <div className="space-y-2">
              {challenges.map((challenge) => (
                <div
                  key={challenge.id}
                  className="retro-inset p-2 text-xs flex items-center justify-between gap-2"
                >
                  <span className="flex items-center gap-1.5">
                    <Flame className="w-3.5 h-3.5" />
                    {challenge.title}
                  </span>
                  {challenge.status === 'completed' ? (
                    <span className="font-pixel text-[9px] text-[#2E8B75]">✓ COMPLETADO</span>
                  ) : (
                    <span className="font-pixel text-[9px] text-[var(--text-muted)]">
                      PENDIENTE
                    </span>
                  )}
                </div>
              ))}
              {pending.length === 0 && challenges.length === 0 ? (
                <p className="text-xs">
                  Los retos semanales del muro siguen en /retos. Esta lista es de tu cuenta.
                </p>
              ) : null}
            </div>
          </RetroWindow>
        </div>
      </div>

      <RetroWindow title="ACTIVIDAD E HISTORIAL DE XP" headerBg="#313E5E">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
          <ul className="space-y-1.5">
            {activity.map((item) => (
              <li key={item.id} className="retro-inset p-2">
                {item.text}
              </li>
            ))}
          </ul>
          <ul className="space-y-1.5">
            {xpHistory.map((item) => (
              <li key={item.id} className="retro-inset p-2 flex justify-between gap-2">
                <span>{item.reason}</span>
                <span className="font-pixel text-[10px] text-[#2E8B75]">+{item.amount}</span>
              </li>
            ))}
          </ul>
        </div>
      </RetroWindow>
    </div>
  );
}
