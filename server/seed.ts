import bcrypt from 'bcryptjs';
import { randomBytes, randomUUID } from 'node:crypto';
import { DEMO_LEVEL, DEMO_XP } from './progression.ts';
import type {
  AuthStore,
  DbAchievement,
  DbActivity,
  DbChallenge,
  DbProject,
  DbUser,
  ProjectStatus,
} from './types.ts';

export const DEMO_USERNAME = 'dummy1';
export const DEMO_TEMPLATE_ID = 'user_demo_template';

const FICTION =
  'Registro ficticio de demostración. No representa un proyecto, certificación ni experiencia real.';

function stamp(daysAgo: number, hour = 12): string {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() - daysAgo);
  date.setUTCHours(hour, 0, 0, 0);
  return date.toISOString();
}

interface DemoProjectSeed {
  slug: string;
  title: string;
  category: string;
  stack: string;
  status: ProjectStatus;
  date: string;
  demoUrl: string | null;
  description: string;
}

interface DemoAchievementSeed {
  slug: string;
  title: string;
  description: string;
  unlockedAt: string;
}

interface DemoChallengeSeed {
  slug: string;
  title: string;
  category: string;
  status: 'completed' | 'pending';
  description: string;
  completedAt: string | null;
}

interface DemoActivitySeed {
  id: string;
  text: string;
  at: string;
  fictional: boolean;
}

