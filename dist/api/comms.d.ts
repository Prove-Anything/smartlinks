import type { CommunicationEvent, CommsQueryByUser, CommsRecipientIdsQuery, CommsRecipientsWithoutInteractionQuery, CommsRecipientsWithInteractionQuery, RecipientId, RecipientWithOutcome, LogCommunicationEventBody, LogBulkCommunicationEventsBody, AppendResult, AppendBulkResult, TransactionalSendRequest, TransactionalSendResult } from "../types/comms.js";
import type { ListResult } from "../types/list.js";
/**
 * Communications namespace for sending notifications and managing user communications.
 *
 * The public preference / consent / subscription / method endpoints act only for the SIGNED-IN contact
 * (their own contact in the collection), or for any contact when the caller is a collection admin —
 * signed out they answer 401, someone else's contactId 403. `contactId` may be omitted to mean "me".
 * `unsubscribe` also works signed out with a valid signed unsubscribe `token`. An email/phone
 * registered here is only marked verified when it's the one the user signed in with.
 */
export declare namespace comms {
    /**
     * Public: Get VAPID public key used for Web Push subscriptions.
     * GET /public/collection/:collectionId/comm/push/vapidPublicKey
     * Note: Key may be global; path is collection-scoped for consistency.
     */
    function getPushVapidPublicKey(params: {
        collectionId: string;
    }): Promise<import("../types/comms.js").PushVapidResponse>;
    /**
     * Public: Register a Web Push subscription under unified comms.
     * POST /public/collection/:collectionId/comm/push/register
     */
    function registerPush(params: {
        collectionId: string;
    } & import("../types/comms.js").RegisterPushMethodRequest): Promise<import("../types/comms.js").PushSubscribeResponse>;
    /**
     * Public: Fetch configured topics for a collection.
     * GET /public/collection/:collectionId/comm/topics
     */
    function getPublicTopics(params: {
        collectionId: string;
    }): Promise<import("../types/comms.js").CommsPublicTopicsResponse>;
    /**
     * Public: Unsubscribe a contact from a category or channel.
     * GET /public/collection/:collectionId/comm/unsubscribe
     */
    function unsubscribe(params: {
        collectionId: string;
    } & import("../types/comms.js").UnsubscribeQuery): Promise<import("../types/comms.js").UnsubscribeResponse>;
    /**
     * Public: sign an email address up for topics (a newsletter, updates) — works signed out.
     * Double opt-in: nothing is consented until the address's owner clicks the confirmation link
     * SmartLinks emails them. Always answers `{ ok: true, pending: true }` (it never reveals whether
     * the address is already known). Topics must be ones configured in the collection's comm settings.
     * Set comm settings `signup.confirmedUrl` to send people to your own page after confirming.
     * POST /public/collection/:collectionId/comm/signup
     */
    function signup(params: {
        collectionId: string;
    } & import("../types/comms.js").CommsSignupRequest): Promise<import("../types/comms.js").CommsSignupResponse>;
    /**
     * Public: Upsert default consent for a contact.
     * POST /public/collection/:collectionId/comm/consent
     */
    function upsertConsent(params: {
        collectionId: string;
    } & import("../types/comms.js").CommsConsentUpsertRequest): Promise<{
        ok: true;
    }>;
    /**
     * Public: Upsert preferences for a specific subject (or default if subject omitted).
     * POST /public/collection/:collectionId/comm/preferences
     */
    function upsertPreferences(params: {
        collectionId: string;
    } & import("../types/comms.js").CommsPreferencesUpsertRequest): Promise<{
        ok: true;
    }>;
    /**
     * Public: Subscribe/unsubscribe contact to a subject.
     * POST /public/collection/:collectionId/comm/subscribe
     */
    function subscribe(params: {
        collectionId: string;
    } & import("../types/comms.js").CommsSubscribeRequest): Promise<import("../types/comms.js").CommsSubscribeResponse>;
    /**
     * Public: Check subscription status for a subject.
     * GET /public/collection/:collectionId/comm/subscription/check
     */
    function checkSubscription(params: {
        collectionId: string;
    } & import("../types/comms.js").CommsSubscriptionCheckQuery): Promise<import("../types/comms.js").CommsSubscriptionCheckResponse>;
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
    function listMethods(params: {
        collectionId: string;
    } & import("../types/comms.js").CommsListMethodsQuery): Promise<import("../types/comms.js").CommsListMethodsResponse>;
    /**
     * Public: Register email method for a contact.
     * POST /public/collection/:collectionId/comm/email/register
     */
    function registerEmail(params: {
        collectionId: string;
    } & import("../types/comms.js").RegisterEmailMethodRequest): Promise<import("../types/comms.js").RegisterMethodResponse>;
    /**
     * Public: Register SMS method for a contact.
     * POST /public/collection/:collectionId/comm/sms/register
     */
    function registerSms(params: {
        collectionId: string;
    } & import("../types/comms.js").RegisterSmsMethodRequest): Promise<import("../types/comms.js").RegisterMethodResponse>;
    /**
     * Public: Resolve contacts for a subject with identity hints.
     * POST /public/collection/:collectionId/comm/subscriptions/resolve
     */
    function resolveSubscriptions(params: {
        collectionId: string;
    } & import("../types/comms.js").SubscriptionsResolveRequest): Promise<import("../types/comms.js").SubscriptionsResolveResponse>;
    /**
     * The calls that need an admin sign-in: the business's own view and actions (Studio, an app's admin
     * screens, server functions). They fail for anyone else.
     */
    namespace admin {
        /**
         * Admin: Get current comms settings for a collection.
         * GET /admin/collection/:collectionId/comm.settings
         * Optional query: includeSecret=true to include unsub.secret in response.
         */
        function getSettings(params: {
            collectionId: string;
        } & {
            includeSecret?: boolean;
        }): Promise<import("../types/comms.js").CommsSettingsGetResponse>;
        /**
         * Admin: Patch comms settings for a collection.
         * PATCH /admin/collection/:collectionId/comm.settings
         */
        function updateSettings(params: {
            collectionId: string;
        } & import("../types/comms.js").CommsSettingsPatchBody): Promise<import("../types/comms.js").CommsSettingsGetResponse>;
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
        function listByUser(params: {
            collectionId: string;
        } & CommsQueryByUser): Promise<ListResult<CommunicationEvent>>;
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
        function listRecipientIds(params: {
            collectionId: string;
        } & CommsRecipientIdsQuery): Promise<ListResult<RecipientId>>;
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
        function listRecipientsWithoutInteraction(params: {
            collectionId: string;
        } & CommsRecipientsWithoutInteractionQuery): Promise<ListResult<RecipientId>>;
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
        function listRecipientsWithInteraction(params: {
            collectionId: string;
        } & CommsRecipientsWithInteractionQuery): Promise<ListResult<RecipientId | RecipientWithOutcome>>;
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
        function sendTransactional(params: {
            collectionId: string;
        } & TransactionalSendRequest): Promise<TransactionalSendResult>;
        /**
         * Logging: Append a single communication event.
         * POST /admin/collection/:collectionId/comm/log
         */
        function logCommunicationEvent(params: {
            collectionId: string;
        } & LogCommunicationEventBody): Promise<AppendResult>;
        /**
         * Logging: Append many communication events for a list of IDs.
         * POST /admin/collection/:collectionId/comm/log/bulk
         */
        function logBulkCommunicationEvents(params: {
            collectionId: string;
        } & (LogBulkCommunicationEventsBody | ({
            sourceId: string;
            ids: string[];
            idField?: 'userId' | 'contactId';
            [k: string]: any;
        }))): Promise<AppendBulkResult>;
    }
}
