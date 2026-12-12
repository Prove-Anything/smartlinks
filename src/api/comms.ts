// src/api/comms.ts
// Communications and notifications API for Smartlinks

import { post, request, patch } from "../http"
import type { 
  CommunicationEvent,
  CommsQueryByUser,
  CommsRecipientIdsQuery,
  CommsRecipientsWithoutInteractionQuery,
  CommsRecipientsWithInteractionQuery,
  RecipientId,
  RecipientWithOutcome,
  LogCommunicationEventBody,
  LogBulkCommunicationEventsBody,
  AppendResult,
  AppendBulkResult,
  TransactionalSendRequest,
  TransactionalSendResult,
} from "../types/comms"
import type { ListResult } from "../types/list"

/**
 * Communications namespace for sending notifications and managing user communications.
 *
 * The public preference / consent / subscription / method endpoints act only for the SIGNED-IN contact
 * (their own contact in the collection), or for any contact when the caller is a collection admin —
 * signed out they answer 401, someone else's contactId 403. `contactId` may be omitted to mean "me".
 * `unsubscribe` also works signed out with a valid signed unsubscribe `token`. An email/phone
 * registered here is only marked verified when it's the one the user signed in with.
 */
export namespace comms {
  
  /**
   * Public: Get VAPID public key used for Web Push subscriptions.
   * GET /public/collection/:collectionId/comm/push/vapidPublicKey
   * Note: Key may be global; path is collection-scoped for consistency.
   */
  export async function getPushVapidPublicKey(
    collectionId: string
  ): Promise<import("../types/comms").PushVapidResponse> {
    const path = `/public/collection/${encodeURIComponent(collectionId)}/comm/push/vapidPublicKey`
    return request<import("../types/comms").PushVapidResponse>(path)
  }

  /**
   * Public: Register a Web Push subscription under unified comms.
   * POST /public/collection/:collectionId/comm/push/register
   */
  export async function registerPush(
    collectionId: string,
    body: import("../types/comms").RegisterPushMethodRequest
  ): Promise<import("../types/comms").PushSubscribeResponse> {
    const path = `/public/collection/${encodeURIComponent(collectionId)}/comm/push/register`
    return post<import("../types/comms").PushSubscribeResponse>(path, body)
  }

  // Admin Comms Settings

  /**
   * Admin: Get current comms settings for a collection.
   * GET /admin/collection/:collectionId/comm.settings
   * Optional query: includeSecret=true to include unsub.secret in response.
   */
  export async function getSettings(
    collectionId: string,
    opts: { includeSecret?: boolean } = {}
  ): Promise<import("../types/comms").CommsSettingsGetResponse> {
    const params = new URLSearchParams()
    if (opts.includeSecret) params.set('includeSecret', 'true')
    const qs = params.toString() ? `?${params.toString()}` : ''
    const path = `/admin/collection/${encodeURIComponent(collectionId)}/comm.settings${qs}`
    return request<import("../types/comms").CommsSettingsGetResponse>(path)
  }

  /**
   * Admin: Patch comms settings for a collection.
   * PATCH /admin/collection/:collectionId/comm.settings
   */
  export async function updateSettings(
    collectionId: string,
    body: import("../types/comms").CommsSettingsPatchBody
  ): Promise<import("../types/comms").CommsSettingsGetResponse> {
    const path = `/admin/collection/${encodeURIComponent(collectionId)}/comm.settings`
    return patch<import("../types/comms").CommsSettingsGetResponse>(path, body)
  }

  /**
   * Public: Fetch configured topics for a collection.
   * GET /public/collection/:collectionId/comm/topics
   */
  export async function getPublicTopics(
    collectionId: string
  ): Promise<import("../types/comms").CommsPublicTopicsResponse> {
    const path = `/public/collection/${encodeURIComponent(collectionId)}/comm/topics`
    return request<import("../types/comms").CommsPublicTopicsResponse>(path)
  }

