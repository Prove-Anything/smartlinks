import { all, products } from '@proveanything/smartlinks'

export async function allProductNames(
  collectionId: string,
): Promise<Array<{ id: string; name: string }>> {
  const everyProduct = await all((cursor) =>
    products.list({ collectionId, limit: 200, cursor }),
  )
  return everyProduct.map((product) => ({ id: product.id, name: product.name }))
}
