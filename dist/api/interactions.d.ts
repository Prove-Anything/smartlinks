import type { AdminInteractionsCountsByOutcomeInput, InteractionEventListOptions, AdminInteractionsAggregateInput, AdminInteractionsAggregateResult, InteractionEventBase, InteractionUpdateInput, OutcomeCount, InteractionEventRow, PublicInteractionsCountsByOutcomeInput, PublicInteractionsByUserInput, SubmitInteractionResult, InteractionTypeInput, EnsureInteractionTypeInput, InteractionTypeUpdateInput, InteractionTypeListOptions, AdminInteractionType, InteractionType } from "../types/interaction.js";
import type { ListResult } from "../types/list.js";
import type { Deleted } from "../types/common.js";
/**
 * Things people do that a business wants to count: votes, entries, sign-ups. Define the types, record events
 * and count them.
 */
export declare namespace interactions {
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
    function submitPublicEvent(params: {
        collectionId: string;
    } & InteractionEventBase): Promise<SubmitInteractionResult>;
    /** How many events an interaction has had, by outcome: the votes for each option, for example (public). */
    function countsByOutcome(params: {
        collectionId: string;
        body: PublicInteractionsCountsByOutcomeInput;
        authToken?: string;
    }): Promise<OutcomeCount[]>;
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
    function myInteractions(params: {
        collectionId: string;
        body: PublicInteractionsByUserInput;
        authToken?: string;
    }): Promise<ListResult<InteractionEventRow>>;
    /**
     * Public: list the collection's interaction types, optionally only one app's.
     * GET /public/collection/:collectionId/interactions
     *
     * @example
     * ```typescript
     * const { items, nextCursor } = await interactions.list({ collectionId: 'coll_123', appId: 'my-app', limit: 50 })
     * ```
     */
    function list(params: {
        collectionId: string;
    } & InteractionTypeListOptions): Promise<ListResult<InteractionType>>;
    /** One interaction type by id, as a visitor sees it (public). */
    function get(id: string, params: {
        collectionId: string;
    }): Promise<InteractionType>;
    /**
     * The calls that need an admin sign-in: the business's own view and actions (Studio, an app's admin
     * screens, server functions). They fail for anyone else.
     */
    namespace admin {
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
        function listEvents(params: {
            collectionId: string;
        } & InteractionEventListOptions): Promise<ListResult<InteractionEventRow>>;
        /**
         * POST /admin/collection/:collectionId/interactions/counts-by-outcome
         * Returns array of { outcome, count }.
         */
        function countsByOutcome(params: {
            collectionId: string;
        } & AdminInteractionsCountsByOutcomeInput): Promise<OutcomeCount[]>;
        /**
         * POST /admin/collection/:collectionId/interactions/aggregate
         * Returns grouped numeric aggregates (sum, avg, min, max, count).
         */
        function aggregate(params: {
            collectionId: string;
        } & AdminInteractionsAggregateInput): Promise<AdminInteractionsAggregateResult>;
        /**
         * Legacy-friendly alias for aggregate().
         */
        function aggregateByOutcome(params: {
            collectionId: string;
        } & AdminInteractionsAggregateInput): Promise<AdminInteractionsAggregateResult>;
        /**
         * POST /admin/collection/:collectionId/interactions/append
          * Appends one interaction event.
          *
          * `interactionId` must reference an existing interaction type definition.
          * This endpoint does not create interaction definitions.
         */
        function appendEvent(params: {
            collectionId: string;
        } & InteractionEventBase): Promise<{
            success: true;
        }>;
        /** Change an interaction event that was already recorded (admin only). */
        function updateEvent(params: {
            collectionId: string;
        } & InteractionUpdateInput): Promise<{
            success: true;
        }>;
        /** Create an interaction type (admin only). */
        function create(params: {
            collectionId: string;
        } & InteractionTypeInput): Promise<AdminInteractionType>;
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
        function list(params: {
            collectionId: string;
        } & InteractionTypeListOptions): Promise<ListResult<AdminInteractionType>>;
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
        function ensureType(params: {
            collectionId: string;
        } & EnsureInteractionTypeInput): Promise<AdminInteractionType>;
        /**
         * One interaction type by id, as the business sees it (admin only). A visitor's view is
         * `interactions.get`.
         */
        function get(id: string, params: {
            collectionId: string;
        }): Promise<AdminInteractionType>;
        /** Change an interaction type: only the fields given (admin only). */
        function update(id: string, params: {
            collectionId: string;
        } & InteractionTypeUpdateInput): Promise<AdminInteractionType>;
        /** Delete an interaction type (admin only). */
        function remove(id: string, params: {
            collectionId: string;
        }): Promise<Deleted>;
    }
    /**
     * The admin functions or the public ones, by the `isAdmin` the host passed in:
     * `interactions.adminIf(isAdmin).get(…)`. Always admin is `interactions.admin.get(…)`; always public is
     * `interactions.get(…)`. Only functions both have can be called through it. It makes no request.
     */
    function adminIf(isAdmin: true): typeof admin;
    function adminIf(isAdmin: false): typeof interactions;
    function adminIf(isAdmin: boolean): typeof admin | typeof interactions;
}
