import { products } from '@proveanything/smartlinks'

/**
 * One screen for visitors and admins: the namespace's switch picks `products.admin.get`
 * or `products.get`. The answer is `Product | AdminProduct`.
 */
export async function loadProduct(collectionId: string, productId: string, isAdmin: boolean) {
  return products.adminIf(isAdmin).get(productId, { collectionId })
}
