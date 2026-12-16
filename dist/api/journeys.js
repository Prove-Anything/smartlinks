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
/** Automated sequences of messages and steps that contacts are taken through. */
export var journeys;
(function (journeys) {
    /**
     * The calls that need an admin sign-in: the business's own view and actions (Studio, an app's admin
     * screens, server functions). They fail for anyone else.
     */
    let admin;
    (function (admin) {
        // Create
        /** Create a journey: a sequence of messages and steps a contact is taken through (admin only). */
        async function create(params) {
            checkArgs("journeys.admin.create({ collectionId, … })", arguments, false);
            const { collectionId } = params, body = __rest(params, ["collectionId"]);
            const path = `/admin/collection/${encodeURIComponent(collectionId)}/journeys/`;
            return post(path, body);
        }
        admin.create = create;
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
        async function list(params) {
            checkArgs("journeys.admin.list({ collectionId, … })", arguments, false);
            const { collectionId } = params, query = __rest(params, ["collectionId"]);
            const path = `/admin/collection/${encodeURIComponent(collectionId)}/journeys/${listQuery(query)}`;
            return request(path);
        }
        admin.list = list;
        // Get
        /** One journey by id (admin only). */
        async function get(id, params) {
            checkArgs("journeys.admin.get(id, { collectionId })", arguments, true);
            const { collectionId } = params;
            const path = `/admin/collection/${encodeURIComponent(collectionId)}/journeys/${encodeURIComponent(id)}`;
            return request(path);
        }
        admin.get = get;
        // Update
        /** Change a journey: only the fields given (admin only). */
        async function update(id, params) {
            checkArgs("journeys.admin.update(id, { collectionId, … })", arguments, true);
            const { collectionId } = params, body = __rest(params, ["collectionId"]);
            const path = `/admin/collection/${encodeURIComponent(collectionId)}/journeys/${encodeURIComponent(id)}`;
            return patch(path, body);
        }
        admin.update = update;
        // Delete
        /** Delete a journey (admin only). */
        async function remove(id, params) {
            checkArgs("journeys.admin.remove(id, { collectionId })", arguments, true);
            const { collectionId } = params;
            const path = `/admin/collection/${encodeURIComponent(collectionId)}/journeys/${encodeURIComponent(id)}`;
            return del(path);
        }
        admin.remove = remove;
    })(admin = journeys.admin || (journeys.admin = {}));
})(journeys || (journeys = {}));
