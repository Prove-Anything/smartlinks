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
// src/api/interactions.ts
import { checkArgs } from "../args.js";
import { pickAdmin } from "../adminIf.js";
import { request, post, patch, del } from "../http.js";
import { listQuery } from "../list.js";
/**
 * Things people do that a business wants to count: votes, entries, sign-ups. Define the types, record events
 * and count them.
 */
export var interactions;
(function (interactions) {
    /**
     * POST /api/v1/public/collection/:collectionId/interactions/submit
     *
     * Submits an interaction event from a public/client-side context.
    * `interactionId` must reference an existing interaction type definition.
    * This endpoint does not create interaction definitions.
     * When the interaction has `allowAnonymousSubmit: true`, neither `userId` nor
     * `contactId` is required. Pass `anonId` inside `metadata` to enable
     * device-level deduplication via `uniquePerAnonId`.
     *
     * A refused event (already voted, not open yet, sign-in needed) throws: `error.details` says why, as
     * `SubmitInteractionError`.
     *
     * @example
     * ```typescript
     * try {
     *   await interactions.submitPublicEvent({ collectionId: 'coll_123', appId: 'votes', interactionId, outcome: 'a' })
     * } catch (error) {
     *   if (error instanceof SmartlinksApiError && error.details?.reason === 'duplicate') showAlreadyVoted()
     *   else throw error
     * }
     * ```
     */
    async function submitPublicEvent(params) {
        checkArgs("interactions.submitPublicEvent({ collectionId, … })", arguments, false);
        const { collectionId } = params, body = __rest(params, ["collectionId"]);
        const path = `/public/collection/${encodeURIComponent(collectionId)}/interactions/submit`;
        return post(path, body);
    }
    interactions.submitPublicEvent = submitPublicEvent;
    // Public endpoints (permission-aware)
    /** How many events an interaction has had, by outcome: the votes for each option, for example (public). */
    async function countsByOutcome(params) {
        checkArgs("interactions.countsByOutcome({ collectionId, body, authToken })", arguments, false);
        const { collectionId, body, authToken } = params;
        const path = `/public/collection/${encodeURIComponent(collectionId)}/interactions/counts-by-outcome`;
        const headers = authToken ? { AUTHORIZATION: `Bearer ${authToken}` } : undefined;
        return post(path, body, headers);
    }
    interactions.countsByOutcome = countsByOutcome;
    /**
     * The signed-in person's own interaction events (where the type allows it), a page at a time
     * (`limit` and `cursor` in the body). The time window is `from` / `to`.
     * POST /public/collection/:collectionId/interactions/by-user
     *
     * @example
     * ```typescript
     * const query = { appId: 'my-app', interactionId: voteTypeId, limit: 50 }
     * let page = await interactions.myInteractions({ collectionId: 'coll_123', body: query })
     * while (page.nextCursor) page = await interactions.myInteractions({ collectionId: 'coll_123', body: { ...query, cursor: page.nextCursor } })
     * ```
     */
    async function myInteractions(params) {
        checkArgs("interactions.myInteractions({ collectionId, body, authToken })", arguments, false);
        const { collectionId, body, authToken } = params;
        const path = `/public/collection/${encodeURIComponent(collectionId)}/interactions/by-user`;
        const headers = authToken ? { AUTHORIZATION: `Bearer ${authToken}` } : undefined;
        return post(path, body, headers);
    }
    interactions.myInteractions = myInteractions;
    /**
     * Public: list the collection's interaction types, optionally only one app's.
     * GET /public/collection/:collectionId/interactions
     *
     * @example
     * ```typescript
     * const { items, nextCursor } = await interactions.list({ collectionId: 'coll_123', appId: 'my-app', limit: 50 })
     * ```
     */
    async function list(params) {
        checkArgs("interactions.list({ collectionId, … })", arguments, false);
        const { collectionId } = params, query = __rest(params, ["collectionId"]);
        const qs = listQuery(query);
        const path = `/public/collection/${encodeURIComponent(collectionId)}/interactions/${qs}`;
        return request(path);
    }
    interactions.list = list;
    // Public: get a single interaction definition (Postgres)
    /** One interaction type by id, as a visitor sees it (public). */
    async function get(id, params) {
        checkArgs("interactions.get(id, { collectionId })", arguments, true);
        const { collectionId } = params;
        const path = `/public/collection/${encodeURIComponent(collectionId)}/interactions/${encodeURIComponent(id)}`;
        return request(path);
    }
    interactions.get = get;
    /**
     * The calls that need an admin sign-in: the business's own view and actions (Studio, an app's admin
     * screens, server functions). They fail for anyone else.
     */
    let admin;
    (function (admin) {
        /**
         * POST /admin/collection/:collectionId/interactions/query
         * Flexible query for interaction events, a page at a time (`limit` and `cursor` in the body). The
         * time window is `from` / `to`. Sort with `orderBy: [{ timestamp: 'asc' }]`; bring each event's
         * interaction type along with `expand: ['interaction']`.
         *
         * @example
         * ```typescript
         * const query = { appId: 'my-app', interactionId: voteTypeId, from: '2026-11-01T00:00:00Z', limit: 500 }
         * let page = await interactions.admin.listEvents({ collectionId: 'coll_123', ...query, orderBy: [{ timestamp: 'desc' }], expand: ['interaction'] })
         * while (page.nextCursor) page = await interactions.admin.listEvents({ collectionId: 'coll_123', ...query, cursor: page.nextCursor })
         * ```
         */
        async function listEvents(params) {
            checkArgs("interactions.admin.listEvents({ collectionId, … })", arguments, false);
            const { collectionId } = params, body = __rest(params, ["collectionId"]);
            const path = `/admin/collection/${encodeURIComponent(collectionId)}/interactions/query`;
            return post(path, body);
        }
        admin.listEvents = listEvents;
        /**
         * POST /admin/collection/:collectionId/interactions/counts-by-outcome
         * Returns array of { outcome, count }.
         */
        async function countsByOutcome(params) {
            checkArgs("interactions.admin.countsByOutcome({ collectionId, … })", arguments, false);
            const { collectionId } = params, query = __rest(params, ["collectionId"]);
            const path = `/admin/collection/${encodeURIComponent(collectionId)}/interactions/counts-by-outcome`;
            return post(path, query);
        }
        admin.countsByOutcome = countsByOutcome;
        /**
         * POST /admin/collection/:collectionId/interactions/aggregate
         * Returns grouped numeric aggregates (sum, avg, min, max, count).
         */
        async function aggregate(params) {
            checkArgs("interactions.admin.aggregate({ collectionId, … })", arguments, false);
            const { collectionId } = params, body = __rest(params, ["collectionId"]);
            const path = `/admin/collection/${encodeURIComponent(collectionId)}/interactions/aggregate`;
            return post(path, body);
        }
        admin.aggregate = aggregate;
        /**
         * Legacy-friendly alias for aggregate().
         */
        async function aggregateByOutcome(params) {
            checkArgs("interactions.admin.aggregateByOutcome({ collectionId, … })", arguments, false);
            const { collectionId } = params, body = __rest(params, ["collectionId"]);
            return aggregate(Object.assign({ collectionId }, body));
        }
        admin.aggregateByOutcome = aggregateByOutcome;
        // Deprecated endpoint removed: actorIdsByInteraction
        /**
         * POST /admin/collection/:collectionId/interactions/append
          * Appends one interaction event.
          *
          * `interactionId` must reference an existing interaction type definition.
          * This endpoint does not create interaction definitions.
         */
        async function appendEvent(params) {
            checkArgs("interactions.admin.appendEvent({ collectionId, … })", arguments, false);
            const { collectionId } = params, body = __rest(params, ["collectionId"]);
            if (!body.userId && !body.contactId) {
                throw new Error("InteractionEventBase must include one of userId or contactId");
            }
            const path = `/admin/collection/${encodeURIComponent(collectionId)}/interactions/append`;
            return post(path, body);
        }
        admin.appendEvent = appendEvent;
        /** Change an interaction event that was already recorded (admin only). */
        async function updateEvent(params) {
            checkArgs("interactions.admin.updateEvent({ collectionId, … })", arguments, false);
            const { collectionId } = params, body = __rest(params, ["collectionId"]);
            if (!body.userId && !body.contactId) {
                throw new Error("InteractionEventBase must include one of userId or contactId");
            }
            const path = `/admin/collection/${encodeURIComponent(collectionId)}/interactions/event/update`;
            return post(path, body);
        }
        admin.updateEvent = updateEvent;
        // CRUD: Interaction Types (Postgres)
        /** Create an interaction type (admin only). */
        async function create(params) {
            checkArgs("interactions.admin.create({ collectionId, … })", arguments, false);
            const { collectionId } = params, body = __rest(params, ["collectionId"]);
            const path = `/admin/collection/${encodeURIComponent(collectionId)}/interactions/`;
            return post(path, body);
        }
        admin.create = create;
        /**
         * List the collection's interaction types (admin), optionally only one app's.
         * GET /admin/collection/:collectionId/interactions
         *
         * @example
         * ```typescript
         * let page = await interactions.admin.list({ collectionId: 'coll_123', appId: 'my-app', limit: 100 })
         * while (page.nextCursor) page = await interactions.admin.list({ collectionId: 'coll_123', appId: 'my-app', limit: 100, cursor: page.nextCursor })
         * ```
         */
        async function list(params) {
            checkArgs("interactions.admin.list({ collectionId, … })", arguments, false);
            const { collectionId } = params, query = __rest(params, ["collectionId"]);
            const qs = listQuery(query);
            const path = `/admin/collection/${encodeURIComponent(collectionId)}/interactions/${qs}`;
            return request(path);
        }
        admin.list = list;
        /**
         * Find this app's interaction type by its readable `key` (data.interactionType), or create it.
         * Returns the type record — its `id` is the server-minted UUID every event must use.
         * ADMIN only (run it in your admin/setup screen), then store the id in your app config so
         * public code can read it: `interactionIds: { vote: type.id }`. Safe to run on every setup.
         *
         * @example
         * const vote = await SL.interactions.admin.ensureType({ collectionId,
         *   appId: 'my-app', key: 'vote', permissions: { allowPublicSubmit: true, uniquePerUser: true },
         *   display: { title: 'Cast a vote', description: 'Someone voted in the poll' },
         * })
         * // vote.id → '52bab6fa-…' — store it in config; never hardcode 'vote' as an interactionId
         * // Always give display.title: it's the name staff see in the CRM, on activity and when choosing
         * // "everyone who voted" for a segment. (Without one the platform names it from the key.)
         */
        async function ensureType(params) {
            checkArgs("interactions.admin.ensureType({ collectionId, … })", arguments, false);
            const { collectionId } = params, input = __rest(params, ["collectionId"]);
            const { appId, key, permissions, display, data } = input;
            if (!appId || !key)
                throw new Error('interactions.admin.ensureType: appId and key are required');
            let cursor;
            for (;;) {
                const page = await list({ collectionId, appId, limit: 200, cursor });
                const found = (page.items || []).find((t) => t.data && t.data.interactionType === key);
                if (found)
                    return found;
                if (!page.nextCursor)
                    break;
                cursor = page.nextCursor;
            }
            return create(Object.assign(Object.assign({ collectionId,
                appId }, (permissions ? { permissions } : {})), { data: Object.assign(Object.assign(Object.assign({}, (data || {})), { interactionType: key }), (display ? { display } : {})) }));
        }
        admin.ensureType = ensureType;
        /**
         * One interaction type by id, as the business sees it (admin only). A visitor's view is
         * `interactions.get`.
         */
        async function get(id, params) {
            checkArgs("interactions.admin.get(id, { collectionId })", arguments, true);
            const { collectionId } = params;
            const path = `/admin/collection/${encodeURIComponent(collectionId)}/interactions/${encodeURIComponent(id)}`;
            return request(path);
        }
        admin.get = get;
        /** Change an interaction type: only the fields given (admin only). */
        async function update(id, params) {
            checkArgs("interactions.admin.update(id, { collectionId, … })", arguments, true);
            const { collectionId } = params, patchBody = __rest(params, ["collectionId"]);
            const path = `/admin/collection/${encodeURIComponent(collectionId)}/interactions/${encodeURIComponent(id)}`;
            return patch(path, patchBody);
        }
        admin.update = update;
        /** Delete an interaction type (admin only). */
        async function remove(id, params) {
            checkArgs("interactions.admin.remove(id, { collectionId })", arguments, true);
            const { collectionId } = params;
            const path = `/admin/collection/${encodeURIComponent(collectionId)}/interactions/${encodeURIComponent(id)}`;
            return del(path);
        }
        admin.remove = remove;
    })(admin = interactions.admin || (interactions.admin = {}));
    function adminIf(isAdmin) {
        return pickAdmin('interactions', isAdmin, admin, interactions);
    }
    interactions.adminIf = adminIf;
})(interactions || (interactions = {}));
