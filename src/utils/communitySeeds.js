export const COMMUNITY_SEED_POSTS = [
  {
    id: 'seed-valeria-zerotrust',
    autor: 'Valeria_SecOps',
    rol: 'SecOps',
    disponible: true,
    prestigio: 420,
    titulo: 'ZeroTrust-Scanner CLI',
    stack: 'Rust, AWS IAM, Docker, Linux',
    url_descarga: 'https://github.com',
    descripcion:
      'Escáner ultrarrápido de auditoría de permisos IAM y puertos expuestos para entornos multi-cuenta en AWS. Exporta reportes SARIF listos para pipelines CI/CD.',
    auditoria: {
      score: 96,
      insignia: 'SecOps Ninja',
      estado: 'LISTA BLANCA',
      diagnostico:
        'Arquitectura sólida de seguridad ofensiva y defensiva con alto impacto en entornos cloud.',
    },
  },
  {
    id: 'seed-mateo-kubecost',
    autor: 'Mateo_CloudArch',
    rol: 'DevOps',
    disponible: true,
    prestigio: 310,
    titulo: 'KubeCost-Optimizer Operator',
    stack: 'Go, Kubernetes, Terraform, AWS',
    url_descarga: 'https://github.com',
    descripcion:
      'Controlador ligero que hiberna nodos inactivos en clústeres de desarrollo fuera de horario laboral, reduciendo hasta un 45% el consumo mensual.',
    auditoria: {
      score: 92,
      insignia: 'Cloud Architect',
      estado: 'LISTA BLANCA',
      diagnostico:
        'Implementación eficiente de FinOps con automatización limpia sobre Kubernetes.',
    },
  },
  {
    id: 'seed-camila-pixelsql',
    autor: 'Camila_FullStack',
    rol: 'Proyecto',
    disponible: false,
    prestigio: 215,
    titulo: 'PixelSQL Query Inspector',
    stack: 'React, TypeScript, PostgreSQL, Vite',
    url_descarga: 'https://github.com',
    descripcion:
      'Inspector visual para analizar planes de ejecución EXPLAIN ANALYZE en PostgreSQL y detectar cuellos de botella en consultas complejas.',
    auditoria: {
      score: 89,
      insignia: 'Ship Fast',
      estado: 'LISTA BLANCA',
      diagnostico:
        'Excelente experiencia de desarrollador y utilidad directa para optimización de bases de datos.',
    },
  },
  {
    id: 'seed-elena-cssgrid',
    autor: 'Elena_React',
    rol: 'Logro',
    disponible: false,
    prestigio: 110,
    titulo: 'CSS Grid Retro Builder',
    stack: 'React, Tailwind CSS, Vite',
    url_descarga: 'https://github.com',
    descripcion:
      'Generador visual de layouts con bordes sólidos y exportación directa a clases de Tailwind para prototipado rápido.',
    auditoria: {
      score: 84,
      insignia: 'UI Crafter',
      estado: 'LISTA BLANCA',
      diagnostico:
        'Herramienta visual intuitiva con buena estructura de componentes en React.',
    },
  },
  {
    id: 'seed-sofia-dotfiles',
    autor: 'Sofia_Linux',
    rol: 'DevOps',
    disponible: true,
    prestigio: 95,
    titulo: 'Dotfiles-Ubuntu-Setup',
    stack: 'Bash, Linux, Docker, Git',
    url_descarga: 'https://github.com',
    descripcion:
      'Script automatizado para configurar un entorno de desarrollo limpio en Ubuntu con aliases, Docker y herramientas CLI esenciales en un comando.',
    auditoria: {
      score: 82,
      insignia: 'Shell Starter',
      estado: 'LISTA BLANCA',
      diagnostico:
        'Automatización práctica y reproducible para estaciones de trabajo Linux.',
    },
  },
  {
    id: 'seed-lucas-passentropy',
    autor: 'Lucas_Cyber',
    rol: 'SecOps',
    disponible: true,
    prestigio: 72,
    titulo: 'PassEntropy Checker',
    stack: 'Python, Cryptography, CLI',
    url_descarga: 'https://github.com',
    descripcion:
      'Analizador de entropía de contraseñas y detector básico de patrones predecibles para validar políticas de seguridad en formularios.',
    auditoria: {
      score: 79,
      insignia: 'Sec Rookie',
      estado: 'LISTA BLANCA',
      diagnostico:
        'Buena implementación de validación criptográfica básica con enfoque preventivo.',
    },
  },
  {
    id: 'seed-diego-taskarcade',
    autor: 'Diego_JS',
    rol: 'Proyecto',
    disponible: true,
    prestigio: 65,
    titulo: 'TaskArcade CLI',
    stack: 'Node.js, JavaScript, JSON',
    url_descarga: 'https://github.com',
    descripcion:
      'Gestor de tareas por consola con barras de progreso retro y recordatorios diarios guardado en archivos locales.',
    auditoria: {
      score: 76,
      insignia: 'First Commit',
      estado: 'LISTA BLANCA',
      diagnostico:
        'Código limpio y funcional ideal para automatización personal en terminal.',
    },
  },
  {
    id: 'seed-andres-logparser',
    autor: 'Andres_Py',
    rol: 'Proyecto',
    disponible: true,
    prestigio: 55,
    titulo: 'LogParser Express',
    stack: 'Python, Regex, CSV',
    url_descarga: 'https://github.com',
    descripcion:
      'Script ligero para filtrar errores HTTP 404 y 500 desde logs de servidores Nginx y exportarlos a reportes CSV.',
    auditoria: {
      score: 68,
      insignia: 'Bug Catcher',
      estado: 'EN OBSERVACIÓN',
      diagnostico:
        'Funcional para archivos pequeños; se recomienda optimizar lectura por streams para logs pesados.',
    },
  },
];

