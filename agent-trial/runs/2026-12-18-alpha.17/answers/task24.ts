import { ai } from '@proveanything/smartlinks'

export async function podcastReady(collectionId: string, podcastId: string): Promise<boolean> {
  const status = await ai.podcasts.admin.getStatus(podcastId, { collectionId })
  return status.status === 'completed'
}
