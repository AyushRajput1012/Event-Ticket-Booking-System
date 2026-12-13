/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Backend API base URL (default: /api). */
  readonly VITE_API_URL?: string;
  /** Optional demo admin login shown on the login page (e.g. for reviewers). */
  readonly VITE_DEMO_ADMIN_EMAIL?: string;
  readonly VITE_DEMO_ADMIN_PASSWORD?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
