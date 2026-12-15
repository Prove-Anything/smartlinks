// src/api/interactions.ts
import { checkArgs } from "../args"
import { request, post, patch, del } from "../http"
import type {
  // Admin/public analytics
  AdminInteractionsCountsByOutcomeRequest,
  ListInteractionEventsRequest,
  AdminInteractionsAggregateRequest,
  AdminInteractionsAggregateResponse,
  AppendInteractionBody,
  UpdateInteractionBody,
  OutcomeCount,
  InteractionEventRow,
  PublicInteractionsCountsByOutcomeRequest,
  PublicInteractionsByUserRequest,
  // Public submit responses
  SubmitInteractionResponse,
  SubmitInteractionError,
  // CRUD
  CreateInteractionTypeBody,
  EnsureInteractionTypeInput,
  UpdateInteractionTypeBody,
  ListInteractionTypesQuery,
  InteractionTypeRecord,
} from "../types/interaction"
import type { ListResult } from "../types/list"
import { listQuery } from "../list"
import type { Deleted } from "../types/common"

export namespace interactions {
  /**
   * POST /admin/collection/:collectionId/interactions/query
   * Flexible query for interaction events, a page at a time (`limit` and `cursor` in the body). The
   * time window is `from` / `to`. Sort with `orderBy: [{ timestamp: 'asc' }]`; bring each event's
   * interaction type along with `expand: ['interaction']`.
   *
   * @example
   * ```typescript
   * const query = { appId: 'my-app', interactionId: voteTypeId, from: '2026-11-01T00:00:00Z', limit: 500 }
   * let page = await interactions.listEvents({ collectionId: 'coll_123', ...query, orderBy: [{ timestamp: 'desc' }], expand: ['interaction'] })
   * while (page.nextCursor) page = await interactions.listEvents({ collectionId: 'coll_123', ...query, cursor: page.nextCursor })
   * ```
   */
  export async function listEvents(params: { collectionId: string } & ListInteractionEventsRequest
  ): Promise<ListResult<InteractionEventRow>> {
    checkArgs("interactions.listEvents({ collectionId, … })", arguments, false)
    const { collectionId, ...body } = params
    const path = `/admin/collection/${encodeURIComponent(collectionId)}/interactions/query`
    return post<ListResult<InteractionEventRow>>(path, body)
  }

  /**
   * POST /admin/collection/:collectionId/interactions/counts-by-outcome
   * Returns array of { outcome, count }.
   */
  export async function countsByOutcome(params: { collectionId: string } & AdminInteractionsCountsByOutcomeRequest
  ): Promise<OutcomeCount[]> {
    checkArgs("interactions.countsByOutcome({ collectionId, … })", arguments, false)
    const { collectionId, ...query } = params
    const path = `/admin/collection/${encodeURIComponent(collectionId)}/interactions/counts-by-outcome`
    return post<OutcomeCount[]>(path, query)
  }

  /**
   * POST /admin/collection/:collectionId/interactions/aggregate
   * Returns grouped numeric aggregates (sum, avg, min, max, count).
   */
  export async function aggregate(params: { collectionId: string } & AdminInteractionsAggregateRequest
  ): Promise<AdminInteractionsAggregateResponse> {
    checkArgs("interactions.aggregate({ collectionId, … })", arguments, false)
    const { collectionId, ...body } = params
    const path = `/admin/collection/${encodeURIComponent(collectionId)}/interactions/aggregate`
    return post<AdminInteractionsAggregateResponse>(path, body)
  }

