import { realtime } from '@proveanything/smartlinks'

const APP_ID = 'repairs'

export function watchCards(collectionId: string, reload: () => void): () => void {
  return realtime.onChange(
    { collectionId, where: { type: 'record', appId: APP_ID, recordType: 'cards' } },
    () => {
      reload()
    },
  )
}
