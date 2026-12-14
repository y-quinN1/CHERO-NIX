/**
 * CHERO-NIX — Función Serverless AWS Lambda (Node.js 20.x / 22.x)
 * Tabla Amazon DynamoDB: process.env.DYNAMODB_TABLE || 'DevsocialPosting'
 *
 * Política IAM mínima recomendada para el rol de ejecución:
 * - dynamodb:Scan, dynamodb:GetItem, dynamodb:PutItem, dynamodb:UpdateItem, dynamodb:DeleteItem
 *   sobre arn:aws:dynamodb:*:*:table/DevsocialPosting
 */

import crypto from 'node:crypto';
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import {
  DeleteCommand,
  DynamoDBDocumentClient,
  GetCommand,
  PutCommand,
  ScanCommand,
  UpdateCommand,
} from '@aws-sdk/lib-dynamodb';

const TABLE_NAME = process.env.DYNAMODB_TABLE || 'DevsocialPosting';
const ALLOWED_ORIGIN = process.env.CORS_ORIGIN || '*';

const ddb = DynamoDBDocumentClient.from(new DynamoDBClient({}));

const CRITERIO_PUNTOS = Object.freeze({
  'Innovación': 15,
  'Arquitectura y Seguridad': 15,
  'Experiencia de Usuario': 1,
  'Fallo o Riesgo': -15,
});

const ROLES_PERMITIDOS = new Set([
  'Proyecto',
  'Logro',
  'Operaciones y Nube',
  'Ciberseguridad',
  'IA y Datos',
  'DevOps',
  'SecOps',
]);

const TECH_KEYWORDS = [
  'api', 'rest', 'graphql', 'jwt', 'oauth', 'cookie', 'bcrypt',
  'sql', 'postgres', 'postgresql', 'mysql', 'mongodb', 'redis', 'dynamodb', 'nosql',
  'aws', 'lambda', 'amplify', 's3', 'ec2', 'iam', 'cloudwatch', 'bedrock', 'cloud',
  'docker', 'kubernetes', 'k8s', 'terraform', 'ci/cd', 'pipeline', 'nginx', 'linux', 'bash',
  'react', 'vite', 'typescript', 'javascript', 'node', 'express', 'python', 'fastapi', 'rust', 'go',
  'arquitectura', 'microservicio', 'monolito', 'serverless', 'latencia', 'cache', 'stream',
  'seguridad', 'xss', 'csrf', 'cifrado', 'vulnerabilidad', 'permisos', 'rate limit',
  'test', 'pruebas', 'rendimiento', 'cli', 'sdk', 'deploy', 'despliegue',
];

function cleanText(value, maxLen) {
  if (typeof value !== 'string') return '';
  let out = '';
  for (let i = 0; i < value.length; i += 1) {
    const code = value.charCodeAt(i);
    if (code >= 32 || code === 9 || code === 10 || code === 13) {
      out += value[i];
    }
  }
  return out.trim().slice(0, maxLen);
}

