// src/api/broadcasts.ts
import { checkArgs } from "../args"
import { request, post, patch, del } from "../http"
import type {
  ListBroadcastsQuery,
  BroadcastRecord,
  BroadcastRecipientsResponse,
  BroadcastPreviewRequest,
  BroadcastPreviewResponse,
  BroadcastSendTestRequest,
  BroadcastSendTestResponse,
  BroadcastSendManualRequest,
  BroadcastSendManualResponse,
  BroadcastAppendEventBody,
  BroadcastAppendBulkBody,
  BroadcastChannel,
  BroadcastSendRequest,
} from "../types/broadcasts"
import type { AppendResult, AppendBulkResult } from "../types/comms"
import type { ListResult, ListOptions } from "../types/list"
import { listQuery } from "../list"
import type { Deleted } from "../types/common"

/** One message sent to many contacts by email, SMS or push: write it, preview it, send it and see who got it. */
export namespace broadcasts {

  /**
   * The calls that need an admin sign-in: the business's own view and actions (Studio, an app's admin
   * screens, server functions). They fail for anyone else.
   */
  export namespace admin {
    // CRUD: Create broadcast
    /** Create a broadcast: a message to send to many contacts (admin only). */
    export async function create(params: { collectionId: string } & (Omit<BroadcastRecord, 'id' | 'collectionId' | 'createdAt'>)
    ): Promise<BroadcastRecord> {
      checkArgs("broadcasts.admin.create({ collectionId, … })", arguments, false)
      const { collectionId, ...body } = params
      const path = `/admin/collection/${encodeURIComponent(collectionId)}/broadcasts/`
      return post<BroadcastRecord>(path, body)
    }

    /**
     * The collection's broadcasts, a page at a time. Filter by the app that owns them (`appId`).
     *
     * @example
     * ```typescript
     * let page = await broadcasts.admin.list({ collectionId: 'coll_123', appId: 'newsletter', limit: 50 })
     * page.items // BroadcastRecord[]
     * while (page.nextCursor) page = await broadcasts.admin.list({ collectionId: 'coll_123', appId: 'newsletter', limit: 50, cursor: page.nextCursor })
     * ```
     */
    export async function list(params: { collectionId: string } & ListBroadcastsQuery
    ): Promise<ListResult<BroadcastRecord>> {
      checkArgs("broadcasts.admin.list({ collectionId, … })", arguments, false)
      const { collectionId, ...query } = params
      const path = `/admin/collection/${encodeURIComponent(collectionId)}/broadcasts/${listQuery(query)}`
      return request<ListResult<BroadcastRecord>>(path)
    }

    // CRUD: Get a single broadcast
    /** One broadcast by id (admin only). */
    export async function get(id: string, params: { collectionId: string }
    ): Promise<BroadcastRecord> {
      checkArgs("broadcasts.admin.get(id, { collectionId })", arguments, true)
      const { collectionId } = params
      const path = `/admin/collection/${encodeURIComponent(collectionId)}/broadcasts/${encodeURIComponent(id)}`
      return request<BroadcastRecord>(path)
    }

    // CRUD: Update a broadcast
    /** Change a broadcast: only the fields given (admin only). */
    export async function update(id: string, params: { collectionId: string } & (Partial<Omit<BroadcastRecord, 'id' | 'collectionId' | 'createdAt'>>)
    ): Promise<BroadcastRecord> {
      checkArgs("broadcasts.admin.update(id, { collectionId, … })", arguments, true)
      const { collectionId, ...body } = params
      const path = `/admin/collection/${encodeURIComponent(collectionId)}/broadcasts/${encodeURIComponent(id)}`
      return patch<BroadcastRecord>(path, body)
    }

    // CRUD: Delete a broadcast
    /** Delete a broadcast (admin only). */
    export async function remove(id: string, params: { collectionId: string }
    ): Promise<Deleted> {
      checkArgs("broadcasts.admin.remove(id, { collectionId })", arguments, true)
      const { collectionId } = params
      const path = `/admin/collection/${encodeURIComponent(collectionId)}/broadcasts/${encodeURIComponent(id)}`
      return del<Deleted>(path)
    }

