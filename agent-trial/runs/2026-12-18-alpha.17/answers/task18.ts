import { analytics } from '@proveanything/smartlinks'

const APP_ID = 'repairs'

export async function trackView(collectionId: string, productId: string): Promise<void> {
  // Nothing to await: the event is queued (beacon or keepalive fetch).
  analytics.browser.trackPageView({ collectionId, productId, appId: APP_ID })
}
