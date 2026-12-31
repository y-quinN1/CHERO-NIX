# CHERO-NIX — Portafolio Dev Validado por IA en AWS

[![CI](https://github.com/y-quinN1/CHERO-NIX/actions/workflows/ci.yml/badge.svg)](https://github.com/y-quinN1/CHERO-NIX/actions/workflows/ci.yml)
[![CodeQL Security](https://github.com/y-quinN1/CHERO-NIX/actions/workflows/codeql.yml/badge.svg)](https://github.com/y-quinN1/CHERO-NIX/actions/workflows/codeql.yml)

![CHERO-NIX Banner](./public/og-image.png)

> **"LinkedIn te deja decir que sabes; CHERO-NIX lo demuestra con código auditado."**

**CHERO-NIX** es una red social técnica gamificada con estética **Retro Arcade 16-Bit** donde desarrolladores, especialistas Cloud/DevOps y profesionales de ciberseguridad publican proyectos reales, reciben **Revisión Técnica IA serverless en AWS**, desbloquean retos verificados automáticamente (sin farmeo manual) y construyen reputación técnica comprobable.

Proyecto desarrollado para el **Hackathon AWS desde Cero (Código Facilito + Amazon Web Services)**.

---

## 🎮 Demo en Vivo y Acceso Rápido para el Jurado

- **Repositorio oficial:** [https://github.com/y-quinN1/CHERO-NIX](https://github.com/y-quinN1/CHERO-NIX)
- **Demo en línea:** [https://chero-nix.amplify.app/](https://chero-nix.amplify.app/)
- **Cuenta Demo en 1 clic (sin contraseña):**
  1. Abre la aplicación y haz clic en **`PROBAR CUENTA DEMO`** en el banner superior (o ve a `/login` → **`ENTRAR EN MODO DEMO`**).
  2. Entrarás con el perfil aislado **`dummy1` (Nivel 67 · Arquitecto Sénior)** con proyectos, insignias y métricas precargadas listos para probar sin afectar cuentas reales.

---

## 🎯 Problema e Impacto Tecnológico

En la industria de software actual, los currículums tradicionales listan decenas de tecnologías sin evidencia verificable, mientras que los repositorios sueltos carecen de contexto arquitectónico y retroalimentación estructurada.

**Casos de uso principales:**
1. **Desarrolladores e Ingenieros Cloud/SecOps:** convierten sus repositorios y despliegues en un portafolio interactivo con diagnóstico técnico, puntaje de calidad y reputación acumulada (`XP`).
2. **Empresas y Reclutadores Técnicos:** filtran talento disponible para ofertas laborales (*Contratable*) respaldado por proyectos en **Lista Blanca**, stack verificado y calidad auditada en lugar de autoevaluaciones subjetivas.
3. **Educación, Bootcamps y Comunidades:** gamifica el aprendizaje práctico mediante retos semanales que se acreditan únicamente al publicar código real o aportar revisiones constructivas a otros colegas.

---

## ☁️ Arquitectura en Amazon Web Services (AWS)

CHERO-NIX emplea una arquitectura **100% Serverless orientada a eventos** para el muro comunitario y la auditoría técnica, logrando **costo cero en reposo**, escalabilidad automática bajo demanda y mantenimiento operativo mínimo.

```mermaid
flowchart LR
    U["Navegador / Desarrollador\n(Modo Día & Noche 16-Bit)"]
    AMP["AWS Amplify\nHosting SPA (React 19 + TypeScript 7 + Vite)"]
    LMB["AWS Lambda (Python 3.12)\nFunction URL + Sanitización"]
    BDK["Amazon Bedrock\nAmazon Nova Micro (Converse API)\nAuditoría Técnica IA"]
    DDB[("Amazon DynamoDB\nTabla: DevSocialPosting\nPublicaciones, Auditoría y Prestigio")]

    U -->|HTTPS| AMP
    U -->|GET / POST JSON| LMB
    LMB <-->|bedrock.converse| BDK
    LMB -->|PutItem / Scan / UpdateItem / DeleteItem| DDB
```

### Servicios de AWS utilizados
- **Amazon Bedrock (`us.amazon.nova-micro-v1:0` vía `Converse API`):** evalúa con IA generativa cada proyecto publicado usando delimitación XML anti-*prompt injection* (`<proyecto></proyecto>`), generando diagnóstico técnico, insignia y puntaje `1–100`.
- **AWS Lambda (Python 3.12 + Function URL — código fuente en [`aws/lambda_function.py`](./aws/lambda_function.py)):** sanitiza entradas, filtra textos vacíos antes de invocar Bedrock, calcula en servidor los votos de prestigio según `criterio` y gestiona creación/eliminación segura de publicaciones.
- **Amazon DynamoDB (`DevSocialPosting`):** almacena de forma persistente, rápida y sin servidores cada proyecto publicado, su stack tecnológico, el diagnóstico de Amazon Bedrock y el prestigio acumulado.
- **AWS Amplify (Hosting Frontend + cabeceras en [`customHttp.yml`](./customHttp.yml)):** distribución continua de la SPA compilada con Vite desde GitHub con soporte de rutas cliente (`_redirects`) y cabeceras HTTP de seguridad.

---

## 🤖 ¿Qué hace exactamente la "Revisión Técnica IA"?

Cada vez que un usuario publica un proyecto desde el editor técnico del Muro:

1. **Captura estructurada:** el editor técnico incluye plantillas de ingeniería (*Arquitectura*, *Lanzamiento*, *SecOps / Fix*), soporte Markdown seguro y telemetría previa de calidad.
2. **Evaluación en AWS Lambda:** el backend analiza el contexto técnico enviado (claridad del problema/arquitectura, tecnologías declaradas en `stack`, categoría y presencia de enlace verificable `http/https`).
3. **Resultado transparente en cada tarjeta:**
   - **Puntaje (`0–100`):** visible con barra de progreso y código de color.
   - **Diagnóstico e Insignia:** explicación legible de las fortalezas o áreas de mejora del proyecto (ej. *Cloud Architect*, *SecOps Ninja*, *Ship Fast*).
   - **Clasificación comunitaria:** proyectos con prestigio ≥ 60 XP entran en **`LISTA BLANCA`**; proyectos con menor puntaje o fallos reportados pasan a **`ZONA DE CUARENTENA`** para recibir retroalimentación y mejorar.
4. **Validación automática anti-farmeo (`/retos`):** ningún reto se puede marcar manualmente con un clic. El sistema verifica automáticamente la actividad real (ej. tener un proyecto en `LISTA BLANCA` con puntaje IA ≥ 80 o desplegar con stack `AWS`/`Docker`/`Terraform`/`CI/CD`) y acredita la XP una única vez.

---

## 🚀 Cómo ejecutarlo localmente (3 comandos)

Requisitos: **Node.js 20+** y **npm**.

```bash
npm install
npm run dev
```

- Abre `http://localhost:5173` en tu navegador (levanta simultáneamente el frontend en Vite y el servidor Express local de cuentas en el puerto `8787`).
- Para ejecutar la verificación estricta de tipos (TypeScript 7), el linter y las suites de pruebas automatizadas (API de cuentas + Lambda en Python):

```bash
npm run typecheck
npm run lint
npm test
npm run test:lambda
```

- Para generar el paquete optimizado de producción:

```bash
npm run build
```

---

## 🛡️ Seguridad y Decisiones de Ingeniería

- **Prevención XSS:** renderizado propio de Markdown y bloques de código en React **sin usar `dangerouslySetInnerHTML`** y sanitización estricta de enlaces (`sanitizeSafeUrl` bloquea esquemas `javascript:` y `data:`).
- **Protección de endpoint:** timeouts con `AbortSignal.timeout` y enfriamiento (*cooldown*) anti-spam en cliente para evitar ráfagas accidentales hacia AWS Lambda, complementado con respaldo automático sin conexión.
- **Rendimiento fluido (0 lag):** estado de formularios aislado (`PostComposer`), buscador con *debounce* de 260 ms, componentes críticos memorizados (`React.memo`) y capas visuales CRT estáticas libres de filtros costosos por CPU.

---

## 🔍 Transparencia Técnica (Alcance actual y siguientes pasos)

Para facilitar una evaluación honesta y clara por parte del jurado:

| Módulo | Persistencia actual | Detalle |
| :--- | :--- | :--- |
| **Publicaciones del Muro, Auditoría IA y Votos de Prestigio** | **Nube real (`AWS Lambda` + `Amazon DynamoDB`)** | Compartido en vivo entre todos los visitantes conectados. |
| **Cuentas, Sesión Demo (`dummy1`) y Perfil** | **Servidor Express (`/api`) + Respaldo Sandbox en Navegador** | En entorno local/servidor usa cookies `HttpOnly` + `bcrypt`. En despliegues estáticos sin backend Express (ej. AWS Amplify sin `VITE_API_BASE_URL`), activa automáticamente el respaldo sandbox en `localStorage` para que la demo y el registro funcionen de inmediato; puede desactivarse explícitamente fijando `VITE_ENABLE_LOCAL_FALLBACK=false`. |
| **Comentarios, Debates, Encuesta, Cosméticos y Retos Semanales** | **Navegador (`localStorage`)** | Persistencia del lado del cliente en esta versión MVP del hackatón. |

**Siguientes pasos (Roadmap post-hackatón):**
1. Migrar comentarios, debates y acreditación de retos semanales a tablas dedicadas en **Amazon DynamoDB** con autenticación gestionada mediante **Amazon Cognito**.
2. Incorporar inspección profunda de repositorios públicos mediante **Amazon Bedrock** para auditar directamente el árbol de código y `Dockerfile` / plantillas IaC.

---

## 📄 Licencia y Autoría

Distribuido bajo licencia **MIT** (ver [`LICENSE`](./LICENSE)). Desarrollado por **y-quinN1** durante el periodo oficial del **Hackathon AWS desde Cero (11 al 14 de diciembre de 2026)**.
