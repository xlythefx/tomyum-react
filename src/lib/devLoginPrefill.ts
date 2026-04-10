/**
 * Optional login field prefills for local testing.
 * - If `VITE_DEV_LOGIN_EMAIL` and `VITE_DEV_LOGIN_PASSWORD` are set in `.env`, those are used.
 * - Else, in development (`npm run dev`), defaults are applied.
 * - Production builds: no prefill unless both env vars are set (not recommended for real deployments).
 */
export function getDevLoginPrefill(): { email: string; password: string } {
  const envEmail = (import.meta.env.VITE_DEV_LOGIN_EMAIL as string | undefined)?.trim();
  const envPassword = (import.meta.env.VITE_DEV_LOGIN_PASSWORD as string | undefined)?.trim();

  if (envEmail && envPassword) {
    return { email: envEmail, password: envPassword };
  }

  if (import.meta.env.DEV) {
    return {
      email: 'napaychristianpaolo@gmail.com',
      password: 'asdasd',
    };
  }

  return { email: '', password: '' };
}

/**
 * Optional admin login field prefills (same rules as `getDevLoginPrefill`).
 * Override with `VITE_DEV_ADMIN_LOGIN_EMAIL` + `VITE_DEV_ADMIN_LOGIN_PASSWORD` in `.env`.
 */
export function getAdminLoginPrefill(): { email: string; password: string } {
  const envEmail = (import.meta.env.VITE_DEV_ADMIN_LOGIN_EMAIL as string | undefined)?.trim();
  const envPassword = (import.meta.env.VITE_DEV_ADMIN_LOGIN_PASSWORD as string | undefined)?.trim();

  if (envEmail && envPassword) {
    return { email: envEmail, password: envPassword };
  }

  if (import.meta.env.DEV) {
    return {
      email: 'admin@tomyum.com',
      password: 'admin123',
    };
  }

  return { email: '', password: '' };
}
