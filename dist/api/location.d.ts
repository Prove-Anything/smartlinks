import type { Location, LocationPayload, LocationSearchQuery } from "../types/location.js";
import type { ListResult } from "../types/list.js";
/** Places: shops, venues and sites. Create them, search them and read one. */
export declare namespace locations {
    /**
     * Public: Fetch a global location by ID
     * GET /public/location/:locationId
     */
    function get(locationId: string): Promise<Location>;
    /**
     * Public: Fetch a location for a collection; returns either a collection-owned or global fallback
     * GET /public/collection/:collectionId/location/:locationId
     */
    function getPublicForCollection(locationId: string, params: {
        collectionId: string;
    }): Promise<Location>;
    /**
     * The calls that need an admin sign-in: the business's own view and actions (Studio, an app's admin
     * screens, server functions). They fail for anyone else.
     */
    namespace admin {
        /**
         * Platform: Create a global location (super admin; requires features.adminApps)
         * POST /platform/location
         */
        function createGlobal(params: LocationPayload): Promise<Location>;
        /**
         * Admin: Create a collection-scoped location
         * POST /admin/collection/:collectionId/location
         */
        function create(named: {
            collectionId: string;
        } & LocationPayload): Promise<Location>;
        /**
         * Admin: Search locations to pick during setup (combines collection + global). `q` is the search
         * text. `limit` says how many (default 20, at most 100) and `cursor` is the previous page's
         * `nextCursor`. `orderBy` sorts by one field: `name` (the default), `countryCode` or `countryName`.
         * GET /admin/collection/:collectionId/location/search
         *
         * @example
         * ```typescript
         * const { items, nextCursor } = await locations.admin.search({
         *   collectionId: 'coll_123',
         *   q: 'distillery', countryCode: 'GB', limit: 10, orderBy: [{ countryName: 'asc' }],
         * })
         * ```
         */
        function search(params: {
            collectionId: string;
        } & LocationSearchQuery): Promise<ListResult<Location>>;
    }
}