function validateSafeHttpUrl(raw) {
  const clean = cleanText(raw, 500);
  if (!clean) return '';
  try {
    const parsed = new URL(clean);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null;
    const host = parsed.hostname.replace(/^www\./i, '').toLowerCase();
    const parts = parsed.pathname.replace(/\/+$/g, '').split('/').filter(Boolean);
    if ((host === 'github.com' || host === 'gitlab.com') && parts.length < 2) {
      return '';
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

function looksLikeGibberish(word) {
  if (word.length >= 18 && !/[-_/.]/.test(word)) return true;
  if (/(.)\1{3,}/i.test(word)) return true;
  const letters = word.replace(/[^a-záéíóúüñ]/gi, '');
  if (letters.length >= 6 && !/[aeiouáéíóúü]/i.test(letters)) return true;
  return false;
}

function evaluarRevisionTecnica({ titulo, descripcion, stack, urlDescarga, rol }) {
  const fullText = `${titulo} ${descripcion}`.toLowerCase();
  const words = descripcion.split(/\s+/).filter((w) => w.length >= 2);
  const wordCount = words.length;
  const uniqueRatio = wordCount > 0 ? new Set(words.map((w) => w.toLowerCase())).size / wordCount : 0;
  const gibberishCount = words.filter(looksLikeGibberish).length;
  const isGibberish =
    wordCount === 0 ||
    gibberishCount / Math.max(1, wordCount) > 0.3 ||
    (wordCount >= 6 && uniqueRatio < 0.38);

  const matchedKeywords = TECH_KEYWORDS.filter((kw) => fullText.includes(kw));

  if (isGibberish || wordCount < 7 || (wordCount < 14 && matchedKeywords.length === 0)) {
    const lowScore = isGibberish ? 14 : Math.min(32, 16 + wordCount * 2);
    return {
      score: lowScore,
      insignia: 'Falta Contexto',
      estado: 'CUARENTENA',
      prestigioInicial: lowScore,
      diagnostico: `Revisión rechazada para Lista Blanca: descripción insuficiente (${wordCount} palabras) o sin contexto técnico verificable. Explica arquitectura, problema resuelto y enlaza un repositorio específico.`,
    };
  }

  let score = 24;
  const fortalezas = [];
  const mejoras = [];

  if (wordCount >= 55) {
    score += 26;
    fortalezas.push(`explicación completa (${wordCount} palabras)`);
  } else if (wordCount >= 30) {
    score += 19;
    fortalezas.push(`buen contexto (${wordCount} palabras)`);
  } else if (wordCount >= 15) {
    score += 11;
    mejoras.push('ampliar detalles de arquitectura');
  } else {
    score += 5;
  }

  if (matchedKeywords.length >= 5) {
    score += 22;
    fortalezas.push(`vocabulario técnico sólido (${matchedKeywords.slice(0, 4).join(', ')})`);
  } else if (matchedKeywords.length >= 2) {
    score += 14;
    fortalezas.push(`conceptos clave (${matchedKeywords.slice(0, 3).join(', ')})`);
  } else if (matchedKeywords.length === 1) {
    score += 7;
  } else {
    mejoras.push('detallar implementación técnica');
  }

  if (/(^|\n)##\s+|\n[-*]\s+|```|`[^`\n]+`/m.test(descripcion)) {
    score += 9;
    fortalezas.push('formato estructurado/código');
  }
  if (titulo.split(/\s+/).filter((w) => w.length >= 2).length >= 3) {
    score += 5;
  }

  const stackItems = stack.split(',').map((s) => s.trim()).filter(Boolean);
  if (stackItems.length > 0) score += 6;

  if (urlDescarga) {
    score += 12;
    fortalezas.push('repositorio/demo verificable');
  } else {
    mejoras.push('añadir enlace público específico (usuario/repo)');
  }

  const finalScore = Math.max(15, Math.min(97, Math.round(score)));
  const estado = finalScore >= 65 ? 'LISTA BLANCA' : 'CUARENTENA';
  const prestigioInicial = finalScore >= 80 ? 85 : finalScore >= 65 ? 68 : 38;

  let insignia = 'Borrador Técnico';
  if (finalScore >= 85) {
    if (rol === 'Ciberseguridad' || rol === 'SecOps') insignia = 'SecOps Ninja';
    else if (rol === 'Operaciones y Nube' || rol === 'DevOps') insignia = 'Cloud Architect';
    else insignia = 'Arquitectura Sólida';
  } else if (finalScore >= 65) {
    insignia = 'Constructor Verificado';
  }

  const diagFort = fortalezas.length ? `Detectado: ${fortalezas.join(', ')}. ` : '';
  const diagMej = mejoras.length ? `Para subir puntaje: ${mejoras.slice(0, 2).join(' y ')}.` : 'Cumple estándares altos.';

  return {
    score: finalScore,
    insignia,
    estado,
    prestigioInicial,
    diagnostico: `${diagFort}${diagMej}`,
  };
}

function jsonResponse(statusCode, payload) {
  return {
    statusCode,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Access-Control-Allow-Origin': ALLOWED_ORIGIN,
      'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
      'X-Content-Type-Options': 'nosniff',
    },
    body: JSON.stringify(payload),
  };
}

export const handler = async (event) => {
  const method = event?.requestContext?.http?.method || event?.httpMethod || 'GET';

  if (method === 'OPTIONS') {
    return jsonResponse(204, {});
  }

  try {
    if (method === 'GET') {
      const result = await ddb.send(new ScanCommand({ TableName: TABLE_NAME, Limit: 80 }));
      const items = Array.isArray(result.Items) ? result.Items : [];
      items.sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
      return jsonResponse(200, items);
    }

    if (method !== 'POST') {
      return jsonResponse(405, { error: 'Método no permitido.' });
    }

    const rawBody = typeof event.body === 'string' ? event.body : '{}';
    if (rawBody.length > 16384) {
      return jsonResponse(413, { error: 'Payload demasiado grande.' });
    }

    let body;
    try {
      body = JSON.parse(rawBody);
    } catch {
      return jsonResponse(400, { error: 'JSON inválido.' });
    }

    if (body.accion === 'eliminar') {
      const id = cleanText(body.id, 120);
      const autorSolicitante = cleanText(body.autor, 60).toLowerCase();
      if (!id || !autorSolicitante) {
        return jsonResponse(400, { error: 'Identificador y autor son obligatorios.' });
      }
      const existing = await ddb.send(new GetCommand({ TableName: TABLE_NAME, Key: { id } }));
      if (!existing.Item) {
        return jsonResponse(404, { error: 'Publicación no encontrada.' });
      }
      if (String(existing.Item.autor || '').trim().toLowerCase() !== autorSolicitante) {
        return jsonResponse(403, { error: 'Solo el autor puede eliminar su publicación.' });
      }
      await ddb.send(new DeleteCommand({ TableName: TABLE_NAME, Key: { id } }));
      return jsonResponse(200, { ok: true, id });
    }

    if (body.accion === 'votar') {
      const id = cleanText(body.id, 120);
      const criterio = cleanText(body.criterio, 60);
      if (!id || !Object.prototype.hasOwnProperty.call(CRITERIO_PUNTOS, criterio)) {
        return jsonResponse(400, { error: 'Parámetros de votación no válidos.' });
      }
      const serverDelta = CRITERIO_PUNTOS[criterio];

      const updated = await ddb.send(
        new UpdateCommand({
          TableName: TABLE_NAME,
          Key: { id },
          UpdateExpression: 'SET prestigio = if_not_exists(prestigio, :zero) + :delta',
          ExpressionAttributeValues: {
            ':zero': 0,
            ':delta': serverDelta,
          },
          ReturnValues: 'ALL_NEW',
        })
      );
      return jsonResponse(200, { ok: true, item: updated.Attributes });
    }

    if (body.accion === 'crear') {
      const autor = cleanText(body.autor, 40);
      const titulo = cleanText(body.titulo, 120);
      const descripcion = cleanText(body.descripcion, 1200);
      const stack = cleanText(body.stack, 200);
      const rolRaw = cleanText(body.rol, 40);
      const rol = ROLES_PERMITIDOS.has(rolRaw) ? rolRaw : 'Proyecto';
      const disponible = body.disponible !== false;

      if (autor.length < 2 || titulo.length < 2 || descripcion.length < 2) {
        return jsonResponse(400, {
          error: 'Autor, título y descripción son obligatorios.',
        });
      }

      const urlSegura = validateSafeHttpUrl(body.url_descarga);
      if (body.url_descarga && urlSegura === null) {
        return jsonResponse(400, { error: 'El enlace debe usar http:// o https://.' });
      }

      const auditoria = evaluarRevisionTecnica({
        titulo,
        descripcion,
        stack,
        urlDescarga: urlSegura,
        rol,
      });

      const item = {
        id: `post_${crypto.randomUUID()}`,
        autor,
        rol,
        disponible,
        titulo,
        descripcion,
        stack: stack || 'Software',
        url_descarga: urlSegura || '',
        auditoria: {
          score: auditoria.score,
          insignia: auditoria.insignia,
          estado: auditoria.estado,
          diagnostico: auditoria.diagnostico,
        },
        prestigio: auditoria.prestigioInicial,
        createdAt: new Date().toISOString(),
      };

      await ddb.send(new PutCommand({ TableName: TABLE_NAME, Item: item }));
      return jsonResponse(201, item);
    }

    return jsonResponse(400, { error: 'Acción no reconocida.' });
  } catch (err) {
    console.error('Lambda error:', err);
    return jsonResponse(500, { error: 'Error interno procesando la solicitud.' });
  }
};
