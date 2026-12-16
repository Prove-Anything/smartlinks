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
/** One message sent to many contacts by email, SMS or push: write it, preview it, send it and see who got it. */
export var broadcasts;
(function (broadcasts) {
    /**
     * The calls that need an admin sign-in: the business's own view and actions (Studio, an app's admin
     * screens, server functions). They fail for anyone else.
     */
    let admin;
    (function (admin) {
        // CRUD: Create broadcast
        /** Create a broadcast: a message to send to many contacts (admin only). */
        async function create(params) {
            checkArgs("broadcasts.admin.create({ collectionId, … })", arguments, false);
            const { collectionId } = params, body = __rest(params, ["collectionId"]);
            const path = `/admin/collection/${encodeURIComponent(collectionId)}/broadcasts/`;
            return post(path, body);
        }
        admin.create = create;
        /**
         * The collection's broadcasts, a page at a time. Filter by the app that owns them (`appId`).
         *
         * @example
         * ```typescript
         * let page = await broadcasts.admin.list({ collectionId: 'coll_123', appId: 'newsletter', limit: 50 })
         * page.items // BroadcastRecord[]
         * while (page.nextCursor) page = await broadcasts.admin.list({ collectionId: 'coll_123', appId: 'newsletter', limit: 50, cursor: page.nextCursor })
         * ```
         */
        async function list(params) {
            checkArgs("broadcasts.admin.list({ collectionId, … })", arguments, false);
            const { collectionId } = params, query = __rest(params, ["collectionId"]);
            const path = `/admin/collection/${encodeURIComponent(collectionId)}/broadcasts/${listQuery(query)}`;
            return request(path);
        }
        admin.list = list;
        // CRUD: Get a single broadcast
        /** One broadcast by id (admin only). */
        async function get(id, params) {
            checkArgs("broadcasts.admin.get(id, { collectionId })", arguments, true);
            const { collectionId } = params;
            const path = `/admin/collection/${encodeURIComponent(collectionId)}/broadcasts/${encodeURIComponent(id)}`;
            return request(path);
        }
        admin.get = get;
        // CRUD: Update a broadcast
        /** Change a broadcast: only the fields given (admin only). */
        async function update(id, params) {
            checkArgs("broadcasts.admin.update(id, { collectionId, … })", arguments, true);
            const { collectionId } = params, body = __rest(params, ["collectionId"]);
            const path = `/admin/collection/${encodeURIComponent(collectionId)}/broadcasts/${encodeURIComponent(id)}`;
            return patch(path, body);
        }
        admin.update = update;
        // CRUD: Delete a broadcast
        /** Delete a broadcast (admin only). */
        async function remove(id, params) {
            checkArgs("broadcasts.admin.remove(id, { collectionId })", arguments, true);
            const { collectionId } = params;
            const path = `/admin/collection/${encodeURIComponent(collectionId)}/broadcasts/${encodeURIComponent(id)}`;
            return del(path);
        }
        admin.remove = remove;
        /**
         * The contacts a broadcast goes to (its segment), a page at a time. `count` is how many there are in
         * all. A broadcast with no segment answers an empty page with a `note`.
         *
         * @example
         * ```typescript
         * const page = await broadcasts.admin.recipients({ collectionId: 'coll_123', id: 'broadcast_1', limit: 50 })
         * page.items      // Recipient[]
         * page.count      // how many in all
         * page.nextCursor // pass back as `cursor` for the next page; null on the last
         * ```
         */
        async function recipients(params) {
            checkArgs("broadcasts.admin.recipients({ collectionId, id, … })", arguments, false);
            const { collectionId, id } = params, query = __rest(params, ["collectionId", "id"]);
            const qs = listQuery(query);
            const path = `/admin/collection/${encodeURIComponent(collectionId)}/broadcasts/${encodeURIComponent(id)}/recipients${qs}`;
            return request(path);
        }
        admin.recipients = recipients;
        // Preview a broadcast template/email
        /** Render a broadcast as one recipient would get it, without sending (admin only). */
        async function preview(id, params) {
            checkArgs("broadcasts.admin.preview(id, { collectionId, … })", arguments, true);
            const { collectionId } = params, body = __rest(params, ["collectionId"]);
            const path = `/admin/collection/${encodeURIComponent(collectionId)}/broadcasts/${encodeURIComponent(id)}/preview`;
            return post(path, body);
        }
        admin.preview = preview;
        // Enqueue send for a broadcast (202 Accepted)
        /** Queue a broadcast to be sent to its recipients (admin only). */
        async function send(id, params) {
            checkArgs("broadcasts.admin.send(id, { collectionId, … })", arguments, true);
            const { collectionId } = params, body = __rest(params, ["collectionId"]);
            const path = `/admin/collection/${encodeURIComponent(collectionId)}/broadcasts/${encodeURIComponent(id)}/send`;
            return post(path, body);
        }
        admin.send = send;
        // Send a single test email
        /** Send a broadcast to a test address only (admin only). */
        async function sendTest(id, params) {
            checkArgs("broadcasts.admin.sendTest(id, { collectionId, … })", arguments, true);
            const { collectionId } = params, body = __rest(params, ["collectionId"]);
            const path = `/admin/collection/${encodeURIComponent(collectionId)}/broadcasts/${encodeURIComponent(id)}/send/test`;
            return post(path, body);
        }
        admin.sendTest = sendTest;
        // Manually send a page of emails
        /**
         * Send a broadcast in this request instead of queueing it, a slice of its recipients at a time (`limit`,
         * `offset`); `dryRun` sends nothing (admin only).
         */
        async function sendManual(id, params) {
            checkArgs("broadcasts.admin.sendManual(id, { collectionId, … })", arguments, true);
            const { collectionId } = params, body = __rest(params, ["collectionId"]);
            const path = `/admin/collection/${encodeURIComponent(collectionId)}/broadcasts/${encodeURIComponent(id)}/send/manual`;
            return post(path, body);
        }
        admin.sendManual = sendManual;
        // Append a single broadcast event
        /** Record one broadcast event (admin only). */
        async function append(params) {
            checkArgs("broadcasts.admin.append({ collectionId, … })", arguments, false);
            const { collectionId } = params, body = __rest(params, ["collectionId"]);
            const path = `/admin/collection/${encodeURIComponent(collectionId)}/broadcasts/append`;
            return post(path, body);
        }
        admin.append = append;
        // Append many broadcast events
        /** Record many broadcast events in one call (admin only). */
        async function appendBulk(params) {
            checkArgs("broadcasts.admin.appendBulk({ collectionId, … })", arguments, false);
            const { collectionId } = params, body = __rest(params, ["collectionId"]);
            const path = `/admin/collection/${encodeURIComponent(collectionId)}/broadcasts/append/bulk`;
            return post(path, body);
        }
        admin.appendBulk = appendBulk;
    })(admin = broadcasts.admin || (broadcasts.admin = {}));
})(broadcasts || (broadcasts = {}));
