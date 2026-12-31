import { LambdaPostRawSchema } from '../schemas/contracts';
import type { CommunityPost, TechnicalAuditResult } from '../types/domain';
import { auditarPublicacionTecnica, isMeaningfulProjectUrl } from './technicalAudit';

export const COMMUNITY_SEED_POSTS: CommunityPost[] = [
  {
    id: 'seed-valeria-zerotrust',
    autor: 'Valeria_SecOps',
    rol: 'Ciberseguridad',
    disponible: true,
    prestigio: 185,
    titulo: 'ZeroTrust-Scanner CLI para IAM',
    stack: 'Rust, AWS IAM, Docker, Linux',
    url_descarga: '',
    esEjemplo: true,
    snippet:
      '$ zerotrust-scan --profile prod --output sarif\n[OK] 14 roles auditados · 0 políticas con Action:"*" expuestas',
    descripcion:
      'Escáner CLI de permisos IAM y políticas con comodines peligrosos para cuentas AWS. Exporta reportes SARIF integrables en flujos de integración continua.',
    auditoria: {
      score: 91,
      insignia: 'SecOps Ninja',
      estado: 'LISTA BLANCA',
      diagnostico:
        'Detectado: vocabulario técnico sólido (aws, iam, docker, cli) y caso de uso claro en automatización preventiva. Para subir puntaje: enlazar repositorio público específico.',
    },
  },
  {
    id: 'seed-mateo-kubecost',
    autor: 'Mateo_CloudArch',
    rol: 'Operaciones y Nube',
    disponible: true,
    prestigio: 145,
    titulo: 'Hibernador de Entornos Dev en Kubernetes',
    stack: 'Go, Kubernetes, Terraform, AWS',
    url_descarga: '',
    esEjemplo: true,
    snippet:
      'schedule: "0 20 * * 1-5" # Escala réplicas dev a 0 fuera de horario\ntargetNamespaces: ["staging", "preview-*"]',
    descripcion:
      'Controlador ligero que apaga despliegues de pruebas fuera de horario laboral mediante anotaciones declarativas, reduciendo consumo innecesario en clústeres.',
    auditoria: {
      score: 86,
      insignia: 'Cloud Architect',
      estado: 'LISTA BLANCA',
      diagnostico:
        'Detectado: buen contexto arquitectónico, stack coherente (kubernetes, terraform, aws) y enfoque en eficiencia operativa.',
    },
  },
  {
    id: 'seed-camila-pixelsql',
    autor: 'Camila_FullStack',
    rol: 'Proyecto',
    disponible: false,
    prestigio: 115,
    titulo: 'Visualizador EXPLAIN ANALYZE para PostgreSQL',
    stack: 'React, TypeScript, PostgreSQL, Vite',
    url_descarga: '',
    esEjemplo: true,
    snippet:
      'SELECT * FROM orders WHERE status = $1; -- Seq Scan detectado (sugerencia: CREATE INDEX idx_orders_status)',
    descripcion:
      'Herramienta web para pegar planes de ejecución JSON de PostgreSQL y resaltar nodos con lecturas secuenciales costosas o filtros lentos.',
    auditoria: {
      score: 83,
      insignia: 'Constructor Verificado',
      estado: 'LISTA BLANCA',
      diagnostico:
        'Detectado: problema concreto de bases de datos (postgresql, react, typescript) y utilidad práctica directa.',
    },
  },
  {
    id: 'seed-andres-logparser',
    autor: 'Andres_Py',
    rol: 'Proyecto',
    disponible: true,
    prestigio: 42,
    titulo: 'Script básico para filtrar logs',
    stack: 'Python',
    url_descarga: '',
    esEjemplo: true,
    descripcion:
      'Script inicial en Python para buscar líneas con código 500 en un archivo de texto local.',
    auditoria: {
      score: 48,
      insignia: 'Borrador Técnico',
      estado: 'CUARENTENA',
      diagnostico:
        'Para subir puntaje: ampliar detalles de arquitectura o manejo de archivos grandes por streams y añadir enlace público al repositorio.',
    },
  },
];

function toSafeString(val: unknown, fallback = '', maxLen = 2000): string {
  if (typeof val === 'string') return val.trim().slice(0, maxLen);
  if (typeof val === 'number' || typeof val === 'boolean') {
    return String(val).trim().slice(0, maxLen);
  }
  if (Array.isArray(val)) {
    return val
      .map((item) =>
        typeof item === 'string' || typeof item === 'number' ? String(item).trim() : '',
      )
      .filter(Boolean)
      .join(', ')
      .slice(0, maxLen);
  }
  return fallback;
}

export function postKey(post: Partial<Pick<CommunityPost, 'autor' | 'titulo'>> | null | undefined): string {
  const autor = toSafeString(post?.autor, '', 60).toLowerCase();
  const titulo = toSafeString(post?.titulo, '', 160).toLowerCase();
  return `${autor}::${titulo}`;
}

