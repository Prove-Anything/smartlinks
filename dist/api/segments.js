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
// src/api/segments.ts
import { checkArgs } from "../args.js";
import { request, post, patch, del } from "../http.js";
import { listQuery } from "../list.js";
/** Saved rules that pick out contacts (everyone who bought in the last month, say), and who matches now. */
export var segments;
(function (segments) {
    /**
     * The calls that need an admin sign-in: the business's own view and actions (Studio, an app's admin
     * screens, server functions). They fail for anyone else.
     */
    let admin;
    (function (admin) {
        // Create
        /** Create a segment: a saved rule that picks out contacts (admin only). */
        async function create(params) {
            checkArgs("segments.admin.create({ collectionId, … })", arguments, false);
            const { collectionId } = params, body = __rest(params, ["collectionId"]);
            const path = `/admin/collection/${encodeURIComponent(collectionId)}/segments/`;
            return post(path, body);
        }
        admin.create = create;
        /**
         * The collection's segments, a page at a time. Filter by the app that owns them (`appId`) or by
         * `filterType`.
         *
         * @example
         * ```typescript
         * let page = await segments.admin.list({ collectionId: 'coll_123', filterType: 'dynamic', limit: 50 })
         * page.items // SegmentRecord[]
         * while (page.nextCursor) page = await segments.admin.list({ collectionId: 'coll_123', filterType: 'dynamic', limit: 50, cursor: page.nextCursor })
         * ```
         */
        async function list(params) {
            checkArgs("segments.admin.list({ collectionId, … })", arguments, false);
            const { collectionId } = params, query = __rest(params, ["collectionId"]);
            const path = `/admin/collection/${encodeURIComponent(collectionId)}/segments/${listQuery(query)}`;
            return request(path);
        }
        admin.list = list;
        // Get
        /** One segment by id (admin only). */
        async function get(id, params) {
            checkArgs("segments.admin.get(id, { collectionId })", arguments, true);
            const { collectionId } = params;
            const path = `/admin/collection/${encodeURIComponent(collectionId)}/segments/${encodeURIComponent(id)}`;
            return request(path);
        }
        admin.get = get;
        // Update
        /** Change a segment: only the fields given (admin only). */
        async function update(id, params) {
            checkArgs("segments.admin.update(id, { collectionId, … })", arguments, true);
            const { collectionId } = params, body = __rest(params, ["collectionId"]);
            const path = `/admin/collection/${encodeURIComponent(collectionId)}/segments/${encodeURIComponent(id)}`;
            return patch(path, body);
        }
        admin.update = update;
        // Delete
        /** Delete a segment (admin only). */
        async function remove(id, params) {
            checkArgs("segments.admin.remove(id, { collectionId })", arguments, true);
            const { collectionId } = params;
            const path = `/admin/collection/${encodeURIComponent(collectionId)}/segments/${encodeURIComponent(id)}`;
            return del(path);
        }
        admin.remove = remove;
        // Stub: calculate
        /** Work out afresh which contacts a segment matches (admin only). */
        async function calculate(id, params) {
            checkArgs("segments.admin.calculate(id, { collectionId })", arguments, true);
            const { collectionId } = params;
            const path = `/admin/collection/${encodeURIComponent(collectionId)}/segments/${encodeURIComponent(id)}/calculate`;
            return post(path, {});
        }
        admin.calculate = calculate;
        /**
         * The contacts in a segment, a page at a time. `count` is how many there are in all.
         *
         * @example
         * ```typescript
         * const page = await segments.admin.recipients({ collectionId: 'coll_123', id: 'seg_1', limit: 100 })
         * page.items      // Recipient[]
         * page.count      // total in the segment
         * page.nextCursor // pass back as `cursor` for the next page; null on the last
         * ```
         */
        async function recipients(params) {
            checkArgs("segments.admin.recipients({ collectionId, id, … })", arguments, false);
            const { collectionId, id } = params, query = __rest(params, ["collectionId", "id"]);
            const path = `/admin/collection/${encodeURIComponent(collectionId)}/segments/${encodeURIComponent(id)}/recipients${listQuery(query)}`;
            return request(path);
        }
        admin.recipients = recipients;
    })(admin = segments.admin || (segments.admin = {}));
})(segments || (segments = {}));
