/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Short commit and its Unix time in seconds, from `vite.config.ts`. */
  readonly VITE_VERSION?: string;
}
