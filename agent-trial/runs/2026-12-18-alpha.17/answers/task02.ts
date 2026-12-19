import { each, products } from '@proveanything/smartlinks'

export async function allProductNames(collectionId: string): Promise<Array<{ id: string; name: string }>> {
  const result: Array<{ id: string; name: string }> = []
  // `each` follows nextCursor to the last page and has no upper limit (`all` stops at 10,000).
  for await (const product of each((cursor) => products.list({ collectionId, limit: 200, cursor }))) {
    result.push({ id: product.id, name: product.name })
  }
  return result
}
