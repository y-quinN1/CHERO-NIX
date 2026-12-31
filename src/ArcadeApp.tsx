import React, { Suspense, lazy, useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import {
  LambdaCreatePostResponseSchema,
  LambdaErrorResponseSchema,
  LambdaPostsResponseSchema,
  LambdaVoteResponseSchema,
} from './schemas/contracts';
import type {
  AppNotification,
  AvatarCosmetics,
  CommentsByPost,
  CommunityDebate,
  CommunityPoll,
  CommunityPost,
  CosmeticsMap,
  DevRankingEntry,
  GuestProfile,
  PageId,
  PostFormValues,
  ThemeMode,
} from './types/domain';
import TopBars from './components/TopBars';
import BrandLogo from './components/BrandLogo';
import MuroPage from './pages/MuroPage';
import ProtectedRoute from './components/ProtectedRoute';

const ProyectosPage = lazy(() => import('./pages/ProyectosPage'));
const ComunidadPage = lazy(() => import('./pages/ComunidadPage'));
const ClasificacionPage = lazy(() => import('./pages/ClasificacionPage'));
const PerfilPage = lazy(() => import('./pages/PerfilPage'));
const MiPerfilPage = lazy(() => import('./pages/MiPerfilPage'));
const CuentaPerfilPage = lazy(() => import('./pages/CuentaPerfilPage'));
const EditarPerfilPage = lazy(() => import('./pages/EditarPerfilPage'));
const RetosPage = lazy(() =>
  import('./pages/RetosCuarentenaPage').then((m) => ({ default: m.RetosPage })),
);
const ListaFiltradaPage = lazy(() =>
  import('./pages/RetosCuarentenaPage').then((m) => ({ default: m.ListaFiltradaPage })),
);
import { useAuth } from './auth/useAuth';
import { INITIAL_POLL, INITIAL_DEBATES, evaluarRetosUsuario } from './utils/levels';
import { mergeCommunityPosts, normalizeCommunityPost, postKey } from './utils/communitySeeds';
import { sanitizeSafeUrl } from './utils/url';
import {
  getOrCreateVoterToken,
  getPostDeleteToken,
  removePostDeleteToken,
  savePostDeleteToken,
} from './utils/wallSecurity';
import {
  CosmeticsContext,
  readCosmeticsMap,
  sanitizeCosmetics,
  writeCosmeticsMap,
} from './utils/cosmetics';

// Conexión al backend serverless conservada intacta
const API_URL =
  import.meta.env.VITE_LAMBDA_API_URL ||
  'https://tkz4orsqqvqnumm7fj4jwaec6i0kothi.lambda-url.us-east-2.on.aws/';

const VALID_PAGES = new Set<PageId>([
  'muro',
  'proyectos',
  'comunidad',
  'clasificacion',
  'retos',
  'mi-perfil',
  'cuarentena',
  'guardados',
  'perfil',
  'dashboard',
]);

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeStorage(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore storage errors
  }
}

