import { authKit } from '@proveanything/smartlinks'

/**
 * A customer signs in with email and password through the business's own sign-in set-up
 * (its auth kit, named by `clientId`). Answers the signed-in user's id.
 */
export async function signIn(clientId: string, email: string, password: string): Promise<string> {
  const session = await authKit.login(clientId, { email, password })
  return session.user.uid
}
