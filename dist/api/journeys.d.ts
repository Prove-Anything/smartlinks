import type { JourneyRecord, JourneyListOptions, JourneyInput, JourneyUpdateInput } from "../types/journeys.js";
import type { ListResult } from "../types/list.js";
import type { Deleted } from "../types/common.js";
/** Automated sequences of messages and steps that contacts are taken through. */
export declare namespace journeys {
    /**
     * The calls that need an admin sign-in: the business's own view and actions (Studio, an app's admin
     * screens, server functions). They fail for anyone else.
     */
    namespace admin {
        /** Create a journey: a sequence of messages and steps a contact is taken through (admin only). */
        function create(params: {
            collectionId: string;
        } & JourneyInput): Promise<JourneyRecord>;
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
        function list(params: {
            collectionId: string;
        } & JourneyListOptions): Promise<ListResult<JourneyRecord>>;
        /** One journey by id (admin only). */
        function get(id: string, params: {
            collectionId: string;
        }): Promise<JourneyRecord>;
        /** Change a journey: only the fields given (admin only). */
        function update(id: string, params: {
            collectionId: string;
        } & JourneyUpdateInput): Promise<JourneyRecord>;
        /** Delete a journey (admin only). */
        function remove(id: string, params: {
            collectionId: string;
        }): Promise<Deleted>;
    }
}
