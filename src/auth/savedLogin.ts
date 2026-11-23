// The browser's password store through the Credential Management API (Chromium: Chrome, Edge). Other browsers lack
// PasswordCredential: both calls do nothing there and the form relies on the browser's own autofill.

type PasswordCredentialCtor = new (data: { id: string; password: string }) => Credential;

const ctor = (): PasswordCredentialCtor | undefined =>
  typeof window === 'undefined'
    ? undefined
    : (window as unknown as { PasswordCredential?: PasswordCredentialCtor }).PasswordCredential;

/** The login saved for this site that the user picks (the browser may show its chooser), or null. */
export async function savedLogin(): Promise<{ id: string; password: string } | null> {
  if (!ctor()) return null;
  try {
    const cred = (await navigator.credentials.get({
      password: true,
      mediation: 'optional',
    } as CredentialRequestOptions)) as (Credential & { password?: string }) | null;
    return cred?.type === 'password' && cred.password ? { id: cred.id, password: cred.password } : null;
  } catch {
    return null; // chooser dismissed, or blocked (e.g. inside a frame)
  }
}

/** Offer to save the login that just worked (the browser asks the user). */
export function saveLogin(id: string, password: string): void {
  const Ctor = ctor();
  if (Ctor) void navigator.credentials.store(new Ctor({ id, password })).catch(() => undefined);
}
