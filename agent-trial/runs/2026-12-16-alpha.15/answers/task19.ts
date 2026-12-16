import { assets } from '@proveanything/smartlinks'

/** The asset's own lasting address, else the address of its current file. */
function addressOf(asset: { assetUrl: string | null; url: string | null }): string | null {
  return asset.assetUrl ?? asset.url
}

export async function attachPhoto(collectionId: string, productId: string, file: File): Promise<string> {
  const asset = await assets.admin.upload({
    file,
    scope: { type: 'product', collectionId, productId },
  })
  const address = addressOf(asset)
  if (address === null) {
    throw new Error(`Asset ${asset.id} was uploaded but has no URL`)
  }
  return address
}

export async function productPhotos(collectionId: string, productId: string): Promise<string[]> {
  const urls: string[] = []
  let cursor: string | null = null
  do {
    const page: { items: Array<{ assetUrl: string | null; url: string | null }>; nextCursor: string | null } =
      await assets.listForProduct(
        cursor === null
          ? { collectionId, productId, limit: 200 }
          : { collectionId, productId, limit: 200, cursor },
      )
    for (const asset of page.items) {
      const address = addressOf(asset)
      if (address !== null) urls.push(address)
    }
    cursor = page.nextCursor
  } while (cursor !== null)
  return urls
}
