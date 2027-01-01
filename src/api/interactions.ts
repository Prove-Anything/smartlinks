// src/api/interactions.ts
import { checkArgs } from "../args"
import { pickAdmin } from "../adminIf"
import { request, post, patch, del } from "../http"
import type {
  // Admin/public analytics
  AdminInteractionsCountsByOutcomeInput,
  InteractionEventListOptions,
  AdminInteractionsAggregateInput,
  AdminInteractionsAggregateResult,
  InteractionEventBase,
  InteractionUpdateInput,
  OutcomeCount,
  InteractionEventRow,
  PublicInteractionsCountsByOutcomeInput,
  PublicInteractionsByUserInput,
  // Public submit responses
  SubmitInteractionResult,
  // CRUD
  InteractionTypeInput,
  EnsureInteractionTypeInput,
  InteractionTypeUpdateInput,
  InteractionTypeListOptions,
  AdminInteractionType,
  InteractionType,
} from "../types/interaction"
import type { ListResult } from "../types/list"
import { listQuery } from "../list"
import type { Deleted } from "../types/common"

/**
 * Things people do that a business wants to count: votes, entries, sign-ups. Define the types, record events
 * and count them.
 */
export namespace interactions {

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
  export async function submitPublicEvent(params: { collectionId: string } & InteractionEventBase
  ): Promise<SubmitInteractionResult> {
    checkArgs("interactions.submitPublicEvent({ collectionId, … })", arguments, false)
    const { collectionId, ...body } = params
    const path = `/public/collection/${encodeURIComponent(collectionId)}/interactions/submit`
    return post<SubmitInteractionResult>(path, body)
  }

  // Public endpoints (permission-aware)
  /** How many events an interaction has had, by outcome: the votes for each option, for example (public). */
  export async function countsByOutcome(params: { collectionId: string; body: PublicInteractionsCountsByOutcomeInput; authToken?: string }
  ): Promise<OutcomeCount[]> {
    checkArgs("interactions.countsByOutcome({ collectionId, body, authToken })", arguments, false)
    const { collectionId, body, authToken } = params
    const path = `/public/collection/${encodeURIComponent(collectionId)}/interactions/counts-by-outcome`
    const headers = authToken ? { AUTHORIZATION: `Bearer ${authToken}` } : undefined
    return post<OutcomeCount[]>(path, body, headers)
  }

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
  export async function myInteractions(params: { collectionId: string; body: PublicInteractionsByUserInput; authToken?: string }
  ): Promise<ListResult<InteractionEventRow>> {
    checkArgs("interactions.myInteractions({ collectionId, body, authToken })", arguments, false)
    const { collectionId, body, authToken } = params
    const path = `/public/collection/${encodeURIComponent(collectionId)}/interactions/by-user`
    const headers = authToken ? { AUTHORIZATION: `Bearer ${authToken}` } : undefined
    return post<ListResult<InteractionEventRow>>(path, body, headers)
  }

  /**
   * Public: list the collection's interaction types, optionally only one app's.
   * GET /public/collection/:collectionId/interactions
   *
   * @example
   * ```typescript
   * const { items, nextCursor } = await interactions.list({ collectionId: 'coll_123', appId: 'my-app', limit: 50 })
   * ```
   */
  export async function list(params: { collectionId: string } & InteractionTypeListOptions
  ): Promise<ListResult<InteractionType>> {
    checkArgs("interactions.list({ collectionId, … })", arguments, false)
    const { collectionId, ...query } = params
    const qs = listQuery(query)
    const path = `/public/collection/${encodeURIComponent(collectionId)}/interactions/${qs}`
    return request<ListResult<InteractionType>>(path)
  }

  // Public: get a single interaction definition (Postgres)
  /** One interaction type by id, as a visitor sees it (public). */
  export async function get(id: string, params: { collectionId: string }
  ): Promise<InteractionType> {
    checkArgs("interactions.get(id, { collectionId })", arguments, true)
    const { collectionId } = params
    const path = `/public/collection/${encodeURIComponent(collectionId)}/interactions/${encodeURIComponent(id)}`
    return request<InteractionType>(path)
  }

  /**
   * The calls that need an admin sign-in: the business's own view and actions (Studio, an app's admin
   * screens, server functions). They fail for anyone else.
   */
  export namespace admin {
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
    export async function listEvents(params: { collectionId: string } & InteractionEventListOptions
    ): Promise<ListResult<InteractionEventRow>> {
      checkArgs("interactions.admin.listEvents({ collectionId, … })", arguments, false)
      const { collectionId, ...body } = params
      const path = `/admin/collection/${encodeURIComponent(collectionId)}/interactions/query`
      return post<ListResult<InteractionEventRow>>(path, body)
    }

    /**
     * POST /admin/collection/:collectionId/interactions/counts-by-outcome
     * Returns array of { outcome, count }.
     */
    export async function countsByOutcome(params: { collectionId: string } & AdminInteractionsCountsByOutcomeInput
    ): Promise<OutcomeCount[]> {
      checkArgs("interactions.admin.countsByOutcome({ collectionId, … })", arguments, false)
      const { collectionId, ...query } = params
      const path = `/admin/collection/${encodeURIComponent(collectionId)}/interactions/counts-by-outcome`
      return post<OutcomeCount[]>(path, query)
    }

    /**
     * POST /admin/collection/:collectionId/interactions/aggregate
     * Returns grouped numeric aggregates (sum, avg, min, max, count).
     */
    export async function aggregate(params: { collectionId: string } & AdminInteractionsAggregateInput
    ): Promise<AdminInteractionsAggregateResult> {
      checkArgs("interactions.admin.aggregate({ collectionId, … })", arguments, false)
      const { collectionId, ...body } = params
      const path = `/admin/collection/${encodeURIComponent(collectionId)}/interactions/aggregate`
      return post<AdminInteractionsAggregateResult>(path, body)
    }

