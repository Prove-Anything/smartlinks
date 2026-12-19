import { products } from '@proveanything/smartlinks'

export async function renameAndRetire(
  collectionId: string,
  productId: string,
  newName: string,
  retiredProductId: string,
): Promise<void> {
  await products.admin.update(productId, { collectionId, name: newName })
  await products.admin.remove(retiredProductId, { collectionId })
}
