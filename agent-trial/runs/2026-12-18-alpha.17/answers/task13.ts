import { memberships } from '@proveanything/smartlinks'

/**
 * Admin. 'active' when the contact has a live membership (trialing, active, past_due or
 * cancelling: the plan's grants apply), 'ended' when they only have ones that are not live,
 * 'none' when they have never had one.
 */
export async function membershipState(collectionId: string, contactId: string): Promise<'none' | 'active' | 'ended'> {
  const live = await memberships.admin.list({ collectionId, contactId, live: true, limit: 1 })
  if (live.items.length > 0) return 'active'

  const any = await memberships.admin.list({ collectionId, contactId, limit: 1 })
  return any.items.length > 0 ? 'ended' : 'none'
}

/**
 * Admin. Cancel the membership: it ends at the end of the paid period (the default of
 * `memberships.admin.cancel`). `memberships.admin.end` would end it now instead.
 */
export async function endMembership(collectionId: string, membershipId: string): Promise<void> {
  await memberships.admin.cancel(membershipId, { collectionId })
}
