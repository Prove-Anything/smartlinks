// src/api/comms.ts
// Communications and notifications API for Smartlinks
var __rest = (this && this.__rest) || function (s, e) {
    var t = {};
    for (var p in s) if (Object.prototype.hasOwnProperty.call(s, p) && e.indexOf(p) < 0)
        t[p] = s[p];
    if (s != null && typeof Object.getOwnPropertySymbols === "function")
        for (var i = 0, p = Object.getOwnPropertySymbols(s); i < p.length; i++) {
            if (e.indexOf(p[i]) < 0 && Object.prototype.propertyIsEnumerable.call(s, p[i]))
                t[p[i]] = s[p[i]];
        }
    return t;
};
import { checkArgs } from "../args.js";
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
    async function getPushVapidPublicKey(params) {
        checkArgs("comms.getPushVapidPublicKey({ collectionId })", arguments, false);
        const { collectionId } = params;
        const path = `/public/collection/${encodeURIComponent(collectionId)}/comm/push/vapidPublicKey`;
        return request(path);
    }
    comms.getPushVapidPublicKey = getPushVapidPublicKey;
    /**
     * Public: Register a Web Push subscription under unified comms.
     * POST /public/collection/:collectionId/comm/push/register
     */
    async function registerPush(params) {
        checkArgs("comms.registerPush({ collectionId, … })", arguments, false);
        const { collectionId } = params, body = __rest(params, ["collectionId"]);
        const path = `/public/collection/${encodeURIComponent(collectionId)}/comm/push/register`;
        return post(path, body);
    }
    comms.registerPush = registerPush;
    /**
     * Public: Fetch configured topics for a collection.
     * GET /public/collection/:collectionId/comm/topics
     */
    async function getPublicTopics(params) {
        checkArgs("comms.getPublicTopics({ collectionId })", arguments, false);
        const { collectionId } = params;
        const path = `/public/collection/${encodeURIComponent(collectionId)}/comm/topics`;
        return request(path);
    }
    comms.getPublicTopics = getPublicTopics;
    /**
     * Public: Unsubscribe a contact from a category or channel.
     * GET /public/collection/:collectionId/comm/unsubscribe
     */
    async function unsubscribe(params) {
        checkArgs("comms.unsubscribe({ collectionId, … })", arguments, false);
        const { collectionId } = params, query = __rest(params, ["collectionId"]);
        const search = new URLSearchParams();
        if (query.contactId)
            search.set('contactId', query.contactId);
        if (query.topic)
            search.set('topic', query.topic);
        if (query.channel)
            search.set('channel', query.channel);
        if (query.token)
            search.set('token', query.token);
        const qs = `?${search.toString()}`;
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
    async function signup(params) {
        checkArgs("comms.signup({ collectionId, … })", arguments, false);
        const { collectionId } = params, body = __rest(params, ["collectionId"]);
        const path = `/public/collection/${encodeURIComponent(collectionId)}/comm/signup`;
        return post(path, body);
    }
    comms.signup = signup;
    /**
     * Public: Upsert default consent for a contact.
     * POST /public/collection/:collectionId/comm/consent
     */
    async function upsertConsent(params) {
        checkArgs("comms.upsertConsent({ collectionId, … })", arguments, false);
        const { collectionId } = params, body = __rest(params, ["collectionId"]);
        const path = `/public/collection/${encodeURIComponent(collectionId)}/comm/consent`;
        return post(path, body);
    }
    comms.upsertConsent = upsertConsent;
    /**
     * Public: Upsert preferences for a specific subject (or default if subject omitted).
     * POST /public/collection/:collectionId/comm/preferences
     */
    async function upsertPreferences(params) {
        checkArgs("comms.upsertPreferences({ collectionId, … })", arguments, false);
        const { collectionId } = params, body = __rest(params, ["collectionId"]);
        const path = `/public/collection/${encodeURIComponent(collectionId)}/comm/preferences`;
        return post(path, body);
    }
    comms.upsertPreferences = upsertPreferences;
    /**
     * Public: Subscribe/unsubscribe contact to a subject.
     * POST /public/collection/:collectionId/comm/subscribe
     */
    async function subscribe(params) {
        checkArgs("comms.subscribe({ collectionId, … })", arguments, false);
        const { collectionId } = params, body = __rest(params, ["collectionId"]);
        const path = `/public/collection/${encodeURIComponent(collectionId)}/comm/subscribe`;
        return post(path, body);
    }
    comms.subscribe = subscribe;
    /**
     * Public: Check subscription status for a subject.
     * GET /public/collection/:collectionId/comm/subscription/check
     */
    async function checkSubscription(params) {
        checkArgs("comms.checkSubscription({ collectionId, … })", arguments, false);
        const { collectionId } = params, query = __rest(params, ["collectionId"]);
        const search = new URLSearchParams();
        if (query.contactId)
            search.set('contactId', query.contactId);
        search.set('subjectType', query.subjectType);
        search.set('subjectId', query.subjectId);
        if (query.productId)
            search.set('productId', String(query.productId));
        const qs = `?${search.toString()}`;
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
     * const { items: methods } = await comms.listMethods({ collectionId, type: 'email' })
     * ```
     */
    async function listMethods(params) {
        checkArgs("comms.listMethods({ collectionId, … })", arguments, false);
        const { collectionId } = params, query = __rest(params, ["collectionId"]);
        const search = new URLSearchParams();
        if (query.contactId)
            search.set('contactId', query.contactId);
        if (query.type)
            search.set('type', query.type);
        const qs = `?${search.toString()}`;
        const path = `/public/collection/${encodeURIComponent(collectionId)}/comm/methods${qs}`;
        return request(path);
    }
    comms.listMethods = listMethods;
    /**
     * Public: Register email method for a contact.
     * POST /public/collection/:collectionId/comm/email/register
     */
    async function registerEmail(params) {
        checkArgs("comms.registerEmail({ collectionId, … })", arguments, false);
        const { collectionId } = params, body = __rest(params, ["collectionId"]);
        const path = `/public/collection/${encodeURIComponent(collectionId)}/comm/email/register`;
        return post(path, body);
    }
    comms.registerEmail = registerEmail;
    /**
     * Public: Register SMS method for a contact.
     * POST /public/collection/:collectionId/comm/sms/register
     */
    async function registerSms(params) {
        checkArgs("comms.registerSms({ collectionId, … })", arguments, false);
        const { collectionId } = params, body = __rest(params, ["collectionId"]);
        const path = `/public/collection/${encodeURIComponent(collectionId)}/comm/sms/register`;
        return post(path, body);
    }
    comms.registerSms = registerSms;
    /**
     * Public: Resolve contacts for a subject with identity hints.
     * POST /public/collection/:collectionId/comm/subscriptions/resolve
     */
    async function resolveSubscriptions(params) {
        checkArgs("comms.resolveSubscriptions({ collectionId, … })", arguments, false);
        const { collectionId } = params, body = __rest(params, ["collectionId"]);
        const path = `/public/collection/${encodeURIComponent(collectionId)}/comm/subscriptions/resolve`;
        return post(path, body);
    }
    comms.resolveSubscriptions = resolveSubscriptions;
    /**
     * The calls that need an admin sign-in: the business's own view and actions (Studio, an app's admin
     * screens, server functions). They fail for anyone else.
     */
    let admin;
    (function (admin) {
        // Admin Comms Settings
        /**
         * Admin: Get current comms settings for a collection.
         * GET /admin/collection/:collectionId/comm.settings
         * Optional query: includeSecret=true to include unsub.secret in response.
         */
        async function getSettings(params) {
            checkArgs("comms.admin.getSettings({ collectionId, … })", arguments, false);
            const { collectionId } = params, opts = __rest(params, ["collectionId"]);
            const search = new URLSearchParams();
            if (opts.includeSecret)
                search.set('includeSecret', 'true');
            const qs = search.toString() ? `?${search.toString()}` : '';
            const path = `/admin/collection/${encodeURIComponent(collectionId)}/comm.settings${qs}`;
            return request(path);
        }
        admin.getSettings = getSettings;
        /**
         * Admin: Patch comms settings for a collection.
         * PATCH /admin/collection/:collectionId/comm.settings
         */
        async function updateSettings(params) {
            checkArgs("comms.admin.updateSettings({ collectionId, … })", arguments, false);
            const { collectionId } = params, body = __rest(params, ["collectionId"]);
            const path = `/admin/collection/${encodeURIComponent(collectionId)}/comm.settings`;
            return patch(path, body);
        }
        admin.updateSettings = updateSettings;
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
        async function listByUser(params) {
            checkArgs("comms.admin.listByUser({ collectionId, … })", arguments, false);
            const { collectionId } = params, body = __rest(params, ["collectionId"]);
            const path = `/admin/collection/${encodeURIComponent(collectionId)}/comm/query/by-user`;
            return post(path, body);
        }
        admin.listByUser = listByUser;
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
        async function listRecipientIds(params) {
            checkArgs("comms.admin.listRecipientIds({ collectionId, … })", arguments, false);
            const { collectionId } = params, body = __rest(params, ["collectionId"]);
            const path = `/admin/collection/${encodeURIComponent(collectionId)}/comm/query/recipient-ids`;
            return post(path, body);
        }
        admin.listRecipientIds = listRecipientIds;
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
        async function listRecipientsWithoutInteraction(params) {
            checkArgs("comms.admin.listRecipientsWithoutInteraction({ collectionId, … })", arguments, false);
            const { collectionId } = params, body = __rest(params, ["collectionId"]);
            const path = `/admin/collection/${encodeURIComponent(collectionId)}/comm/query/recipients/without-interaction`;
            return post(path, body);
        }
        admin.listRecipientsWithoutInteraction = listRecipientsWithoutInteraction;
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
        async function listRecipientsWithInteraction(params) {
            checkArgs("comms.admin.listRecipientsWithInteraction({ collectionId, … })", arguments, false);
            const { collectionId } = params, body = __rest(params, ["collectionId"]);
            const path = `/admin/collection/${encodeURIComponent(collectionId)}/comm/query/recipients/with-interaction`;
            return post(path, body);
        }
        admin.listRecipientsWithInteraction = listRecipientsWithInteraction;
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
        async function sendTransactional(params) {
            checkArgs("comms.admin.sendTransactional({ collectionId, … })", arguments, false);
            const { collectionId } = params, body = __rest(params, ["collectionId"]);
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
        admin.sendTransactional = sendTransactional;
        /**
         * Logging: Append a single communication event.
         * POST /admin/collection/:collectionId/comm/log
         */
        async function logCommunicationEvent(params) {
            checkArgs("comms.admin.logCommunicationEvent({ collectionId, … })", arguments, false);
            const { collectionId } = params, body = __rest(params, ["collectionId"]);
            const path = `/admin/collection/${encodeURIComponent(collectionId)}/comm/log`;
            return post(path, body);
        }
        admin.logCommunicationEvent = logCommunicationEvent;
        /**
         * Logging: Append many communication events for a list of IDs.
         * POST /admin/collection/:collectionId/comm/log/bulk
         */
        async function logBulkCommunicationEvents(params) {
            checkArgs("comms.admin.logBulkCommunicationEvents({ collectionId, … })", arguments, false);
            const { collectionId } = params, body = __rest(params, ["collectionId"]);
            const path = `/admin/collection/${encodeURIComponent(collectionId)}/comm/log/bulk`;
            return post(path, body);
        }
        admin.logBulkCommunicationEvents = logBulkCommunicationEvents;
    })(admin = comms.admin || (comms.admin = {}));
})(comms || (comms = {}));
