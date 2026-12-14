/**
 * CHERO-NIX — Función Serverless AWS Lambda (Node.js 20.x / 22.x)
 * Tabla Amazon DynamoDB: process.env.DYNAMODB_TABLE || 'DevsocialPosting'
 *
 * Política IAM mínima recomendada para el rol de ejecución:
 * - dynamodb:Scan, dynamodb:PutItem, dynamodb:UpdateItem sobre arn:aws:dynamodb:*:*:table/DevsocialPosting
 * - bedrock:InvokeModel (opcional, solo si se activa BEDROCK_MODEL_ID)
 *
 * Este handler NO confía en puntajes ni deltas enviados por el cliente:
 * - Calcula los puntos de votación exclusivamente en servidor según `criterio`.
 * - Limita longitudes de texto y valida esquemas http:// o https://.
 */

import crypto from 'node:crypto';
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import {
  DynamoDBDocumentClient,
  PutCommand,
  ScanCommand,
  UpdateCommand,
} from '@aws-sdk/lib-dynamodb';

const TABLE_NAME = process.env.DYNAMODB_TABLE || 'DevsocialPosting';
const ALLOWED_ORIGIN = process.env.CORS_ORIGIN || '*';

const ddb = DynamoDBDocumentClient.from(new DynamoDBClient({}));

// Mapa cerrado en servidor: ignora cualquier `delta` arbitrario enviado por el navegador o curl.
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
    return parsed.toString();
  } catch {
    return null;
  }
}

function evaluarRevisionTecnica({ titulo, descripcion, stack, urlDescarga, rol }) {
  let score = titulo.length >= 12 ? 57 : 54;
  const hallazgos = [];

  if (descripcion.length >= 160) {
    score += 15;
    hallazgos.push('documentación arquitectónica detallada');
  } else if (descripcion.length >= 70) {
    score += 8;
    hallazgos.push('contexto funcional claro');
  }

  const stackItems = stack
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  if (stackItems.length >= 3) {
    score += 10;
    hallazgos.push(`stack bien definido (${stackItems.slice(0, 4).join(', ')})`);
  } else if (stackItems.length >= 1) {
    score += 5;
  }

  if (urlDescarga) {
    score += 10;
    hallazgos.push('enlace público verificable');
  }

  if (/(aws|lambda|dynamodb|docker|terraform|kubernetes|ci\/cd|rust|typescript)/i.test(stack)) {
    score += 6;
    hallazgos.push('enfoque cloud/automatización');
  }

  if (/##\s+/m.test(descripcion) || /```/.test(descripcion)) {
    score += 4;
  }

  const finalScore = Math.max(40, Math.min(98, score));
  const estado = finalScore >= 60 ? 'LISTA BLANCA' : 'EN OBSERVACIÓN';

  let insignia = 'Constructor Verificado';
  if (rol === 'Ciberseguridad' || rol === 'SecOps') insignia = 'SecOps Ninja';
  else if (rol === 'Operaciones y Nube' || rol === 'DevOps') insignia = 'Cloud Architect';
  else if (finalScore >= 88) insignia = 'Ship Fast';

  const diagnostico =
    hallazgos.length > 0
      ? `Revisión aprobada con ${hallazgos.join(', ')}. Puntaje técnico ${finalScore}/100.`
      : 'Publicación registrada; agrega más detalle de arquitectura y enlace de repositorio para elevar el puntaje.';

  return {
    score: finalScore,
    insignia,
    estado,
    diagnostico,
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

    if (body.accion === 'votar') {
      const id = cleanText(body.id, 120);
      const criterio = cleanText(body.criterio, 60);
      if (!id || !Object.prototype.hasOwnProperty.call(CRITERIO_PUNTOS, criterio)) {
        return jsonResponse(400, { error: 'Parámetros de votación no válidos.' });
      }
      // Ignoramos body.delta del cliente y aplicamos únicamente el valor oficial del servidor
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
      const stack = cleanText(body.stack, 200) || 'Software';
      const rolRaw = cleanText(body.rol, 40);
      const rol = ROLES_PERMITIDOS.has(rolRaw) ? rolRaw : 'Proyecto';
      const disponible = body.disponible !== false;

      if (autor.length < 2 || titulo.length < 3 || descripcion.length < 10) {
        return jsonResponse(400, {
          error: 'Autor, título y descripción técnica (mín. 10 caracteres) son obligatorios.',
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
        stack,
        url_descarga: urlSegura || '',
        auditoria,
        prestigio: auditoria.score >= 80 ? 85 : 65,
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
