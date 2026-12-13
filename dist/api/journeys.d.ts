import type { JourneyRecord, ListJourneysQuery, CreateJourneyBody, UpdateJourneyBody } from "../types/journeys.js";
import type { ListResult } from "../types/list.js";
import type { Deleted } from "../types/common.js";
export declare namespace journeys {
    function create(params: {
        collectionId: string;
    } & CreateJourneyBody): Promise<JourneyRecord>;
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
    function list(params: {
        collectionId: string;
    } & ListJourneysQuery): Promise<ListResult<JourneyRecord>>;
    function get(id: string, params: {
        collectionId: string;
    }): Promise<JourneyRecord>;
    function update(id: string, params: {
        collectionId: string;
    } & UpdateJourneyBody): Promise<JourneyRecord>;
    function remove(id: string, params: {
        collectionId: string;
    }): Promise<Deleted>;
}
