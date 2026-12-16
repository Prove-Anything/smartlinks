import { products } from '@proveanything/smartlinks'

export async function productCard(
  collectionId: string,
  productId: string,
): Promise<{ name: string; image: string | null }> {
  const product = await products.get(productId, { collectionId })
  return {
    name: product.name,
    image: product.heroImage?.url ?? null,
  }
}