export function buildDemoCatalog(): {
  projects: DemoProjectSeed[];
  achievements: DemoAchievementSeed[];
  challenges: DemoChallengeSeed[];
  activity: DemoActivitySeed[];
} {
  const projects: DemoProjectSeed[] = [
    {
      slug: 'cartucho-fullstack-arcade',
      title: 'Cartucho Full Stack Arcade',
      category: 'Full Stack',
      stack: 'React, Node.js, PostgreSQL, Docker',
      status: 'publicado',
      date: stamp(40),
      demoUrl: 'https://demo.chero-nix.local/cartucho-arcade',
      description: `${FICTION} Simulacro de tablero social con API REST y persistencia relacional.`,
    },
    {
      slug: 'panel-metricas-equipo',
      title: 'Panel de Métricas de Equipo',
      category: 'Full Stack',
      stack: 'TypeScript, React, FastAPI, Redis',
      status: 'publicado',
      date: stamp(36),
      demoUrl: 'https://demo.chero-nix.local/metricas',
      description: `${FICTION} Tablero de ejemplo para latencia, errores y despliegues ficticios.`,
    },
    {
      slug: 'inventario-api',
      title: 'API de Inventario Modular',
      category: 'Backend',
      stack: 'Python, FastAPI, SQLAlchemy, pytest',
      status: 'publicado',
      date: stamp(33),
      demoUrl: null,
      description: `${FICTION} Servicio de catálogo con pruebas de contrato inventadas para la demo.`,
    },
    {
      slug: 'colas-trabajos',
      title: 'Servicio de Colas y Reintentos',
      category: 'Backend',
      stack: 'Go, NATS, PostgreSQL',
      status: 'en curso',
      date: stamp(28),
      demoUrl: null,
      description: `${FICTION} Worker de ejemplo para reintentos exponenciales y dead-letter.`,
    },
    {
      slug: 'pipeline-ci',
      title: 'Pipeline CI/CD de Cartuchos',
      category: 'DevOps',
      stack: 'GitHub Actions, Docker, OIDC',
      status: 'publicado',
      date: stamp(24),
      demoUrl: 'https://demo.chero-nix.local/pipeline',
      description: `${FICTION} Flujo de integración continua de juguete, sin secretos reales.`,
    },
    {
      slug: 'lab-terraform',
      title: 'Laboratorio Terraform de Gabinete',
      category: 'DevOps',
      stack: 'Terraform, AWS, Checkov',
      status: 'publicado',
      date: stamp(21),
      demoUrl: null,
      description: `${FICTION} Módulos de infraestructura de ejemplo para un entorno de pruebas.`,
    },
    {
      slug: 'guardia-secretos',
      title: 'Guardia de Secretos en CI',
      category: 'SecOps',
      stack: 'Gitleaks, pre-commit, Python',
      status: 'publicado',
      date: stamp(18),
      demoUrl: null,
      description: `${FICTION} Receta de escaneo de secretos sobre repositorios de demostración.`,
    },
    {
      slug: 'escaner-deps',
      title: 'Escáner de Dependencias',
      category: 'SecOps',
      stack: 'OSV, npm audit, SARIF',
      status: 'publicado',
      date: stamp(15),
      demoUrl: 'https://demo.chero-nix.local/deps',
      description: `${FICTION} Informe simulado de vulnerabilidades en un lockfile de ejemplo.`,
    },
    {
      slug: 'lab-lambda-aws',
      title: 'Laboratorio AWS Lambda',
      category: 'AWS',
      stack: 'AWS Lambda, Python 3.13, IAM',
      status: 'publicado',
      date: stamp(12),
      demoUrl: 'https://demo.chero-nix.local/lambda',
      description: `${FICTION} Función de ejemplo con Function URL. No usa credenciales reales.`,
    },
    {
      slug: 'observabilidad-cw',
      title: 'Observabilidad CloudWatch',
      category: 'AWS',
      stack: 'CloudWatch, X-Ray, Lambda',
      status: 'publicado',
      date: stamp(9),
      demoUrl: null,
      description: `${FICTION} Alarmas y trazas de un escenario inventado de saturación.`,
    },
    {
      slug: 'amplify-hosting',
      title: 'Host estático en Amplify',
      category: 'AWS',
      stack: 'AWS Amplify, Vite, React',
      status: 'publicado',
      date: stamp(6),
      demoUrl: 'https://demo.chero-nix.local/amplify',
      description: `${FICTION} Front de gabinete publicado como ejercicio de hosting.`,
    },
    {
      slug: 'patrones-dynamo',
      title: 'Patrones Amazon DynamoDB',
      category: 'AWS',
      stack: 'DynamoDB, Python, boto3',
      status: 'publicado',
      date: stamp(3),
      demoUrl: null,
      description: `${FICTION} Claves de acceso y GSIs de un modelo de feed de juguete.`,
    },
  ];

  const achievementDefs: Array<[string, string]> = [
    ['Bit Inicial', 'Completar el tutorial ficticio de la máquina.'],
    ['Primer Cartucho', 'Publicar el primer proyecto de demostración.'],
    ['Stack Completo', 'Tener un proyecto Full Stack en el portafolio demo.'],
    ['Backend Sólido', 'Publicar un servicio de API de ejemplo.'],
    ['Operador de Gabinete', 'Completar un reto DevOps ficticio.'],
    ['Escudo CRT', 'Completar un reto SecOps ficticio.'],
    ['Nube de Prueba', 'Registrar una experiencia AWS de demostración.'],
    ['Revisor de Muro', 'Simular tres reseñas técnicas.'],
    ['Maratón 8-bit', 'Encadenar una semana de actividad inventada.'],
    ['Sin Secretos en Repo', 'Pasar el escáner de secretos de juguete.'],
    ['Contenedor Listo', 'Publicar un compose de ejemplo.'],
    ['Trazas Verdes', 'Activar observabilidad ficticia.'],
    ['Nivel Arcade 30', 'Cruzar el umbral 30 en la fórmula de XP.'],
    ['Nivel Arcade 60', 'Cruzar el umbral 60 en la fórmula de XP.'],
    ['Cuenta DEMO 67', 'Semilla oficial de la cuenta de prueba.'],
    ['Coleccionista de Retos', 'Completar diez retos de demostración.'],
    ['Portafolio Variado', 'Cubrir Full Stack, Backend, DevOps y SecOps.'],
    ['Persistencia CRT', 'Recargar la máquina y conservar el save demo.'],
  ];

  const achievements: DemoAchievementSeed[] = achievementDefs.map(([title, description], index) => ({
    slug: `logro-${index + 1}`,
    title,
    description: `${FICTION} ${description}`,
    unlockedAt: stamp(50 - index, 16),
  }));

  const challengeTitles: Array<[string, string, boolean]> = [
    ['Lint de gabinete', 'Desarrollo', true],
    ['Pruebas de API', 'Backend', true],
    ['Compose local', 'DevOps', true],
    ['Escaneo de secretos', 'SecOps', true],
    ['Function URL de prueba', 'AWS', true],
    ['Alarma CloudWatch', 'AWS', true],
    ['Formulario accesible', 'Frontend', true],
    ['Migración de esquema', 'Backend', true],
    ['Policy IAM mínima', 'AWS', true],
    ['Dependabot ficticio', 'SecOps', true],
    ['Reto de README', 'Comunidad', true],
    ['Cache Redis de demo', 'Backend', true],
    ['Canary de despliegue', 'DevOps', true],
    ['Threat model de cartucho', 'SecOps', true],
    ['SSR pixelado', 'Full Stack', false],
    ['Cola DLQ', 'Backend', false],
    ['Backup de Dynamo', 'AWS', false],
    ['WAF de juguete', 'SecOps', false],
    ['Observabilidad X-Ray', 'AWS', false],
    ['Reto de pair review', 'Comunidad', false],
    ['Feature flags CRT', 'Full Stack', false],
    ['Blue/green ficticio', 'DevOps', false],
    ['SBOMs de cartucho', 'SecOps', false],
    ['Chaos de reintentos', 'Backend', false],
  ];

  const challenges: DemoChallengeSeed[] = challengeTitles.map(
    ([title, category, completed], index) => ({
      slug: `reto-${index + 1}`,
      title,
      category,
      status: completed ? 'completed' : 'pending',
      description: `${FICTION} Reto de práctica n.º ${index + 1} (${category}).`,
      completedAt: completed ? stamp(20 - (index % 12), 18) : null,
    }),
  );

  const activity: DemoActivitySeed[] = [
    'La semilla DEMO cargó el portafolio ficticio de dummy1.',
    'Se registró el laboratorio AWS Lambda de demostración.',
    'Se desbloqueó la insignia Cuenta DEMO 67.',
    'Quedaron 10 retos pendientes para probar la progresión.',
    'El panel personal aisló los cambios de esta sesión sandbox.',
  ].map((text, index) => ({
    id: `act-seed-${index + 1}`,
    text,
    at: stamp(index, 20),
    fictional: true,
  }));

  return { projects, achievements, challenges, activity };
}