  /**
   * Public: Unsubscribe a contact from a category or channel.
   * GET /public/collection/:collectionId/comm/unsubscribe
   */
  export async function unsubscribe(
    collectionId: string,
    query: import("../types/comms").UnsubscribeQuery
  ): Promise<import("../types/comms").UnsubscribeResponse> {
    const params = new URLSearchParams()
    if (query.contactId) params.set('contactId', query.contactId)
    if (query.topic) params.set('topic', query.topic)
    if (query.channel) params.set('channel', query.channel)
    if (query.token) params.set('token', query.token)
    const qs = `?${params.toString()}`
    const path = `/public/collection/${encodeURIComponent(collectionId)}/comm/unsubscribe${qs}`
    return request<import("../types/comms").UnsubscribeResponse>(path)
  }

  /**
   * Public: sign an email address up for topics (a newsletter, updates) — works signed out.
   * Double opt-in: nothing is consented until the address's owner clicks the confirmation link
   * SmartLinks emails them. Always answers `{ ok: true, pending: true }` (it never reveals whether
   * the address is already known). Topics must be ones configured in the collection's comm settings.
   * Set comm settings `signup.confirmedUrl` to send people to your own page after confirming.
   * POST /public/collection/:collectionId/comm/signup
   */
  export async function signup(
    collectionId: string,
    body: import("../types/comms").CommsSignupRequest
  ): Promise<import("../types/comms").CommsSignupResponse> {
    const path = `/public/collection/${encodeURIComponent(collectionId)}/comm/signup`
    return post<import("../types/comms").CommsSignupResponse>(path, body)
  }

  /**
   * Public: Upsert default consent for a contact.
   * POST /public/collection/:collectionId/comm/consent
   */
  export async function upsertConsent(
    collectionId: string,
    body: import("../types/comms").CommsConsentUpsertRequest
  ): Promise<{ ok: true }> {
    const path = `/public/collection/${encodeURIComponent(collectionId)}/comm/consent`
    return post<{ ok: true }>(path, body)
  }

  /**
   * Public: Upsert preferences for a specific subject (or default if subject omitted).
   * POST /public/collection/:collectionId/comm/preferences
   */
  export async function upsertPreferences(
    collectionId: string,
    body: import("../types/comms").CommsPreferencesUpsertRequest
  ): Promise<{ ok: true }> {
    const path = `/public/collection/${encodeURIComponent(collectionId)}/comm/preferences`
    return post<{ ok: true }>(path, body)
  }

  /**
   * Public: Subscribe/unsubscribe contact to a subject.
   * POST /public/collection/:collectionId/comm/subscribe
   */
  export async function subscribe(
    collectionId: string,
    body: import("../types/comms").CommsSubscribeRequest
  ): Promise<import("../types/comms").CommsSubscribeResponse> {
    const path = `/public/collection/${encodeURIComponent(collectionId)}/comm/subscribe`
    return post<import("../types/comms").CommsSubscribeResponse>(path, body)
  }

  /**
   * Public: Check subscription status for a subject.
   * GET /public/collection/:collectionId/comm/subscription/check
   */
  export async function checkSubscription(
    collectionId: string,
    query: import("../types/comms").CommsSubscriptionCheckQuery
  ): Promise<import("../types/comms").CommsSubscriptionCheckResponse> {
    const params = new URLSearchParams()
    if (query.contactId) params.set('contactId', query.contactId)
    params.set('subjectType', query.subjectType)
    params.set('subjectId', query.subjectId)
    if (query.productId) params.set('productId', String(query.productId))
    const qs = `?${params.toString()}`
    const path = `/public/collection/${encodeURIComponent(collectionId)}/comm/subscription/check${qs}`
    return request<import("../types/comms").CommsSubscriptionCheckResponse>(path)
  }