function parsePathname(pathname: string): { pagina: PageId; perfil: string | null } {
  const parts = pathname.replace(/^\//, '').split('/').filter(Boolean);
  const seg = (parts[0] || 'muro') as PageId;
  if (seg === 'perfil' && parts[1] === 'editar') {
    return { pagina: 'perfil-editar', perfil: null };
  }
  if (seg === 'perfil' && parts[1]) {
    return { pagina: 'perfil', perfil: decodeURIComponent(parts.slice(1).join('/')) };
  }
  if (VALID_PAGES.has(seg)) {
    return { pagina: seg, perfil: null };
  }
  return { pagina: 'muro', perfil: null };
}

export default function ArcadeApp() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user: sessionUser, logout } = useAuth();
  const [theme, setTheme] = useState<ThemeMode>(() => readStorage<ThemeMode>('cheronix_theme', 'day'));
  const route = useMemo(() => parsePathname(location.pathname), [location.pathname]);

  const [posts, setPosts] = useState<CommunityPost[]>(() =>
    mergeCommunityPosts(
      [],
      readStorage<Record<string, number>>('cheronix_seed_votes', {}),
      readStorage<Record<string, boolean>>('cheronix_deleted_posts', {}),
    ),
  );
  const [cargando, setCargando] = useState(true);
  const [errorRed, setErrorRed] = useState(false);
  const [publicando, setPublicando] = useState(false);

  const [busqueda, setBusqueda] = useState('');
  const [filtroCategoria, setFiltroCategoria] = useState('Todos');
  const [soloDisponibles, setSoloDisponibles] = useState(false);

  const [aliasUsuario, setAliasUsuario] = useState(() =>
    readStorage<string>('cheronix_alias', 'Jugador_Dev'),
  );
  const [guestProfile, setGuestProfile] = useState<GuestProfile>(() =>
    readStorage<GuestProfile>('cheronix_guest_profile', {
      bio: '',
      specialties: ['Desarrollo de Software'],
      technologies: ['TypeScript', 'React', 'Node.js', 'Docker'],
      availability: 'disponible',
    }),
  );
  const [cosmeticsMap, setCosmeticsMap] = useState<CosmeticsMap>(() => readCosmeticsMap());
  const [seguidos, setSeguidos] = useState<Record<string, boolean>>(() =>
    readStorage<Record<string, boolean>>('cheronix_follows', {}),
  );
  const [guardados, setGuardados] = useState<string[]>(() =>
    readStorage<string[]>('cheronix_saved', []),
  );
  const [comentariosPorPost, setComentariosPorPost] = useState<CommentsByPost>(() =>
    readStorage<CommentsByPost>('cheronix_comments', {}),
  );
  const [poll, setPoll] = useState<CommunityPoll>(() =>
    readStorage<CommunityPoll>('cheronix_poll_data', INITIAL_POLL),
  );
  const [pollVotoUsuario, setPollVotoUsuario] = useState<string | null>(() =>
    readStorage<string | null>('cheronix_poll_vote', null),
  );
  const [debates, setDebates] = useState<CommunityDebate[]>(() =>
    readStorage<CommunityDebate[]>('cheronix_debates', INITIAL_DEBATES),
  );
  const [debateLikesMap, setDebateLikesMap] = useState<Record<string, Record<string, boolean>>>(
    () => readStorage<Record<string, Record<string, boolean>>>('cheronix_debate_likes', {}),
  );
  const [postVotesMap, setPostVotesMap] = useState<Record<string, Record<string, string>>>(() =>
    readStorage<Record<string, Record<string, string>>>('cheronix_post_votes', {}),
  );
  const [notificaciones, setNotificaciones] = useState<AppNotification[]>(() =>
    readStorage<AppNotification[]>('cheronix_notifications', [
      {
        id: 'bienvenida',
        texto: '¡Bienvenido a CHERO-NIX! Explora proyectos, debate y sube de nivel.',
        hora: 'Ahora',
        leida: false,
      },
    ]),
  );
  const [toast, setToast] = useState<{ id: number; msg: string; accent: string } | null>(null);
  const lastPostAtRef = useRef(0);
  const lastVoteAtRef = useRef<Record<string, number>>({});

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    writeStorage('cheronix_theme', theme);
  }, [theme]);

  const cargarPublicaciones = useCallback(async () => {
    setCargando(true);
    try {
      const res = await fetch(API_URL, { signal: AbortSignal.timeout(12000) });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data: unknown = await res.json();
      const validated = LambdaPostsResponseSchema.safeParse(data);
      const list = validated.success ? validated.data : Array.isArray(data) ? data : null;
      if (list) {
        setPosts(
          mergeCommunityPosts(
            list,
            readStorage<Record<string, number>>('cheronix_seed_votes', {}),
            readStorage<Record<string, boolean>>('cheronix_deleted_posts', {}),
          ),
        );
        setErrorRed(false);
      }
    } catch (err) {
      console.error('Error cargando publicaciones:', err);
      setErrorRed(true);
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    let activo = true;
    const obtenerPosts = async () => {
      try {
        const res = await fetch(API_URL, { signal: AbortSignal.timeout(12000) });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data: unknown = await res.json();
        const validated = LambdaPostsResponseSchema.safeParse(data);
        const list = validated.success ? validated.data : Array.isArray(data) ? data : null;
        if (activo && list) {
          setPosts(
            mergeCommunityPosts(
              list,
              readStorage<Record<string, number>>('cheronix_seed_votes', {}),
              readStorage<Record<string, boolean>>('cheronix_deleted_posts', {}),
            ),
          );
          setErrorRed(false);
        }
      } catch (err) {
        console.error('Error cargando publicaciones:', err);
        if (activo) setErrorRed(true);
      } finally {
        if (activo) setCargando(false);
      }
    };
    void obtenerPosts();
    return () => {
      activo = false;
    };
  }, []);

  const showToast = useCallback((msg: string, accent = '#E6A13C') => {
    setToast({ id: Date.now(), msg, accent });
  }, []);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast(null), 2600);
    return () => clearTimeout(timer);
  }, [toast]);

  const agregarNotificacion = useCallback((texto: string) => {
    const nueva: AppNotification = {
      id: `${Date.now()}-${Math.random().toString(16).slice(2, 6)}`,
      texto,
      hora: new Date().toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' }),
      leida: false,
    };
    setNotificaciones((prev) => {
      const next = [nueva, ...prev].slice(0, 15);
      writeStorage('cheronix_notifications', next);
      return next;
    });
  }, []);

  const activeCosmeticsKey = (sessionUser?.username || aliasUsuario || 'Jugador_Dev')
    .trim()
    .toLowerCase();

  const miCosmetics = useMemo(
    () => sanitizeCosmetics(cosmeticsMap[activeCosmeticsKey]),
    [cosmeticsMap, activeCosmeticsKey],
  );

  const handleSaveCosmetics = useCallback(
    (nextCosmetics: AvatarCosmetics) => {
      const sanitized = sanitizeCosmetics(nextCosmetics);
      setCosmeticsMap((prev) => {
        const nextMap = { ...prev, [activeCosmeticsKey]: sanitized };
        writeCosmeticsMap(nextMap);
        return nextMap;
      });
      showToast('NUEVO LOOK APLICADO A TU PERFIL', '#5C4B8A');
      agregarNotificacion('Personalizaste el aspecto y cosméticos de tu avatar.');
    },
    [activeCosmeticsKey, showToast, agregarNotificacion],
  );

  const cosmeticsProviderValue = useMemo(() => {
    const sessionDisplayKey = sessionUser?.displayName?.trim().toLowerCase();
    const sessionUserKey = sessionUser?.username?.trim().toLowerCase();
    return {
      resolveCosmetics(name?: string | null) {
        const clean = String(name || '').trim().toLowerCase();
        if (!clean) return null;
        if (cosmeticsMap[clean]) return sanitizeCosmetics(cosmeticsMap[clean]);
        if (
          sessionUserKey &&
          sessionDisplayKey &&
          clean === sessionDisplayKey &&
          cosmeticsMap[sessionUserKey]
        ) {
          return sanitizeCosmetics(cosmeticsMap[sessionUserKey]);
        }
        return null;
      },
    };
  }, [cosmeticsMap, sessionUser]);

  const handleSaveGuestProfile = useCallback(
    ({ handle, bio, specialties, technologies, availability }: GuestProfile & { handle: string }) => {
      if (handle) {
        const oldKey = aliasUsuario.trim().toLowerCase();
        const newKey = handle.trim().toLowerCase();
        if (oldKey !== newKey) {
          setCosmeticsMap((prev) => {
            if (!prev[oldKey] || prev[newKey]) return prev;
            const nextMap = { ...prev, [newKey]: prev[oldKey] };
            writeCosmeticsMap(nextMap);
            return nextMap;
          });
        }
        setAliasUsuario(handle);
        writeStorage('cheronix_alias', handle);
      }
      const nextProfile: GuestProfile = {
        bio: bio ?? '',
        specialties: Array.isArray(specialties) ? specialties : [],
        technologies: Array.isArray(technologies) ? technologies : [],
        availability: availability === 'ocupado' ? 'ocupado' : 'disponible',
      };
      setGuestProfile(nextProfile);
      writeStorage('cheronix_guest_profile', nextProfile);
      showToast('PERFIL ACTUALIZADO CORRECTAMENTE', '#2E8B75');
      agregarNotificacion('Actualizaste la información de tu perfil.');
    },
    [aliasUsuario, showToast, agregarNotificacion],
  );

  const handleCrear = useCallback(
    async (formValues: PostFormValues): Promise<boolean> => {
      const now = Date.now();
      if (now - lastPostAtRef.current < 4000) {
        showToast('ESPERA UNOS SEGUNDOS ANTES DE VOLVER A PUBLICAR', '#E6A13C');
        return false;
      }
      const autorFinal = (formValues?.autor || aliasUsuario).trim();
      if (!autorFinal || !String(formValues?.titulo || '').trim()) return false;
      const rawUrl = String(formValues?.url_descarga || '').trim();
      const urlSegura = rawUrl ? sanitizeSafeUrl(rawUrl) : '';
      if (rawUrl && !urlSegura) {
        showToast('ENLACE NO VÁLIDO: USA HTTP:// O HTTPS://', '#D95B43');
        return false;
      }
      lastPostAtRef.current = now;
      setPublicando(true);
      try {
        const payload = {
          accion: 'crear',
          autor: autorFinal,
          rol: formValues.rol,
          disponible: formValues.disponible,
          titulo: formValues.titulo.trim(),
          descripcion: String(formValues.descripcion || '').trim(),
          url_descarga: urlSegura || '',
          stack: String(formValues.stack || '').trim(),
        };
        const res = await fetch(API_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
          signal: AbortSignal.timeout(15000),
        });
        const rawNuevo: unknown = await res.json().catch(() => null);
        if (!res.ok) {
          const errParsed = LambdaErrorResponseSchema.safeParse(rawNuevo);
          showToast(
            errParsed.success && errParsed.data.error
              ? errParsed.data.error.toUpperCase()
              : 'NO SE PUDO PUBLICAR EN AWS LAMBDA',
            '#D95B43',
          );
          return false;
        }
        const parsedCreate = LambdaCreatePostResponseSchema.safeParse(rawNuevo);
        const deleteToken = parsedCreate.success ? parsedCreate.data.delete_token : undefined;
        const nuevo = normalizeCommunityPost(rawNuevo);
        if (nuevo && nuevo.id) {
          if (deleteToken) {
            savePostDeleteToken(nuevo.id, deleteToken);
          }
          const misIds = readStorage<Record<string, boolean>>('cheronix_my_post_ids', {});
          writeStorage('cheronix_my_post_ids', { ...misIds, [nuevo.id]: true });
          const nuevoMarcado: CommunityPost = { ...nuevo, creadoEnEsteNavegador: true };
          setPosts((prev) =>
            prev.some((p) => p.id === nuevoMarcado.id) ? prev : [nuevoMarcado, ...prev],
          );
          if (!sessionUser) {
            setAliasUsuario(autorFinal);
            writeStorage('cheronix_alias', autorFinal);
          }
          showToast('PUBLICACIÓN APROBADA Y PROTEGIDA CON CLAVE DE AUTORÍA', '#2E8B75');
          agregarNotificacion(`Publicaste "${nuevo.titulo}" y recibió revisión técnica.`);
          return true;
        }
        return false;
      } catch (err) {
        console.error('Error publicando:', err);
        setErrorRed(true);
        showToast(
          'SIN CONEXIÓN CON AWS LAMBDA: REVISA TU INTERNET (TU BORRADOR SIGUE INTACTO)',
          '#D95B43',
        );
        return false;
      } finally {
        setPublicando(false);
      }
    },
    [aliasUsuario, sessionUser, showToast, agregarNotificacion],
  );

  const handleVotar = useCallback(
    async (id: string, delta: number, criterio: string) => {
      const now = Date.now();
      if (now - (lastVoteAtRef.current[id] || 0) < 1200) {
        return;
      }
      const userKey = (sessionUser?.username || aliasUsuario || 'Jugador_Dev')
        .trim()
        .toLowerCase();
      const currentVotes = readStorage<Record<string, Record<string, string>>>(
        'cheronix_post_votes',
        {},
      );
      if (currentVotes[userKey]?.[id]) {
        showToast('YA REGISTRASTE TU VOTO EN ESTA PUBLICACIÓN', '#E6A13C');
        return;
      }
      lastVoteAtRef.current[id] = now;
      if (String(id).startsWith('seed-')) {
        const nextVotes = {
          ...currentVotes,
          [userKey]: { ...(currentVotes[userKey] || {}), [id]: criterio },
        };
        writeStorage('cheronix_post_votes', nextVotes);
        setPostVotesMap(nextVotes);
        setPosts((prev) =>
          prev.map((p) => (p.id === id ? { ...p, prestigio: (p.prestigio || 0) + delta } : p)),
        );
        const seedVotes = readStorage<Record<string, number>>('cheronix_seed_votes', {});
        seedVotes[id] = Number(seedVotes[id] || 0) + delta;
        writeStorage('cheronix_seed_votes', seedVotes);
        showToast(
          `${criterio.toUpperCase()} (${delta > 0 ? `+${delta}` : delta} XP)`,
          delta > 0 ? '#2E8B75' : '#D95B43',
        );
        return;
      }

      const prevVotes = currentVotes;
      const nextVotes = {
        ...currentVotes,
        [userKey]: { ...(currentVotes[userKey] || {}), [id]: criterio },
      };
      writeStorage('cheronix_post_votes', nextVotes);
      setPostVotesMap(nextVotes);
      setPosts((prev) =>
        prev.map((p) => (p.id === id ? { ...p, prestigio: (p.prestigio || 0) + delta } : p)),
      );

      const rollbackVote = () => {
        writeStorage('cheronix_post_votes', prevVotes);
        setPostVotesMap(prevVotes);
        setPosts((prev) =>
          prev.map((p) => (p.id === id ? { ...p, prestigio: (p.prestigio || 0) - delta } : p)),
        );
      };

      try {
        const voterToken = getOrCreateVoterToken();
        const res = await fetch(API_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ accion: 'votar', id, criterio, voter_token: voterToken }),
          signal: AbortSignal.timeout(10000),
        });
        const rawResp: unknown = await res.json().catch(() => null);
        if (res.status === 409) {
          // Sincroniza el bloqueo del servidor: mantiene la marca local para no repetir el intento
          setPosts((prev) =>
            prev.map((p) => (p.id === id ? { ...p, prestigio: (p.prestigio || 0) - delta } : p)),
          );
          showToast('YA REGISTRASTE TU VOTO EN ESTA PUBLICACIÓN', '#E6A13C');
          return;
        }
        if (!res.ok) {
          rollbackVote();
          const errParsed = LambdaErrorResponseSchema.safeParse(rawResp);
          showToast(
            errParsed.success && errParsed.data.error
              ? errParsed.data.error.toUpperCase()
              : 'NO SE PUDO REGISTRAR EL VOTO',
            '#D95B43',
          );
          return;
        }
        const parsedVote = LambdaVoteResponseSchema.safeParse(rawResp);
        if (parsedVote.success) {
          const exactScore = parsedVote.data.nuevo_prestigio;
          setPosts((prev) =>
            prev.map((p) => (p.id === id ? { ...p, prestigio: exactScore } : p)),
          );
        }
        showToast(
          `${criterio.toUpperCase()} (${delta > 0 ? `+${delta}` : delta} XP)`,
          delta > 0 ? '#2E8B75' : '#D95B43',
        );
      } catch (err) {
        console.error('Error votando:', err);
        rollbackVote();
        showToast('SIN CONEXIÓN PARA REGISTRAR EL VOTO', '#D95B43');
      }
    },
    [showToast, sessionUser, aliasUsuario],
  );

  const handleAddComentario = useCallback(
    (postId: string, autor: string, texto: string) => {
      const nuevo = {
        id: `${Date.now()}-${Math.random().toString(16).slice(2, 6)}`,
        autor,
        texto,
        fecha: new Date().toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' }),
      };
      setComentariosPorPost((prev) => {
        const next = {
          ...prev,
          [postId]: [...(prev[postId] || []), nuevo],
        };
        writeStorage('cheronix_comments', next);
        return next;
      });
      showToast('COMENTARIO PUBLICADO', '#5C4B8A');
    },
    [showToast],
  );

  const handleToggleGuardar = useCallback(
    (postId: string) => {
      setGuardados((prev) => {
        const existe = prev.includes(postId);
        const next = existe ? prev.filter((id) => id !== postId) : [postId, ...prev];
        writeStorage('cheronix_saved', next);
        showToast(
          existe ? 'PUBLICACIÓN QUITADA DE GUARDADOS' : 'PUBLICACIÓN GUARDADA EN TU COLECCIÓN',
          '#E6A13C',
        );
        return next;
      });
    },
    [showToast],
  );

  const handleCompartir = useCallback(
    async (post: CommunityPost) => {
      const enlace = `${window.location.origin}/perfil/${encodeURIComponent(post.autor)}`;
      try {
        await navigator.clipboard.writeText(enlace);
      } catch {
        // ignore
      }
      showToast(`ENLACE DE "${post.titulo}" COPIADO`, '#2E8B75');
    },
    [showToast],
  );

  const handleEliminarPost = useCallback(
    async (post: CommunityPost) => {
      if (!post) return;
      const key = postKey(post);
      const esSeed = !post.id || String(post.id).startsWith('seed-') || Boolean(post.esEjemplo);

      if (esSeed) {
        const deleted = readStorage<Record<string, boolean>>('cheronix_deleted_posts', {});
        const nextDeleted: Record<string, boolean> = {
          ...deleted,
          ...(post.id ? { [post.id]: true } : {}),
          ...(key ? { [key]: true } : {}),
        };
        writeStorage('cheronix_deleted_posts', nextDeleted);
        setPosts((prev) => prev.filter((p) => p.id !== post.id && postKey(p) !== key));
        showToast('PUBLICACIÓN DE EJEMPLO OCULTADA', '#D95B43');
        return;
      }

      const deleteToken = getPostDeleteToken(post.id);
      if (!deleteToken) {
        showToast('NO TIENES LA CLAVE DE AUTORÍA PARA ELIMINAR ESTA PUBLICACIÓN', '#D95B43');
        return;
      }

      try {
        const res = await fetch(API_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            accion: 'eliminar',
            id: post.id,
            delete_token: deleteToken,
          }),
          signal: AbortSignal.timeout(10000),
        });
        if (!res.ok && res.status !== 404) {
          const rawErr: unknown = await res.json().catch(() => null);
          const errParsed = LambdaErrorResponseSchema.safeParse(rawErr);
          showToast(
            errParsed.success && errParsed.data.error
              ? errParsed.data.error.toUpperCase()
              : 'EL SERVIDOR RECHAZÓ LA ELIMINACIÓN',
            '#D95B43',
          );
          return;
        }
        removePostDeleteToken(post.id);
        const deleted = readStorage<Record<string, boolean>>('cheronix_deleted_posts', {});
        writeStorage('cheronix_deleted_posts', { ...deleted, [post.id]: true, [key]: true });
        setPosts((prev) => prev.filter((p) => p.id !== post.id && postKey(p) !== key));
        showToast('PUBLICACIÓN ELIMINADA DEL MURO', '#D95B43');
      } catch (err) {
        console.error('Error eliminando publicación:', err);
        showToast('SIN CONEXIÓN PARA ELIMINAR LA PUBLICACIÓN', '#D95B43');
      }
    },
    [showToast],
  );

  const handleToggleSeguir = (autor: string) => {
    setSeguidos((prev) => {
      const nuevoEstado = !prev[autor];
      const next = { ...prev, [autor]: nuevoEstado };
      writeStorage('cheronix_follows', next);
      showToast(
        nuevoEstado
          ? `AHORA SIGUES A ${autor.toUpperCase()}`
          : `DEJASTE DE SEGUIR A ${autor.toUpperCase()}`,
        nuevoEstado ? '#2E8B75' : '#5C4B8A',
      );
      if (nuevoEstado) {
        agregarNotificacion(`Empezaste a seguir a ${autor}.`);
      }
      return next;
    });
  };

  const handleVotarPoll = (optionId: string) => {
    if (pollVotoUsuario === optionId) return;
    setPoll((prev) => {
      const nextOpciones = prev.opciones.map((o) => {
        if (o.id === optionId && pollVotoUsuario !== optionId) {
          return { ...o, votos: o.votos + 1 };
        }
        if (o.id === pollVotoUsuario && pollVotoUsuario !== optionId) {
          return { ...o, votos: Math.max(0, o.votos - 1) };
        }
        return o;
      });
      const updated = { ...prev, opciones: nextOpciones };
      writeStorage('cheronix_poll_data', updated);
      writeStorage('cheronix_poll_vote', optionId);
      return updated;
    });
    setPollVotoUsuario(optionId);
    showToast('VOTO REGISTRADO EN LA ENCUESTA', '#E6A13C');
  };

  const handleCrearDebate = ({
    autor,
    titulo,
    categoria,
    detalle,
  }: {
    autor: string;
    titulo: string;
    categoria: string;
    detalle: string;
  }) => {
    const nuevo: CommunityDebate = {
      id: `deb-${Date.now()}`,
      autor,
      titulo,
      categoria,
      detalle,
      votos: 1,
      hora: 'Justo ahora',
      respuestas: [],
    };
    const userKey = (sessionUser?.username || aliasUsuario || autor || 'Jugador_Dev')
      .trim()
      .toLowerCase();
    setDebateLikesMap((prevLikes) => {
      const nextLikes = {
        ...prevLikes,
        [userKey]: { ...(prevLikes[userKey] || {}), [nuevo.id]: true },
      };
      writeStorage('cheronix_debate_likes', nextLikes);
      return nextLikes;
    });
    setDebates((prev) => {
      const next = [nuevo, ...prev];
      writeStorage('cheronix_debates', next);
      return next;
    });
    showToast('DEBATE PUBLICADO EN LA COMUNIDAD', '#2E8B75');
  };

  const handleVotarDebate = (debateId: string) => {
    const userKey = (sessionUser?.username || aliasUsuario || 'Jugador_Dev')
      .trim()
      .toLowerCase();
    const yaDioLike = Boolean(debateLikesMap[userKey]?.[debateId]);

    setDebateLikesMap((prevLikes) => {
      const userLikes = { ...(prevLikes[userKey] || {}) };
      if (yaDioLike) {
        delete userLikes[debateId];
      } else {
        userLikes[debateId] = true;
      }
      const nextLikes = { ...prevLikes, [userKey]: userLikes };
      writeStorage('cheronix_debate_likes', nextLikes);
      return nextLikes;
    });

    setDebates((prev) => {
      const next = prev.map((d) =>
        d.id === debateId ? { ...d, votos: Math.max(0, d.votos + (yaDioLike ? -1 : 1)) } : d,
      );
      writeStorage('cheronix_debates', next);
      return next;
    });

    showToast(
      yaDioLike ? 'QUITASTE TU LIKE DEL DEBATE' : 'LIKE REGISTRADO (1 POR USUARIO)',
      yaDioLike ? '#5C4B8A' : '#2E8B75',
    );
  };

  const handleResponderDebate = (debateId: string, autor: string, texto: string) => {
    const resp = {
      id: `resp-${Date.now()}`,
      autor,
      texto,
      hora: 'Justo ahora',
    };
    setDebates((prev) => {
      const next = prev.map((d) =>
        d.id === debateId ? { ...d, respuestas: [...d.respuestas, resp] } : d,
      );
      writeStorage('cheronix_debates', next);
      return next;
    });
    showToast('RESPUESTA PUBLICADA EN EL DEBATE', '#5C4B8A');
  };

  const handleMarcarLeidas = useCallback(() => {
    setNotificaciones((prev) => {
      const next = prev.map((n) => ({ ...n, leida: true }));
      writeStorage('cheronix_notifications', next);
      return next;
    });
  }, []);

  const handleEnviarMensajeLaboral = (destinatario: string, _mensaje?: string) => {
    showToast(`PROPUESTA ENVIADA A ${destinatario.toUpperCase()}`, '#2E8B75');
    agregarNotificacion(`Enviaste una propuesta laboral a ${destinatario}.`);
  };

  const usuarioAutorActual = sessionUser?.username || aliasUsuario || 'Jugador_Dev';

  const evaluacionRetos = useMemo(
    () =>
      evaluarRetosUsuario({
        posts,
        comentariosPorPost,
        usuarioAutor: usuarioAutorActual,
      }),
    [posts, comentariosPorPost, usuarioAutorActual],
  );

  const retosCompletados = useMemo(() => {
    const mapa: Record<string, boolean> = {};
    evaluacionRetos.forEach((r) => {
      if (r.completado) mapa[r.id] = true;
    });
    return mapa;
  }, [evaluacionRetos]);

  const xpRetos = useMemo(
    () => evaluacionRetos.reduce((acc, r) => acc + (r.completado ? r.xp : 0), 0),
    [evaluacionRetos],
  );

  const rankingDevs = useMemo<DevRankingEntry[]>(() => {
    const mapa: Record<string, DevRankingEntry> = {};
    posts.forEach((p) => {
      const nombreVisible = (p.autor || 'Programador').trim() || 'Programador';
      const key = nombreVisible.toLowerCase();
      if (!mapa[key]) {
        mapa[key] = {
          autor: nombreVisible,
          rol: p.rol || 'Desarrollo de Software',
          disponible: p.disponible ?? true,
          xp: 0,
          proyectos: [],
          insignias: [],
        };
      }
      mapa[key].xp += Number(p.prestigio || 0);
      mapa[key].proyectos.push(p);
      if (p.auditoria?.insignia && !mapa[key].insignias.includes(p.auditoria.insignia)) {
        mapa[key].insignias.push(p.auditoria.insignia);
      }
    });

    const activeKey = usuarioAutorActual.trim().toLowerCase();
    if (activeKey && xpRetos > 0) {
      if (mapa[activeKey]) {
        mapa[activeKey].xp += xpRetos;
      } else {
        mapa[activeKey] = {
          autor: usuarioAutorActual.trim(),
          rol: guestProfile.specialties?.[0] || 'Desarrollo de Software',
          disponible: guestProfile.availability !== 'ocupado',
          xp: xpRetos,
          proyectos: [],
          insignias: [],
        };
      }
    }

    return Object.values(mapa).sort((a, b) => b.xp - a.xp);
  }, [posts, usuarioAutorActual, xpRetos, guestProfile.specialties, guestProfile.availability]);

  const categoriasDisponibles = useMemo(() => {
    const set = new Set(['Todos']);
    posts.forEach((p) => {
      if (p.rol) set.add(p.rol);
    });
    return Array.from(set);
  }, [posts]);

  const postsConBusquedaYCategoria = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    return posts.filter((p) => {
      if (filtroCategoria !== 'Todos' && p.rol !== filtroCategoria) return false;
      if (soloDisponibles && !p.disponible) return false;
      if (q) {
        const texto = `${p.titulo || ''} ${p.stack || ''} ${p.autor || ''} ${p.descripcion || ''}`.toLowerCase();
        if (!texto.includes(q)) return false;
      }
      return true;
    });
  }, [posts, filtroCategoria, soloDisponibles, busqueda]);

  const zonaCuarentena = useMemo(() => posts.filter((p) => (p.prestigio || 0) < 60), [posts]);
  const postsGuardados = useMemo(
    () => posts.filter((p) => guardados.includes(p.id)),
    [posts, guardados],
  );

  useEffect(() => {
    const userKey = usuarioAutorActual.trim().toLowerCase();
    if (!userKey) return;
    const acreditados = readStorage<
      Record<string, Record<string, { xp: number; creditedAt: string }>>
    >('cheronix_challenges_credited', {});
    const previosUsuario = acreditados[userKey] || {};
    const recienCompletados = evaluacionRetos.filter((r) => r.completado && !previosUsuario[r.id]);
    if (recienCompletados.length === 0) return;

    const ahora = new Date().toISOString();
    const nuevos: Record<string, { xp: number; creditedAt: string }> = {};
    recienCompletados.forEach((r) => {
      nuevos[r.id] = { xp: r.xp, creditedAt: ahora };
    });
    writeStorage('cheronix_challenges_credited', {
      ...acreditados,
      [userKey]: { ...previosUsuario, ...nuevos },
    });

    recienCompletados.forEach((r) => {
      showToast(`RETO COMPLETADO: ${r.titulo.toUpperCase()} (+${r.xp} XP)`, '#2E8B75');
      agregarNotificacion(`Completaste el reto "${r.titulo}" y recibiste +${r.xp} XP.`);
    });
  }, [evaluacionRetos, usuarioAutorActual, showToast, agregarNotificacion]);

  const miUsuario = useMemo<DevRankingEntry>(() => {
    if (sessionUser) {
      const enRanking = rankingDevs.find(
        (d) => d.autor.toLowerCase() === sessionUser.username.toLowerCase(),
      );
      return {
        autor: sessionUser.username,
        rol: sessionUser.specialties?.[0] || 'Desarrollo de Software',
        disponible: sessionUser.availability !== 'ocupado',
        xp: Math.max((sessionUser.xp || 0) + xpRetos, enRanking?.xp || 0),
        proyectos: enRanking?.proyectos || [],
        insignias: enRanking?.insignias || [],
        account: sessionUser,
      };
    }
    const existente = rankingDevs.find(
      (d) => d.autor.toLowerCase() === aliasUsuario.toLowerCase(),
    );
    if (existente) {
      return {
        ...existente,
        xp: existente.xp || 0,
        rol: guestProfile.specialties?.[0] || existente.rol,
        disponible: guestProfile.availability !== 'ocupado',
      };
    }
    return {
      autor: aliasUsuario || 'Jugador_Dev',
      rol: guestProfile.specialties?.[0] || 'Desarrollo de Software',
      disponible: guestProfile.availability !== 'ocupado',
      xp: xpRetos,
      proyectos: [],
      insignias: [],
    };
  }, [aliasUsuario, rankingDevs, sessionUser, guestProfile, xpRetos]);

  const navegar = useCallback(
    (pagina: PageId, param: string | null = null) => {
      if (
        pagina === 'dashboard' ||
        (pagina === 'perfil' && !param) ||
        (pagina === 'perfil' && param && param.toLowerCase() === miUsuario.autor.toLowerCase())
      ) {
        navigate('/mi-perfil');
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      const target =
        pagina === 'perfil' && param ? `/perfil/${encodeURIComponent(param)}` : `/${pagina}`;
      navigate(target);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [navigate, miUsuario.autor],
  );

  const devPerfilActual = useMemo(() => {
    if (route.pagina !== 'perfil') return null;
    const nombreObjetivo = route.perfil || miUsuario.autor;
    const encontrado = rankingDevs.find(
      (d) => d.autor.toLowerCase() === nombreObjetivo.toLowerCase(),
    );
    if (encontrado) return encontrado;
    if (nombreObjetivo.toLowerCase() === miUsuario.autor.toLowerCase()) return miUsuario;
    return null;
  }, [route, rankingDevs, miUsuario]);

  const seguidosCount = useMemo(
    () => Object.values(seguidos).filter(Boolean).length,
    [seguidos],
  );

  const handleToggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'day' ? 'night' : 'day'));
  }, []);

  const handleAbrirPerfil = useCallback((autor: string) => navegar('perfil', autor), [navegar]);
  const handleIrAMuro = useCallback(() => navegar('muro'), [navegar]);

  const emptyLikesMap = useMemo<Record<string, boolean>>(() => ({}), []);
  const misLikesDebatesActivos = useMemo<Record<string, boolean>>(() => {
    void postVotesMap;
    return debateLikesMap[activeCosmeticsKey] || emptyLikesMap;
  }, [debateLikesMap, activeCosmeticsKey, postVotesMap, emptyLikesMap]);

  return (
    <CosmeticsContext.Provider value={cosmeticsProviderValue}>
      <div
        data-theme={theme}
        className="relative min-h-screen retro-crt-bg text-[var(--text-main)] flex flex-col"
      >
        <div className="fixed inset-0 dp-tech-grid pointer-events-none" />

        <div className="relative z-10 flex-1 flex flex-col">
          <TopBars
            theme={theme}
            onToggleTheme={handleToggleTheme}
            busqueda={busqueda}
            setBusqueda={setBusqueda}
            paginaActual={route.pagina}
            onNavegar={navegar}
            miUsuario={miUsuario}
            sessionUser={sessionUser}
            onLogout={() => {
              void logout();
            }}
            notificaciones={notificaciones}
            onMarcarLeidas={handleMarcarLeidas}
          />

          <main className="max-w-[1440px] w-full mx-auto px-3 sm:px-5 py-5 flex-1 min-w-0">
            <Suspense
              fallback={
                <div className="retro-window p-6 text-center font-pixel text-xs">
                  CARGANDO PANTALLA...
                </div>
              }
            >
            {route.pagina === 'muro' && (
              <MuroPage
                miUsuario={miUsuario}
                sessionUser={sessionUser}
                publicando={publicando}
                onCrear={handleCrear}
                cargando={cargando}
                errorRed={errorRed}
                onReintentarCarga={() => {
                  void cargarPublicaciones();
                }}
                postsFiltrados={postsConBusquedaYCategoria}
                rankingDevs={rankingDevs}
                filtroCategoria={filtroCategoria}
                setFiltroCategoria={setFiltroCategoria}
                categoriasDisponibles={categoriasDisponibles}
                onAbrirPerfil={handleAbrirPerfil}
                onVotar={(id, delta, criterio) => {
                  void handleVotar(id, delta, criterio);
                }}
                comentariosPorPost={comentariosPorPost}
                onAddComentario={handleAddComentario}
                guardados={guardados}
                onToggleGuardar={handleToggleGuardar}
                onCompartir={(post) => {
                  void handleCompartir(post);
                }}
                onEliminar={(post) => {
                  void handleEliminarPost(post);
                }}
                seguidos={seguidos}
                onToggleSeguir={handleToggleSeguir}
                poll={poll}
                pollVotoUsuario={pollVotoUsuario}
                onVotarPoll={handleVotarPoll}
                onNavegar={navegar}
              />
            )}

            {route.pagina === 'proyectos' && (
              <ProyectosPage
                posts={postsConBusquedaYCategoria}
                rankingDevs={rankingDevs}
                miUsuarioNombre={miUsuario.autor}
                filtroCategoria={filtroCategoria}
                setFiltroCategoria={setFiltroCategoria}
                categoriasDisponibles={categoriasDisponibles}
                soloDisponibles={soloDisponibles}
                setSoloDisponibles={setSoloDisponibles}
                onAbrirPerfil={handleAbrirPerfil}
                onVotar={(id, delta, criterio) => {
                  void handleVotar(id, delta, criterio);
                }}
                comentariosPorPost={comentariosPorPost}
                onAddComentario={handleAddComentario}
                guardados={guardados}
                onToggleGuardar={handleToggleGuardar}
                onCompartir={(post) => {
                  void handleCompartir(post);
                }}
                onEliminar={(post) => {
                  void handleEliminarPost(post);
                }}
                onIrAMuro={handleIrAMuro}
              />
            )}

            {route.pagina === 'comunidad' && (
              <ComunidadPage
                miUsuarioNombre={miUsuario.autor}
                rankingDevs={rankingDevs}
                seguidos={seguidos}
                onToggleSeguir={handleToggleSeguir}
                onAbrirPerfil={(autor) => navegar('perfil', autor)}
                debates={debates}
                misLikesDebates={misLikesDebatesActivos}
                onCrearDebate={handleCrearDebate}
                onVotarDebate={handleVotarDebate}
                onResponderDebate={handleResponderDebate}
                poll={poll}
                pollVotoUsuario={pollVotoUsuario}
                onVotarPoll={handleVotarPoll}
              />
            )}

            {route.pagina === 'clasificacion' && (
              <ClasificacionPage
                rankingDevs={rankingDevs}
                onAbrirPerfil={(autor) => navegar('perfil', autor)}
              />
            )}

            {route.pagina === 'retos' && (
              <RetosPage
                evaluacionRetos={evaluacionRetos}
                onNavegar={navegar}
                onIrAMuro={() => navegar('muro')}
              />
            )}

            {route.pagina === 'mi-perfil' && (
              <MiPerfilPage
                miUsuario={miUsuario}
                guestProfile={guestProfile}
                onSaveGuestProfile={handleSaveGuestProfile}
                miCosmetics={miCosmetics}
                onSaveCosmetics={handleSaveCosmetics}
                seguidos={seguidos}
                seguidosCount={seguidosCount}
                postsGuardados={postsGuardados}
                retosCompletados={retosCompletados}
                notificaciones={notificaciones}
                rankingDevs={rankingDevs}
                onAbrirPerfil={(autor) => navegar('perfil', autor)}
                onVotar={(id, delta, criterio) => {
                  void handleVotar(id, delta, criterio);
                }}
                comentariosPorPost={comentariosPorPost}
                onAddComentario={handleAddComentario}
                guardados={guardados}
                onToggleGuardar={handleToggleGuardar}
                onCompartir={(post) => {
                  void handleCompartir(post);
                }}
                onEliminar={(post) => {
                  void handleEliminarPost(post);
                }}
                onNavegar={navegar}
                onShowToast={showToast}
                onAddNotificacion={agregarNotificacion}
              />
            )}

            {(route.pagina === 'cuarentena' || route.pagina === 'guardados') && (
              <ListaFiltradaPage
                modo={route.pagina}
                posts={route.pagina === 'cuarentena' ? zonaCuarentena : postsGuardados}
                rankingDevs={rankingDevs}
                miUsuarioNombre={miUsuario.autor}
                onAbrirPerfil={(autor) => navegar('perfil', autor)}
                onVotar={(id, delta, criterio) => {
                  void handleVotar(id, delta, criterio);
                }}
                comentariosPorPost={comentariosPorPost}
                onAddComentario={handleAddComentario}
                guardados={guardados}
                onToggleGuardar={handleToggleGuardar}
                onCompartir={(post) => {
                  void handleCompartir(post);
                }}
                onEliminar={(post) => {
                  void handleEliminarPost(post);
                }}
                onIrAMuro={() => navegar('muro')}
              />
            )}

            {route.pagina === 'dashboard' && <Navigate to="/mi-perfil" replace />}

            {route.pagina === 'perfil-editar' && (
              <ProtectedRoute>
                <EditarPerfilPage />
              </ProtectedRoute>
            )}

            {route.pagina === 'perfil' && !route.perfil && <Navigate to="/mi-perfil" replace />}

            {route.pagina === 'perfil' &&
              route.perfil &&
              (sessionUser &&
              route.perfil.toLowerCase() === sessionUser.username.toLowerCase() ? (
                <Navigate to="/mi-perfil" replace />
              ) : route.perfil.toLowerCase() === 'dummy1' ? (
                <CuentaPerfilPage />
              ) : (
                <PerfilPage
                  dev={devPerfilActual}
                  miUsuarioNombre={miUsuario.autor}
                  seguido={devPerfilActual ? Boolean(seguidos[devPerfilActual.autor]) : false}
                  onToggleSeguir={handleToggleSeguir}
                  onVolverMuro={() => navegar('muro')}
                  onAbrirPerfil={(autor) => navegar('perfil', autor)}
                  onVotar={(id, delta, criterio) => {
                    void handleVotar(id, delta, criterio);
                  }}
                  comentariosPorPost={comentariosPorPost}
                  onAddComentario={handleAddComentario}
                  guardados={guardados}
                  onToggleGuardar={handleToggleGuardar}
                  onCompartir={(post) => {
                    void handleCompartir(post);
                  }}
                  onEliminar={(post) => {
                    void handleEliminarPost(post);
                  }}
                  onEnviarMensajeLaboral={handleEnviarMensajeLaboral}
                />
              ))}
            </Suspense>
          </main>

          <footer className="border-t-2 border-[var(--border-ink)] bg-[var(--bg-card)] px-4 py-3 mt-6">
            <div className="max-w-[1440px] mx-auto flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-muted)]">
              <span className="font-pixel text-[10px] text-[var(--text-main)] inline-flex items-center gap-2">
                <BrandLogo className="w-7 h-7 border border-[var(--border-ink)] bg-[#1D1A29]" />
                <span>CHERO-NIX // COMUNIDAD DE DESARROLLO DE SOFTWARE</span>
              </span>
              <span>
                Portafolio interactivo, debates técnicos y reputación gamificada para programadores.
              </span>
            </div>
          </footer>
        </div>

        {toast && (
          <div
            role="status"
            className="retro-toast fixed bottom-5 right-5 z-50 retro-window px-3.5 py-2.5 flex items-center gap-2.5 max-w-sm"
          >
            <span
              style={{ backgroundColor: toast.accent }}
              className="w-4 h-4 border-2 border-[var(--border-ink)] shrink-0 inline-flex items-center justify-center"
            >
              <CheckCircle2 className="w-3 h-3 text-[#2B2638]" />
            </span>
            <span className="font-pixel text-[10px] leading-snug text-[var(--text-main)]">
              {toast.msg}
            </span>
          </div>
        )}
      </div>
    </CosmeticsContext.Provider>
  );
}
