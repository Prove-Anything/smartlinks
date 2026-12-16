// src/api/journeys.ts
import { checkArgs } from "../args"
import { request, post, patch, del } from "../http"
import type {
  JourneyRecord,
  ListJourneysQuery,
  CreateJourneyBody,
  UpdateJourneyBody,
} from "../types/journeys"
import type { ListResult } from "../types/list"
import { listQuery } from "../list"
import type { Deleted } from "../types/common"

/** Automated sequences of messages and steps that contacts are taken through. */
export namespace journeys {

  /**
   * The calls that need an admin sign-in: the business's own view and actions (Studio, an app's admin
   * screens, server functions). They fail for anyone else.
   */
  export namespace admin {
    // Create
    /** Create a journey: a sequence of messages and steps a contact is taken through (admin only). */
    export async function create(params: { collectionId: string } & CreateJourneyBody
    ): Promise<JourneyRecord> {
      checkArgs("journeys.admin.create({ collectionId, … })", arguments, false)
      const { collectionId, ...body } = params
      const path = `/admin/collection/${encodeURIComponent(collectionId)}/journeys/`
      return post<JourneyRecord>(path, body)
    }

    /**
     * List the collection's journeys (admin).
     * GET /admin/collection/:collectionId/journeys
     *
     * @example
     * ```typescript
     * let page = await journeys.admin.list({ collectionId: 'coll_123', active: true, limit: 50 })
     * while (page.nextCursor) page = await journeys.admin.list({ collectionId: 'coll_123', active: true, limit: 50, cursor: page.nextCursor })
     * ```
     */
    export async function list(params: { collectionId: string } & ListJourneysQuery
    ): Promise<ListResult<JourneyRecord>> {
      checkArgs("journeys.admin.list({ collectionId, … })", arguments, false)
      const { collectionId, ...query } = params
      const path = `/admin/collection/${encodeURIComponent(collectionId)}/journeys/${listQuery(query)}`
      return request<ListResult<JourneyRecord>>(path)
    }

    // Get
    /** One journey by id (admin only). */
    export async function get(id: string, params: { collectionId: string }
    ): Promise<JourneyRecord> {
      checkArgs("journeys.admin.get(id, { collectionId })", arguments, true)
      const { collectionId } = params
      const path = `/admin/collection/${encodeURIComponent(collectionId)}/journeys/${encodeURIComponent(id)}`
      return request<JourneyRecord>(path)
    }

    // Update
    /** Change a journey: only the fields given (admin only). */
    export async function update(id: string, params: { collectionId: string } & UpdateJourneyBody
    ): Promise<JourneyRecord> {
      checkArgs("journeys.admin.update(id, { collectionId, … })", arguments, true)
      const { collectionId, ...body } = params
      const path = `/admin/collection/${encodeURIComponent(collectionId)}/journeys/${encodeURIComponent(id)}`
      return patch<JourneyRecord>(path, body)
    }

    // Delete
    /** Delete a journey (admin only). */
    export async function remove(id: string, params: { collectionId: string }
    ): Promise<Deleted> {
      checkArgs("journeys.admin.remove(id, { collectionId })", arguments, true)
      const { collectionId } = params
      const path = `/admin/collection/${encodeURIComponent(collectionId)}/journeys/${encodeURIComponent(id)}`
      return del<Deleted>(path)
    }
  }
}
