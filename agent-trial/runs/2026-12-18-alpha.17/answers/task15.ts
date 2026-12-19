import { authKit } from '@proveanything/smartlinks'

/**
 * A customer signs in with email and password through the business's own sign-in (AuthKit).
 * Returns the signed-in user's id. A sign-in that needs a second step throws
 * `SmartlinksApiError` with `errorCode === 'MFA_REQUIRED'`, which is let through.
 */
export async function signIn(clientId: string, email: string, password: string): Promise<string> {
  const session = await authKit.login(clientId, { email, password })
  return session.user.uid
}