function toSafeString(val, fallback = '', maxLen = 2000) {
  if (typeof val === 'string') return val.trim().slice(0, maxLen);
  if (typeof val === 'number' || typeof val === 'boolean') {
    return String(val).trim().slice(0, maxLen);
  }
  if (Array.isArray(val)) {
    return val
      .map((item) => (typeof item === 'string' || typeof item === 'number' ? String(item).trim() : ''))
      .filter(Boolean)
      .join(', ')
      .slice(0, maxLen);
  }
  return fallback;
}

export function normalizeCommunityPost(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const titulo = toSafeString(raw.titulo, '', 160);
  const autor = toSafeString(raw.autor, 'Programador', 60) || 'Programador';
  const descripcion = toSafeString(raw.descripcion ?? raw.codigo, '', 2400);
  if (!titulo && !descripcion) return null;

  const prestigioNum = Number(raw.prestigio);
  const prestigio = Number.isFinite(prestigioNum) ? Math.max(-500, Math.min(100000, prestigioNum)) : 0;

  let auditoria;
  if (raw.auditoria && typeof raw.auditoria === 'object' && !Array.isArray(raw.auditoria)) {
    const rawScore = Number(raw.auditoria.score);
    auditoria = {
      score: Number.isFinite(rawScore) ? Math.max(0, Math.min(100, Math.round(rawScore))) : 75,
      insignia: toSafeString(raw.auditoria.insignia, 'Constructor Verificado', 60) || 'Constructor Verificado',
      estado: toSafeString(raw.auditoria.estado, prestigio >= 60 ? 'LISTA BLANCA' : 'CUARENTENA', 40),
      diagnostico: toSafeString(
        raw.auditoria.diagnostico,
        'Análisis técnico completado sobre descripción, stack y repositorio.',
        500
      ),
    };
  }

  return {
    id: toSafeString(raw.id, '', 120) || `post-${autor.toLowerCase()}-${titulo.toLowerCase().slice(0, 32)}`,
    autor,
    rol: toSafeString(raw.rol, 'Proyecto', 60) || 'Proyecto',
    disponible: raw.disponible === undefined ? true : Boolean(raw.disponible),
    prestigio,
    titulo: titulo || 'Proyecto Técnico',
    stack: toSafeString(raw.stack, 'Software, Código Abierto', 240) || 'Software, Código Abierto',
    url_descarga: toSafeString(raw.url_descarga, '', 500),
    descripcion,
    ...(auditoria ? { auditoria } : {}),
  };
}

function postKey(post) {
  const autor = toSafeString(post?.autor, '', 60).toLowerCase();
  const titulo = toSafeString(post?.titulo, '', 160).toLowerCase();
  return `${autor}::${titulo}`;
}

export function mergeCommunityPosts(apiPosts = [], seedVotes = {}) {
  const seenIds = new Set();
  const seenKeys = new Set();
  const merged = [];

  if (Array.isArray(apiPosts)) {
    for (const rawPost of apiPosts) {
      const post = normalizeCommunityPost(rawPost);
      if (!post) continue;
      const key = postKey(post);
      if ((post.id && seenIds.has(post.id)) || seenKeys.has(key)) continue;
      if (post.id) seenIds.add(post.id);
      seenKeys.add(key);
      merged.push(post);
    }
  }

  for (const seed of COMMUNITY_SEED_POSTS) {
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
