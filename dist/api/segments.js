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
export var segments;
(function (segments) {
    // Create
    async function create(params) {
        checkArgs("segments.create({ collectionId, … })", arguments, false);
        const { collectionId } = params, body = __rest(params, ["collectionId"]);
        const path = `/admin/collection/${encodeURIComponent(collectionId)}/segments/`;
        return post(path, body);
    }
    segments.create = create;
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
    async function list(params) {
        checkArgs("segments.list({ collectionId, … })", arguments, false);
        const { collectionId } = params, query = __rest(params, ["collectionId"]);
        const path = `/admin/collection/${encodeURIComponent(collectionId)}/segments/${listQuery(query)}`;
        return request(path);
    }
    segments.list = list;
    // Get
    async function get(id, params) {
        checkArgs("segments.get(id, { collectionId })", arguments, true);
        const { collectionId } = params;
        const path = `/admin/collection/${encodeURIComponent(collectionId)}/segments/${encodeURIComponent(id)}`;
        return request(path);
    }
    segments.get = get;
    // Update
    async function update(id, params) {
        checkArgs("segments.update(id, { collectionId, … })", arguments, true);
        const { collectionId } = params, body = __rest(params, ["collectionId"]);
        const path = `/admin/collection/${encodeURIComponent(collectionId)}/segments/${encodeURIComponent(id)}`;
        return patch(path, body);
    }
    segments.update = update;
    // Delete
    async function remove(id, params) {
        checkArgs("segments.remove(id, { collectionId })", arguments, true);
        const { collectionId } = params;
        const path = `/admin/collection/${encodeURIComponent(collectionId)}/segments/${encodeURIComponent(id)}`;
        return del(path);
    }
    segments.remove = remove;
    // Stub: calculate
    async function calculate(id, params) {
        checkArgs("segments.calculate(id, { collectionId })", arguments, true);
        const { collectionId } = params;
        const path = `/admin/collection/${encodeURIComponent(collectionId)}/segments/${encodeURIComponent(id)}/calculate`;
        return post(path, {});
    }
    segments.calculate = calculate;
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
    async function recipients(params) {
        checkArgs("segments.recipients({ collectionId, id, … })", arguments, false);
        const { collectionId, id } = params, query = __rest(params, ["collectionId", "id"]);
        const path = `/admin/collection/${encodeURIComponent(collectionId)}/segments/${encodeURIComponent(id)}/recipients${listQuery(query)}`;
        return request(path);
    }
    segments.recipients = recipients;
})(segments || (segments = {}));
