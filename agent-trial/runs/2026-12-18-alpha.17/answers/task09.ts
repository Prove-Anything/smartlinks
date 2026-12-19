import { orders } from '@proveanything/smartlinks'

/** Admin. The 5 products with the most units sold on paid orders, biggest first. One call. */
export async function bestSellers(collectionId: string): Promise<Array<{ productId: string; quantity: number }>> {
  const result = await orders.items.admin.query({
    collectionId,
    where: {
      orderStatus: { in: ['paid', 'fulfilled', 'partly-refunded'] },
      orderDirection: 'sales',
      productId: { isNull: false },
    },
    groupBy: ['productId'],
    // Groups come ordered by the first total, largest first.
    aggregates: { quantity: { sum: 'quantity' } },
    limit: 5,
  })

  const sellers: Array<{ productId: string; quantity: number }> = []
  if (!('groups' in result)) return sellers

  for (const group of result.groups) {
    const productId = group.productId
    const quantity = group.quantity
    if (typeof productId === 'string' && typeof quantity === 'number') sellers.push({ productId, quantity })
  }
  return sellers
}
