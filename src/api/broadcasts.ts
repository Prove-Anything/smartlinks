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

export namespace broadcasts {
  // CRUD: Create broadcast
  export async function create(params: { collectionId: string } & (Omit<BroadcastRecord, 'id' | 'collectionId' | 'createdAt'>)
  ): Promise<BroadcastRecord> {
    checkArgs("broadcasts.create({ collectionId, … })", arguments, false)
    const { collectionId, ...body } = params
    const path = `/admin/collection/${encodeURIComponent(collectionId)}/broadcasts/`
    return post<BroadcastRecord>(path, body)
  }

  /**
   * The collection's broadcasts, a page at a time. Filter by the app that owns them (`appId`).
   *
   * @example
   * ```typescript
   * let page = await broadcasts.list({ collectionId: 'coll_123', appId: 'newsletter', limit: 50 })
   * page.items // BroadcastRecord[]
   * while (page.nextCursor) page = await broadcasts.list({ collectionId: 'coll_123', appId: 'newsletter', limit: 50, cursor: page.nextCursor })
   * ```
   */
  export async function list(params: { collectionId: string } & ListBroadcastsQuery
  ): Promise<ListResult<BroadcastRecord>> {
    checkArgs("broadcasts.list({ collectionId, … })", arguments, false)
    const { collectionId, ...query } = params
    const path = `/admin/collection/${encodeURIComponent(collectionId)}/broadcasts/${listQuery(query)}`
    return request<ListResult<BroadcastRecord>>(path)
  }

  // CRUD: Get a single broadcast
  export async function get(id: string, params: { collectionId: string }
  ): Promise<BroadcastRecord> {
    checkArgs("broadcasts.get(id, { collectionId })", arguments, true)
    const { collectionId } = params
    const path = `/admin/collection/${encodeURIComponent(collectionId)}/broadcasts/${encodeURIComponent(id)}`
    return request<BroadcastRecord>(path)
  }

  // CRUD: Update a broadcast
  export async function update(id: string, params: { collectionId: string } & (Partial<Omit<BroadcastRecord, 'id' | 'collectionId' | 'createdAt'>>)
  ): Promise<BroadcastRecord> {
    checkArgs("broadcasts.update(id, { collectionId, … })", arguments, true)
    const { collectionId, ...body } = params
    const path = `/admin/collection/${encodeURIComponent(collectionId)}/broadcasts/${encodeURIComponent(id)}`
    return patch<BroadcastRecord>(path, body)
  }

  // CRUD: Delete a broadcast
  export async function remove(id: string, params: { collectionId: string }
  ): Promise<Deleted> {
    checkArgs("broadcasts.remove(id, { collectionId })", arguments, true)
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
   * const page = await broadcasts.recipients({ collectionId: 'coll_123', id: 'broadcast_1', limit: 50 })
   * page.items      // Recipient[]
   * page.count      // how many in all
   * page.nextCursor // pass back as `cursor` for the next page; null on the last
   * ```
   */
  export async function recipients(params: { collectionId: string; id: string } & ListOptions
  ): Promise<BroadcastRecipientsResponse> {
    checkArgs("broadcasts.recipients({ collectionId, id, … })", arguments, false)
    const { collectionId, id, ...query } = params
    const qs = listQuery(query)
    const path = `/admin/collection/${encodeURIComponent(collectionId)}/broadcasts/${encodeURIComponent(id)}/recipients${qs}`
    return request<BroadcastRecipientsResponse>(path)
  }

  // Preview a broadcast template/email
  export async function preview(id: string, params: { collectionId: string } & BroadcastPreviewRequest
  ): Promise<BroadcastPreviewResponse> {
    checkArgs("broadcasts.preview(id, { collectionId, … })", arguments, true)
    const { collectionId, ...body } = params
    const path = `/admin/collection/${encodeURIComponent(collectionId)}/broadcasts/${encodeURIComponent(id)}/preview`
    return post<BroadcastPreviewResponse>(path, body)
  }

  // Enqueue send for a broadcast (202 Accepted)
  export async function send(id: string, params: { collectionId: string } & BroadcastSendRequest
  ): Promise<{ ok: true; enqueued: true }> {
    checkArgs("broadcasts.send(id, { collectionId, … })", arguments, true)
    const { collectionId, ...body } = params
    const path = `/admin/collection/${encodeURIComponent(collectionId)}/broadcasts/${encodeURIComponent(id)}/send`
    return post<{ ok: true; enqueued: true }>(path, body)
  }

  // Alias for clarity with docs naming
  export const sendBroadcast = send

  // Send a single test email
  export async function sendTest(id: string, params: { collectionId: string } & BroadcastSendTestRequest
  ): Promise<BroadcastSendTestResponse> {
    checkArgs("broadcasts.sendTest(id, { collectionId, … })", arguments, true)
    const { collectionId, ...body } = params
    const path = `/admin/collection/${encodeURIComponent(collectionId)}/broadcasts/${encodeURIComponent(id)}/send/test`
    return post<BroadcastSendTestResponse>(path, body)
  }

  // Manually send a page of emails
  export async function sendManual(id: string, params: { collectionId: string } & BroadcastSendManualRequest
  ): Promise<BroadcastSendManualResponse> {
    checkArgs("broadcasts.sendManual(id, { collectionId, … })", arguments, true)
    const { collectionId, ...body } = params
    const path = `/admin/collection/${encodeURIComponent(collectionId)}/broadcasts/${encodeURIComponent(id)}/send/manual`
    return post<BroadcastSendManualResponse>(path, body)
  }

  // Append a single broadcast event
  export async function append(params: { collectionId: string } & BroadcastAppendEventBody
  ): Promise<AppendResult> {
    checkArgs("broadcasts.append({ collectionId, … })", arguments, false)
    const { collectionId, ...body } = params
    const path = `/admin/collection/${encodeURIComponent(collectionId)}/broadcasts/append`
    return post<AppendResult>(path, body)
  }

  // Append many broadcast events
  export async function appendBulk(params: { collectionId: string } & BroadcastAppendBulkBody
  ): Promise<AppendBulkResult> {
    checkArgs("broadcasts.appendBulk({ collectionId, … })", arguments, false)
    const { collectionId, ...body } = params
    const path = `/admin/collection/${encodeURIComponent(collectionId)}/broadcasts/append/bulk`
    return post<AppendBulkResult>(path, body)
  }
}
