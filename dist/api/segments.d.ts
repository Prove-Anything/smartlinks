import type { SegmentRecord, ListSegmentsQuery, SegmentCalculateResult, SegmentRecipientsResponse } from "../types/segments.js";
import type { ListResult, ListOptions } from "../types/list.js";
import type { Deleted } from "../types/common.js";
export declare namespace segments {
    function create(params: {
        collectionId: string;
    } & (Omit<SegmentRecord, 'id' | 'collectionId' | 'createdAt'>)): Promise<SegmentRecord>;
    /**
     * The collection's segments, a page at a time. Filter by the app that owns them (`appId`) or by
     * `filterType`.
     *
     * @example
     * ```typescript
     * let page = await segments.list({ collectionId: 'coll_123', filterType: 'dynamic', limit: 50 })
     * page.items // SegmentRecord[]
     * while (page.nextCursor) page = await segments.list({ collectionId: 'coll_123', filterType: 'dynamic', limit: 50, cursor: page.nextCursor })
     * ```
     */
    function list(params: {
        collectionId: string;
    } & ListSegmentsQuery): Promise<ListResult<SegmentRecord>>;
    function get(id: string, params: {
        collectionId: string;
    }): Promise<SegmentRecord>;
    function update(id: string, params: {
        collectionId: string;
    } & (Partial<Omit<SegmentRecord, 'id' | 'collectionId' | 'createdAt'>>)): Promise<SegmentRecord>;
    function remove(id: string, params: {
        collectionId: string;
    }): Promise<Deleted>;
    function calculate(id: string, params: {
        collectionId: string;
    }): Promise<SegmentCalculateResult>;
    /**
     * The contacts in a segment, a page at a time. `count` is how many there are in all.
     *
     * @example
     * ```typescript
     * const page = await segments.recipients({ collectionId: 'coll_123', id: 'seg_1', limit: 100 })
     * page.items      // Recipient[]
     * page.count      // total in the segment
     * page.nextCursor // pass back as `cursor` for the next page; null on the last
     * ```
     */
    function recipients(params: {
        collectionId: string;
        id: string;
    } & ListOptions): Promise<SegmentRecipientsResponse>;
}
