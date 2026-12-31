import React, { useCallback, useEffect, useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  Award,
  Bookmark,
  Briefcase,
  Check,
  CheckCircle2,
  Clock,
  Code2,
  Flame,
  FolderGit2,
  History,
  LogIn,
  Mail,
  Palette,
  Pencil,
  PlusSquare,
  Sparkles,
  Trash2,
  UserCheck,
  X,
} from 'lucide-react';
import type {
  AppNotification,
  AvailabilityStatus,
  AvatarCosmetics,
  CommentsByPost,
  CommunityPost,
  DashboardPayload,
  DevRankingEntry,
  GuestProfile,
  PageId,
  PublicAccountUser,
} from '../types/domain';
import RetroWindow from '../components/RetroWindow';
import PixelAvatar from '../components/PixelAvatar';
import AvatarCustomizer from '../components/AvatarCustomizer';
import SocialPostCard from '../components/SocialPostCard';
import { api } from '../auth/api';
import { useAuth } from '../auth/useAuth';
import { calcularNivel, WEEKLY_CHALLENGES } from '../utils/levels';
import { sanitizeSafeUrl } from '../utils/url';
import { getFrameMeta } from '../utils/cosmetics';

const INPUT_RETRO =
  'w-full bg-[var(--bg-inset)] border-2 border-[var(--border-ink)] px-3 py-2 text-xs sm:text-sm text-[var(--text-main)] placeholder:text-[var(--text-muted)] focus:outline-none focus:bg-[var(--bg-card)]';

export interface MiPerfilPageProps {
  miUsuario: DevRankingEntry;
  guestProfile: GuestProfile;
  onSaveGuestProfile: (payload: GuestProfile & { handle: string }) => void;
  miCosmetics: AvatarCosmetics;
  onSaveCosmetics: (cosmetics: AvatarCosmetics) => void;
  seguidos: Record<string, boolean>;
  seguidosCount: number;
  postsGuardados: CommunityPost[];
  retosCompletados: Record<string, boolean>;
  notificaciones: AppNotification[];
  rankingDevs?: DevRankingEntry[];
  onAbrirPerfil: (autor: string) => void;
  onVotar: (id: string, delta: number, criterio: string) => void;
  comentariosPorPost: CommentsByPost;
  onAddComentario: (postId: string, autor: string, texto: string) => void;
  guardados: string[];
  onToggleGuardar: (postId: string) => void;
  onCompartir: (post: CommunityPost) => void;
  onEliminar: (post: CommunityPost) => void;
  onNavegar: (pagina: PageId, param?: string | null) => void;
  onShowToast: (msg: string, accent?: string) => void;
  onAddNotificacion: (texto: string) => void;
}