  /**
   * Public: List registered contact methods. All of them come back in one answer: `nextCursor` is
   * always null.
   * GET /public/collection/:collectionId/comm/methods
   *
   * @example
   * ```typescript
   * const { items: methods } = await comms.listMethods(collectionId, { type: 'email' })
   * ```
   */
  export async function listMethods(
    collectionId: string,
    query: import("../types/comms").CommsListMethodsQuery
  ): Promise<import("../types/comms").CommsListMethodsResponse> {
    const params = new URLSearchParams()
    if (query.contactId) params.set('contactId', query.contactId)
    if (query.type) params.set('type', query.type)
    const qs = `?${params.toString()}`
    const path = `/public/collection/${encodeURIComponent(collectionId)}/comm/methods${qs}`
    return request<import("../types/comms").CommsListMethodsResponse>(path)
  }

  /**
   * Public: Register email method for a contact.
   * POST /public/collection/:collectionId/comm/email/register
   */
  export async function registerEmail(
    collectionId: string,
    body: import("../types/comms").RegisterEmailMethodRequest
  ): Promise<import("../types/comms").RegisterMethodResponse> {
    const path = `/public/collection/${encodeURIComponent(collectionId)}/comm/email/register`
    return post<import("../types/comms").RegisterMethodResponse>(path, body)
  }

  /**
   * Public: Register SMS method for a contact.
   * POST /public/collection/:collectionId/comm/sms/register
   */
  export async function registerSms(
    collectionId: string,
    body: import("../types/comms").RegisterSmsMethodRequest
  ): Promise<import("../types/comms").RegisterMethodResponse> {
    const path = `/public/collection/${encodeURIComponent(collectionId)}/comm/sms/register`
    return post<import("../types/comms").RegisterMethodResponse>(path, body)
  }

  /**
   * Public: Resolve contacts for a subject with identity hints.
   * POST /public/collection/:collectionId/comm/subscriptions/resolve
   */
  export async function resolveSubscriptions(
    collectionId: string,
    body: import("../types/comms").SubscriptionsResolveRequest
  ): Promise<import("../types/comms").SubscriptionsResolveResponse> {
    const path = `/public/collection/${encodeURIComponent(collectionId)}/comm/subscriptions/resolve`
    return post<import("../types/comms").SubscriptionsResolveResponse>(path, body)
  }

  /**
   * Analytics: Query communication events by user or contact, a page at a time (`limit` and `cursor`
   * in the body). The time window is `from` / `to`.
   * POST /admin/collection/:collectionId/comm/query/by-user
   *
   * @example
   * ```typescript
   * const query = { contactId, from: '2026-01-01T00:00:00Z', limit: 200 }
   * let page = await comms.queryByUser(collectionId, query)
   * page.items // CommunicationEvent[]
   * while (page.nextCursor) page = await comms.queryByUser(collectionId, { ...query, cursor: page.nextCursor })
   * ```
   */
  export async function queryByUser(
    collectionId: string,
    body: CommsQueryByUser = {}
  ): Promise<ListResult<CommunicationEvent>> {
    const path = `/admin/collection/${encodeURIComponent(collectionId)}/comm/query/by-user`
    return post<ListResult<CommunicationEvent>>(path, body)
  }

  /**
   * Analytics: Recipient IDs for a communication source, a page at a time (`limit` and `cursor` in
   * the body). The time window is `from` / `to`.
   * POST /admin/collection/:collectionId/comm/query/recipient-ids
   *
   * @example
   * ```typescript
   * const query = { broadcastId, idField: 'contactId' as const, limit: 500 }
   * let page = await comms.queryRecipientIds(collectionId, query)
   * page.items // the ids
   * while (page.nextCursor) page = await comms.queryRecipientIds(collectionId, { ...query, cursor: page.nextCursor })
   * ```
   */
  export async function queryRecipientIds(
    collectionId: string,
    body: CommsRecipientIdsQuery
  ): Promise<ListResult<RecipientId>> {
    const path = `/admin/collection/${encodeURIComponent(collectionId)}/comm/query/recipient-ids`
    return post<ListResult<RecipientId>>(path, body)
  }

