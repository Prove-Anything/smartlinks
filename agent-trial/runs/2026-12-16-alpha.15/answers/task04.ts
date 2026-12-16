import { products } from '@proveanything/smartlinks'

export async function findProducts(collectionId: string, text: string): Promise<string[]> {
  const { items } = await products.search({
    collectionId,
    q: text,
    limit: 20,
    orderBy: [{ name: 'asc' }],
  })
  return items.slice(0, 20).map((product) => product.id)
}