export default function MiPerfilPage({
  miUsuario,
  guestProfile,
  onSaveGuestProfile,
  miCosmetics,
  onSaveCosmetics,
  seguidos,
  seguidosCount,
  postsGuardados,
  retosCompletados,
  notificaciones,
  onAbrirPerfil,
  onVotar,
  comentariosPorPost,
  onAddComentario,
  guardados,
  onToggleGuardar,
  onCompartir,
  onEliminar,
  onNavegar,
  onShowToast,
  onAddNotificacion,
}: MiPerfilPageProps) {
  const { user: sessionUser, setUser, notice, setNotice } = useAuth();
  const [dashboardData, setDashboardData] = useState<DashboardPayload | null>(null);
  const [loadingDash, setLoadingDash] = useState(false);
  const [dashError, setDashError] = useState('');

  const [editando, setEditando] = useState(false);
  const [personalizando, setPersonalizando] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [editError, setEditError] = useState('');
  const [editForm, setEditForm] = useState<{
    displayName: string;
    handle: string;
    bio: string;
    specialties: string;
    technologies: string;
    availability: AvailabilityStatus;
  }>({
    displayName: '',
    handle: '',
    bio: '',
    specialties: '',
    technologies: '',
    availability: 'disponible',
  });

  const [mostrarFormProyecto, setMostrarFormProyecto] = useState(false);
  const [projTitle, setProjTitle] = useState('');
  const [projDesc, setProjDesc] = useState('');
  const [projStack, setProjStack] = useState('React, Node.js');
  const [projCategory, setProjCategory] = useState('Full Stack');
  const [projError, setProjError] = useState('');

  const refreshDashboard = useCallback(async () => {
    if (!sessionUser?.id) {
      setDashboardData(null);
      return;
    }
    setLoadingDash(true);
    setDashError('');
    try {
      const payload = await api<DashboardPayload>('/api/dashboard');
      setDashboardData(payload);
      setUser(payload.user);
    } catch (err) {
      setDashError(err instanceof Error ? err.message : 'No se pudo cargar el panel.');
    } finally {
      setLoadingDash(false);
    }
  }, [sessionUser?.id, setUser]);

  useEffect(() => {
    let active = true;
    if (!sessionUser?.id) {
      return undefined;
    }
    api<DashboardPayload>('/api/dashboard')
      .then((payload) => {
        if (!active) return;
        setDashboardData(payload);
        setUser(payload.user);
        setDashError('');
      })
      .catch((err: unknown) => {
        if (active) {
          setDashError(err instanceof Error ? err.message : 'No se pudo cargar el panel.');
        }
      })
      .finally(() => {
        if (active) setLoadingDash(false);
      });
    return () => {
      active = false;
    };
  }, [sessionUser?.id, setUser]);

  const scopedDashboard = sessionUser ? dashboardData : null;
  const activeUser = sessionUser ? scopedDashboard?.user || sessionUser : null;

  const perfil = useMemo(() => {
    if (activeUser) {
      const lvl = calcularNivel(activeUser.xp);
      return {
        isAuthenticated: true,
        isDemo: Boolean(activeUser.isDemo),
        accountLabel: activeUser.accountLabel || 'CUENTA',
        displayName: activeUser.displayName || activeUser.username,
        handle: activeUser.username,
        email: activeUser.email || '',
        bio: activeUser.bio || '',
        specialties: activeUser.specialties || [],
        technologies: activeUser.technologies || [],
        disponible: activeUser.availability !== 'ocupado',
        xp: activeUser.xp ?? 0,
        lvl,
      };
    }

    const lvl = calcularNivel(miUsuario.xp);
    return {
      isAuthenticated: false,
      isDemo: false,
      accountLabel: 'MODO LOCAL',
      displayName: miUsuario.autor,
      handle: miUsuario.autor,
      email: '',
      bio: guestProfile.bio || '',
      specialties: guestProfile.specialties?.length
        ? guestProfile.specialties
        : [miUsuario.rol || 'Desarrollo de Software'],
      technologies: guestProfile.technologies || [],
      disponible: guestProfile.availability !== 'ocupado' && miUsuario.disponible,
      xp: miUsuario.xp ?? 0,
      lvl,
    };
  }, [activeUser, miUsuario, guestProfile]);

  const abrirEditor = () => {
    setEditError('');
    setEditForm({
      displayName: perfil.displayName,
      handle: perfil.handle,
      bio: perfil.bio,
      specialties: perfil.specialties.join(', '),
      technologies: perfil.technologies.join(', '),
      availability: perfil.disponible ? 'disponible' : 'ocupado',
    });
    setEditando((prev) => !prev);
  };

  const guardarPerfil = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setEditError('');

    const specialtiesList = editForm.specialties
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const technologiesList = editForm.technologies
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    if (perfil.isAuthenticated) {
      setSavingProfile(true);
      try {
        const res = await api<{ user: PublicAccountUser }>('/api/me/profile', {
          method: 'PATCH',
          body: {
            displayName: editForm.displayName.trim(),
            bio: editForm.bio.trim(),
            specialties: specialtiesList,
            technologies: technologiesList,
            availability: editForm.availability,
          },
        });
        setUser(res.user);
        setDashboardData((prev) => (prev ? { ...prev, user: res.user } : prev));
        setEditando(false);
        onShowToast('PERFIL ACTUALIZADO EN TU CUENTA', '#2E8B75');
        onAddNotificacion('Actualizaste la información de tu perfil.');
      } catch (err) {
        setEditError(err instanceof Error ? err.message : 'No se pudo guardar el perfil.');
      } finally {
        setSavingProfile(false);
      }
      return;
    }

    const handleLimpio = editForm.handle.trim() || perfil.handle;
    if (handleLimpio.length < 2) {
      setEditError('El nombre / handle debe tener al menos 2 caracteres.');
      return;
    }
    onSaveGuestProfile({
      handle: handleLimpio,
      bio: editForm.bio.trim(),
      specialties: specialtiesList.length ? specialtiesList : ['Desarrollo de Software'],
      technologies: technologiesList,
      availability: editForm.availability,
    });
    setEditando(false);
  };

  const handleCrearProyectoCuenta = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setProjError('');
    try {
      await api('/api/projects', {
        method: 'POST',
        body: {
          title: projTitle,
          description: projDesc,
          stack: projStack,
          category: projCategory,
          status: 'publicado',
        },
      });
      setProjTitle('');
      setProjDesc('');
      setMostrarFormProyecto(false);
      onShowToast('PROYECTO PUBLICADO EN TU PERFIL (+400 XP)', '#2E8B75');
      await refreshDashboard();
    } catch (err) {
      setProjError(err instanceof Error ? err.message : 'No se pudo publicar el proyecto.');
    }
  };

  const handleEliminarProyectoCuenta = async (id: string) => {
    try {
      const res = await api<{ user?: PublicAccountUser }>(`/api/projects/${id}`, {
        method: 'DELETE',
      });
      if (res?.user) setUser(res.user);
      onShowToast('PROYECTO ELIMINADO DE TU CUENTA', '#D95B43');
      await refreshDashboard();
    } catch (err) {
      setProjError(err instanceof Error ? err.message : 'No se pudo eliminar el proyecto.');
    }
  };

  const accountProjects = scopedDashboard?.projects || [];
  const wallProjects = miUsuario.proyectos || [];
  const totalAportes = accountProjects.length + wallProjects.length;

  const logrosCombinados = useMemo(() => {
    const lista: Array<{ id: string; title: string; description: string; source: string }> = [];
    if (scopedDashboard?.achievements?.length) {
      scopedDashboard.achievements.forEach((a) => {
        lista.push({
          id: a.id,
          title: a.title,
          description: a.description,
          source: 'Cuenta',
        });
      });
    }
    (miUsuario.insignias || []).forEach((ins, idx) => {
      lista.push({
        id: `wall-badge-${idx}-${ins}`,
        title: ins,
        description: 'Mérito técnico verificado en revisión de la comunidad.',
        source: 'Comunidad',
      });
    });
    if (!perfil.isAuthenticated) {
      WEEKLY_CHALLENGES.forEach((reto) => {
        if (retosCompletados[reto.id]) {
          lista.push({
            id: `reto-badge-${reto.id}`,
            title: reto.titulo,
            description: `Reto completado (${reto.recompensa}).`,
            source: 'Reto semanal',
          });
        }
      });
    }
    return lista;
  }, [scopedDashboard, miUsuario.insignias, perfil.isAuthenticated, retosCompletados]);

  const actividadReciente = useMemo(() => {
    const items: Array<{ id: string; text: string; meta: string; xp: number | null }> = [];
    if (scopedDashboard?.activity?.length) {
      scopedDashboard.activity.forEach((act) => {
        const cleanText = String(act.text || '').replace(
          /Cuenta creada\.\s*Bienvenido al gabinete CHERO-NIX\.?/gi,
          'Cuenta creada en CHERO-NIX.',
        );
        items.push({
          id: act.id,
          text: cleanText,
          meta: act.at ? new Date(act.at).toLocaleDateString('es-MX') : 'Cuenta',
          xp: null,
        });
      });
    }
    if (scopedDashboard?.xpHistory?.length) {
      scopedDashboard.xpHistory.slice(0, 6).forEach((ev) => {
        items.push({
          id: `xp-${ev.id}`,
          text: ev.reason,
          meta: ev.createdAt ? new Date(ev.createdAt).toLocaleDateString('es-MX') : 'XP',
          xp: ev.amount,
        });
      });
    }
    (notificaciones || []).slice(0, 8).forEach((n) => {
      items.push({
        id: `notif-${n.id}`,
        text: n.texto,
        meta: n.hora || 'Reciente',
        xp: null,
      });
    });
    return items.slice(0, 12);
  }, [scopedDashboard, notificaciones]);

  const devsSeguidos = useMemo(
    () =>
      Object.entries(seguidos || {})
        .filter(([, val]) => Boolean(val))
        .map(([name]) => name),
    [seguidos],
  );

  const accountChallenges = scopedDashboard?.challenges || [];
  const cardFrameMeta = getFrameMeta(miCosmetics?.frame);

  return (
    <div className="space-y-5">
      {notice ? (
        <div
          role="status"
          className="retro-window p-3.5 bg-[#2E8B75]/15 border-[#2E8B75] flex items-start justify-between gap-3"
        >
          <div className="flex items-start gap-2.5 text-xs leading-relaxed text-[var(--text-main)]">
            <CheckCircle2 className="w-4 h-4 text-[#2E8B75] shrink-0 mt-0.5" />
            <div className="space-y-0.5">
              <p className="font-semibold">{notice}</p>
              {perfil.email ? (
                <p className="text-[11px] text-[var(--text-muted)]">
                  Correo asociado a tu cuenta:{' '}
                  <strong className="text-[var(--text-main)] font-mono-tech">{perfil.email}</strong>
                </p>
              ) : null}
            </div>
          </div>
          <button
            type="button"
            onClick={() => setNotice('')}
            aria-label="Cerrar aviso"
            className="retro-btn-sm bg-[var(--bg-inset)] text-[var(--text-main)] p-1 cursor-pointer shrink-0"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      ) : null}

      {perfil.isDemo ? (
        <div className="retro-window p-3.5 bg-[#E6A13C]/15 flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs leading-relaxed">
            <span className="font-pixel text-[10px] px-1.5 py-0.5 bg-[#E6A13C] text-[#2B2638] border border-[var(--border-ink)] mr-2">
              MODO DEMO
            </span>
            Estás explorando el perfil demostrativo de <strong>{perfil.handle}</strong> (Nivel{' '}
            {String(perfil.lvl.nivel).padStart(2, '0')}). Los proyectos, logros y XP son ficticios y
            se mantienen aislados en esta sesión.
          </div>
        </div>
      ) : !perfil.isAuthenticated ? (
        <div className="retro-window p-3.5 flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-[var(--text-muted)]">
            <strong className="text-[var(--text-main)]">Perfil local de jugador:</strong> puedes
            editar tu ficha aquí mismo o iniciar sesión / probar el Modo Demo para cargar una cuenta
            completa.
          </p>
          <div className="flex flex-wrap gap-2">
            <Link
              to="/login"
              className="retro-btn-sm bg-[#E6A13C] text-[#2B2638] px-3 py-1.5 font-pixel text-[9px] inline-flex items-center gap-1"
            >
              <LogIn className="w-3.5 h-3.5" />
              INICIAR SESIÓN
            </Link>
            <Link
              to="/demo"
              className="retro-btn-sm bg-[#2E8B75] text-[#FBF8F1] px-3 py-1.5 font-pixel text-[9px] inline-flex items-center gap-1"
            >
              <Sparkles className="w-3.5 h-3.5" />
              MODO DEMO (dummy1)
            </Link>
          </div>
        </div>
      ) : null}

      {dashError ? (
        <div className="retro-window p-3 border-[#D95B43] text-xs text-[#D95B43]">{dashError}</div>
      ) : null}

      <RetroWindow
        title={`TARJETA DE JUGADOR // ${perfil.handle}`}
        headerBg="#5C4B8A"
        className={cardFrameMeta.cardClass}
        style={cardFrameMeta.cardStyle}
        rightSlot={
          <div className="flex items-center gap-1.5">
            <span className="font-pixel text-[9px] px-1.5 py-0.5 bg-[#FBF8F1] text-[#2B2638] border border-[#2B2638]">
              {perfil.accountLabel}
            </span>
            <span
              className={`font-pixel text-[9px] px-2 py-0.5 border border-[#2B2638] inline-flex items-center gap-1 ${
                perfil.disponible
                  ? 'bg-[#2E8B75] text-[#FBF8F1]'
                  : 'bg-[#EDE5D5] text-[#2B2638]'
              }`}
            >
              <Briefcase className="w-3 h-3" />
              {perfil.disponible ? 'Disponible para ofertas' : 'Ocupado'}
            </span>
          </div>
        }
      >
        <div className="space-y-5">
          <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-5">
            <div className="flex flex-col sm:flex-row sm:items-center gap-4 min-w-0">
              <div className="shrink-0">
                <PixelAvatar name={perfil.displayName} size={88} />
              </div>

              <div className="space-y-2 min-w-0">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h1 className="dp-anim-clip font-pixel text-lg sm:text-2xl text-[var(--text-main)] break-words">
                      {perfil.displayName}
                    </h1>
                    <span
                      style={{
                        backgroundColor: perfil.lvl.badgeBg,
                        color: perfil.lvl.badgeText,
                      }}
                      className="font-pixel text-[10px] px-2 py-0.5 border border-[var(--border-ink)]"
                    >
                      Nv.{String(perfil.lvl.nivel).padStart(2, '0')} {perfil.lvl.titulo}
                    </span>
                  </div>
                  <p className="font-mono-tech text-xs text-[var(--text-muted)]">
                    @{perfil.handle}
                  </p>
                  {perfil.isAuthenticated && perfil.email ? (
                    <p className="mt-1 inline-flex flex-wrap items-center gap-1.5 text-[11px] text-[var(--text-muted)] bg-[var(--bg-inset)] border border-[var(--border-ink)] px-2 py-0.5">
                      <Mail className="w-3.5 h-3.5 text-[#5C4B8A] shrink-0" />
                      <span>Correo asociado:</span>
                      <span className="font-mono-tech text-[var(--text-main)] break-all">
                        {perfil.email}
                      </span>
                      <span className="text-[10px] opacity-80">(privado)</span>
                    </p>
                  ) : null}
                </div>

                {perfil.bio ? (
                  <p className="text-xs sm:text-sm text-[var(--text-main)] max-w-2xl leading-relaxed">
                    {perfil.bio}
                  </p>
                ) : (
                  <p className="text-xs text-[var(--text-muted)] italic">
                    Aún no has escrito una biografía. Haz clic en «Editar perfil» para presentarte a
                    la comunidad.
                  </p>
                )}

                <div className="space-y-1.5 pt-1">
                  {perfil.specialties.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-pixel text-[9px] text-[var(--text-muted)] mr-1">
                        ESPECIALIDADES:
                      </span>
                      {perfil.specialties.map((esp) => (
                        <span
                          key={esp}
                          className="font-pixel text-[9px] px-2 py-0.5 bg-[#313E5E] text-[#FBF8F1] border border-[var(--border-ink)]"
                        >
                          {esp}
                        </span>
                      ))}
                    </div>
                  )}

                  {perfil.technologies.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-pixel text-[9px] text-[var(--text-muted)] inline-flex items-center gap-1 mr-1">
                        <Code2 className="w-3 h-3" />
                        STACK:
                      </span>
                      {perfil.technologies.map((tech) => (
                        <span
                          key={tech}
                          className="font-mono-tech text-[11px] px-2 py-0.5 retro-inset"
                        >
                          {tech}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setPersonalizando((prev) => !prev)}
                className={`retro-btn px-4 py-2 font-pixel text-[10px] inline-flex items-center gap-1.5 cursor-pointer ${
                  personalizando
                    ? 'bg-[#5C4B8A] text-[#FBF8F1]'
                    : 'bg-[#2E8B75] text-[#FBF8F1]'
                }`}
              >
                {personalizando ? (
                  <>
                    <X className="w-4 h-4" />
                    CERRAR ASPECTO
                  </>
                ) : (
                  <>
                    <Palette className="w-4 h-4" />
                    PERSONALIZAR AVATAR
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={abrirEditor}
                className="retro-btn bg-[#E6A13C] text-[#2B2638] px-4 py-2 font-pixel text-[10px] inline-flex items-center gap-1.5 cursor-pointer"
              >
                {editando ? (
                  <>
                    <X className="w-4 h-4" />
                    CERRAR EDITOR
                  </>
                ) : (
                  <>
                    <Pencil className="w-4 h-4" />
                    EDITAR PERFIL
                  </>
                )}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
            <div className="lg:col-span-7 retro-inset p-3.5 flex flex-col justify-center space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 font-pixel text-[10px]">
                <span>EXPERIENCIA TOTAL: {perfil.xp} XP</span>
                <span className="text-[var(--text-muted)]">
                  Siguiente nivel {perfil.lvl.nivel + 1} · faltan {perfil.lvl.xpFaltante} XP (
                  {perfil.lvl.progreso}%)
                </span>
              </div>
              <div className="w-full h-4 bg-[var(--bg-card)] border-2 border-[var(--border-ink)] overflow-hidden">
                <div
                  style={{ width: `${perfil.lvl.progreso}%`, backgroundColor: '#2E8B75' }}
                  className="h-full transition-all duration-300"
                />
              </div>
            </div>

            <div className="lg:col-span-5 grid grid-cols-3 gap-2.5 text-center">
              <div className="retro-inset p-2.5 flex flex-col justify-center">
                <span className="font-pixel text-base sm:text-lg text-[#2E8B75] block">
                  {totalAportes}
                </span>
                <span className="font-pixel text-[9px] text-[var(--text-muted)] mt-0.5">
                  APORTES
                </span>
              </div>
              <div className="retro-inset p-2.5 flex flex-col justify-center">
                <span className="font-pixel text-base sm:text-lg text-[#5C4B8A] block">
                  {seguidosCount}
                </span>
                <span className="font-pixel text-[9px] text-[var(--text-muted)] mt-0.5">
                  SIGUIENDO
                </span>
              </div>
              <div className="retro-inset p-2.5 flex flex-col justify-center">
                <span className="font-pixel text-base sm:text-lg text-[#E6A13C] block">
                  {postsGuardados.length}
                </span>
                <span className="font-pixel text-[9px] text-[var(--text-muted)] mt-0.5">
                  GUARDADOS
                </span>
              </div>
            </div>
          </div>
        </div>
      </RetroWindow>

      {personalizando && (
        <AvatarCustomizer
          avatarName={perfil.displayName}
          initialCosmetics={miCosmetics}
          onSave={(nextCosmetics) => {
            onSaveCosmetics(nextCosmetics);
            setPersonalizando(false);
          }}
          onCancel={() => setPersonalizando(false)}
        />
      )}

      {editando && (
        <RetroWindow title="EDITAR PERFIL DE JUGADOR" headerBg="#2E8B75">
          <form onSubmit={guardarPerfil} className="space-y-3.5">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {perfil.isAuthenticated ? (
                <div>
                  <label className="font-pixel text-[9px] block mb-1 text-[var(--text-muted)]">
                    NOMBRE VISIBLE (HANDLE @{perfil.handle})
                  </label>
                  <input
                    required
                    value={editForm.displayName}
                    onChange={(e) => setEditForm({ ...editForm, displayName: e.target.value })}
                    placeholder="Tu nombre visible"
                    className={INPUT_RETRO}
                  />
                </div>
              ) : (
                <div>
                  <label className="font-pixel text-[9px] block mb-1 text-[var(--text-muted)]">
                    NOMBRE O HANDLE DE JUGADOR
                  </label>
                  <input
                    required
                    value={editForm.handle}
                    onChange={(e) => setEditForm({ ...editForm, handle: e.target.value })}
                    placeholder="Ej. Jugador_Dev"
                    className={INPUT_RETRO}
                  />
                </div>
              )}

              <div>
                <label className="font-pixel text-[9px] block mb-1 text-[var(--text-muted)]">
                  ESTADO DE DISPONIBILIDAD
                </label>
                <select
                  value={editForm.availability}
                  onChange={(e) =>
                    setEditForm({
                      ...editForm,
                      availability: e.target.value === 'ocupado' ? 'ocupado' : 'disponible',
                    })
                  }
                  className={INPUT_RETRO}
                >
                  <option value="disponible">Disponible para ofertas</option>
                  <option value="ocupado">Ocupado / En proyecto actual</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label className="font-pixel text-[9px] block mb-1 text-[var(--text-muted)]">
                  ESPECIALIDADES (SEPARADAS POR COMA)
                </label>
                <input
                  value={editForm.specialties}
                  onChange={(e) => setEditForm({ ...editForm, specialties: e.target.value })}
                  placeholder="Full Stack, Backend, DevOps"
                  className={INPUT_RETRO}
                />
              </div>

              <div>
                <label className="font-pixel text-[9px] block mb-1 text-[var(--text-muted)]">
                  STACK TECNOLÓGICO (SEPARADO POR COMA)
                </label>
                <input
                  value={editForm.technologies}
                  onChange={(e) => setEditForm({ ...editForm, technologies: e.target.value })}
                  placeholder="React, TypeScript, Node.js, Docker"
                  className={INPUT_RETRO}
                />
              </div>
            </div>

            <div>
              <label className="font-pixel text-[9px] block mb-1 text-[var(--text-muted)]">
                BIOGRAFÍA
              </label>
              <textarea
                rows={3}
                value={editForm.bio}
                onChange={(e) => setEditForm({ ...editForm, bio: e.target.value })}
                placeholder="Cuéntale a la comunidad qué construyes, qué stack disfrutas y qué buscas..."
                className={INPUT_RETRO}
              />
            </div>

            {editError ? <p className="text-xs text-[#D95B43]">{editError}</p> : null}

            <div className="flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setPersonalizando((prev) => !prev)}
                className="retro-btn-sm bg-[#5C4B8A] text-[#FBF8F1] px-3 py-2 font-pixel text-[9px] inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Palette className="w-3.5 h-3.5" />
                {personalizando ? 'OCULTAR COSMÉTICOS' : 'PERSONALIZAR AVATAR Y COSMÉTICOS'}
              </button>

              <div className="flex flex-wrap justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditando(false)}
                  className="retro-btn-sm bg-[var(--bg-inset)] px-3 py-2 font-pixel text-[9px] cursor-pointer"
                >
                  CANCELAR
                </button>
                <button
                  type="submit"
                  disabled={savingProfile}
                  className="retro-btn bg-[#2E8B75] text-[#FBF8F1] px-4 py-2 font-pixel text-[10px] inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                >
                  <Check className="w-4 h-4" />
                  {savingProfile ? 'GUARDANDO...' : 'GUARDAR CAMBIOS'}
                </button>
              </div>
            </div>
          </form>
        </RetroWindow>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-8 space-y-5 min-w-0">
          <RetroWindow
            title="MIS PROYECTOS Y GUARDADOS"
            headerBg="#313E5E"
            rightSlot={
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="font-pixel text-[9px] px-2 py-1 bg-[#E6A13C] text-[#2B2638] border border-[#2B2638]">
                  {totalAportes} PUBLICADOS
                </span>
                <button
                  type="button"
                  onClick={() => onNavegar('guardados')}
                  className="retro-btn-sm px-2.5 py-1 bg-[#FBF8F1] text-[#2B2638] font-pixel text-[9px] inline-flex items-center gap-1 cursor-pointer"
                >
                  <Bookmark className="w-3 h-3 text-[#2E8B75]" />
                  VER GUARDADOS ({postsGuardados.length})
                </button>
              </div>
            }
          >
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs text-[var(--text-muted)]">
                  Proyectos publicados en tu portafolio y aportes compartidos en el muro.
                </p>
                {perfil.isAuthenticated ? (
                  <button
                    type="button"
                    onClick={() => setMostrarFormProyecto((prev) => !prev)}
                    className="retro-btn-sm bg-[#E6A13C] text-[#2B2638] px-3 py-1.5 font-pixel text-[9px] inline-flex items-center gap-1 cursor-pointer"
                  >
                    <PlusSquare className="w-3.5 h-3.5" />
                    {mostrarFormProyecto ? 'CERRAR FORMULARIO' : 'NUEVO PROYECTO'}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => onNavegar('muro')}
                    className="retro-btn-sm bg-[#E6A13C] text-[#2B2638] px-3 py-1.5 font-pixel text-[9px] inline-flex items-center gap-1 cursor-pointer"
                  >
                    <PlusSquare className="w-3.5 h-3.5" />
                    PUBLICAR EN EL MURO
                  </button>
                )}
              </div>

              {perfil.isAuthenticated && mostrarFormProyecto && (
                <form onSubmit={handleCrearProyectoCuenta} className="retro-inset p-3.5 space-y-2.5">
                  <input
                    required
                    className={INPUT_RETRO}
                    placeholder="Título del proyecto"
                    value={projTitle}
                    onChange={(e) => setProjTitle(e.target.value)}
                  />
                  <textarea
                    required
                    rows={2}
                    className={INPUT_RETRO}
                    placeholder="Descripción técnica"
                    value={projDesc}
                    onChange={(e) => setProjDesc(e.target.value)}
                  />
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <input
                      required
                      className={INPUT_RETRO}
                      placeholder="Stack (React, Node.js...)"
                      value={projStack}
                      onChange={(e) => setProjStack(e.target.value)}
                    />
                    <select
                      className={INPUT_RETRO}
                      value={projCategory}
                      onChange={(e) => setProjCategory(e.target.value)}
                    >
                      {['Full Stack', 'Backend', 'DevOps', 'SecOps', 'AWS'].map((c) => (
                        <option key={c}>{c}</option>
                      ))}
                    </select>
                  </div>
                  {projError ? <p className="text-xs text-[#D95B43]">{projError}</p> : null}
                  <div className="flex justify-end">
                    <button
                      type="submit"
                      className="retro-btn-sm bg-[#2E8B75] text-[#FBF8F1] px-3 py-1.5 font-pixel text-[9px] cursor-pointer"
                    >
                      PUBLICAR EN MI CUENTA
                    </button>
                  </div>
                </form>
              )}

              {loadingDash && accountProjects.length === 0 ? (
                <p className="font-pixel text-xs py-4">CARGANDO PROYECTOS...</p>
              ) : totalAportes === 0 ? (
                <div className="retro-inset py-8 px-4 text-center space-y-2.5">
                  <FolderGit2 className="w-7 h-7 text-[#5C4B8A] mx-auto" />
                  <p className="font-pixel text-xs">AÚN NO TIENES PROYECTOS PUBLICADOS</p>
                  <p className="text-xs text-[var(--text-muted)]">
                    Publica tu primer cartucho en el Muro para empezar a sumar XP e insignias.
                  </p>
                  <button
                    type="button"
                    onClick={() => onNavegar('muro')}
                    className="retro-btn-sm bg-[#E6A13C] text-[#2B2638] px-3 py-1.5 font-pixel text-[9px] cursor-pointer"
                  >
                    IR AL MURO
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  {accountProjects.length > 0 && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {accountProjects.map((project) => {
                        const safeDemoUrl = sanitizeSafeUrl(project.demoUrl);
                        return (
                          <article
                            key={project.id}
                            className="retro-inset p-3 text-xs space-y-1.5 flex flex-col justify-between"
                          >
                            <div className="space-y-1">
                              <div className="flex items-start justify-between gap-2">
                                <h2 className="font-pixel text-[11px] flex items-center gap-1.5">
                                  <FolderGit2 className="w-3.5 h-3.5 text-[#2E8B75] shrink-0" />
                                  <span>{project.title}</span>
                                </h2>
                                <button
                                  type="button"
                                  onClick={() => handleEliminarProyectoCuenta(project.id)}
                                  title="Quitar proyecto"
                                  className="text-[#D95B43] hover:opacity-80 cursor-pointer shrink-0"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                              <p className="text-[var(--text-main)] leading-snug">
                                {project.description}
                              </p>
                            </div>
                            <div className="pt-1 border-t border-[var(--border-ink)]/30 flex flex-wrap items-center justify-between gap-1 text-[11px] text-[var(--text-muted)]">
                              <span>
                                {project.category} · {project.stack}
                              </span>
                              {safeDemoUrl ? (
                                <a
                                  href={safeDemoUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="font-pixel text-[9px] text-[#5C4B8A] underline"
                                >
                                  DEMO
                                </a>
                              ) : null}
                            </div>
                          </article>
                        );
                      })}
                    </div>
                  )}

                  {wallProjects.length > 0 && (
                    <div className="space-y-4">
                      {wallProjects.map((post, idx) => (
                        <SocialPostCard
                          key={post.id}
                          post={post}
                          devXp={perfil.xp}
                          index={idx}
                          miUsuarioNombre={perfil.handle}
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
                  )}
                </div>
              )}
            </div>
          </RetroWindow>

          {accountChallenges.length > 0 && (
            <RetroWindow
              title="MISIONES DE TU CUENTA"
              headerBg="#D95B43"
              rightSlot={
                <span className="font-pixel text-[9px] px-1.5 py-0.5 bg-[#FBF8F1] text-[#2B2638] border border-[#2B2638]">
                  {accountChallenges.filter((c) => c.status === 'completed').length}/
                  {accountChallenges.length}
                </span>
              }
            >
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {accountChallenges.slice(0, 8).map((challenge) => (
                  <div
                    key={challenge.id}
                    className="retro-inset p-2.5 text-xs flex items-center justify-between gap-2"
                  >
                    <span className="flex items-center gap-1.5 min-w-0">
                      <Flame className="w-3.5 h-3.5 text-[#E6A13C] shrink-0" />
                      <span className="truncate">{challenge.title}</span>
                    </span>
                    {challenge.status === 'completed' ? (
                      <span className="font-pixel text-[9px] text-[#2E8B75] shrink-0">
                        ✓ COMPLETADO
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onNavegar('retos')}
                        className="retro-btn-sm bg-[var(--bg-card)] text-[var(--text-muted)] px-2 py-1 font-pixel text-[8px] shrink-0 cursor-pointer"
                      >
                        VER RETO
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </RetroWindow>
          )}
        </div>

        <div className="lg:col-span-4 space-y-5 min-w-0">
          <RetroWindow
            title="LOGROS E INSIGNIAS"
            headerBg="#E6A13C"
            headerText="#2B2638"
            rightSlot={
              <span className="font-pixel text-[9px] px-1.5 py-0.5 bg-[#2B2638] text-[#FBF8F1]">
                {logrosCombinados.length}
              </span>
            }
          >
            {logrosCombinados.length === 0 ? (
              <div className="retro-inset p-4 text-center space-y-2">
                <Award className="w-6 h-6 text-[#E6A13C] mx-auto" />
                <p className="text-xs text-[var(--text-muted)]">
                  Aún no has desbloqueado insignias. Publica proyectos o completa retos semanales.
                </p>
                <button
                  type="button"
                  onClick={() => onNavegar('retos')}
                  className="retro-btn-sm bg-[#5C4B8A] text-[#FBF8F1] px-3 py-1 font-pixel text-[9px] cursor-pointer"
                >
                  VER RETOS
                </button>
              </div>
            ) : (
              <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
                {logrosCombinados.map((item) => (
                  <div key={item.id} className="retro-inset p-2.5 text-xs flex items-start gap-2.5">
                    <span className="p-1.5 bg-[#E6A13C] text-[#2B2638] border border-[var(--border-ink)] shrink-0">
                      <Award className="w-3.5 h-3.5" />
                    </span>
                    <div className="min-w-0">
                      <p className="font-pixel text-[10px] truncate">{item.title}</p>
                      <p className="text-[11px] text-[var(--text-muted)] leading-snug mt-0.5">
                        {item.description}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </RetroWindow>

          <RetroWindow title="ACTIVIDAD RECIENTE" headerBg="#2E8B75">
            {actividadReciente.length === 0 ? (
              <p className="text-xs text-[var(--text-muted)] py-3 text-center">
                Sin movimientos recientes en tu sesión.
              </p>
            ) : (
              <ul className="space-y-2 max-h-80 overflow-y-auto pr-1">
                {actividadReciente.map((item) => (
                  <li
                    key={item.id}
                    className="retro-inset p-2.5 text-xs flex items-start justify-between gap-2"
                  >
                    <div className="flex items-start gap-2 min-w-0">
                      <History className="w-3.5 h-3.5 text-[#5C4B8A] shrink-0 mt-0.5" />
                      <div className="min-w-0">
                        <p className="text-[var(--text-main)] leading-snug">{item.text}</p>
                        <span className="font-mono-tech text-[10px] text-[var(--text-muted)] inline-flex items-center gap-1 mt-0.5">
                          <Clock className="w-2.5 h-2.5" />
                          {item.meta}
                        </span>
                      </div>
                    </div>
                    {item.xp != null && (
                      <span className="font-pixel text-[9px] text-[#2E8B75] shrink-0">
                        +{item.xp} XP
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </RetroWindow>

          {devsSeguidos.length > 0 && (
            <RetroWindow title="SIGUIENDO EN LA RED" headerBg="#313E5E">
              <div className="flex flex-wrap gap-1.5">
                {devsSeguidos.map((devName) => (
                  <button
                    key={devName}
                    type="button"
                    onClick={() => onAbrirPerfil(devName)}
                    className="retro-btn-sm bg-[var(--bg-inset)] px-2.5 py-1.5 font-pixel text-[9px] inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <UserCheck className="w-3 h-3 text-[#2E8B75]" />
                    <span>{devName}</span>
                  </button>
                ))}
              </div>
            </RetroWindow>
          )}
        </div>
      </div>
    </div>
  );
}
