// src/api/segments.ts
import { checkArgs } from "../args"
import { request, post, patch, del } from "../http"
import type {
  SegmentRecord,
  ListSegmentsQuery,
  SegmentCalculateResult,
  SegmentRecipientsResponse,
} from "../types/segments"
import type { ListResult, ListOptions } from "../types/list"
import { listQuery } from "../list"
import type { Deleted } from "../types/common"

/** Saved rules that pick out contacts (everyone who bought in the last month, say), and who matches now. */
export namespace segments {

  /**
   * The calls that need an admin sign-in: the business's own view and actions (Studio, an app's admin
   * screens, server functions). They fail for anyone else.
   */
  export namespace admin {
    // Create
    /** Create a segment: a saved rule that picks out contacts (admin only). */
    export async function create(params: { collectionId: string } & (Omit<SegmentRecord, 'id' | 'collectionId' | 'createdAt'>)
    ): Promise<SegmentRecord> {
      checkArgs("segments.admin.create({ collectionId, … })", arguments, false)
      const { collectionId, ...body } = params
      const path = `/admin/collection/${encodeURIComponent(collectionId)}/segments/`
      return post<SegmentRecord>(path, body)
    }

    /**
     * The collection's segments, a page at a time. Filter by the app that owns them (`appId`) or by
     * `filterType`.
     *
     * @example
     * ```typescript
     * let page = await segments.admin.list({ collectionId: 'coll_123', filterType: 'dynamic', limit: 50 })
     * page.items // SegmentRecord[]
     * while (page.nextCursor) page = await segments.admin.list({ collectionId: 'coll_123', filterType: 'dynamic', limit: 50, cursor: page.nextCursor })
     * ```
     */
    export async function list(params: { collectionId: string } & ListSegmentsQuery
    ): Promise<ListResult<SegmentRecord>> {
      checkArgs("segments.admin.list({ collectionId, … })", arguments, false)
      const { collectionId, ...query } = params
      const path = `/admin/collection/${encodeURIComponent(collectionId)}/segments/${listQuery(query)}`
      return request<ListResult<SegmentRecord>>(path)
    }

    // Get
    /** One segment by id (admin only). */
    export async function get(id: string, params: { collectionId: string }
    ): Promise<SegmentRecord> {
      checkArgs("segments.admin.get(id, { collectionId })", arguments, true)
      const { collectionId } = params
      const path = `/admin/collection/${encodeURIComponent(collectionId)}/segments/${encodeURIComponent(id)}`
      return request<SegmentRecord>(path)
    }

    // Update
    /** Change a segment: only the fields given (admin only). */
    export async function update(id: string, params: { collectionId: string } & (Partial<Omit<SegmentRecord, 'id' | 'collectionId' | 'createdAt'>>)
    ): Promise<SegmentRecord> {
      checkArgs("segments.admin.update(id, { collectionId, … })", arguments, true)
      const { collectionId, ...body } = params
      const path = `/admin/collection/${encodeURIComponent(collectionId)}/segments/${encodeURIComponent(id)}`
      return patch<SegmentRecord>(path, body)
    }

    // Delete
    /** Delete a segment (admin only). */
    export async function remove(id: string, params: { collectionId: string }
    ): Promise<Deleted> {
      checkArgs("segments.admin.remove(id, { collectionId })", arguments, true)
      const { collectionId } = params
      const path = `/admin/collection/${encodeURIComponent(collectionId)}/segments/${encodeURIComponent(id)}`
      return del<Deleted>(path)
    }

    // Stub: calculate
    /** Work out afresh which contacts a segment matches (admin only). */
    export async function calculate(id: string, params: { collectionId: string }
    ): Promise<SegmentCalculateResult> {
      checkArgs("segments.admin.calculate(id, { collectionId })", arguments, true)
      const { collectionId } = params
      const path = `/admin/collection/${encodeURIComponent(collectionId)}/segments/${encodeURIComponent(id)}/calculate`
      return post<SegmentCalculateResult>(path, {})
    }

    /**
     * The contacts in a segment, a page at a time. `count` is how many there are in all.
     *
     * @example
     * ```typescript
     * const page = await segments.admin.recipients({ collectionId: 'coll_123', id: 'seg_1', limit: 100 })
     * page.items      // Recipient[]
     * page.count      // total in the segment
     * page.nextCursor // pass back as `cursor` for the next page; null on the last
     * ```
     */
    export async function recipients(params: { collectionId: string; id: string } & ListOptions
    ): Promise<SegmentRecipientsResponse> {
      checkArgs("segments.admin.recipients({ collectionId, id, … })", arguments, false)
      const { collectionId, id, ...query } = params
      const path = `/admin/collection/${encodeURIComponent(collectionId)}/segments/${encodeURIComponent(id)}/recipients${listQuery(query)}`
      return request<SegmentRecipientsResponse>(path)
    }
  }
}
