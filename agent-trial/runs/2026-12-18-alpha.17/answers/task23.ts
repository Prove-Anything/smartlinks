import { products } from '@proveanything/smartlinks'

/**
 * Rename the product. Only the admin side has `update`, so it is not called through
 * `adminIf`: a visitor is turned away here and nothing is sent.
 */
export async function renameIfAllowed(
  collectionId: string,
  productId: string,
  name: string,
  isAdmin: boolean,
): Promise<'saved' | 'not-allowed'> {
  if (!isAdmin) return 'not-allowed'
  await products.admin.update(productId, { collectionId, name })
  return 'saved'
}
