/// <reference types="vite/client" />

interface ImportMetaEnv {
  /**
   * Base URL for the backend API. Defaults to `/api`, which the dev server
   * proxies to the API host (see `vite.config.ts`).
   */
  readonly VITE_API_BASE_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