    /**
     * The contacts a broadcast goes to (its segment), a page at a time. `count` is how many there are in
     * all. A broadcast with no segment answers an empty page with a `note`.
     *
     * @example
     * ```typescript
     * const page = await broadcasts.admin.recipients({ collectionId: 'coll_123', id: 'broadcast_1', limit: 50 })
     * page.items      // Recipient[]
     * page.count      // how many in all
     * page.nextCursor // pass back as `cursor` for the next page; null on the last
     * ```
     */
    export async function recipients(params: { collectionId: string; id: string } & ListOptions
    ): Promise<BroadcastRecipientsResponse> {
      checkArgs("broadcasts.admin.recipients({ collectionId, id, … })", arguments, false)
      const { collectionId, id, ...query } = params
      const qs = listQuery(query)
      const path = `/admin/collection/${encodeURIComponent(collectionId)}/broadcasts/${encodeURIComponent(id)}/recipients${qs}`
      return request<BroadcastRecipientsResponse>(path)
    }

    // Preview a broadcast template/email
    /** Render a broadcast as one recipient would get it, without sending (admin only). */
    export async function preview(id: string, params: { collectionId: string } & BroadcastPreviewRequest
    ): Promise<BroadcastPreviewResponse> {
      checkArgs("broadcasts.admin.preview(id, { collectionId, … })", arguments, true)
      const { collectionId, ...body } = params
      const path = `/admin/collection/${encodeURIComponent(collectionId)}/broadcasts/${encodeURIComponent(id)}/preview`
      return post<BroadcastPreviewResponse>(path, body)
    }

    // Enqueue send for a broadcast (202 Accepted)
    /** Queue a broadcast to be sent to its recipients (admin only). */
    export async function send(id: string, params: { collectionId: string } & BroadcastSendRequest
    ): Promise<{ ok: true; enqueued: true }> {
      checkArgs("broadcasts.admin.send(id, { collectionId, … })", arguments, true)
      const { collectionId, ...body } = params
      const path = `/admin/collection/${encodeURIComponent(collectionId)}/broadcasts/${encodeURIComponent(id)}/send`
      return post<{ ok: true; enqueued: true }>(path, body)
    }

    // Send a single test email
    /** Send a broadcast to a test address only (admin only). */
    export async function sendTest(id: string, params: { collectionId: string } & BroadcastSendTestRequest
    ): Promise<BroadcastSendTestResponse> {
      checkArgs("broadcasts.admin.sendTest(id, { collectionId, … })", arguments, true)
      const { collectionId, ...body } = params
      const path = `/admin/collection/${encodeURIComponent(collectionId)}/broadcasts/${encodeURIComponent(id)}/send/test`
      return post<BroadcastSendTestResponse>(path, body)
    }

    // Manually send a page of emails
    /**
     * Send a broadcast in this request instead of queueing it, a slice of its recipients at a time (`limit`,
     * `offset`); `dryRun` sends nothing (admin only).
     */
    export async function sendManual(id: string, params: { collectionId: string } & BroadcastSendManualRequest
    ): Promise<BroadcastSendManualResponse> {
      checkArgs("broadcasts.admin.sendManual(id, { collectionId, … })", arguments, true)
      const { collectionId, ...body } = params
      const path = `/admin/collection/${encodeURIComponent(collectionId)}/broadcasts/${encodeURIComponent(id)}/send/manual`
      return post<BroadcastSendManualResponse>(path, body)
    }

    // Append a single broadcast event
    /** Record one broadcast event (admin only). */
    export async function append(params: { collectionId: string } & BroadcastAppendEventBody
    ): Promise<AppendResult> {
      checkArgs("broadcasts.admin.append({ collectionId, … })", arguments, false)
      const { collectionId, ...body } = params
      const path = `/admin/collection/${encodeURIComponent(collectionId)}/broadcasts/append`
      return post<AppendResult>(path, body)
    }

    // Append many broadcast events
    /** Record many broadcast events in one call (admin only). */
    export async function appendBulk(params: { collectionId: string } & BroadcastAppendBulkBody
    ): Promise<AppendBulkResult> {
      checkArgs("broadcasts.admin.appendBulk({ collectionId, … })", arguments, false)
      const { collectionId, ...body } = params
      const path = `/admin/collection/${encodeURIComponent(collectionId)}/broadcasts/append/bulk`
      return post<AppendBulkResult>(path, body)
    }
  }
}
