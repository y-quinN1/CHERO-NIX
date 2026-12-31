/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_LAMBDA_API_URL?: string;
  readonly VITE_API_BASE_URL?: string;
  readonly VITE_ENABLE_LOCAL_FALLBACK?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
