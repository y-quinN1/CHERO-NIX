import type { LevelProgressInfo } from './types.ts';

export const XP_LEVEL_FACTOR = 25;

export const XP_REWARDS = {
  'project.publish': 400,
  'challenge.complete': 150,
} as const;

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

export function progresoDeXp(xp: number): LevelProgressInfo {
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
    xp: seguro,
    xpActualNivel,
    xpSiguiente,
    xpFaltante: Math.max(0, xpSiguiente - seguro),
    progreso,
  };
}

export const DEMO_LEVEL = 67;
export const DEMO_XP = totalXpForLevel(DEMO_LEVEL);