  /**
   * Analytics: the recipients of a broadcast or journey who did NOT then do an interaction. The ids come
   * back in one answer (`nextCursor` is always null); `limit` is the most it returns.
   * POST /admin/collection/:collectionId/comm/query/recipients/without-interaction
   *
   * @example
   * ```typescript
   * const { items: ids } = await comms.queryRecipientsWithoutInteraction(collectionId, { broadcastId, interactionId: 'survey-done' })
   * ```
   */
  export async function queryRecipientsWithoutInteraction(
    collectionId: string,
    body: CommsRecipientsWithoutInteractionQuery
  ): Promise<ListResult<RecipientId>> {
    const path = `/admin/collection/${encodeURIComponent(collectionId)}/comm/query/recipients/without-interaction`
    return post<ListResult<RecipientId>>(path, body)
  }

  /**
   * Analytics: the recipients of a broadcast or journey who then did an interaction. With
   * `includeOutcome: true` each item is `{ id, outcome }` instead of an id. One answer, no pages.
   * POST /admin/collection/:collectionId/comm/query/recipients/with-interaction
   *
   * @example
   * ```typescript
   * const { items } = await comms.queryRecipientsWithInteraction(collectionId, { broadcastId, interactionId: 'survey-done', includeOutcome: true })
   * ```
   */
  export async function queryRecipientsWithInteraction(
    collectionId: string,
    body: CommsRecipientsWithInteractionQuery
  ): Promise<ListResult<RecipientId | RecipientWithOutcome>> {
    const path = `/admin/collection/${encodeURIComponent(collectionId)}/comm/query/recipients/with-interaction`
    return post<ListResult<RecipientId | RecipientWithOutcome>>(path, body)
  }

  /**
   * Send a single transactional message to one contact using a template.
   * No broadcast record is created. The send is logged to the contact's
   * communication history with sourceType: 'transactional'.
   *
    * POST /admin/collection/:collectionId/comm/send
   *
   * @example
   * ```typescript
   * const result = await comms.sendTransactional(collectionId, {
   *   contactId:  'e4f2a1b0-...',
   *   templateId: 'warranty-update',
   *   channel:    'preferred',
   *   props:      { claimRef: 'CLM-0042', decision: 'approved' },
   *   include:    { productId: 'prod-abc123', appCase: 'c9d1e2f3-...' },
   *   ref:        'warranty-decision-notification',
   *   appId:      'warrantyApp',
   * })
   * if (result.ok) {
   *   console.log(`Sent via ${result.channel}`, result.messageId)
   * } else {
   *   console.error('Send failed:', result.error)
   * }
   * ```
   */
  export async function sendTransactional(
    collectionId: string,
    body: TransactionalSendRequest
  ): Promise<TransactionalSendResult> {
    const encodedCollectionId = encodeURIComponent(collectionId)
    const path = `/admin/collection/${encodedCollectionId}/comm/send`
    try {
      return await post<TransactionalSendResult>(path, body)
    } catch (error: any) {
      // Backward compatibility for deployments still serving the legacy route.
      if (error?.statusCode === 404 || error?.code === 404) {
        const legacyPath = `/admin/collection/${encodedCollectionId}/comm.send`
        return post<TransactionalSendResult>(legacyPath, body)
      }
      throw error
    }
  }

  /**
   * Logging: Append a single communication event.
   * POST /admin/collection/:collectionId/comm/log
   */
  export async function logCommunicationEvent(
    collectionId: string,
    body: LogCommunicationEventBody
  ): Promise<AppendResult> {
    const path = `/admin/collection/${encodeURIComponent(collectionId)}/comm/log`
    return post<AppendResult>(path, body)
  }

  /**
   * Logging: Append many communication events for a list of IDs.
   * POST /admin/collection/:collectionId/comm/log/bulk
   */
  export async function logBulkCommunicationEvents(
    collectionId: string,
    body: LogBulkCommunicationEventsBody | ({ sourceId: string; ids: string[]; idField?: 'userId'|'contactId'; [k: string]: any })
  ): Promise<AppendBulkResult> {
    const path = `/admin/collection/${encodeURIComponent(collectionId)}/comm/log/bulk`
    return post<AppendBulkResult>(path, body)
  }
}