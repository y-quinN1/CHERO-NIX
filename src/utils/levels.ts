import type {
  CommentsByPost,
  CommunityDebate,
  CommunityPoll,
  CommunityPost,
  EvaluatedChallenge,
  LevelProgress,
  WeeklyChallenge,
} from '../types/domain';

export const XP_LEVEL_FACTOR = 25;

export function totalXpForLevel(level: number): number {
  const n = Math.max(1, Math.floor(Number(level) || 1));
  if (n <= 1) return 0;
  return XP_LEVEL_FACTOR * (n - 1) * (n - 1);
}

export function nivelDesdeXp(xp: number): number {
  const safe = Math.max(0, Number(xp) || 0);
  return 1 + Math.floor(Math.sqrt(safe / XP_LEVEL_FACTOR));
}

export function tituloDeNivel(nivel: number): string {
  if (nivel >= 80) return 'Leyenda Principal';
  if (nivel >= 60) return 'Arquitecto Sénior';
  if (nivel >= 30) return 'Constructor Intermedio';
  if (nivel >= 10) return 'Aprendiz Destacado';
  return 'Aprendiz Jugador 1';
}

export function badgeDeNivel(nivel: number): { badgeBg: string; badgeText: string } {
  if (nivel >= 80) return { badgeBg: '#E6A13C', badgeText: '#2B2638' };
  if (nivel >= 60) return { badgeBg: '#5C4B8A', badgeText: '#FBF8F1' };
  if (nivel >= 30) return { badgeBg: '#313E5E', badgeText: '#FBF8F1' };
  return { badgeBg: '#2E8B75', badgeText: '#FBF8F1' };
}

export const calcularNivel = (xp: number): LevelProgress => {
  const seguro = Math.max(0, Number(xp) || 0);
  const nivel = nivelDesdeXp(seguro);
  const xpActualNivel = totalXpForLevel(nivel);
  const xpSiguiente = totalXpForLevel(nivel + 1);
  const tramo = Math.max(1, xpSiguiente - xpActualNivel);
  const progreso = Math.max(
    0,
    Math.min(100, Math.round(((seguro - xpActualNivel) / tramo) * 100)),
  );
  return {
    nivel,
    titulo: tituloDeNivel(nivel),
    ...badgeDeNivel(nivel),
    progreso,
    xp: seguro,
    xpActualNivel,
    xpSiguiente,
    xpFaltante: Math.max(0, xpSiguiente - seguro),
  };
};

export const RETRO_PALETTE = [
  { name: 'Crema Carcasa', hex: '#EDE5D5' },
  { name: 'Marfil Cartucho', hex: '#FBF8F1' },
  { name: 'Índigo Gabinete', hex: '#313E5E' },
  { name: 'Ámbar Ficha', hex: '#E6A13C' },
  { name: 'Coral Botón', hex: '#D95B43' },
  { name: 'Esmeralda CRT', hex: '#2E8B75' },
  { name: 'Púrpura Consola', hex: '#5C4B8A' },
] as const;

export const CATEGORIAS_PUBLICACION = [
  { label: 'Proyecto', value: 'Proyecto' },
  { label: 'Logro', value: 'Logro' },
  { label: 'Nube y DevOps', value: 'Operaciones y Nube' },
  { label: 'Seguridad', value: 'Ciberseguridad' },
  { label: 'IA y Datos', value: 'IA y Datos' },
] as const;

