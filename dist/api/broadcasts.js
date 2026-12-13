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
// src/api/broadcasts.ts
import { checkArgs } from "../args.js";
import { request, post, patch, del } from "../http.js";
import { listQuery } from "../list.js";
export var broadcasts;
(function (broadcasts) {
    // CRUD: Create broadcast
    async function create(params) {
        checkArgs("broadcasts.create({ collectionId, … })", arguments, false);
        const { collectionId } = params, body = __rest(params, ["collectionId"]);
        const path = `/admin/collection/${encodeURIComponent(collectionId)}/broadcasts/`;
        return post(path, body);
    }
    broadcasts.create = create;
    /**
     * The collection's broadcasts, a page at a time. Filter by the app that owns them (`appId`).
     *
     * @example
     * ```typescript
     * let page = await broadcasts.list({ collectionId: 'coll_123', appId: 'newsletter', limit: 50 })
     * page.items // BroadcastRecord[]
     * while (page.nextCursor) page = await broadcasts.list({ collectionId: 'coll_123', appId: 'newsletter', limit: 50, cursor: page.nextCursor })
     * ```
     */
    async function list(params) {
        checkArgs("broadcasts.list({ collectionId, … })", arguments, false);
        const { collectionId } = params, query = __rest(params, ["collectionId"]);
        const path = `/admin/collection/${encodeURIComponent(collectionId)}/broadcasts/${listQuery(query)}`;
        return request(path);
    }
    broadcasts.list = list;
    // CRUD: Get a single broadcast
    async function get(id, params) {
        checkArgs("broadcasts.get(id, { collectionId })", arguments, true);
        const { collectionId } = params;
        const path = `/admin/collection/${encodeURIComponent(collectionId)}/broadcasts/${encodeURIComponent(id)}`;
        return request(path);
    }
    broadcasts.get = get;
    // CRUD: Update a broadcast
    async function update(id, params) {
        checkArgs("broadcasts.update(id, { collectionId, … })", arguments, true);
        const { collectionId } = params, body = __rest(params, ["collectionId"]);
        const path = `/admin/collection/${encodeURIComponent(collectionId)}/broadcasts/${encodeURIComponent(id)}`;
        return patch(path, body);
    }
    broadcasts.update = update;
    // CRUD: Delete a broadcast
    async function remove(id, params) {
        checkArgs("broadcasts.remove(id, { collectionId })", arguments, true);
        const { collectionId } = params;
        const path = `/admin/collection/${encodeURIComponent(collectionId)}/broadcasts/${encodeURIComponent(id)}`;
        return del(path);
    }
    broadcasts.remove = remove;
    /**
     * The contacts a broadcast goes to (its segment), a page at a time. `count` is how many there are in
     * all. A broadcast with no segment answers an empty page with a `note`.
     *
     * @example
     * ```typescript
     * const page = await broadcasts.recipients({ collectionId: 'coll_123', id: 'broadcast_1', limit: 50 })
     * page.items      // Recipient[]
     * page.count      // how many in all
     * page.nextCursor // pass back as `cursor` for the next page; null on the last
     * ```
     */
    async function recipients(params) {
        checkArgs("broadcasts.recipients({ collectionId, id, … })", arguments, false);
        const { collectionId, id } = params, query = __rest(params, ["collectionId", "id"]);
        const qs = listQuery(query);
        const path = `/admin/collection/${encodeURIComponent(collectionId)}/broadcasts/${encodeURIComponent(id)}/recipients${qs}`;
        return request(path);
    }
    broadcasts.recipients = recipients;
    // Preview a broadcast template/email
    async function preview(id, params) {
        checkArgs("broadcasts.preview(id, { collectionId, … })", arguments, true);
        const { collectionId } = params, body = __rest(params, ["collectionId"]);
        const path = `/admin/collection/${encodeURIComponent(collectionId)}/broadcasts/${encodeURIComponent(id)}/preview`;
        return post(path, body);
    }
    broadcasts.preview = preview;
    // Enqueue send for a broadcast (202 Accepted)
    async function send(id, params) {
        checkArgs("broadcasts.send(id, { collectionId, … })", arguments, true);
        const { collectionId } = params, body = __rest(params, ["collectionId"]);
        const path = `/admin/collection/${encodeURIComponent(collectionId)}/broadcasts/${encodeURIComponent(id)}/send`;
        return post(path, body);
    }
    broadcasts.send = send;
    // Alias for clarity with docs naming
    broadcasts.sendBroadcast = send;
    // Send a single test email
    async function sendTest(id, params) {
        checkArgs("broadcasts.sendTest(id, { collectionId, … })", arguments, true);
        const { collectionId } = params, body = __rest(params, ["collectionId"]);
        const path = `/admin/collection/${encodeURIComponent(collectionId)}/broadcasts/${encodeURIComponent(id)}/send/test`;
        return post(path, body);
    }
    broadcasts.sendTest = sendTest;
    // Manually send a page of emails
    async function sendManual(id, params) {
        checkArgs("broadcasts.sendManual(id, { collectionId, … })", arguments, true);
        const { collectionId } = params, body = __rest(params, ["collectionId"]);
        const path = `/admin/collection/${encodeURIComponent(collectionId)}/broadcasts/${encodeURIComponent(id)}/send/manual`;
        return post(path, body);
    }
    broadcasts.sendManual = sendManual;
    // Append a single broadcast event
    async function append(params) {
        checkArgs("broadcasts.append({ collectionId, … })", arguments, false);
        const { collectionId } = params, body = __rest(params, ["collectionId"]);
        const path = `/admin/collection/${encodeURIComponent(collectionId)}/broadcasts/append`;
        return post(path, body);
    }
    broadcasts.append = append;
    // Append many broadcast events
    async function appendBulk(params) {
        checkArgs("broadcasts.appendBulk({ collectionId, … })", arguments, false);
        const { collectionId } = params, body = __rest(params, ["collectionId"]);
        const path = `/admin/collection/${encodeURIComponent(collectionId)}/broadcasts/append/bulk`;
        return post(path, body);
    }
    broadcasts.appendBulk = appendBulk;
})(broadcasts || (broadcasts = {}));
