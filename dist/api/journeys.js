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
// src/api/journeys.ts
import { checkArgs } from "../args.js";
import { request, post, patch, del } from "../http.js";
import { listQuery } from "../list.js";
export var journeys;
(function (journeys) {
    // Create
    async function create(params) {
        checkArgs("journeys.create({ collectionId, … })", arguments, false);
        const { collectionId } = params, body = __rest(params, ["collectionId"]);
        const path = `/admin/collection/${encodeURIComponent(collectionId)}/journeys/`;
        return post(path, body);
    }
    journeys.create = create;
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
    async function list(params) {
        checkArgs("journeys.list({ collectionId, … })", arguments, false);
        const { collectionId } = params, query = __rest(params, ["collectionId"]);
        const path = `/admin/collection/${encodeURIComponent(collectionId)}/journeys/${listQuery(query)}`;
        return request(path);
    }
    journeys.list = list;
    // Get
    async function get(id, params) {
        checkArgs("journeys.get(id, { collectionId })", arguments, true);
        const { collectionId } = params;
        const path = `/admin/collection/${encodeURIComponent(collectionId)}/journeys/${encodeURIComponent(id)}`;
        return request(path);
    }
    journeys.get = get;
    // Update
    async function update(id, params) {
        checkArgs("journeys.update(id, { collectionId, … })", arguments, true);
        const { collectionId } = params, body = __rest(params, ["collectionId"]);
        const path = `/admin/collection/${encodeURIComponent(collectionId)}/journeys/${encodeURIComponent(id)}`;
        return patch(path, body);
    }
    journeys.update = update;
    // Delete
    async function remove(id, params) {
        checkArgs("journeys.remove(id, { collectionId })", arguments, true);
        const { collectionId } = params;
        const path = `/admin/collection/${encodeURIComponent(collectionId)}/journeys/${encodeURIComponent(id)}`;
        return del(path);
    }
    journeys.remove = remove;
})(journeys || (journeys = {}));
