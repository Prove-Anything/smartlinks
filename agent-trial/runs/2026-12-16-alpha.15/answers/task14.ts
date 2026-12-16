import { products } from '@proveanything/smartlinks'

/**
 * One screen for visitors and admins: the product through the admin route when `isAdmin` is true,
 * through the public one when it is false. Answers `Product | AdminProduct`.
 */
export async function loadProduct(collectionId: string, productId: string, isAdmin: boolean) {
  return products.adminIf(isAdmin).get(productId, { collectionId })
}