export async function ensureDemoTemplate(
  store: AuthStore,
): Promise<{ level: number; xp: number }> {
  const catalog = buildDemoCatalog();
  const passwordHash = await bcrypt.hash(randomBytes(24).toString('hex'), 10);

  store.mutate((db) => {
    db.users = db.users.filter((u) => u.accountType !== 'demo-sandbox');
    db.projects = db.projects.filter((p) => p.accountType !== 'demo-sandbox');
    db.achievements = db.achievements.filter((a) => a.accountType !== 'demo-sandbox');
    db.challenges = db.challenges.filter((c) => c.accountType !== 'demo-sandbox');
    db.xpEvents = db.xpEvents.filter((e) => e.accountType !== 'demo-sandbox');
    db.activity = db.activity.filter((a) => a.accountType !== 'demo-sandbox');
    db.sessions = db.sessions.filter((s) => !s.isDemo);

    const templateUser: DbUser = {
      id: DEMO_TEMPLATE_ID,
      username: DEMO_USERNAME,
      displayName: 'dummy1',
      email: 'demo@chero-nix.local',
      passwordHash,
      accountType: 'demo-template',
      accountLabel: 'CUENTA DEMO',
      bio: 'Perfil de demostración de CHERO-NIX. Todos los proyectos, logros y retos son ficticios y sirven para probar la máquina arcade. No equivalen a experiencia profesional real.',
      specialties: ['Full Stack', 'Backend', 'DevOps', 'SecOps', 'AWS'],
      technologies: [
        'React',
        'Python',
        'AWS Lambda',
        'DynamoDB',
        'Docker',
        'Terraform',
        'FastAPI',
        'TypeScript',
      ],
      availability: 'disponible',
      xp: DEMO_XP,
      fictional: true,
      createdAt: stamp(60),
    };

    const existingIdx = db.users.findIndex((u) => u.id === DEMO_TEMPLATE_ID);
    if (existingIdx === -1) {
      db.users.push(templateUser);
    } else {
      db.users[existingIdx] = templateUser;
    }

    db.projects = db.projects.filter((p) => p.ownerId !== DEMO_TEMPLATE_ID);
    db.achievements = db.achievements.filter((a) => a.ownerId !== DEMO_TEMPLATE_ID);
    db.challenges = db.challenges.filter((c) => c.ownerId !== DEMO_TEMPLATE_ID);
    db.xpEvents = db.xpEvents.filter((e) => e.userId !== DEMO_TEMPLATE_ID);
    db.activity = db.activity.filter((a) => a.userId !== DEMO_TEMPLATE_ID);

    for (const project of catalog.projects) {
      const row: DbProject = {
        id: `proj_template_${project.slug}`,
        ownerId: DEMO_TEMPLATE_ID,
        accountType: 'demo-template',
        fictional: true,
        ...project,
      };
      db.projects.push(row);
    }
    for (const achievement of catalog.achievements) {
      const row: DbAchievement = {
        id: `ach_template_${achievement.slug}`,
        ownerId: DEMO_TEMPLATE_ID,
        accountType: 'demo-template',
        fictional: true,
        ...achievement,
      };
      db.achievements.push(row);
    }
    for (const challenge of catalog.challenges) {
      const row: DbChallenge = {
        id: `ch_template_${challenge.slug}`,
        ownerId: DEMO_TEMPLATE_ID,
        accountType: 'demo-template',
        fictional: true,
        ...challenge,
      };
      db.challenges.push(row);
    }

    db.xpEvents.push({
      id: 'xp_template_seed',
      userId: DEMO_TEMPLATE_ID,
      accountType: 'demo-template',
      key: 'demo:seed-level-67',
      amount: DEMO_XP,
      reason: 'Semilla de demostración: XP mínima para el nivel 67.',
      createdAt: stamp(59),
      fictional: true,
    });

    for (const item of catalog.activity) {
      const row: DbActivity = {
        ...item,
        userId: DEMO_TEMPLATE_ID,
        accountType: 'demo-template',
      };
      db.activity.push(row);
    }
  });

  return { level: DEMO_LEVEL, xp: DEMO_XP };
}

