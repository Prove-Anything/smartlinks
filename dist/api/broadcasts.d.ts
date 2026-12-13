import type { ListBroadcastsQuery, BroadcastRecord, BroadcastRecipientsResponse, BroadcastPreviewRequest, BroadcastPreviewResponse, BroadcastSendTestRequest, BroadcastSendTestResponse, BroadcastSendManualRequest, BroadcastSendManualResponse, BroadcastAppendEventBody, BroadcastAppendBulkBody, BroadcastSendRequest } from "../types/broadcasts.js";
import type { AppendResult, AppendBulkResult } from "../types/comms.js";
import type { ListResult, ListOptions } from "../types/list.js";
import type { Deleted } from "../types/common.js";
export declare namespace broadcasts {
    function create(params: {
        collectionId: string;
    } & (Omit<BroadcastRecord, 'id' | 'collectionId' | 'createdAt'>)): Promise<BroadcastRecord>;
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
    function list(params: {
        collectionId: string;
    } & ListBroadcastsQuery): Promise<ListResult<BroadcastRecord>>;
    function get(id: string, params: {
        collectionId: string;
    }): Promise<BroadcastRecord>;
    function update(id: string, params: {
        collectionId: string;
    } & (Partial<Omit<BroadcastRecord, 'id' | 'collectionId' | 'createdAt'>>)): Promise<BroadcastRecord>;
    function remove(id: string, params: {
        collectionId: string;
    }): Promise<Deleted>;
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
    function recipients(params: {
        collectionId: string;
        id: string;
    } & ListOptions): Promise<BroadcastRecipientsResponse>;
    function preview(id: string, params: {
        collectionId: string;
    } & BroadcastPreviewRequest): Promise<BroadcastPreviewResponse>;
    function send(id: string, params: {
        collectionId: string;
    } & BroadcastSendRequest): Promise<{
        ok: true;
        enqueued: true;
    }>;
    const sendBroadcast: typeof send;
    function sendTest(id: string, params: {
        collectionId: string;
    } & BroadcastSendTestRequest): Promise<BroadcastSendTestResponse>;
    function sendManual(id: string, params: {
        collectionId: string;
    } & BroadcastSendManualRequest): Promise<BroadcastSendManualResponse>;
    function append(params: {
        collectionId: string;
    } & BroadcastAppendEventBody): Promise<AppendResult>;
    function appendBulk(params: {
        collectionId: string;
    } & BroadcastAppendBulkBody): Promise<AppendBulkResult>;
}
