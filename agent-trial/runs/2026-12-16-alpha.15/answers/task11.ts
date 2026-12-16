import { contacts, SmartlinksApiError } from '@proveanything/smartlinks'

/**
 * Admin. The id of the contact with this email; makes the contact (email + name) when there is none.
 */
export async function ensureContact(collectionId: string, email: string, name: string): Promise<string> {
  try {
    // `resolve` turns a code people hold (here an email) into the thing it names.
    const found = await contacts.resolve({ collectionId, email })
    // The docs don't say what `resolve` answers when nobody has the email, so an empty answer
    // is treated the same as a 404.
    if (found && found.contactId) return found.contactId
  } catch (err) {
    const notFound = err instanceof SmartlinksApiError && err.statusCode === 404
    if (!notFound) throw err
  }

  // ContactCreateRequest is Contact without its server-set fields, and the reference shows the
  // rest of Contact's non-optional fields as required, so each is given (null where unknown).
  const created = await contacts.create({
    collectionId,
    email,
    displayName: name,
    firstName: null,
    lastName: null,
    company: null,
    phone: null,
    userId: null,
    customFields: {},
  })
  return created.contactId
}