export const WEEKLY_CHALLENGES: WeeklyChallenge[] = [
  {
    id: 'reto-codigo-limpio',
    titulo: 'Maratón de Código Abierto',
    categoria: 'Desarrollo',
    recompensa: '+50 XP',
    xp: 50,
    objetivo: 1,
    accionLabel: 'IR A PUBLICAR',
    accionRuta: 'muro',
    desc: 'Comparte una herramienta, librería o demo funcional con repositorio público y guía de uso.',
  },
  {
    id: 'reto-cero-fallos',
    titulo: 'Escudo Cero Vulnerabilidades',
    categoria: 'Ciberseguridad',
    recompensa: '+35 XP',
    xp: 35,
    objetivo: 1,
    accionLabel: 'IR A PUBLICAR',
    accionRuta: 'muro',
    desc: 'Consigue 80+ puntos en la revisión técnica automática en LISTA BLANCA sin reportes de fallos.',
  },
  {
    id: 'reto-mentor-comunidad',
    titulo: 'Revisor de la Comunidad',
    categoria: 'Comunidad',
    recompensa: '+20 XP',
    xp: 20,
    objetivo: 3,
    accionLabel: 'EXPLORAR PROYECTOS',
    accionRuta: 'proyectos',
    desc: 'Evalúa y deja comentarios constructivos en al menos 3 proyectos de otros desarrolladores.',
  },
  {
    id: 'reto-arquitectura',
    titulo: 'Despliegue Multiplataforma',
    categoria: 'Operaciones y Nube',
    recompensa: '+40 XP',
    xp: 40,
    objetivo: 1,
    accionLabel: 'IR A PUBLICAR',
    accionRuta: 'muro',
    desc: 'Publica un proyecto contenedorizado o automatizado con Docker, CI/CD, Terraform, Kubernetes, AWS o Cloud.',
  },
];

const CLOUD_DEVOPS_STACK_RE = /(docker|ci\/cd|terraform|kubernetes|aws|cloud)/i;

export function evaluarRetosUsuario({
  posts = [],
  comentariosPorPost = {},
  usuarioAutor = '',
}: {
  posts?: CommunityPost[];
  comentariosPorPost?: CommentsByPost;
  usuarioAutor?: string;
}): EvaluatedChallenge[] {
  const usuarioLower = String(usuarioAutor || '').trim().toLowerCase();
  const postPorId = new Map<string, CommunityPost>();
  const misPosts: CommunityPost[] = [];

  for (const post of posts) {
    if (!post) continue;
    if (post.id) postPorId.set(post.id, post);
    const autorLower = String(post.autor || '').trim().toLowerCase();
    if (usuarioLower && autorLower === usuarioLower) {
      misPosts.push(post);
    }
  }

  let comentariosEnOtros = 0;
  if (usuarioLower && comentariosPorPost && typeof comentariosPorPost === 'object') {
    for (const [postId, lista] of Object.entries(comentariosPorPost)) {
      if (!Array.isArray(lista) || lista.length === 0) continue;
      const post = postPorId.get(postId);
      const autorPost = String(post?.autor || '').trim().toLowerCase();
      if (!autorPost || autorPost === usuarioLower) continue;
      for (const comentario of lista) {
        const autorCom = String(comentario?.autor || '').trim().toLowerCase();
        if (autorCom === usuarioLower) {
          comentariosEnOtros += 1;
        }
      }
    }
  }

  return WEEKLY_CHALLENGES.map((reto) => {
    let conteo = 0;
    if (reto.id === 'reto-codigo-limpio') {
      conteo = misPosts.filter(
        (p) =>
          /^https?:\/\//i.test(String(p.url_descarga || '').trim()) &&
          String(p.descripcion || '').trim().length >= 10,
      ).length;
    } else if (reto.id === 'reto-cero-fallos') {
      conteo = misPosts.filter(
        (p) =>
          String(p.auditoria?.estado || '').trim().toUpperCase() === 'LISTA BLANCA' &&
          Number(p.auditoria?.score || 0) >= 80,
      ).length;
    } else if (reto.id === 'reto-mentor-comunidad') {
      conteo = comentariosEnOtros;
    } else if (reto.id === 'reto-arquitectura') {
      conteo = misPosts.filter((p) => {
        const tagsStr = Array.isArray(p.tags) ? p.tags.join(' ') : '';
        const stackStr = `${p.stack || ''} ${tagsStr}`;
        return CLOUD_DEVOPS_STACK_RE.test(stackStr);
      }).length;
    }

    const objetivo = reto.objetivo || 1;
    const actual = Math.min(conteo, objetivo);
    const completado = conteo >= objetivo;
    const porcentaje = Math.min(100, Math.round((actual / objetivo) * 100));

    return {
      ...reto,
      actual,
      objetivo,
      porcentaje,
      completado,
    };
  });
}

