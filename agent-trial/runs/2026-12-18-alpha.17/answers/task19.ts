import { all, assets } from '@proveanything/smartlinks'

export async function attachPhoto(collectionId: string, productId: string, file: File): Promise<string> {
  const asset = await assets.admin.upload({
    file,
    scope: { type: 'product', collectionId, productId },
  })
  const url = asset.assetUrl ?? asset.url
  if (!url) throw new Error(`Asset ${asset.id} was uploaded but has no address`)
  return url
}

export async function productPhotos(collectionId: string, productId: string): Promise<string[]> {
  const items = await all((cursor) =>
    assets.listForProduct({ collectionId, productId, limit: 200, cursor }),
  )
  const urls: string[] = []
  for (const asset of items) {
    const url = asset.assetUrl ?? asset.url
    if (url) urls.push(url)
  }
  return urls
}
