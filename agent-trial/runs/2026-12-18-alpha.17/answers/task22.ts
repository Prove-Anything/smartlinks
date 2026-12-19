import { ai } from '@proveanything/smartlinks'

/** A signed-in visitor: the ids of their own saved assistant conversations (first page). */
export async function mySessions(collectionId: string): Promise<string[]> {
  const page = await ai.sessions.list({ collectionId })
  return page.items.map((session) => session.id)
}

/** The same visitor deletes (archives) one of them. */
export async function forgetSession(collectionId: string, sessionId: string): Promise<void> {
  await ai.sessions.remove(sessionId, { collectionId })
}
