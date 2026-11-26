/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** knapsack-server API root (`…/api/v1`); unset hides every server feature. */
  readonly VITE_API_BASE?: string;
  readonly VITE_OIDC_ISSUER?: string;
  readonly VITE_OIDC_CLIENT_ID?: string;
  /** Cognito only: its /logout URL, so Sign out ends the hosted session. */
  readonly VITE_OIDC_LOGOUT_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
