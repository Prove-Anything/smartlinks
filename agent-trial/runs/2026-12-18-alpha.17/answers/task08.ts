import { orders } from '@proveanything/smartlinks'

/** Admin. How many shop orders are in each status, for orders created on or after `since`. One call. */
export async function ordersByStatus(collectionId: string, since: Date): Promise<Record<string, number>> {
  const result = await orders.admin.query({
    collectionId,
    where: { source: 'shop', createdAt: { gte: since.toISOString() } },
    groupBy: ['status'],
    aggregates: { orders: { count: true } },
    limit: 500,
  })

  const counts: Record<string, number> = {}
  if (!('groups' in result)) return counts

  for (const group of result.groups) {
    const status = group.status
    const count = group.orders
    if (typeof status === 'string' && typeof count === 'number') counts[status] = count
  }
  return counts
}
