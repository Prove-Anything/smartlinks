import { contacts } from '@proveanything/smartlinks'

/**
 * Admin. The contact with this email, made if there is none. Returns its id.
 * `contacts.admin.upsert` finds by email or creates in one call; an existing
 * contact comes back unchanged.
 */
export async function ensureContact(collectionId: string, email: string, name: string): Promise<string> {
  const contact = await contacts.admin.upsert({ collectionId, email, displayName: name })
  return contact.contactId
}
