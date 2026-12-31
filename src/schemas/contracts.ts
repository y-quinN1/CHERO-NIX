import { z } from 'zod';

/**
 * Esquemas Zod para validar respuestas externas de AWS Lambda + DynamoDB
 * y payloads de la API de cuentas en tiempo de ejecución.
 */

export const LambdaAuditSchema = z
  .object({
    score: z.coerce.number().min(0).max(100).optional(),
    insignia: z.string().optional(),
    estado: z.string().optional(),
    diagnostico: z.string().optional(),
  })
  .passthrough();

export const LambdaPostRawSchema = z
  .object({
    id: z.union([z.string(), z.number()]).optional(),
    autor: z.string().optional(),
    rol: z.string().optional(),
    disponible: z.boolean().optional(),
    prestigio: z.coerce.number().optional(),
    titulo: z.string().optional(),
    stack: z.union([z.string(), z.array(z.string())]).optional(),
    url_descarga: z.string().nullable().optional(),
    descripcion: z.string().optional(),
    codigo: z.string().optional(),
    snippet: z.string().optional(),
    esEjemplo: z.boolean().optional(),
    fecha: z.string().optional(),
    votos_count: z.coerce.number().optional(),
    auditoria: LambdaAuditSchema.optional(),
  })
  .passthrough();

export const LambdaPostsResponseSchema = z.array(LambdaPostRawSchema);

export const LambdaCreatePostResponseSchema = LambdaPostRawSchema.extend({
  delete_token: z.string().min(16).max(128).optional(),
});

export const LambdaVoteResponseSchema = z.object({
  id: z.string(),
  criterio: z.string(),
  nuevo_prestigio: z.coerce.number(),
});

export const LambdaErrorResponseSchema = z.object({
  error: z.string().optional(),
});

export type LambdaPostRaw = z.infer<typeof LambdaPostRawSchema>;

export const PublicAccountUserSchema = z.object({
  id: z.string(),
  username: z.string(),
  displayName: z.string(),
  email: z.string().optional(),
  accountType: z.enum(['real', 'demo-template', 'demo-sandbox']),
  accountLabel: z.string(),
  bio: z.string(),
  specialties: z.array(z.string()),
  technologies: z.array(z.string()),
  availability: z.enum(['disponible', 'ocupado']),
  fictional: z.boolean(),
  isDemo: z.boolean(),
  xp: z.number(),
  nivel: z.number(),
  titulo: z.string(),
  progreso: z.number(),
  xpActualNivel: z.number(),
  xpSiguiente: z.number(),
  xpFaltante: z.number(),
});