export function cloneDemoSandbox(store: AuthStore, sessionId: string): string {
  const sandboxId = `user_demo_sandbox_${sessionId.slice(0, 12)}`;
  const catalogOwner = DEMO_TEMPLATE_ID;

  store.mutate((db) => {
    const template = db.users.find((u) => u.id === catalogOwner);
    if (!template) throw new Error('No hay plantilla DEMO.');

    db.users.push({
      ...template,
      id: sandboxId,
      accountType: 'demo-sandbox',
      parentTemplateId: catalogOwner,
      createdAt: new Date().toISOString(),
    });

    for (const row of db.projects.filter((r) => r.ownerId === catalogOwner)) {
      db.projects.push({
        ...row,
        id: `proj_${randomUUID()}`,
        ownerId: sandboxId,
        accountType: 'demo-sandbox',
      });
    }
    for (const row of db.achievements.filter((r) => r.ownerId === catalogOwner)) {
      db.achievements.push({
        ...row,
        id: `ach_${randomUUID()}`,
        ownerId: sandboxId,
        accountType: 'demo-sandbox',
      });
    }
    for (const row of db.challenges.filter((r) => r.ownerId === catalogOwner)) {
      db.challenges.push({
        ...row,
        id: `ch_${randomUUID()}`,
        ownerId: sandboxId,
        accountType: 'demo-sandbox',
      });
    }
    for (const row of db.xpEvents.filter((r) => r.userId === catalogOwner)) {
      db.xpEvents.push({
        ...row,
        id: `xp_${randomUUID()}`,
        userId: sandboxId,
        accountType: 'demo-sandbox',
      });
    }
    for (const row of db.activity.filter((r) => r.userId === catalogOwner)) {
      db.activity.push({
        ...row,
        id: `act_${randomUUID()}`,
        userId: sandboxId,
        accountType: 'demo-sandbox',
      });
    }
  });

  return sandboxId;
}
