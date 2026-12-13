var __rest = (this && this.__rest) || function (s, e) {
    var t = {};
    for (var p in s) if (Object.prototype.hasOwnProperty.call(s, p) && e.indexOf(p) < 0)
        t[p] = s[p];
    if (s != null && typeof Object.getOwnPropertySymbols === "function")
        for (var i = 0, p = Object.getOwnPropertySymbols(s); i < p.length; i++) {
            if (e.indexOf(p[i]) < 0 && Object.prototype.propertyIsEnumerable.call(s, p[i]))
                t[p[i]] = s[p[i]];
        }
    return t;
};
// src/api/location.ts
import { checkArgs } from "../args.js";
import { request, post } from "../http.js";
import { listQuery } from "../list.js";
export var locations;
(function (locations) {
    /**
     * Platform: Create a global location (super admin; requires features.adminApps)
     * POST /platform/location
     */
    async function createGlobal(params) {
        const path = `/platform/location`;
        return post(path, params);
    }
    locations.createGlobal = createGlobal;
    /**
     * Admin: Create a collection-scoped location
     * POST /admin/collection/:collectionId/location
     */
    async function create(named) {
        checkArgs("locations.create({ collectionId, … })", arguments, false);
        const { collectionId } = named, params = __rest(named, ["collectionId"]);
        const path = `/admin/collection/${encodeURIComponent(collectionId)}/location`;
        return post(path, params);
    }
    locations.create = create;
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
    async function search(params) {
        checkArgs("locations.search({ collectionId, … })", arguments, false);
        const { collectionId } = params, query = __rest(params, ["collectionId"]);
        const qs = listQuery(query);
        const path = `/admin/collection/${encodeURIComponent(collectionId)}/location/search${qs}`;
        return request(path);
    }
    locations.search = search;
    /**
     * Public: Fetch a global location by ID
     * GET /public/location/:locationId
     */
    async function publicGet(locationId) {
        const path = `/public/location/${encodeURIComponent(locationId)}`;
        return request(path);
    }
    locations.publicGet = publicGet;
    /**
     * Public: Fetch a location for a collection; returns either a collection-owned or global fallback
     * GET /public/collection/:collectionId/location/:locationId
     */
    async function getPublicForCollection(locationId, params) {
        checkArgs("locations.getPublicForCollection(locationId, { collectionId })", arguments, true);
        const { collectionId } = params;
        const path = `/public/collection/${encodeURIComponent(collectionId)}/location/${encodeURIComponent(locationId)}`;
        return request(path);
    }
    locations.getPublicForCollection = getPublicForCollection;
})(locations || (locations = {}));
