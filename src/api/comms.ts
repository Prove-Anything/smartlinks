// src/api/comms.ts
// Communications and notifications API for Smartlinks

import { checkArgs } from "../args"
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
  export async function getPushVapidPublicKey(params: { collectionId: string }
  ): Promise<import("../types/comms").PushVapidResponse> {
    checkArgs("comms.getPushVapidPublicKey({ collectionId })", arguments, false)
    const { collectionId } = params
    const path = `/public/collection/${encodeURIComponent(collectionId)}/comm/push/vapidPublicKey`
    return request<import("../types/comms").PushVapidResponse>(path)
  }

  /**
   * Public: Register a Web Push subscription under unified comms.
   * POST /public/collection/:collectionId/comm/push/register
   */
  export async function registerPush(params: { collectionId: string } & import("../types/comms").RegisterPushMethodRequest
  ): Promise<import("../types/comms").PushSubscribeResponse> {
    checkArgs("comms.registerPush({ collectionId, … })", arguments, false)
    const { collectionId, ...body } = params
    const path = `/public/collection/${encodeURIComponent(collectionId)}/comm/push/register`
    return post<import("../types/comms").PushSubscribeResponse>(path, body)
  }

  /**
   * Public: Fetch configured topics for a collection.
   * GET /public/collection/:collectionId/comm/topics
   */
  export async function getPublicTopics(params: { collectionId: string }
  ): Promise<import("../types/comms").CommsPublicTopicsResponse> {
    checkArgs("comms.getPublicTopics({ collectionId })", arguments, false)
    const { collectionId } = params
    const path = `/public/collection/${encodeURIComponent(collectionId)}/comm/topics`
    return request<import("../types/comms").CommsPublicTopicsResponse>(path)
  }

  /**
   * Public: Unsubscribe a contact from a category or channel.
   * GET /public/collection/:collectionId/comm/unsubscribe
   */
  export async function unsubscribe(params: { collectionId: string } & import("../types/comms").UnsubscribeQuery
  ): Promise<import("../types/comms").UnsubscribeResponse> {
    checkArgs("comms.unsubscribe({ collectionId, … })", arguments, false)
    const { collectionId, ...query } = params
    const search = new URLSearchParams()
    if (query.contactId) search.set('contactId', query.contactId)
    if (query.topic) search.set('topic', query.topic)
    if (query.channel) search.set('channel', query.channel)
    if (query.token) search.set('token', query.token)
    const qs = `?${search.toString()}`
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
  export async function signup(params: { collectionId: string } & import("../types/comms").CommsSignupRequest
  ): Promise<import("../types/comms").CommsSignupResponse> {
    checkArgs("comms.signup({ collectionId, … })", arguments, false)
    const { collectionId, ...body } = params
    const path = `/public/collection/${encodeURIComponent(collectionId)}/comm/signup`
    return post<import("../types/comms").CommsSignupResponse>(path, body)
  }

  /**
   * Public: Upsert default consent for a contact.
   * POST /public/collection/:collectionId/comm/consent
   */
  export async function upsertConsent(params: { collectionId: string } & import("../types/comms").CommsConsentUpsertRequest
  ): Promise<{ ok: true }> {
    checkArgs("comms.upsertConsent({ collectionId, … })", arguments, false)
    const { collectionId, ...body } = params
    const path = `/public/collection/${encodeURIComponent(collectionId)}/comm/consent`
    return post<{ ok: true }>(path, body)
  }

  /**
   * Public: Upsert preferences for a specific subject (or default if subject omitted).
   * POST /public/collection/:collectionId/comm/preferences
   */
  export async function upsertPreferences(params: { collectionId: string } & import("../types/comms").CommsPreferencesUpsertRequest
  ): Promise<{ ok: true }> {
    checkArgs("comms.upsertPreferences({ collectionId, … })", arguments, false)
    const { collectionId, ...body } = params
    const path = `/public/collection/${encodeURIComponent(collectionId)}/comm/preferences`
    return post<{ ok: true }>(path, body)
  }

  /**
   * Public: Subscribe/unsubscribe contact to a subject.
   * POST /public/collection/:collectionId/comm/subscribe
   */
  export async function subscribe(params: { collectionId: string } & import("../types/comms").CommsSubscribeRequest
  ): Promise<import("../types/comms").CommsSubscribeResponse> {
    checkArgs("comms.subscribe({ collectionId, … })", arguments, false)
    const { collectionId, ...body } = params
    const path = `/public/collection/${encodeURIComponent(collectionId)}/comm/subscribe`
    return post<import("../types/comms").CommsSubscribeResponse>(path, body)
  }

  /**
   * Public: Check subscription status for a subject.
   * GET /public/collection/:collectionId/comm/subscription/check
   */
  export async function checkSubscription(params: { collectionId: string } & import("../types/comms").CommsSubscriptionCheckQuery
  ): Promise<import("../types/comms").CommsSubscriptionCheckResponse> {
    checkArgs("comms.checkSubscription({ collectionId, … })", arguments, false)
    const { collectionId, ...query } = params
    const search = new URLSearchParams()
    if (query.contactId) search.set('contactId', query.contactId)
    search.set('subjectType', query.subjectType)
    search.set('subjectId', query.subjectId)
    if (query.productId) search.set('productId', String(query.productId))
    const qs = `?${search.toString()}`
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
   * const { items: methods } = await comms.listMethods({ collectionId, type: 'email' })
   * ```
   */
  export async function listMethods(params: { collectionId: string } & import("../types/comms").CommsListMethodsQuery
  ): Promise<import("../types/comms").CommsListMethodsResponse> {
    checkArgs("comms.listMethods({ collectionId, … })", arguments, false)
    const { collectionId, ...query } = params
    const search = new URLSearchParams()
    if (query.contactId) search.set('contactId', query.contactId)
    if (query.type) search.set('type', query.type)
    const qs = `?${search.toString()}`
    const path = `/public/collection/${encodeURIComponent(collectionId)}/comm/methods${qs}`
    return request<import("../types/comms").CommsListMethodsResponse>(path)
  }

  /**
   * Public: Register email method for a contact.
   * POST /public/collection/:collectionId/comm/email/register
   */
  export async function registerEmail(params: { collectionId: string } & import("../types/comms").RegisterEmailMethodRequest
  ): Promise<import("../types/comms").RegisterMethodResponse> {
    checkArgs("comms.registerEmail({ collectionId, … })", arguments, false)
    const { collectionId, ...body } = params
    const path = `/public/collection/${encodeURIComponent(collectionId)}/comm/email/register`
    return post<import("../types/comms").RegisterMethodResponse>(path, body)
  }

  /**
   * Public: Register SMS method for a contact.
   * POST /public/collection/:collectionId/comm/sms/register
   */
  export async function registerSms(params: { collectionId: string } & import("../types/comms").RegisterSmsMethodRequest
  ): Promise<import("../types/comms").RegisterMethodResponse> {
    checkArgs("comms.registerSms({ collectionId, … })", arguments, false)
    const { collectionId, ...body } = params
    const path = `/public/collection/${encodeURIComponent(collectionId)}/comm/sms/register`
    return post<import("../types/comms").RegisterMethodResponse>(path, body)
  }

  /**
   * Public: Resolve contacts for a subject with identity hints.
   * POST /public/collection/:collectionId/comm/subscriptions/resolve
   */
  export async function resolveSubscriptions(params: { collectionId: string } & import("../types/comms").SubscriptionsResolveRequest
  ): Promise<import("../types/comms").SubscriptionsResolveResponse> {
    checkArgs("comms.resolveSubscriptions({ collectionId, … })", arguments, false)
    const { collectionId, ...body } = params
    const path = `/public/collection/${encodeURIComponent(collectionId)}/comm/subscriptions/resolve`
    return post<import("../types/comms").SubscriptionsResolveResponse>(path, body)
  }

  /**
   * The calls that need an admin sign-in: the business's own view and actions (Studio, an app's admin
   * screens, server functions). They fail for anyone else.
   */
  export namespace admin {
    // Admin Comms Settings

    /**
     * Admin: Get current comms settings for a collection.
     * GET /admin/collection/:collectionId/comm.settings
     * Optional query: includeSecret=true to include unsub.secret in response.
     */
    export async function getSettings(params: { collectionId: string } & { includeSecret?: boolean }
    ): Promise<import("../types/comms").CommsSettingsGetResponse> {
      checkArgs("comms.admin.getSettings({ collectionId, … })", arguments, false)
      const { collectionId, ...opts } = params
      const search = new URLSearchParams()
      if (opts.includeSecret) search.set('includeSecret', 'true')
      const qs = search.toString() ? `?${search.toString()}` : ''
      const path = `/admin/collection/${encodeURIComponent(collectionId)}/comm.settings${qs}`
      return request<import("../types/comms").CommsSettingsGetResponse>(path)
    }

    /**
     * Admin: Patch comms settings for a collection.
     * PATCH /admin/collection/:collectionId/comm.settings
     */
    export async function updateSettings(params: { collectionId: string } & import("../types/comms").CommsSettingsPatchBody
    ): Promise<import("../types/comms").CommsSettingsGetResponse> {
      checkArgs("comms.admin.updateSettings({ collectionId, … })", arguments, false)
      const { collectionId, ...body } = params
      const path = `/admin/collection/${encodeURIComponent(collectionId)}/comm.settings`
      return patch<import("../types/comms").CommsSettingsGetResponse>(path, body)
    }

    /**
     * Analytics: Query communication events by user or contact, a page at a time (`limit` and `cursor`
     * in the body). The time window is `from` / `to`.
     * POST /admin/collection/:collectionId/comm/query/by-user
     *
     * @example
     * ```typescript
     * const query = { contactId, from: '2026-01-01T00:00:00Z', limit: 200 }
     * let page = await comms.admin.listByUser({ ...query, collectionId })
     * page.items // CommunicationEvent[]
     * while (page.nextCursor) page = await comms.admin.listByUser({ collectionId, ...query, cursor: page.nextCursor })
     * ```
     */
    export async function listByUser(params: { collectionId: string } & CommsQueryByUser
    ): Promise<ListResult<CommunicationEvent>> {
      checkArgs("comms.admin.listByUser({ collectionId, … })", arguments, false)
      const { collectionId, ...body } = params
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
     * let page = await comms.admin.listRecipientIds({ ...query, collectionId })
     * page.items // the ids
     * while (page.nextCursor) page = await comms.admin.listRecipientIds({ collectionId, ...query, cursor: page.nextCursor })
     * ```
     */
    export async function listRecipientIds(params: { collectionId: string } & CommsRecipientIdsQuery
    ): Promise<ListResult<RecipientId>> {
      checkArgs("comms.admin.listRecipientIds({ collectionId, … })", arguments, false)
      const { collectionId, ...body } = params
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
     * const { items: ids } = await comms.admin.listRecipientsWithoutInteraction({ collectionId, broadcastId, interactionId: 'survey-done' })
     * ```
     */
    export async function listRecipientsWithoutInteraction(params: { collectionId: string } & CommsRecipientsWithoutInteractionQuery
    ): Promise<ListResult<RecipientId>> {
      checkArgs("comms.admin.listRecipientsWithoutInteraction({ collectionId, … })", arguments, false)
      const { collectionId, ...body } = params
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
     * const { items } = await comms.admin.listRecipientsWithInteraction({ collectionId, broadcastId, interactionId: 'survey-done', includeOutcome: true })
     * ```
     */
    export async function listRecipientsWithInteraction(params: { collectionId: string } & CommsRecipientsWithInteractionQuery
    ): Promise<ListResult<RecipientId | RecipientWithOutcome>> {
      checkArgs("comms.admin.listRecipientsWithInteraction({ collectionId, … })", arguments, false)
      const { collectionId, ...body } = params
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
     * const result = await comms.admin.sendTransactional({
     *   collectionId,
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
    export async function sendTransactional(params: { collectionId: string } & TransactionalSendRequest
    ): Promise<TransactionalSendResult> {
      checkArgs("comms.admin.sendTransactional({ collectionId, … })", arguments, false)
      const { collectionId, ...body } = params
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
    export async function logCommunicationEvent(params: { collectionId: string } & LogCommunicationEventBody
    ): Promise<AppendResult> {
      checkArgs("comms.admin.logCommunicationEvent({ collectionId, … })", arguments, false)
      const { collectionId, ...body } = params
      const path = `/admin/collection/${encodeURIComponent(collectionId)}/comm/log`
      return post<AppendResult>(path, body)
    }

    /**
     * Logging: Append many communication events for a list of IDs.
     * POST /admin/collection/:collectionId/comm/log/bulk
     */
    export async function logBulkCommunicationEvents(params: { collectionId: string } & (LogBulkCommunicationEventsBody | ({ sourceId: string; ids: string[]; idField?: 'userId'|'contactId'; [k: string]: any }))
    ): Promise<AppendBulkResult> {
      checkArgs("comms.admin.logBulkCommunicationEvents({ collectionId, … })", arguments, false)
      const { collectionId, ...body } = params
      const path = `/admin/collection/${encodeURIComponent(collectionId)}/comm/log/bulk`
      return post<AppendBulkResult>(path, body)
    }
  }
}