import { bookings } from '@proveanything/smartlinks'

/** The app these tasks are about (tasks.md). Bookings belong to an app, so every call names it. */
const APP_ID = 'repairs'

/**
 * Admin. Cancels the contact's next upcoming booking. False when they have none.
 */
export async function cancelNextBooking(collectionId: string, contactId: string): Promise<boolean> {
  const now = new Date()
  let cursor: string | undefined

  do {
    // Earliest start first, from now on, this contact only.
    const page = await bookings.list({
      collectionId,
      appId: APP_ID,
      contactId,
      from: now,
      orderBy: [{ startsAt: 'asc' }],
      limit: 50,
      ...(cursor ? { cursor } : {}),
    })

    // A booking that is already over or called off is not "upcoming". The list's `status` filter
    // takes one status only, so these are left out here.
    const next = page.items.find(
      (b) =>
        b.status !== 'cancelled' &&
        b.status !== 'completed' &&
        b.status !== 'no_show' &&
        new Date(b.startsAt).getTime() >= now.getTime(),
    )

    if (next) {
      await bookings.admin.cancel(next.id, { collectionId, appId: APP_ID })
      return true
    }

    cursor = page.nextCursor ?? undefined
  } while (cursor)

  return false
}