export const INITIAL_POLL: CommunityPoll = {
  pregunta: '¿Qué tecnología priorizas para nuevos proyectos backend en 2026?',
  opciones: [
    { id: 'ts-node', label: 'TypeScript / Node.js', votos: 14 },
    { id: 'python-api', label: 'Python (FastAPI / Django)', votos: 12 },
    { id: 'go-rust', label: 'Go o Rust de alto rendimiento', votos: 9 },
    { id: 'java-csharp', label: 'Java / C# empresarial', votos: 7 },
  ],
};

export const INITIAL_DEBATES: CommunityDebate[] = [
  {
    id: 'debate-monolito',
    autor: 'Elena_Arquitectura',
    titulo: '¿Monolito modular o microservicios al arrancar un producto nuevo?',
    categoria: 'Arquitectura',
    detalle:
      'Muchos equipos pequeños dividen servicios demasiado pronto y multiplican la complejidad operativa. ¿En qué momento justifican ustedes dar el salto a microservicios?',
    votos: 18,
    hora: 'Hace 2 h',
    respuestas: [
      {
        id: 'r1',
        autor: 'Mateo_Backend',
        texto:
          'Monolito modular primero siempre. Separar módulos bien delimitados te deja extraer servicios luego sin dolor.',
        hora: 'Hace 1 h',
      },
      {
        id: 'r2',
        autor: 'Sofia_Nube',
        texto:
          'Totalmente de acuerdo. Solo separaría desde el día uno un worker pesado de procesamiento asíncrono.',
        hora: 'Hace 40 min',
      },
    ],
  },
  {
    id: 'debate-testing',
    autor: 'Carlos_SecOps',
    titulo: '¿Qué pruebas les dan más confianza real antes de pasar a producción?',
    categoria: 'Calidad y Seguridad',
    detalle:
      'Entre pruebas unitarias, integración con contenedores efímeros y análisis estático de seguridad, ¿cuál es su mínimo indispensable en cada fusión de código?',
    votos: 12,
    hora: 'Hace 5 h',
    respuestas: [
      {
        id: 'r3',
        autor: 'Lucia_QA',
        texto:
          'Pruebas de integración sobre flujos críticos + escaneo de dependencias y secretos en el flujo de integración continua.',
        hora: 'Hace 3 h',
      },
    ],
  },
];

export interface RangoGuiaItem {
  nivel: number;
  minXp: number;
  titulo: string;
  desc: string;
  color: string;
  text: string;
}

export const RANGOS_GUIA: RangoGuiaItem[] = [
  {
    nivel: 1,
    minXp: totalXpForLevel(1),
    titulo: 'Aprendiz Jugador 1',
    desc: 'Primeros cartuchos publicados. XP total = 25 × (nivel − 1)².',
    color: '#2E8B75',
    text: '#FBF8F1',
  },
  {
    nivel: 10,
    minXp: totalXpForLevel(10),
    titulo: 'Aprendiz Destacado',
    desc: 'Constancia en retos y primeros logros de la máquina.',
    color: '#2E8B75',
    text: '#FBF8F1',
  },
  {
    nivel: 30,
    minXp: totalXpForLevel(30),
    titulo: 'Constructor Intermedio',
    desc: 'Proyectos validados y participación técnica regular.',
    color: '#313E5E',
    text: '#FBF8F1',
  },
  {
    nivel: 60,
    minXp: totalXpForLevel(60),
    titulo: 'Arquitecto Sénior',
    desc: 'Rango de la cuenta DEMO (nivel 67) y perfiles de alto impacto.',
    color: '#5C4B8A',
    text: '#FBF8F1',
  },
  {
    nivel: 80,
    minXp: totalXpForLevel(80),
    titulo: 'Leyenda Principal',
    desc: 'Élite del Salón de la Fama. El nivel se calcula solo en el servidor.',
    color: '#E6A13C',
    text: '#2B2638',
  },
];
