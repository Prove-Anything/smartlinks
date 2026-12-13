import type { Location, LocationPayload, LocationSearchQuery } from "../types/location.js";
import type { ListResult } from "../types/list.js";
export declare namespace locations {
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
     * const { items, nextCursor } = await locations.search({
     *   collectionId: 'coll_123',
     *   q: 'distillery', countryCode: 'GB', limit: 10, orderBy: [{ countryName: 'asc' }],
     * })
     * ```
     */
    function search(params: {
        collectionId: string;
    } & LocationSearchQuery): Promise<ListResult<Location>>;
    /**
     * Public: Fetch a global location by ID
     * GET /public/location/:locationId
     */
    function publicGet(locationId: string): Promise<Location>;
    /**
     * Public: Fetch a location for a collection; returns either a collection-owned or global fallback
     * GET /public/collection/:collectionId/location/:locationId
     */
    function getPublicForCollection(locationId: string, params: {
        collectionId: string;
    }): Promise<Location>;
}