  /**
   * Legacy-friendly alias for aggregate().
   */
  export async function aggregateByOutcome(params: { collectionId: string } & AdminInteractionsAggregateRequest
  ): Promise<AdminInteractionsAggregateResponse> {
    checkArgs("interactions.aggregateByOutcome({ collectionId, … })", arguments, false)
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
  export async function appendEvent(params: { collectionId: string } & AppendInteractionBody
  ): Promise<{ success: true }> {
    checkArgs("interactions.appendEvent({ collectionId, … })", arguments, false)
    const { collectionId, ...body } = params
    if (!body.userId && !body.contactId) {
      throw new Error("AppendInteractionBody must include one of userId or contactId")
    }
    const path = `/admin/collection/${encodeURIComponent(collectionId)}/interactions/append`
    return post<{ success: true }>(path, body)
  }

  export async function updateEvent(params: { collectionId: string } & UpdateInteractionBody
  ): Promise<{ success: true }> {
    checkArgs("interactions.updateEvent({ collectionId, … })", arguments, false)
    const { collectionId, ...body } = params
    if (!body.userId && !body.contactId) {
      throw new Error("AppendInteractionBody must include one of userId or contactId")
    }
    const path = `/admin/collection/${encodeURIComponent(collectionId)}/interactions/events/update`
    return post<{ success: true }>(path, body)
  }

  /**
   * POST /api/v1/public/collection/:collectionId/interactions/submit
   *
   * Submits an interaction event from a public/client-side context.
  * `interactionId` must reference an existing interaction type definition.
  * This endpoint does not create interaction definitions.
   * When the interaction has `allowAnonymousSubmit: true`, neither `userId` nor
   * `contactId` is required. Pass `anonId` inside `metadata` to enable
   * device-level deduplication via `uniquePerAnonId`.
   */
  export async function submitPublicEvent(params: { collectionId: string } & AppendInteractionBody
  ): Promise<SubmitInteractionResponse | SubmitInteractionError> {
    checkArgs("interactions.submitPublicEvent({ collectionId, … })", arguments, false)
    const { collectionId, ...body } = params
    const path = `/public/collection/${encodeURIComponent(collectionId)}/interactions/submit`
    return post<SubmitInteractionResponse | SubmitInteractionError>(path, body)
  }


  // CRUD: Interaction Types (Postgres)
  export async function create(params: { collectionId: string } & CreateInteractionTypeBody
  ): Promise<InteractionTypeRecord> {
    checkArgs("interactions.create({ collectionId, … })", arguments, false)
    const { collectionId, ...body } = params
    const path = `/admin/collection/${encodeURIComponent(collectionId)}/interactions/`
    return post<InteractionTypeRecord>(path, body)
  }

  /**
   * List the collection's interaction types (admin), optionally only one app's.
   * GET /admin/collection/:collectionId/interactions
   *
   * @example
   * ```typescript
   * let page = await interactions.list({ collectionId: 'coll_123', appId: 'my-app', limit: 100 })
   * while (page.nextCursor) page = await interactions.list({ collectionId: 'coll_123', appId: 'my-app', limit: 100, cursor: page.nextCursor })
   * ```
   */
  export async function list(params: { collectionId: string } & ListInteractionTypesQuery
  ): Promise<ListResult<InteractionTypeRecord>> {
    checkArgs("interactions.list({ collectionId, … })", arguments, false)
    const { collectionId, ...query } = params
    const qs = listQuery(query)
    const path = `/admin/collection/${encodeURIComponent(collectionId)}/interactions/${qs}`
    return request<ListResult<InteractionTypeRecord>>(path)
  }

  /**
   * Find this app's interaction type by its readable `key` (data.interactionType), or create it.
   * Returns the type record — its `id` is the server-minted UUID every event must use.
   * ADMIN only (run it in your admin/setup screen), then store the id in your app config so
   * public code can read it: `interactionIds: { vote: type.id }`. Safe to run on every setup.
   *
   * @example
   * const vote = await SL.interactions.ensureType({ collectionId,
   *   appId: 'my-app', key: 'vote', permissions: { allowPublicSubmit: true, uniquePerUser: true },
   *   display: { title: 'Cast a vote', description: 'Someone voted in the poll' },
   * })
   * // vote.id → '52bab6fa-…' — store it in config; never hardcode 'vote' as an interactionId
   * // Always give display.title: it's the name staff see in the CRM, on activity and when choosing
   * // "everyone who voted" for a segment. (Without one the platform names it from the key.)
   */
  export async function ensureType(params: { collectionId: string } & EnsureInteractionTypeInput
  ): Promise<InteractionTypeRecord> {
    checkArgs("interactions.ensureType({ collectionId, … })", arguments, false)
    const { collectionId, ...input } = params
    const { appId, key, permissions, display, data } = input
    if (!appId || !key) throw new Error('interactions.ensureType: appId and key are required')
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

  export async function get(id: string, params: { collectionId: string }
  ): Promise<InteractionTypeRecord> {
    checkArgs("interactions.get(id, { collectionId })", arguments, true)
    const { collectionId } = params
    const path = `/admin/collection/${encodeURIComponent(collectionId)}/interactions/${encodeURIComponent(id)}`
    return request<InteractionTypeRecord>(path)
  }

  export async function update(id: string, params: { collectionId: string } & UpdateInteractionTypeBody
  ): Promise<InteractionTypeRecord> {
    checkArgs("interactions.update(id, { collectionId, … })", arguments, true)
    const { collectionId, ...patchBody } = params
    const path = `/admin/collection/${encodeURIComponent(collectionId)}/interactions/${encodeURIComponent(id)}`
    return patch<InteractionTypeRecord>(path, patchBody)
  }

  export async function remove(id: string, params: { collectionId: string }
  ): Promise<Deleted> {
    checkArgs("interactions.remove(id, { collectionId })", arguments, true)
    const { collectionId } = params
    const path = `/admin/collection/${encodeURIComponent(collectionId)}/interactions/${encodeURIComponent(id)}`
    return del<Deleted>(path)
  }

  // Public endpoints (permission-aware)
  export async function publicCountsByOutcome(params: { collectionId: string; body: PublicInteractionsCountsByOutcomeRequest; authToken?: string }
  ): Promise<OutcomeCount[]> {
    checkArgs("interactions.publicCountsByOutcome({ collectionId, body, authToken })", arguments, false)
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
   * let page = await interactions.publicMyInteractions({ collectionId: 'coll_123', body: query })
   * while (page.nextCursor) page = await interactions.publicMyInteractions({ collectionId: 'coll_123', body: { ...query, cursor: page.nextCursor } })
   * ```
   */
  export async function publicMyInteractions(params: { collectionId: string; body: PublicInteractionsByUserRequest; authToken?: string }
  ): Promise<ListResult<InteractionEventRow>> {
    checkArgs("interactions.publicMyInteractions({ collectionId, body, authToken })", arguments, false)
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
   * const { items, nextCursor } = await interactions.publicList({ collectionId: 'coll_123', appId: 'my-app', limit: 50 })
   * ```
   */
  export async function publicList(params: { collectionId: string } & ListInteractionTypesQuery
  ): Promise<ListResult<InteractionTypeRecord>> {
    checkArgs("interactions.publicList({ collectionId, … })", arguments, false)
    const { collectionId, ...query } = params
    const qs = listQuery(query)
    const path = `/public/collection/${encodeURIComponent(collectionId)}/interactions/${qs}`
    return request<ListResult<InteractionTypeRecord>>(path)
  }

  // Public: get a single interaction definition (Postgres)
  export async function publicGet(id: string, params: { collectionId: string }
  ): Promise<InteractionTypeRecord> {
    checkArgs("interactions.publicGet(id, { collectionId })", arguments, true)
    const { collectionId } = params
    const path = `/public/collection/${encodeURIComponent(collectionId)}/interactions/${encodeURIComponent(id)}`
    return request<InteractionTypeRecord>(path)
  }
}
