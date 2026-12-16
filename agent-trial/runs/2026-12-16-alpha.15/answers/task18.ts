import { analytics } from '@proveanything/smartlinks'

export async function trackView(collectionId: string, productId: string): Promise<void> {
  // Fire-and-forget: the SDK queues the event (beacon, else fetch keepalive) and answers at once,
  // so there is nothing to await. The browser helper fills in session, visitor, device and path.
  analytics.browser.trackPageView({
    eventType: 'page_view',
    collectionId,
    productId,
  })
}
