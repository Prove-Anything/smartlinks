import { bookings, each } from '@proveanything/smartlinks'

const APP_ID = 'repairs'

/**
 * Admin. Cancel the contact's next upcoming booking. False when they have none.
 */
export async function cancelNextBooking(collectionId: string, contactId: string): Promise<boolean> {
  const now = new Date()

  // Earliest start first. `from` picks bookings overlapping [from, …), so one already
  // under way can come back too: it is skipped below, as are ones that hold no future place.
  const upcoming = each((cursor) =>
    bookings.admin.list({
      collectionId,
      appId: APP_ID,
      contactId,
      from: now,
      orderBy: [{ startsAt: 'asc' }],
      limit: 50,
      cursor,
    }),
  )

  for await (const booking of upcoming) {
    const live = booking.status === 'held' || booking.status === 'pending' || booking.status === 'confirmed'
    if (!live) continue
    if (new Date(booking.startsAt).getTime() <= now.getTime()) continue

    await bookings.admin.cancel(booking.id, { collectionId, appId: APP_ID })
    return true
  }

  return false
}