    /**
     * Legacy-friendly alias for aggregate().
     */
    export async function aggregateByOutcome(params: { collectionId: string } & AdminInteractionsAggregateInput
    ): Promise<AdminInteractionsAggregateResult> {
      checkArgs("interactions.admin.aggregateByOutcome({ collectionId, … })", arguments, false)
      const { collectionId, ...body } = params
      return aggregate({ collectionId, ...body })
    }

    // Deprecated endpoint removed: actorIdsByInteraction

    /**
     * POST /admin/collection/:collectionId/interactions/append
      * Appends one interaction event.
      *
      * `interactionId` must reference an existing interaction type definition.
      * This endpoint does not create interaction definitions.
     */
    export async function appendEvent(params: { collectionId: string } & InteractionEventBase
    ): Promise<{ success: true }> {
      checkArgs("interactions.admin.appendEvent({ collectionId, … })", arguments, false)
      const { collectionId, ...body } = params
      if (!body.userId && !body.contactId) {
        throw new Error("InteractionEventBase must include one of userId or contactId")
      }
      const path = `/admin/collection/${encodeURIComponent(collectionId)}/interactions/append`
      return post<{ success: true }>(path, body)
    }

    /** Change an interaction event that was already recorded (admin only). */
    export async function updateEvent(params: { collectionId: string } & InteractionUpdateInput
    ): Promise<{ success: true }> {
      checkArgs("interactions.admin.updateEvent({ collectionId, … })", arguments, false)
      const { collectionId, ...body } = params
      if (!body.userId && !body.contactId) {
        throw new Error("InteractionEventBase must include one of userId or contactId")
      }
      const path = `/admin/collection/${encodeURIComponent(collectionId)}/interactions/event/update`
      return post<{ success: true }>(path, body)
    }


    // CRUD: Interaction Types (Postgres)
    /** Create an interaction type (admin only). */
    export async function create(params: { collectionId: string } & InteractionTypeInput
    ): Promise<AdminInteractionType> {
      checkArgs("interactions.admin.create({ collectionId, … })", arguments, false)
      const { collectionId, ...body } = params
      const path = `/admin/collection/${encodeURIComponent(collectionId)}/interactions/`
      return post<AdminInteractionType>(path, body)
    }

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
    export async function list(params: { collectionId: string } & InteractionTypeListOptions
    ): Promise<ListResult<AdminInteractionType>> {
      checkArgs("interactions.admin.list({ collectionId, … })", arguments, false)
      const { collectionId, ...query } = params
      const qs = listQuery(query)
      const path = `/admin/collection/${encodeURIComponent(collectionId)}/interactions/${qs}`
      return request<ListResult<AdminInteractionType>>(path)
    }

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
    export async function ensureType(params: { collectionId: string } & EnsureInteractionTypeInput
    ): Promise<AdminInteractionType> {
      checkArgs("interactions.admin.ensureType({ collectionId, … })", arguments, false)
      const { collectionId, ...input } = params
      const { appId, key, permissions, display, data } = input
      if (!appId || !key) throw new Error('interactions.admin.ensureType: appId and key are required')
      let cursor: string | undefined
      for (;;) {
        const page = await list({ collectionId, appId, limit: 200, cursor })
        const found = (page.items || []).find((t) => t.data && t.data.interactionType === key)
        if (found) return found
        if (!page.nextCursor) break
        cursor = page.nextCursor
      }
      return create({
        collectionId,
        appId,
        ...(permissions ? { permissions } : {}),
        data: { ...(data || {}), interactionType: key, ...(display ? { display } : {}) },
      })
    }

    /**
     * One interaction type by id, as the business sees it (admin only). A visitor's view is
     * `interactions.get`.
     */
    export async function get(id: string, params: { collectionId: string }
    ): Promise<AdminInteractionType> {
      checkArgs("interactions.admin.get(id, { collectionId })", arguments, true)
      const { collectionId } = params
      const path = `/admin/collection/${encodeURIComponent(collectionId)}/interactions/${encodeURIComponent(id)}`
      return request<AdminInteractionType>(path)
    }

    /** Change an interaction type: only the fields given (admin only). */
    export async function update(id: string, params: { collectionId: string } & InteractionTypeUpdateInput
    ): Promise<AdminInteractionType> {
      checkArgs("interactions.admin.update(id, { collectionId, … })", arguments, true)
      const { collectionId, ...patchBody } = params
      const path = `/admin/collection/${encodeURIComponent(collectionId)}/interactions/${encodeURIComponent(id)}`
      return patch<AdminInteractionType>(path, patchBody)
    }

    /** Delete an interaction type (admin only). */
    export async function remove(id: string, params: { collectionId: string }
    ): Promise<Deleted> {
      checkArgs("interactions.admin.remove(id, { collectionId })", arguments, true)
      const { collectionId } = params
      const path = `/admin/collection/${encodeURIComponent(collectionId)}/interactions/${encodeURIComponent(id)}`
      return del<Deleted>(path)
    }
  }

  /**
   * The admin functions or the public ones, by the `isAdmin` the host passed in:
   * `interactions.adminIf(isAdmin).get(…)`. Always admin is `interactions.admin.get(…)`; always public is
   * `interactions.get(…)`. Only functions both have can be called through it. It makes no request.
   */
  export function adminIf(isAdmin: true): typeof admin
  export function adminIf(isAdmin: false): typeof interactions
  export function adminIf(isAdmin: boolean): typeof admin | typeof interactions
  export function adminIf(isAdmin: boolean): typeof admin | typeof interactions {
    return pickAdmin('interactions', isAdmin, admin, interactions)
  }
}
