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

export namespace journeys {
  // Create
  export async function create(params: { collectionId: string } & CreateJourneyBody
  ): Promise<JourneyRecord> {
    checkArgs("journeys.create({ collectionId, … })", arguments, false)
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
   * let page = await journeys.list({ collectionId: 'coll_123', active: true, limit: 50 })
   * while (page.nextCursor) page = await journeys.list({ collectionId: 'coll_123', active: true, limit: 50, cursor: page.nextCursor })
   * ```
   */
  export async function list(params: { collectionId: string } & ListJourneysQuery
  ): Promise<ListResult<JourneyRecord>> {
    checkArgs("journeys.list({ collectionId, … })", arguments, false)
    const { collectionId, ...query } = params
    const path = `/admin/collection/${encodeURIComponent(collectionId)}/journeys/${listQuery(query)}`
    return request<ListResult<JourneyRecord>>(path)
  }

  // Get
  export async function get(id: string, params: { collectionId: string }
  ): Promise<JourneyRecord> {
    checkArgs("journeys.get(id, { collectionId })", arguments, true)
    const { collectionId } = params
    const path = `/admin/collection/${encodeURIComponent(collectionId)}/journeys/${encodeURIComponent(id)}`
    return request<JourneyRecord>(path)
  }

  // Update
  export async function update(id: string, params: { collectionId: string } & UpdateJourneyBody
  ): Promise<JourneyRecord> {
    checkArgs("journeys.update(id, { collectionId, … })", arguments, true)
    const { collectionId, ...body } = params
    const path = `/admin/collection/${encodeURIComponent(collectionId)}/journeys/${encodeURIComponent(id)}`
    return patch<JourneyRecord>(path, body)
  }

  // Delete
  export async function remove(id: string, params: { collectionId: string }
  ): Promise<Deleted> {
    checkArgs("journeys.remove(id, { collectionId })", arguments, true)
    const { collectionId } = params
    const path = `/admin/collection/${encodeURIComponent(collectionId)}/journeys/${encodeURIComponent(id)}`
    return del<Deleted>(path)
  }
}
