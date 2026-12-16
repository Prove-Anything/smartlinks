import { products } from '@proveanything/smartlinks'

export async function renameAndRetire(
  collectionId: string,
  productId: string,
  newName: string,
  retiredProductId: string,
): Promise<void> {
  await products.update(productId, { collectionId, name: newName })
  await products.remove(retiredProductId, { collectionId })
}
