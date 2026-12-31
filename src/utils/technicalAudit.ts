import type { TechnicalAuditResult } from '../types/domain';

const TECH_KEYWORDS = [
  'api', 'rest', 'graphql', 'grpc', 'websocket', 'jwt', 'oauth', 'cookie', 'bcrypt',
  'sql', 'postgres', 'postgresql', 'mysql', 'mongodb', 'redis', 'dynamodb', 'nosql',
  'aws', 'lambda', 'amplify', 's3', 'ec2', 'iam', 'cloudwatch', 'bedrock', 'cloud',
  'docker', 'kubernetes', 'k8s', 'terraform', 'ci/cd', 'pipeline', 'github actions', 'nginx', 'linux', 'bash',
  'react', 'vite', 'typescript', 'javascript', 'node', 'express', 'python', 'fastapi', 'django', 'rust', 'go',
  'arquitectura', 'microservicio', 'monolito', 'serverless', 'latencia', 'cache', 'caché', 'stream',
  'seguridad', 'xss', 'csrf', 'cifrado', 'vulnerabilidad', 'auditoría', 'permisos', 'rate limit',
  'test', 'pruebas', 'benchmark', 'rendimiento', 'cli', 'sdk', 'hook', 'estado', 'componentes', 'deploy', 'despliegue',
];

function isBareGenericHost(urlStr: string): boolean {
  if (!urlStr) return true;
  try {
    const u = new URL(urlStr);
    const host = u.hostname.replace(/^www\./i, '').toLowerCase();
    const pathClean = u.pathname.replace(/\/+$/g, '');
    if (
      (host === 'github.com' || host === 'gitlab.com' || host === 'bitbucket.org') &&
      pathClean.split('/').filter(Boolean).length < 2
    ) {
      return true;
    }
    if (host === 'example.com' || host.endsWith('.local')) {
      return true;
    }
    return false;
  } catch {
    return true;
  }
}

