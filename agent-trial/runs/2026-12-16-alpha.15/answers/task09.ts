import { orders } from '@proveanything/smartlinks'

/** Admin. The 5 products with the most units sold on paid orders, biggest first. One call. */
export async function bestSellers(collectionId: string): Promise<Array<{ productId: string; quantity: number }>> {
  const result = await orders.items.query({
    collectionId,
    // A line knows its order's status. A fulfilled order is a paid one that has been sent.
    where: { orderStatus: { in: ['paid', 'fulfilled'] } },
    groupBy: ['productId'],
    // Groups come ordered by the first total, largest first.
    aggregates: { units: { sum: 'quantity' } },
    limit: 5,
  })

  const sellers: Array<{ productId: string; quantity: number }> = []
  if ('groups' in result) {
    for (const group of result.groups) {
      const productId = group['productId']
      const quantity = Number(group['units'])
      if (typeof productId === 'string' && Number.isFinite(quantity)) {
        sellers.push({ productId, quantity })
      }
    }
  }
  return sellers
}
