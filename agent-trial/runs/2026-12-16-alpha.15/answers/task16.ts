import { functions, SmartlinksApiError } from '@proveanything/smartlinks'

const APP_ID = 'repairs'

export async function quote(collectionId: string, size: number): Promise<number | null> {
  try {
    const answer = await functions.call<{ price: number }>('quote', {
      collectionId,
      appId: APP_ID,
      body: { size },
    })
    return answer.price
  } catch (error) {
    if (error instanceof SmartlinksApiError && error.isNotFound()) {
      return null
    }
    throw error
  }
}
