import type { ListBroadcastsQuery, BroadcastRecord, BroadcastRecipientsResponse, BroadcastPreviewRequest, BroadcastPreviewResponse, BroadcastSendTestRequest, BroadcastSendTestResponse, BroadcastSendManualRequest, BroadcastSendManualResponse, BroadcastAppendEventBody, BroadcastAppendBulkBody, BroadcastSendRequest } from "../types/broadcasts.js";
import type { AppendResult, AppendBulkResult } from "../types/comms.js";
import type { ListResult, ListOptions } from "../types/list.js";
import type { Deleted } from "../types/common.js";
/** One message sent to many contacts by email, SMS or push: write it, preview it, send it and see who got it. */
export declare namespace broadcasts {
    /**
     * The calls that need an admin sign-in: the business's own view and actions (Studio, an app's admin
     * screens, server functions). They fail for anyone else.
     */
    namespace admin {
        /** Create a broadcast: a message to send to many contacts (admin only). */
        function create(params: {
            collectionId: string;
        } & (Omit<BroadcastRecord, 'id' | 'collectionId' | 'createdAt'>)): Promise<BroadcastRecord>;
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
        function list(params: {
            collectionId: string;
        } & ListBroadcastsQuery): Promise<ListResult<BroadcastRecord>>;
        /** One broadcast by id (admin only). */
        function get(id: string, params: {
            collectionId: string;
        }): Promise<BroadcastRecord>;
        /** Change a broadcast: only the fields given (admin only). */
        function update(id: string, params: {
            collectionId: string;
        } & (Partial<Omit<BroadcastRecord, 'id' | 'collectionId' | 'createdAt'>>)): Promise<BroadcastRecord>;
        /** Delete a broadcast (admin only). */
        function remove(id: string, params: {
            collectionId: string;
        }): Promise<Deleted>;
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
        function recipients(params: {
            collectionId: string;
            id: string;
        } & ListOptions): Promise<BroadcastRecipientsResponse>;
        /** Render a broadcast as one recipient would get it, without sending (admin only). */
        function preview(id: string, params: {
            collectionId: string;
        } & BroadcastPreviewRequest): Promise<BroadcastPreviewResponse>;
        /** Queue a broadcast to be sent to its recipients (admin only). */
        function send(id: string, params: {
            collectionId: string;
        } & BroadcastSendRequest): Promise<{
            ok: true;
            enqueued: true;
        }>;
        /** Send a broadcast to a test address only (admin only). */
        function sendTest(id: string, params: {
            collectionId: string;
        } & BroadcastSendTestRequest): Promise<BroadcastSendTestResponse>;
        /**
         * Send a broadcast in this request instead of queueing it, a slice of its recipients at a time (`limit`,
         * `offset`); `dryRun` sends nothing (admin only).
         */
        function sendManual(id: string, params: {
            collectionId: string;
        } & BroadcastSendManualRequest): Promise<BroadcastSendManualResponse>;
        /** Record one broadcast event (admin only). */
        function append(params: {
            collectionId: string;
        } & BroadcastAppendEventBody): Promise<AppendResult>;
        /** Record many broadcast events in one call (admin only). */
        function appendBulk(params: {
            collectionId: string;
        } & BroadcastAppendBulkBody): Promise<AppendBulkResult>;
    }
}
