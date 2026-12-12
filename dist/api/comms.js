// src/api/comms.ts
// Communications and notifications API for Smartlinks
import { post, request, patch } from "../http.js";
/**
 * Communications namespace for sending notifications and managing user communications.
 *
 * The public preference / consent / subscription / method endpoints act only for the SIGNED-IN contact
 * (their own contact in the collection), or for any contact when the caller is a collection admin —
 * signed out they answer 401, someone else's contactId 403. `contactId` may be omitted to mean "me".
 * `unsubscribe` also works signed out with a valid signed unsubscribe `token`. An email/phone
 * registered here is only marked verified when it's the one the user signed in with.
 */
export var comms;
(function (comms) {
    /**
     * Public: Get VAPID public key used for Web Push subscriptions.
     * GET /public/collection/:collectionId/comm/push/vapidPublicKey
     * Note: Key may be global; path is collection-scoped for consistency.
     */
    async function getPushVapidPublicKey(collectionId) {
        const path = `/public/collection/${encodeURIComponent(collectionId)}/comm/push/vapidPublicKey`;
        return request(path);
    }
    comms.getPushVapidPublicKey = getPushVapidPublicKey;
    /**
     * Public: Register a Web Push subscription under unified comms.
     * POST /public/collection/:collectionId/comm/push/register
     */
    async function registerPush(collectionId, body) {
        const path = `/public/collection/${encodeURIComponent(collectionId)}/comm/push/register`;
        return post(path, body);
    }
    comms.registerPush = registerPush;
    // Admin Comms Settings
    /**
     * Admin: Get current comms settings for a collection.
     * GET /admin/collection/:collectionId/comm.settings
     * Optional query: includeSecret=true to include unsub.secret in response.
     */
    async function getSettings(collectionId, opts = {}) {
        const params = new URLSearchParams();
        if (opts.includeSecret)
            params.set('includeSecret', 'true');
        const qs = params.toString() ? `?${params.toString()}` : '';
        const path = `/admin/collection/${encodeURIComponent(collectionId)}/comm.settings${qs}`;
        return request(path);
    }
    comms.getSettings = getSettings;
    /**
     * Admin: Patch comms settings for a collection.
     * PATCH /admin/collection/:collectionId/comm.settings
     */
    async function updateSettings(collectionId, body) {
        const path = `/admin/collection/${encodeURIComponent(collectionId)}/comm.settings`;
        return patch(path, body);
    }
    comms.updateSettings = updateSettings;
    /**
     * Public: Fetch configured topics for a collection.
     * GET /public/collection/:collectionId/comm/topics
     */
    async function getPublicTopics(collectionId) {
        const path = `/public/collection/${encodeURIComponent(collectionId)}/comm/topics`;
        return request(path);
    }
    comms.getPublicTopics = getPublicTopics;
    /**
     * Public: Unsubscribe a contact from a category or channel.
     * GET /public/collection/:collectionId/comm/unsubscribe
     */
    async function unsubscribe(collectionId, query) {
        const params = new URLSearchParams();
        if (query.contactId)
            params.set('contactId', query.contactId);
        if (query.topic)
            params.set('topic', query.topic);
        if (query.channel)
            params.set('channel', query.channel);
        if (query.token)
            params.set('token', query.token);
        const qs = `?${params.toString()}`;
        const path = `/public/collection/${encodeURIComponent(collectionId)}/comm/unsubscribe${qs}`;
        return request(path);
    }
    comms.unsubscribe = unsubscribe;
    /**
     * Public: sign an email address up for topics (a newsletter, updates) — works signed out.
     * Double opt-in: nothing is consented until the address's owner clicks the confirmation link
     * SmartLinks emails them. Always answers `{ ok: true, pending: true }` (it never reveals whether
     * the address is already known). Topics must be ones configured in the collection's comm settings.
     * Set comm settings `signup.confirmedUrl` to send people to your own page after confirming.
     * POST /public/collection/:collectionId/comm/signup
     */
    async function signup(collectionId, body) {
        const path = `/public/collection/${encodeURIComponent(collectionId)}/comm/signup`;
        return post(path, body);
    }
    comms.signup = signup;
    /**
     * Public: Upsert default consent for a contact.
     * POST /public/collection/:collectionId/comm/consent
     */
    async function upsertConsent(collectionId, body) {
        const path = `/public/collection/${encodeURIComponent(collectionId)}/comm/consent`;
        return post(path, body);
    }
    comms.upsertConsent = upsertConsent;
    /**
     * Public: Upsert preferences for a specific subject (or default if subject omitted).
     * POST /public/collection/:collectionId/comm/preferences
     */
    async function upsertPreferences(collectionId, body) {
        const path = `/public/collection/${encodeURIComponent(collectionId)}/comm/preferences`;
        return post(path, body);
    }
    comms.upsertPreferences = upsertPreferences;
    /**
     * Public: Subscribe/unsubscribe contact to a subject.
     * POST /public/collection/:collectionId/comm/subscribe
     */
    async function subscribe(collectionId, body) {
        const path = `/public/collection/${encodeURIComponent(collectionId)}/comm/subscribe`;
        return post(path, body);
    }
    comms.subscribe = subscribe;
    /**
     * Public: Check subscription status for a subject.
     * GET /public/collection/:collectionId/comm/subscription/check
     */
    async function checkSubscription(collectionId, query) {
        const params = new URLSearchParams();
        if (query.contactId)
            params.set('contactId', query.contactId);
        params.set('subjectType', query.subjectType);
        params.set('subjectId', query.subjectId);
        if (query.productId)
            params.set('productId', String(query.productId));
        const qs = `?${params.toString()}`;
        const path = `/public/collection/${encodeURIComponent(collectionId)}/comm/subscription/check${qs}`;
        return request(path);
    }
    comms.checkSubscription = checkSubscription;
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
    async function listMethods(collectionId, query) {
        const params = new URLSearchParams();
        if (query.contactId)
            params.set('contactId', query.contactId);
        if (query.type)
            params.set('type', query.type);
        const qs = `?${params.toString()}`;
        const path = `/public/collection/${encodeURIComponent(collectionId)}/comm/methods${qs}`;
        return request(path);
    }
    comms.listMethods = listMethods;
    /**
     * Public: Register email method for a contact.
     * POST /public/collection/:collectionId/comm/email/register
     */
    async function registerEmail(collectionId, body) {
        const path = `/public/collection/${encodeURIComponent(collectionId)}/comm/email/register`;
        return post(path, body);
    }
    comms.registerEmail = registerEmail;
    /**
     * Public: Register SMS method for a contact.
     * POST /public/collection/:collectionId/comm/sms/register
     */
    async function registerSms(collectionId, body) {
        const path = `/public/collection/${encodeURIComponent(collectionId)}/comm/sms/register`;
        return post(path, body);
    }
    comms.registerSms = registerSms;
    /**
     * Public: Resolve contacts for a subject with identity hints.
     * POST /public/collection/:collectionId/comm/subscriptions/resolve
     */
    async function resolveSubscriptions(collectionId, body) {
        const path = `/public/collection/${encodeURIComponent(collectionId)}/comm/subscriptions/resolve`;
        return post(path, body);
    }
    comms.resolveSubscriptions = resolveSubscriptions;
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
    async function queryByUser(collectionId, body = {}) {
        const path = `/admin/collection/${encodeURIComponent(collectionId)}/comm/query/by-user`;
        return post(path, body);
    }
    comms.queryByUser = queryByUser;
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
    async function queryRecipientIds(collectionId, body) {
        const path = `/admin/collection/${encodeURIComponent(collectionId)}/comm/query/recipient-ids`;
        return post(path, body);
    }
    comms.queryRecipientIds = queryRecipientIds;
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
    async function queryRecipientsWithoutInteraction(collectionId, body) {
        const path = `/admin/collection/${encodeURIComponent(collectionId)}/comm/query/recipients/without-interaction`;
        return post(path, body);
    }
    comms.queryRecipientsWithoutInteraction = queryRecipientsWithoutInteraction;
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
    async function queryRecipientsWithInteraction(collectionId, body) {
        const path = `/admin/collection/${encodeURIComponent(collectionId)}/comm/query/recipients/with-interaction`;
        return post(path, body);
    }
    comms.queryRecipientsWithInteraction = queryRecipientsWithInteraction;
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
    async function sendTransactional(collectionId, body) {
        const encodedCollectionId = encodeURIComponent(collectionId);
        const path = `/admin/collection/${encodedCollectionId}/comm/send`;
        try {
            return await post(path, body);
        }
        catch (error) {
            // Backward compatibility for deployments still serving the legacy route.
            if ((error === null || error === void 0 ? void 0 : error.statusCode) === 404 || (error === null || error === void 0 ? void 0 : error.code) === 404) {
                const legacyPath = `/admin/collection/${encodedCollectionId}/comm.send`;
                return post(legacyPath, body);
            }
            throw error;
        }
    }
    comms.sendTransactional = sendTransactional;
    /**
     * Logging: Append a single communication event.
     * POST /admin/collection/:collectionId/comm/log
     */
    async function logCommunicationEvent(collectionId, body) {
        const path = `/admin/collection/${encodeURIComponent(collectionId)}/comm/log`;
        return post(path, body);
    }
    comms.logCommunicationEvent = logCommunicationEvent;
    /**
     * Logging: Append many communication events for a list of IDs.
     * POST /admin/collection/:collectionId/comm/log/bulk
     */
    async function logBulkCommunicationEvents(collectionId, body) {
        const path = `/admin/collection/${encodeURIComponent(collectionId)}/comm/log/bulk`;
        return post(path, body);
    }
    comms.logBulkCommunicationEvents = logBulkCommunicationEvents;
})(comms || (comms = {}));