export function normalizeCommunityPost(input: unknown): CommunityPost | null {
  if (!input || typeof input !== 'object') return null;
  const parsedZod = LambdaPostRawSchema.safeParse(input);
  const raw = (parsedZod.success ? parsedZod.data : input) as Record<string, unknown>;

  const titulo = toSafeString(raw.titulo, '', 160);
  const autor = toSafeString(raw.autor, 'Programador', 60) || 'Programador';
  const descripcion = toSafeString(raw.descripcion ?? raw.codigo, '', 2400);
  if (!titulo && !descripcion) return null;

  const id =
    toSafeString(raw.id, '', 120) ||
    `post-${autor.toLowerCase()}-${titulo.toLowerCase().slice(0, 32)}`;
  const rol = toSafeString(raw.rol, 'Proyecto', 60) || 'Proyecto';
  const stack = toSafeString(raw.stack, '', 240);
  const rawUrl = toSafeString(raw.url_descarga, '', 500);
  const url_descarga = isMeaningfulProjectUrl(rawUrl) ? rawUrl : '';

  const esSeed = Boolean(raw.esEjemplo) || id.startsWith('seed-');
  const evaluacionLocal = auditarPublicacionTecnica({
    titulo: titulo || 'Proyecto',
    descripcion,
    stack,
    url_descarga: rawUrl,
    rol,
  });

  let auditoria: TechnicalAuditResult = evaluacionLocal;
  if (raw.auditoria && typeof raw.auditoria === 'object' && !Array.isArray(raw.auditoria)) {
    const rawAudit = raw.auditoria as Record<string, unknown>;
    const rawScore = Number(rawAudit.score);
    const rawDiag = toSafeString(rawAudit.diagnostico, '', 500);
    const esFallbackGenerico =
      !esSeed &&
      rawScore === 88 &&
      rawDiag.includes('Proyecto funcional con stack moderno y listo para despliegue');

    if (esSeed || (!esFallbackGenerico && evaluacionLocal.score >= 35 && rawDiag.length >= 15)) {
      const score = Number.isFinite(rawScore)
        ? Math.max(1, Math.min(100, Math.round(rawScore)))
        : evaluacionLocal.score;
      auditoria = {
        score,
        insignia:
          toSafeString(rawAudit.insignia, evaluacionLocal.insignia, 60) ||
          evaluacionLocal.insignia,
        estado: toSafeString(
          rawAudit.estado,
          score >= 65 ? 'LISTA BLANCA' : 'CUARENTENA',
          40,
        ),
        diagnostico: rawDiag || evaluacionLocal.diagnostico,
      };
    }
  }

  const prestigioNum = Number(raw.prestigio);
  let prestigio = Number.isFinite(prestigioNum)
    ? Math.max(-500, Math.min(100000, prestigioNum))
    : evaluacionLocal.prestigioInicial;

  if (!esSeed && evaluacionLocal.score < 60 && prestigio >= 60) {
    prestigio = evaluacionLocal.prestigioInicial;
  }

  const snippet = toSafeString(raw.snippet, '', 800);

  return {
    id,
    autor,
    rol,
    disponible: raw.disponible === undefined ? true : Boolean(raw.disponible),
    prestigio,
    titulo: titulo || 'Proyecto Técnico',
    stack: stack || 'Software',
    url_descarga,
    descripcion,
    esEjemplo: esSeed,
    ...(snippet ? { snippet } : {}),
    auditoria,
  };
}

export function mergeCommunityPosts(
  apiPosts: unknown[] = [],
  seedVotes: Record<string, number> = {},
  deletedMap: Record<string, boolean> = {},
): CommunityPost[] {
  const seenIds = new Set<string>();
  const seenKeys = new Set<string>();
  const merged: CommunityPost[] = [];

  const isDeleted = (post: CommunityPost): boolean => {
    if (!deletedMap || typeof deletedMap !== 'object') return false;
    return Boolean((post.id && deletedMap[post.id]) || deletedMap[postKey(post)]);
  };

  if (Array.isArray(apiPosts)) {
    for (const rawPost of apiPosts) {
      const post = normalizeCommunityPost(rawPost);
      if (!post || isDeleted(post)) continue;
      const key = postKey(post);
      if ((post.id && seenIds.has(post.id)) || seenKeys.has(key)) continue;
      if (post.id) seenIds.add(post.id);
      seenKeys.add(key);
      merged.push(post);
    }
  }

  for (const seed of COMMUNITY_SEED_POSTS) {
    if (isDeleted(seed)) continue;
    const key = postKey(seed);
    if (seenIds.has(seed.id) || seenKeys.has(key)) continue;
    seenIds.add(seed.id);
    seenKeys.add(key);
    const delta = Number(seedVotes?.[seed.id] || 0);
    merged.push({
      ...seed,
      prestigio: (seed.prestigio || 0) + delta,
    });
  }

  return merged;
}