export function isMeaningfulProjectUrl(urlStr: unknown): boolean {
  if (!urlStr || typeof urlStr !== 'string') return false;
  const trimmed = urlStr.trim();
  if (!/^https?:\/\//i.test(trimmed)) return false;
  return !isBareGenericHost(trimmed);
}

function looksLikeGibberish(word: string): boolean {
  if (word.length >= 18 && !/[-_/.]/.test(word)) return true;
  if (/(.)\1{3,}/i.test(word)) return true;
  const letters = word.replace(/[^a-záéíóúüñ]/gi, '');
  if (letters.length >= 6 && !/[aeiouáéíóúü]/i.test(letters)) return true;
  return false;
}

export interface LocalTechnicalAudit extends TechnicalAuditResult {
  prestigioInicial: number;
}

export function auditarPublicacionTecnica({
  titulo = '',
  descripcion = '',
  stack = '',
  url_descarga = '',
  rol = 'Proyecto',
}: {
  titulo?: string;
  descripcion?: string;
  stack?: string;
  url_descarga?: string;
  rol?: string;
}): LocalTechnicalAudit {
  const cleanTitle = String(titulo || '').trim();
  const cleanDesc = String(descripcion || '').trim();
  const cleanStack = String(stack || '').trim();
  const fullText = `${cleanTitle} ${cleanDesc}`.toLowerCase();

  const words = cleanDesc
    .split(/\s+/)
    .map((w) =>
      w.replace(/^[^a-zA-Z0-9áéíóúüñÁÉÍÓÚÜÑ]+|[^a-zA-Z0-9áéíóúüñÁÉÍÓÚÜÑ]+$/g, ''),
    )
    .filter((w) => w.length >= 2);

  const wordCount = words.length;
  const uniqueWords = new Set(words.map((w) => w.toLowerCase()));
  const uniqueRatio = wordCount > 0 ? uniqueWords.size / wordCount : 0;
  const gibberishCount = words.filter(looksLikeGibberish).length;
  const isGibberish =
    wordCount === 0 ||
    gibberishCount / Math.max(1, wordCount) > 0.3 ||
    (wordCount >= 6 && uniqueRatio < 0.38);

  const matchedKeywords = TECH_KEYWORDS.filter((kw) => fullText.includes(kw));
  const stackItems = cleanStack
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  const stackMentionedInText = stackItems.filter((tech) =>
    fullText.includes(tech.toLowerCase().replace(/\.js$/i, '')),
  );

  const hasRealUrl = isMeaningfulProjectUrl(url_descarga);
  const hasBareUrl = Boolean(url_descarga && String(url_descarga).trim()) && !hasRealUrl;
  const hasStructure = /(^|\n)##\s+|\n[-*]\s+|```|`[^`\n]+`/m.test(cleanDesc);
  const titleWords = cleanTitle.split(/\s+/).filter((w) => w.length >= 2).length;

  // Caso 1: Texto basura, 1-6 palabras sueltas o relleno sin sentido
  if (isGibberish || wordCount < 7 || (wordCount < 14 && matchedKeywords.length === 0)) {
    const baseLow = isGibberish ? 14 : Math.min(32, 16 + wordCount * 2);
    const razonesFallo: string[] = [];
    if (isGibberish) {
      razonesFallo.push('texto sin estructura legible o repetitivo');
    } else {
      razonesFallo.push(
        `descripción demasiado breve (${wordCount} ${wordCount === 1 ? 'palabra' : 'palabras'})`,
      );
    }
    if (matchedKeywords.length === 0) {
      razonesFallo.push('sin detalles de implementación ni tecnologías en el texto');
    }
    if (!hasRealUrl) {
      razonesFallo.push(
        hasBareUrl ? 'enlace genérico sin repositorio real' : 'sin enlace a repo o demo',
      );
    }

    return {
      score: baseLow,
      insignia: 'Falta Contexto',
      estado: 'CUARENTENA',
      prestigioInicial: baseLow,
      diagnostico: `Revisión rechazada para Lista Blanca: ${razonesFallo.join(', ')}. Explica qué problema resuelve, cómo lo construiste y enlaza un repositorio específico.`,
    };
  }

  // Caso 2: Cálculo riguroso por señales reales en el contenido
  let score = 24;
  const fortalezas: string[] = [];
  const mejoras: string[] = [];

  if (wordCount >= 55) {
    score += 26;
    fortalezas.push(`explicación completa (${wordCount} palabras)`);
  } else if (wordCount >= 30) {
    score += 19;
    fortalezas.push(`buen contexto (${wordCount} palabras)`);
  } else if (wordCount >= 15) {
    score += 11;
    mejoras.push('ampliar detalles de arquitectura o casos de uso');
  } else {
    score += 5;
    mejoras.push('desarrollar más la explicación técnica');
  }

  if (matchedKeywords.length >= 5) {
    score += 22;
    fortalezas.push(`vocabulario técnico sólido (${matchedKeywords.slice(0, 4).join(', ')})`);
  } else if (matchedKeywords.length >= 2) {
    score += 14;
    fortalezas.push(`menciona conceptos clave (${matchedKeywords.slice(0, 3).join(', ')})`);
  } else if (matchedKeywords.length === 1) {
    score += 7;
    mejoras.push('detallar decisiones técnicas concretas (API, datos, seguridad o despliegue)');
  } else {
    mejoras.push('incluir detalles técnicos verificables en la descripción');
  }

  if (hasStructure) {
    score += 9;
    fortalezas.push('formato estructurado/código');
  } else {
    mejoras.push('usar secciones o bloques de código para mayor claridad');
  }
  if (titleWords >= 3 && !looksLikeGibberish(cleanTitle)) {
    score += 5;
  }

  if (stackItems.length > 0 && stackMentionedInText.length > 0) {
    score += 8;
  } else if (stackItems.length > 0) {
    score += 3;
  } else {
    mejoras.push('declarar el stack utilizado');
  }

  if (hasRealUrl) {
    score += 10;
    fortalezas.push('repositorio/demo específico enlazado');
  } else if (hasBareUrl) {
    mejoras.push(
      'apuntar el enlace a un repositorio concreto (usuario/proyecto), no a la portada genérica',
    );
  } else {
    mejoras.push('añadir enlace público al repositorio o demo');
  }

  const finalScore = Math.max(15, Math.min(97, Math.round(score)));
  const estado = finalScore >= 65 ? 'LISTA BLANCA' : 'CUARENTENA';
  const prestigioInicial = finalScore >= 80 ? 85 : finalScore >= 65 ? 68 : 38;

  let insignia = 'En Observación';
  if (finalScore >= 85) {
    if (rol === 'Ciberseguridad' || rol === 'SecOps') insignia = 'SecOps Ninja';
    else if (rol === 'Operaciones y Nube' || rol === 'DevOps') insignia = 'Cloud Architect';
    else insignia = 'Arquitectura Sólida';
  } else if (finalScore >= 65) {
    insignia = 'Constructor Verificado';
  } else {
    insignia = 'Borrador Técnico';
  }

  const resumenFortalezas =
    fortalezas.length > 0 ? `Detectado: ${fortalezas.join(', ')}. ` : '';
  const resumenMejoras =
    mejoras.length > 0
      ? `Para subir puntaje: ${mejoras.slice(0, 2).join(' y ')}.`
      : 'Cumple estándares altos de documentación.';

  return {
    score: finalScore,
    insignia,
    estado,
    prestigioInicial,
    diagnostico: `${resumenFortalezas}${resumenMejoras}`,
  };
}
