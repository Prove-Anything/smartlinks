import { memberships } from '@proveanything/smartlinks'

/**
 * Admin. 'active' when the contact holds a live membership now, 'ended' when they only have
 * memberships that are over, 'none' when they have never had one.
 */
export async function membershipState(
  collectionId: string,
  contactId: string,
): Promise<'none' | 'active' | 'ended'> {
  // `live` is the platform's own answer to "does this give access now" (trialing, active,
  // past_due within its 30 days, cancelling until the period ends).
  const live = await memberships.admin.list({ collectionId, contactId, live: true, limit: 1 })
  if (live.items.length > 0) return 'active'

  const any = await memberships.admin.list({ collectionId, contactId, limit: 1 })
  return any.items.length > 0 ? 'ended' : 'none'
}

/**
 * Admin. Cancels the membership: it ends at the end of the paid period (the default of
 * `memberships.admin.cancel`).
 */
export async function endMembership(collectionId: string, membershipId: string): Promise<void> {
  await memberships.admin.cancel(membershipId, { collectionId })
}
