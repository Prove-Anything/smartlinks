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
// src/api/appObjects.ts
import { checkArgs } from "../args.js";
import { request, post, patch, del, put } from '../http.js';
import { listQuery } from '../list.js';
import { pickAdmin } from "../adminIf.js";
// ==================== APP NAMESPACE ====================
/** The bot-check answer goes in a header, never in what is stored. */
function botCheckHeaders(token) {
    return token ? { 'X-Bot-Check': token } : undefined;
}
/** An app's own data in a collection: records, cases, threads and option lists. */
export var app;
(function (app) {
    // ==================== OPTIONS (pickers) ====================
    /**
     * Pickers: the small, cached list behind "pick a machine" or "pick a hold reason".
     * docs/admin-lists-and-pickers.md
     */
    let options;
    (function (options) {
        /**
         * `source` = `type:<record type or declared type id>` | `list:<list id>`. Admins (`app.options.admin.list`)
         * see every entry; the public API lists public records and lists the app declares public. Hold on
         * to `version` and pass it back to get `{ unchanged: true }` when nothing changed.
         *
         * Returns `{ items, nextCursor, count?, version, mode }`: the entries are in `items`, already sorted,
         * 50 at a time unless you give a `limit` (at most 1000). Pass `nextCursor` back as `cursor` for the
         * next page; `null` means that was the last one. `q` searches the entries.
         *
         * @example
         * ```typescript
         * const res = await app.options.admin.list({ collectionId, appId, source: 'type:machine', limit: 200 })
         * if (!res.unchanged) { options = res.items; version = res.version }
         *
         * // A type too large to send whole: search it
         * const found = await app.options.list({ collectionId, appId, source: 'type:machine', q: 'mix', limit: 20 })
         * ```
         */
        async function list(params) {
            checkArgs("app.options.list({ collectionId, appId, source, … })", arguments, false);
            const { collectionId, appId, source } = params, opts = __rest(params, ["collectionId", "appId", "source"]);
            return optionsVia('public', collectionId, appId, source, opts);
        }
        options.list = list;
        function optionsVia(zone, collectionId, appId, source, opts) {
            const query = listQuery({ q: opts.q, version: opts.version, limit: opts.limit, cursor: opts.cursor });
            return request(`/${zone}/collection/${encodeURIComponent(collectionId)}/app/${encodeURIComponent(appId)}/options/${encodeURIComponent(source)}${query}`);
        }
        /** The business's reads of value lists: every value, retired ones included. */
        let admin;
        (function (admin) {
            /** A value list as the business sees it. Takes what {@link list} takes. */
            async function list(params) {
                checkArgs("app.options.admin.list({ collectionId, appId, source, … })", arguments, false);
                const { collectionId, appId, source } = params, opts = __rest(params, ["collectionId", "appId", "source"]);
                return optionsVia('admin', collectionId, appId, source, opts);
            }
            admin.list = list;
            /**
             * Save a value list's values, in order (admins). Codes never change and are never lost: a value left
             * out stays, switched off, at the end. → the list as saved.
             */
            async function setList(listId, params) {
                checkArgs("app.options.admin.setList(listId, { collectionId, appId, values })", arguments, true);
                const { collectionId, appId, values } = params;
                return put(`/admin/collection/${encodeURIComponent(collectionId)}/app/${encodeURIComponent(appId)}/options/${encodeURIComponent(`list:${listId}`)}`, { values });
            }
            admin.setList = setList;
        })(admin = options.admin || (options.admin = {}));
        function adminIf(isAdmin) {
            return pickAdmin('app.options', isAdmin, admin, options);
        }
        options.adminIf = adminIf;
    })(options = app.options || (app.options = {}));
    // ==================== CASES ====================
    /** An app's cases: things to be worked through to a close, such as a repair or a support request. */
    let cases;
    (function (cases) {
        /**
         * Build the base path for cases endpoints
         */
        function basePath(collectionId, appId, admin = false) {
            const zone = admin ? 'admin' : 'public';
            return `/${zone}/collection/${encodeURIComponent(collectionId)}/app/${encodeURIComponent(appId)}/cases`;
        }
        /**
         * Create a new case
         * POST /cases
         */
        async function create(params) {
            checkArgs("app.cases.create({ collectionId, appId, … })", arguments, false);
            const { collectionId, appId, botCheckToken } = params, input = __rest(params, ["collectionId", "appId", "botCheckToken"]);
            return _create(false, collectionId, appId, input, botCheckToken);
        }
        cases.create = create;
        async function _create(admin, collectionId, appId, input, botCheckToken) {
            const path = basePath(collectionId, appId, admin);
            return post(path, input, botCheckHeaders(botCheckToken));
        }
        /**
         * List cases with optional query parameters
         * GET /cases
         *
         * Returns `{ items, nextCursor, count }`: the cases are in `items`, `count` is how many match in
         * all, and `nextCursor` is `null` on the last page. Page with `limit` and `cursor`.
         * Sort with `orderBy`. A date field (`createdAt`, `updatedAt`, `closedAt`) takes a range: `{ gte, lte }`.
         * `includeDeleted`, `contactId`, `companyId` and `assignedTo` are for admin calls
         * (`app.cases.admin.list`) only: the public list refuses a parameter it does not read.
         *
         * @example
         * ```typescript
         * let page = await app.cases.list({ collectionId, appId, status: 'open', limit: 50 })
         * console.log(page.items, page.count)
         * while (page.nextCursor) {
         *   page = await app.cases.list({ collectionId, appId, status: 'open', limit: 50, cursor: page.nextCursor })
         * }
         *
         * // This month's cases, most urgent first
         * await app.cases.list({
         *   collectionId,
         *   appId,
         *   createdAt: { gte: '2026-11-01T00:00:00Z', lte: '2026-11-30T23:59:59Z' },
         *   orderBy: [{ priority: 'desc' }, { createdAt: 'asc' }],
         * })
         * ```
         */
        async function list(named) {
            checkArgs("app.cases.list({ collectionId, appId, … })", arguments, false);
            const { collectionId, appId } = named, params = __rest(named, ["collectionId", "appId"]);
            return _list(false, collectionId, appId, params);
        }
        cases.list = list;
        async function _list(admin, collectionId, appId, params) {
            const path = basePath(collectionId, appId, admin);
            return request(`${path}${appListQuery(params)}`);
        }
        /**
         * Get a single case by ID
         * GET /cases/:caseId
         */
        async function get(caseId, params) {
            checkArgs("app.cases.get(caseId, { collectionId, appId })", arguments, true);
            const { collectionId, appId } = params;
            return _get(false, collectionId, appId, caseId);
        }
        cases.get = get;
        async function _get(admin, collectionId, appId, caseId) {
            const path = `${basePath(collectionId, appId, admin)}/${encodeURIComponent(caseId)}`;
            return request(path);
        }
        /**
         * Update a case
         * PATCH /cases/:caseId
         * Admin can update any field, public (owner) can only update data and owner zones
         */
        async function update(caseId, params) {
            checkArgs("app.cases.update(caseId, { collectionId, appId, … })", arguments, true);
            const { collectionId, appId } = params, input = __rest(params, ["collectionId", "appId"]);
            return _update(false, collectionId, appId, caseId, input);
        }
        cases.update = update;
        async function _update(admin, collectionId, appId, caseId, input) {
            const path = `${basePath(collectionId, appId, admin)}/${encodeURIComponent(caseId)}`;
            return patch(path, input);
        }
        /**
         * The same calls through the admin route: the business's own view and actions (Studio, an app's
         * admin screens, server functions). Needs an admin sign-in. The plain functions above are the public ones.
         */
        let admin;
        (function (admin) {
            /** {@link cases.create} through the admin route. */
            async function create(params) {
                checkArgs("app.cases.admin.create({ collectionId, appId, … })", arguments, false);
                const { collectionId, appId } = params, input = __rest(params, ["collectionId", "appId"]);
                return _create(true, collectionId, appId, input);
            }
            admin.create = create;
            /** {@link cases.list} through the admin route. */
            async function list(named) {
                checkArgs("app.cases.admin.list({ collectionId, appId, … })", arguments, false);
                const { collectionId, appId } = named, params = __rest(named, ["collectionId", "appId"]);
                return _list(true, collectionId, appId, params);
            }
            admin.list = list;
            /** {@link cases.get} through the admin route. */
            async function get(caseId, params) {
                checkArgs("app.cases.admin.get(caseId, { collectionId, appId })", arguments, true);
                const { collectionId, appId } = params;
                return _get(true, collectionId, appId, caseId);
            }
            admin.get = get;
            /** {@link cases.update} through the admin route. */
            async function update(caseId, params) {
                checkArgs("app.cases.admin.update(caseId, { collectionId, appId, … })", arguments, true);
                const { collectionId, appId } = params, input = __rest(params, ["collectionId", "appId"]);
                return _update(true, collectionId, appId, caseId, input);
            }
            admin.update = update;
            /**
             * Every case in the collection, whichever app raised it, for the people who run the collection: what a
             * staff queue reads. Each case names its `appId`. Takes the filters of `app.cases.admin.list`, and
             * `appId` to narrow it to one app.
             * GET /admin/collection/:collectionId/cases
             *
             * @example
             * ```ts
             * // What is overdue across the business, the most urgent first
             * await app.cases.admin.listAll({ collectionId, overdue: true, orderBy: [{ priority: 'asc' }, { dueAt: 'asc' }] })
             * ```
             */
            async function listAll(named) {
                checkArgs("app.cases.admin.listAll({ collectionId, … })", arguments, false);
                const { collectionId } = named, params = __rest(named, ["collectionId"]);
                return request(`/admin/collection/${encodeURIComponent(collectionId)}/cases${appListQuery(params)}`);
            }
            admin.listAll = listAll;
            /** {@link cases.entries} through the admin route: every entry, with who did it. */
            async function entries(caseId, params) {
                checkArgs("app.cases.admin.entries(caseId, { collectionId, appId, … })", arguments, true);
                const { collectionId, appId } = params, options = __rest(params, ["collectionId", "appId"]);
                return _entries(true, collectionId, appId, caseId, options);
            }
            admin.entries = entries;
            /**
             * Add a note for the team or an update for the customer to a case's timeline. An `update` from staff
             * is the case's first response when it has had none. A `change` cannot be written by hand
             * (`INVALID_ENTRY`): the platform writes those as the case changes.
             * POST /cases/:caseId/entries
             */
            async function addEntry(caseId, params) {
                checkArgs("app.cases.admin.addEntry(caseId, { collectionId, appId, … })", arguments, true);
                const { collectionId, appId } = params, input = __rest(params, ["collectionId", "appId"]);
                const path = `${basePath(collectionId, appId, true)}/${encodeURIComponent(caseId)}/entries`;
                return post(path, input);
            }
            admin.addEntry = addEntry;
            /**
             * Erase the customer from a case, for good. It clears the links to the person (contact, signed-in user,
             * company, and the exact item unless the case is marked `evidence`), replaces the three zones with
             * `keep`, and empties every note and update on the timeline.
             * The case, its status history and its dates stay, so reports still add up. It cannot be undone, and it
             * is safe to repeat. Files an entry pointed at are yours to remove first. Answers the case as it now is.
             * POST /cases/:caseId/erase
             */
            async function erase(caseId, params) {
                checkArgs("app.cases.admin.erase(caseId, { collectionId, appId, … })", arguments, true);
                const { collectionId, appId } = params, input = __rest(params, ["collectionId", "appId"]);
                const path = `${basePath(collectionId, appId, true)}/${encodeURIComponent(caseId)}/erase`;
                return post(path, input);
            }
            admin.erase = erase;
            /**
             * The standard query on an app's cases (admin only): filter, sort, page, count and total in one
             * call, reaching into a case's own fields by path (docs/standard-query.md).
             * POST /admin/collection/:collectionId/app/:appId/cases/query
             *
             * Fields: id, ref, customId, status, priority, category, assignedTo, visibility, productId, proofId,
             * contactId, companyId, createdAt, updatedAt, closedAt, and the documents data, owner and admin,
             * reached by path: `"data.reason"`. Follows a case to its `contact`, its `company` and its `product`.
             *
             * ```typescript
             * // The open cases, by kind
             * await app.cases.admin.query({
             *   collectionId, appId,
             *   where: { status: 'open' },
             *   groupBy: ['category'], aggregates: { cases: { count: true } },
             * })
             * // The longest-open cases nobody has picked up, with who they are for
             * await app.cases.admin.query({
             *   collectionId, appId,
             *   where: { closedAt: { isNull: true }, assignedTo: { isNull: true } },
             *   orderBy: [{ createdAt: 'asc' }], limit: 20,
             *   select: ['ref', 'category', 'createdAt', 'data.reason'],
             *   expand: { contact: ['firstName', 'email'] },
             * })
             * ```
             */
            async function query(params) {
                checkArgs("app.cases.admin.query({ collectionId, appId, … })", arguments, false);
                const { collectionId, appId } = params, body = __rest(params, ["collectionId", "appId"]);
                return post(`${basePath(collectionId, appId, true)}/query`, body);
            }
            admin.query = query;
            /**
             * What a cases query can use: its fields, what each can filter, sort, group or total, and its links.
             * GET /admin/collection/:collectionId/app/:appId/cases/query
             */
            async function queryFields(params) {
                checkArgs("app.cases.admin.queryFields({ collectionId, appId })", arguments, false);
                const { collectionId, appId } = params;
                return request(`${basePath(collectionId, appId, true)}/query`);
            }
            admin.queryFields = queryFields;
            /**
             * Soft delete a case
             * DELETE /cases/:caseId
             */
            async function remove(caseId, params) {
                checkArgs("app.cases.admin.remove(caseId, { collectionId, appId })", arguments, true);
                const { collectionId, appId } = params;
                const path = `${basePath(collectionId, appId, true)}/${encodeURIComponent(caseId)}`;
                return del(path);
            }
            admin.remove = remove;
            /**
             * Get aggregate statistics for cases
             * POST /cases/aggregate
             */
            async function aggregate(params) {
                checkArgs("app.cases.admin.aggregate({ collectionId, appId, … })", arguments, false);
                const { collectionId, appId } = params, request = __rest(params, ["collectionId", "appId"]);
                const path = `${basePath(collectionId, appId, true)}/aggregate`;
                return post(path, request);
            }
            admin.aggregate = aggregate;
            /**
             * Get case summary (admin only)
             * POST /cases/summary
             */
            async function summary(params) {
                checkArgs("app.cases.admin.summary({ collectionId, appId, … })", arguments, false);
                const { collectionId, appId } = params, request = __rest(params, ["collectionId", "appId"]);
                const path = `${basePath(collectionId, appId, true)}/summary`;
                return post(path, request || {});
            }
            admin.summary = summary;
            /**
             * Append an entry to case history (admin only)
             * POST /cases/:caseId/history
             */
            async function appendHistory(caseId, params) {
                checkArgs("app.cases.admin.appendHistory(caseId, { collectionId, appId, … })", arguments, true);
                const { collectionId, appId } = params, input = __rest(params, ["collectionId", "appId"]);
                const path = `${basePath(collectionId, appId, true)}/${encodeURIComponent(caseId)}/history`;
                return post(path, input);
            }
            admin.appendHistory = appendHistory;
            /**
             * Get related threads and records for a case (admin only), both whole in one answer.
             * For a page of either: `threads.list` or `records.list` with `parentType: 'case'` and `parentId`.
             * GET /cases/:caseId/related
             */
            async function related(caseId, params) {
                checkArgs("app.cases.admin.related(caseId, { collectionId, appId })", arguments, true);
                const { collectionId, appId } = params;
                const path = `${basePath(collectionId, appId, true)}/${encodeURIComponent(caseId)}/related`;
                return request(path);
            }
            admin.related = related;
        })(admin = cases.admin || (cases.admin = {}));
        /**
         * A case's timeline, oldest first: `{ items, nextCursor }`. The case's own customer gets the entries
         * written for them (`update`), without who wrote each; the team gets every entry through
         * `app.cases.admin.entries`.
         * GET /cases/:caseId/entries
         */
        async function entries(caseId, params) {
            checkArgs("app.cases.entries(caseId, { collectionId, appId, … })", arguments, true);
            const { collectionId, appId } = params, options = __rest(params, ["collectionId", "appId"]);
            return _entries(false, collectionId, appId, caseId, options);
        }
        cases.entries = entries;
        async function _entries(admin, collectionId, appId, caseId, options) {
            const path = `${basePath(collectionId, appId, admin)}/${encodeURIComponent(caseId)}/entries`;
            return request(`${path}${listQuery(options)}`);
        }
        function adminIf(isAdmin) {
            return pickAdmin('app.cases', isAdmin, admin, cases);
        }
        cases.adminIf = adminIf;
    })(cases = app.cases || (app.cases = {}));
    // ==================== THREADS ====================
    /** An app's threads: conversations made of replies, such as comments or Q&A. */
    let threads;
    (function (threads) {
        /**
         * Build the base path for threads endpoints
         */
        function basePath(collectionId, appId, admin = false) {
            const zone = admin ? 'admin' : 'public';
            return `/${zone}/collection/${encodeURIComponent(collectionId)}/app/${encodeURIComponent(appId)}/threads`;
        }
        /**
         * Create a new thread
         * POST /threads
         */
        async function create(params) {
            checkArgs("app.threads.create({ collectionId, appId, … })", arguments, false);
            const { collectionId, appId, botCheckToken } = params, input = __rest(params, ["collectionId", "appId", "botCheckToken"]);
            return _create(false, collectionId, appId, input, botCheckToken);
        }
        threads.create = create;
        async function _create(admin, collectionId, appId, input, botCheckToken) {
            const path = basePath(collectionId, appId, admin);
            return post(path, input, botCheckHeaders(botCheckToken));
        }
        /**
         * List threads with optional query parameters
         * GET /threads
         *
         * Returns `{ items, nextCursor, count }`: the threads are in `items`, `count` is how many match in
         * all, and `nextCursor` is `null` on the last page. Page with `limit` and `cursor`.
         * Sort with `orderBy`. A date field (`createdAt`, `updatedAt`) takes a range: `{ gte, lte }`.
         * `includeDeleted`, `contactId` and `companyId` are for admin calls (`app.threads.admin.list`) only:
         * the public list refuses a parameter it does not read.
         *
         * @example
         * ```typescript
         * let page = await app.threads.list({ collectionId, appId, parentType: 'case', parentId: caseId, limit: 50 })
         * console.log(page.items, page.count)
         * while (page.nextCursor) {
         *   page = await app.threads.list({ collectionId, appId, parentType: 'case', parentId: caseId, limit: 50, cursor: page.nextCursor })
         * }
         *
         * // The threads with the newest replies, started this month
         * await app.threads.list({
         *   collectionId,
         *   appId,
         *   createdAt: { gte: '2026-11-01T00:00:00Z' },
         *   orderBy: [{ lastReplyAt: 'desc' }],
         * })
         * ```
         */
        async function list(named) {
            checkArgs("app.threads.list({ collectionId, appId, … })", arguments, false);
            const { collectionId, appId } = named, params = __rest(named, ["collectionId", "appId"]);
            return _list(false, collectionId, appId, params);
        }
        threads.list = list;
        async function _list(admin, collectionId, appId, params) {
            const path = basePath(collectionId, appId, admin);
            return request(`${path}${appListQuery(params)}`);
        }
        /**
         * Get a single thread by ID
         * GET /threads/:threadId
         */
        async function get(threadId, params) {
            checkArgs("app.threads.get(threadId, { collectionId, appId })", arguments, true);
            const { collectionId, appId } = params;
            return _get(false, collectionId, appId, threadId);
        }
        threads.get = get;
        async function _get(admin, collectionId, appId, threadId) {
            const path = `${basePath(collectionId, appId, admin)}/${encodeURIComponent(threadId)}`;
            return request(path);
        }
        /**
         * Update a thread
         * PATCH /threads/:threadId
         * Admin can update any field, public (owner) can only update body, tags, data, owner
         */
        async function update(threadId, params) {
            checkArgs("app.threads.update(threadId, { collectionId, appId, … })", arguments, true);
            const { collectionId, appId } = params, input = __rest(params, ["collectionId", "appId"]);
            return _update(false, collectionId, appId, threadId, input);
        }
        threads.update = update;
        async function _update(admin, collectionId, appId, threadId, input) {
            const path = `${basePath(collectionId, appId, admin)}/${encodeURIComponent(threadId)}`;
            return patch(path, input);
        }
        /**
         * Add a reply to a thread
         * POST /threads/:threadId/reply
         * Atomically appends to replies array, increments replyCount, updates lastReplyAt
         */
        async function reply(threadId, params) {
            checkArgs("app.threads.reply(threadId, { collectionId, appId, … })", arguments, true);
            const { collectionId, appId, botCheckToken } = params, input = __rest(params, ["collectionId", "appId", "botCheckToken"]);
            return _reply(false, collectionId, appId, threadId, input, botCheckToken);
        }
        threads.reply = reply;
        async function _reply(admin, collectionId, appId, threadId, input, botCheckToken) {
            const path = `${basePath(collectionId, appId, admin)}/${encodeURIComponent(threadId)}/reply`;
            return post(path, input, botCheckHeaders(botCheckToken));
        }
        /**
         * Delete a single reply from a thread by its reply id (moderation).
         * DELETE /threads/:threadId/reply/:replyId
         * Authorised for the reply's author, the proof owner, or a collection admin.
         */
        async function removeReply(replyId, params) {
            checkArgs("app.threads.removeReply(replyId, { collectionId, appId, threadId })", arguments, true);
            const { collectionId, appId, threadId } = params;
            const path = `${basePath(collectionId, appId, false)}/${encodeURIComponent(threadId)}/reply/${encodeURIComponent(replyId)}`;
            return del(path);
        }
        threads.removeReply = removeReply;
        /**
         * The same calls through the admin route: the business's own view and actions (Studio, an app's
         * admin screens, server functions). Needs an admin sign-in. The plain functions above are the public ones.
         */
        let admin;
        (function (admin) {
            /** {@link threads.create} through the admin route. */
            async function create(params) {
                checkArgs("app.threads.admin.create({ collectionId, appId, … })", arguments, false);
                const { collectionId, appId } = params, input = __rest(params, ["collectionId", "appId"]);
                return _create(true, collectionId, appId, input);
            }
            admin.create = create;
            /** {@link threads.list} through the admin route. */
            async function list(named) {
                checkArgs("app.threads.admin.list({ collectionId, appId, … })", arguments, false);
                const { collectionId, appId } = named, params = __rest(named, ["collectionId", "appId"]);
                return _list(true, collectionId, appId, params);
            }
            admin.list = list;
            /** {@link threads.get} through the admin route. */
            async function get(threadId, params) {
                checkArgs("app.threads.admin.get(threadId, { collectionId, appId })", arguments, true);
                const { collectionId, appId } = params;
                return _get(true, collectionId, appId, threadId);
            }
            admin.get = get;
            /** {@link threads.update} through the admin route. */
            async function update(threadId, params) {
                checkArgs("app.threads.admin.update(threadId, { collectionId, appId, … })", arguments, true);
                const { collectionId, appId } = params, input = __rest(params, ["collectionId", "appId"]);
                return _update(true, collectionId, appId, threadId, input);
            }
            admin.update = update;
            /** {@link threads.reply} through the admin route. */
            async function reply(threadId, params) {
                checkArgs("app.threads.admin.reply(threadId, { collectionId, appId, … })", arguments, true);
                const { collectionId, appId } = params, input = __rest(params, ["collectionId", "appId"]);
                return _reply(true, collectionId, appId, threadId, input);
            }
            admin.reply = reply;
            /**
             * The standard query on an app's threads (admin only): filter, sort, page, count and total in one
             * call, reaching into a thread's own fields by path (docs/standard-query.md).
             * POST /admin/collection/:collectionId/app/:appId/threads/query
             *
             * Fields: id, slug, title, status, authorId, authorType, visibility, productId, proofId, contactId,
             * companyId, parentType, parentId, tags, replyCount, lastReplyAt, createdAt, updatedAt, `body` by
             * path, the `replies` (only when selected), and the documents data, owner and admin, reached by path.
             * `tags` is a list: match it with `has`, `hasAny` or `hasAll`. Follows a thread to its `contact`,
             * its `company` and its `product`.
             *
             * ```typescript
             * // Questions nobody has answered yet, oldest first
             * await app.threads.admin.query({
             *   collectionId, appId,
             *   where: { tags: { has: 'question' }, replyCount: 0 },
             *   orderBy: [{ createdAt: 'asc' }], select: ['title', 'createdAt'],
             *   expand: { product: ['name'] },
             * })
             * // Which products are talked about most
             * await app.threads.admin.query({
             *   collectionId, appId,
             *   groupBy: ['productId'], aggregates: { threads: { count: true }, answers: { sum: 'replyCount' } },
             * })
             * ```
             */
            async function query(params) {
                checkArgs("app.threads.admin.query({ collectionId, appId, … })", arguments, false);
                const { collectionId, appId } = params, body = __rest(params, ["collectionId", "appId"]);
                return post(`${basePath(collectionId, appId, true)}/query`, body);
            }
            admin.query = query;
            /**
             * What a threads query can use: its fields, what each can filter, sort, group or total, and its links.
             * GET /admin/collection/:collectionId/app/:appId/threads/query
             */
            async function queryFields(params) {
                checkArgs("app.threads.admin.queryFields({ collectionId, appId })", arguments, false);
                const { collectionId, appId } = params;
                return request(`${basePath(collectionId, appId, true)}/query`);
            }
            admin.queryFields = queryFields;
            /**
             * Soft delete a thread
             * DELETE /threads/:threadId
             */
            async function remove(threadId, params) {
                checkArgs("app.threads.admin.remove(threadId, { collectionId, appId })", arguments, true);
                const { collectionId, appId } = params;
                const path = `${basePath(collectionId, appId, true)}/${encodeURIComponent(threadId)}`;
                return del(path);
            }
            admin.remove = remove;
            /**
             * Get aggregate statistics for threads
             * POST /threads/aggregate
             */
            async function aggregate(params) {
                checkArgs("app.threads.admin.aggregate({ collectionId, appId, … })", arguments, false);
                const { collectionId, appId } = params, request = __rest(params, ["collectionId", "appId"]);
                const path = `${basePath(collectionId, appId, true)}/aggregate`;
                return post(path, request);
            }
            admin.aggregate = aggregate;
        })(admin = threads.admin || (threads.admin = {}));
        function adminIf(isAdmin) {
            return pickAdmin('app.threads', isAdmin, admin, threads);
        }
        threads.adminIf = adminIf;
    })(threads = app.threads || (app.threads = {}));
    // ==================== RECORDS ====================
    /** An app's records: its own data, one document each, optionally tied to a product, proof or other thing. */
    let records;
    (function (records_1) {
        /**
         * Build the base path for records endpoints
         */
        function basePath(collectionId, appId, admin = false) {
            const zone = admin ? 'admin' : 'public';
            return `/${zone}/collection/${encodeURIComponent(collectionId)}/app/${encodeURIComponent(appId)}/records`;
        }
        /**
         * Create a new record
         * POST /records
         *
         * When called on the public endpoint (not `app.records.admin.create`) with an anonymous
         * caller, and the app's `publicCreate.records.anonymous.edit.editToken`
         * policy is enabled, the response includes a one-time `editToken` string.
         * Store it immediately — it is never returned again.
         *
         * @see {@link updateWithToken} — use the edit token for a follow-up amendment
         */
        async function create(params) {
            checkArgs("app.records.create({ collectionId, appId, … })", arguments, false);
            const { collectionId, appId, botCheckToken } = params, input = __rest(params, ["collectionId", "appId", "botCheckToken"]);
            return _create(false, collectionId, appId, input, botCheckToken);
        }
        records_1.create = create;
        async function _create(admin, collectionId, appId, input, botCheckToken) {
            const path = basePath(collectionId, appId, admin);
            return post(path, input, botCheckHeaders(botCheckToken));
        }
        /**
         * List records with optional query parameters
         * GET /records
         *
         * Returns `{ items, nextCursor, count }`: the records are in `items`, `count` is how many match in
         * all, and `nextCursor` is `null` on the last page. Page with `limit` and `cursor`.
         * Search with `q`, sort with `orderBy`. A date field (`createdAt`, `updatedAt`, `startsAt`,
         * `expiresAt`) takes a range: `{ gte, lte }`.
         *
         * Only active records that are live now are returned. To list by `status` (`draft`, `archived`), as the
         * business, use `app.records.admin.list`. `status`, `includeScheduled`, `includeExpired`,
         * `includeDeleted`, `qFields`, `dataFilter`, `contactId` and `companyId` are for that call only: the
         * public list refuses an option it does not read (400 UNKNOWN_PARAMETER).
         *
         * @example
         * ```typescript
         * let page = await app.records.list({ collectionId, appId, recordType: 'tip', limit: 100 })
         * console.log(page.items, page.count)
         * while (page.nextCursor) {
         *   page = await app.records.list({ collectionId, appId, recordType: 'tip', limit: 100, cursor: page.nextCursor })
         * }
         *
         * // Tips about watering, changed this month, newest change first
         * await app.records.list({
         *   collectionId,
         *   appId,
         *   recordType: 'tip',
         *   q: 'watering',
         *   updatedAt: { gte: '2026-11-01T00:00:00Z' },
         *   orderBy: [{ updatedAt: 'desc' }],
         * })
         * ```
         */
        async function list(named) {
            checkArgs("app.records.list({ collectionId, appId, … })", arguments, false);
            const { collectionId, appId } = named, params = __rest(named, ["collectionId", "appId"]);
            return _list(false, collectionId, appId, params);
        }
        records_1.list = list;
        async function _list(admin, collectionId, appId, params) {
            const path = basePath(collectionId, appId, admin);
            return request(`${path}${appListQuery(params)}`);
        }
        /**
         * Get a single record by ID
         * GET /records/:recordId
         */
        async function get(recordId, params) {
            checkArgs("app.records.get(recordId, { collectionId, appId })", arguments, true);
            const { collectionId, appId } = params;
            return _get(false, collectionId, appId, recordId);
        }
        records_1.get = get;
        async function _get(admin, collectionId, appId, recordId) {
            const path = `${basePath(collectionId, appId, admin)}/${encodeURIComponent(recordId)}`;
            return request(path);
        }
        /**
         * Change a record: only the top-level fields given. `data` is one field, so giving `data` REPLACES the
         * whole document: to change one key, read the record and send all of `data` back. This is the route a
         * record's owner uses, and they may change only `data` and `owner`; `app.records.admin.update` may
         * change any field. PATCH /records/:recordId
         *
         * **Replaces:** `data` is replaced whole by the one you send: `data: { stage: 'packed' }` drops every other key in `data`. To change one key, send the whole object back: `data: { ...record.data, stage: 'packed' }`.
         */
        async function update(recordId, params) {
            checkArgs("app.records.update(recordId, { collectionId, appId, … })", arguments, true);
            const { collectionId, appId } = params, input = __rest(params, ["collectionId", "appId"]);
            return _update(false, collectionId, appId, recordId, input);
        }
        records_1.update = update;
        async function _update(admin, collectionId, appId, recordId, input) {
            const path = `${basePath(collectionId, appId, admin)}/${encodeURIComponent(recordId)}`;
            return patch(path, input);
        }
        /**
         * Amend the `data` zone of a record using an anonymous edit token.
         * PATCH /records/:recordId  (public endpoint, no auth)
         *
         * This is the follow-up call after an anonymous `create()` that returned an
         * `editToken`.  Present the token via `X-Edit-Token` — the server validates
         * it with a constant-time comparison and, if `windowMinutes` is configured
         * in the policy, checks that the token has not expired.
         *
         * **Scope:** only the `data` zone may be modified via this path.
         * `owner`, `admin`, `status`, `visibility`, and indexed fields are
         * immutable to anonymous token holders.
         *
         * @param collectionId - Collection the record belongs to
         * @param appId        - App the record belongs to
         * @param recordId     - ID of the record to amend
         * @param data         - New (full replacement) value for the `data` zone
         * @param editToken    - Token received from the original `create()` response
         *
         * @example
         * ```ts
         * const record = await app.records.create({
         *   collectionId,
         *   appId,
         *   recordType: 'payment',
         *   visibility: 'public',
         *   data: { amount: 9900, currency: 'USD' },
         * })
         * const { editToken } = record  // store this immediately!
         *
         * // Later, once the payment gateway confirms:
         * const updated = await app.records.updateWithToken(
         *   record.id, {
         *   collectionId,
         *   appId,
         *   data: { amount: 9900, currency: 'USD', transactionId: 'txn_abc123' },
         *   editToken,
         * },
         * )
         * ```
         *
         * ### Error codes
         * | HTTP | `errorCode`           | Meaning                                           |
         * |------|-----------------------|---------------------------------------------------|
         * | 401  | `NOT_SIGNED_IN`       | No auth token and no `X-Edit-Token` header        |
         * | 403  | `FORBIDDEN`           | Policy not enabled, or token does not match       |
         * | 403  | `EDIT_WINDOW_EXPIRED` | `windowMinutes` elapsed since record creation     |
         * | 404  | `NOT_FOUND`           | Record does not exist                             |
         */
        async function updateWithToken(recordId, params) {
            checkArgs("app.records.updateWithToken(recordId, { collectionId, appId, data, editToken })", arguments, true);
            const { collectionId, appId, data, editToken } = params;
            const path = `${basePath(collectionId, appId, false)}/${encodeURIComponent(recordId)}`;
            return patch(path, { data }, { 'X-Edit-Token': editToken });
        }
        records_1.updateWithToken = updateWithToken;
        /**
         * Match records against a runtime target scope.
         * Returns `{ items, nextCursor, count, strategy }`: `items` are the records whose scope is satisfied
         * by the target, most specific first, and `count` is how many matched. Without a `limit` it answers
         * up to 100. Give a `limit` (in `input`) to page: when there are more, pass `nextCursor` back as
         * `cursor`.
         * POST /records/match
         *
         * @param admin - false for public endpoint (visibility-filtered, active-only), true for admin
         *
         * @example
         * ```ts
         * const { items } = await app.records.admin.match({
         *   collectionId,
         *   appId,
         *   target: { productId: 'prod_abc', facets: { tier: ['gold'] } },
         *   strategy: 'best',
         *   recordType: 'nutrition',
         * });
         * const best = items[0] // the single highest-specificity nutrition record
         *
         * // 50 at a time
         * const target = { productId: 'prod_abc' }
         * let page = await app.records.match({ collectionId, appId, target, limit: 50 })
         * while (page.nextCursor) {
         *   page = await app.records.match({ collectionId, appId, target, limit: 50, cursor: page.nextCursor })
         * }
         * ```
         */
        async function match(params) {
            checkArgs("app.records.match({ collectionId, appId, … })", arguments, false);
            const { collectionId, appId } = params, input = __rest(params, ["collectionId", "appId"]);
            return _match(false, collectionId, appId, input);
        }
        records_1.match = match;
        async function _match(admin, collectionId, appId, input) {
            const path = `${basePath(collectionId, appId, admin)}/match`;
            return post(path, input);
        }
        /**
         * Resolve every applicable record for a product context in one call.
         * Returns `{ items, nextCursor, count, context, truncated }`: `items` are the records across all
         * tiers, deduplicated and in the order proof, batch, variant, product, rule, collection (within one
         * tier, highest `specificity` first), each as `{ record, matchedAt, specificity }`. Without a `limit` it answers
         * up to 500. Give a `limit` (in `input`) to page: when there are more, pass `nextCursor` back as
         * `cursor`.
         * POST /records/resolve-all
         *
         * @param admin - false for public (visibility-filtered, active-only), true for admin (all statuses)
         *
         * @example
         * ```ts
         * const { items } = await app.records.resolveAll({
         *   collectionId,
         *   appId,
         *   context: { productId: 'prod_abc' },
         *   recordType: 'nutrition',
         * })
         * for (const { record, matchedAt } of items) console.log(matchedAt, record.data)
         *
         * // 100 at a time
         * const context = { productId: 'prod_abc' }
         * let page = await app.records.resolveAll({ collectionId, appId, context, limit: 100 })
         * while (page.nextCursor) {
         *   page = await app.records.resolveAll({ collectionId, appId, context, limit: 100, cursor: page.nextCursor })
         * }
         * ```
         */
        async function resolveAll(params) {
            checkArgs("app.records.resolveAll({ collectionId, appId, … })", arguments, false);
            const { collectionId, appId } = params, input = __rest(params, ["collectionId", "appId"]);
            return _resolveAll(false, collectionId, appId, input);
        }
        records_1.resolveAll = resolveAll;
        async function _resolveAll(admin, collectionId, appId, input) {
            const path = `${basePath(collectionId, appId, admin)}/resolve-all`;
            return post(path, input);
        }
        /**
         * The same calls through the admin route: the business's own view and actions (Studio, an app's
         * admin screens, server functions). Needs an admin sign-in. The plain functions above are the public ones.
         */
        let admin;
        (function (admin) {
            /** {@link records.create} through the admin route. */
            async function create(params) {
                checkArgs("app.records.admin.create({ collectionId, appId, … })", arguments, false);
                const { collectionId, appId } = params, input = __rest(params, ["collectionId", "appId"]);
                return _create(true, collectionId, appId, input);
            }
            admin.create = create;
            /** {@link records.list} through the admin route. */
            async function list(named) {
                checkArgs("app.records.admin.list({ collectionId, appId, … })", arguments, false);
                const { collectionId, appId } = named, params = __rest(named, ["collectionId", "appId"]);
                return _list(true, collectionId, appId, params);
            }
            admin.list = list;
            /** {@link records.get} through the admin route. */
            async function get(recordId, params) {
                checkArgs("app.records.admin.get(recordId, { collectionId, appId })", arguments, true);
                const { collectionId, appId } = params;
                return _get(true, collectionId, appId, recordId);
            }
            admin.get = get;
            /**
             * `records.update` through the admin route: any field may change. `data`, if given, replaces the whole document.
             *
             * **Replaces:** `data`, `owner` and `admin` are each replaced whole by the one you send: `data: { stage: 'packed' }` drops every other key in `data`. To change one key, send the whole object back: `data: { ...record.data, stage: 'packed' }`.
             */
            async function update(recordId, params) {
                checkArgs("app.records.admin.update(recordId, { collectionId, appId, … })", arguments, true);
                const { collectionId, appId } = params, input = __rest(params, ["collectionId", "appId"]);
                return _update(true, collectionId, appId, recordId, input);
            }
            admin.update = update;
            /** {@link records.match} through the admin route. */
            async function match(params) {
                checkArgs("app.records.admin.match({ collectionId, appId, … })", arguments, false);
                const { collectionId, appId } = params, input = __rest(params, ["collectionId", "appId"]);
                return _match(true, collectionId, appId, input);
            }
            admin.match = match;
            /** {@link records.resolveAll} through the admin route. */
            async function resolveAll(params) {
                checkArgs("app.records.admin.resolveAll({ collectionId, appId, … })", arguments, false);
                const { collectionId, appId } = params, input = __rest(params, ["collectionId", "appId"]);
                return _resolveAll(true, collectionId, appId, input);
            }
            admin.resolveAll = resolveAll;
            /**
             * The standard query on an app's records (admin only): filter, sort, page, count and total in one
             * call, reaching into a record's own fields by path, and following a record to its `product` and
             * its `contact`.
             * POST /admin/collection/:collectionId/app/:appId/records/query
             *
             * Fields: id, recordType, ref, status, visibility, customId, productId, variantId, batchId, proofId,
             * contactId, companyId, authorId, parentType, parentId, createdAt, updatedAt, startsAt, expiresAt,
             * and the documents data, owner and admin, reached by path: `"data.status"`, `"data.line.name"`.
             * Follows a record to its `contact`, its `company` and its `product`. A CRM's deals are records
             * with a `companyId`: `where: { recordType: 'deal', companyId }` (docs/companies.md).
             *
             * ```typescript
             * // How many work orders by status, and how many units on each
             * await app.records.admin.query({
             *   collectionId,
             *   appId,
             *   where: { recordType: 'work_order' },
             *   groupBy: ['data.status'],
             *   aggregates: { orders: { count: true }, units: { sum: 'data.qty' } },
             * })
             * ```
             */
            async function query(params) {
                checkArgs("app.records.admin.query({ collectionId, appId, … })", arguments, false);
                const { collectionId, appId } = params, body = __rest(params, ["collectionId", "appId"]);
                return post(`${basePath(collectionId, appId, true)}/query`, body);
            }
            admin.query = query;
            /**
             * What a records query can use: its fields, what each can filter, sort, group or total, and its links.
             * GET /admin/collection/:collectionId/app/:appId/records/query
             */
            async function queryFields(params) {
                checkArgs("app.records.admin.queryFields({ collectionId, appId })", arguments, false);
                const { collectionId, appId } = params;
                return request(`${basePath(collectionId, appId, true)}/query`);
            }
            admin.queryFields = queryFields;
            /**
             * Soft delete a record
             * DELETE /records/:recordId
             */
            async function remove(recordId, params) {
                checkArgs("app.records.admin.remove(recordId, { collectionId, appId })", arguments, true);
                const { collectionId, appId } = params;
                const path = `${basePath(collectionId, appId, true)}/${encodeURIComponent(recordId)}`;
                return del(path);
            }
            admin.remove = remove;
            /**
             * Get aggregate statistics for records
             * POST /records/aggregate
             */
            async function aggregate(params) {
                checkArgs("app.records.admin.aggregate({ collectionId, appId, … })", arguments, false);
                const { collectionId, appId } = params, request = __rest(params, ["collectionId", "appId"]);
                const path = `${basePath(collectionId, appId, true)}/aggregate`;
                return post(path, request);
            }
            admin.aggregate = aggregate;
            /**
             * Restore a soft-deleted record.
             * POST /records/:recordId/restore (admin only)
             */
            async function restore(recordId, params) {
                checkArgs("app.records.admin.restore(recordId, { collectionId, appId })", arguments, true);
                const { collectionId, appId } = params;
                const path = `${basePath(collectionId, appId, true)}/${encodeURIComponent(recordId)}/restore`;
                return post(path, {});
            }
            admin.restore = restore;
            /**
             * Upsert a record: updates the one already there, otherwise creates it. The one already there is
             * found by `ref` (within its `recordType`), or, when `singletonPer` is given, by that: the one record
             * of this `recordType` for the collection, product, variant, batch or proof named. The answer's
             * `created` says which happened. Scope, specificity, and ref are canonicalized on write.
             * POST /records/upsert (admin only)
             *
             * @example
             * ```ts
             * // One settings record per product, whatever its ref
             * await app.records.admin.upsert({
             *   collectionId, appId, recordType: 'care', singletonPer: 'product', productId, data: { wash: '30' },
             * })
             * ```
             */
            async function upsert(params) {
                checkArgs("app.records.admin.upsert({ collectionId, appId, … })", arguments, false);
                const { collectionId, appId } = params, input = __rest(params, ["collectionId", "appId"]);
                const path = `${basePath(collectionId, appId, true)}/upsert`;
                return post(path, input);
            }
            admin.upsert = upsert;
            /**
             * Upsert up to 500 records in a single transaction.
             * Each row is individually error-isolated — a failure on one row does not
             * abort the others.
             * POST /records/bulk-upsert (admin only)
             */
            async function bulkUpsert(params) {
                checkArgs("app.records.admin.bulkUpsert({ collectionId, appId, records })", arguments, false);
                const { collectionId, appId, records } = params;
                const path = `${basePath(collectionId, appId, true)}/bulk-upsert`;
                return post(path, { records });
            }
            admin.bulkUpsert = bulkUpsert;
            /**
             * Soft-delete records in bulk.
             * Supports two modes:
             * - **refs mode**: explicit list of refs (max 1000)
             * - **scope mode**: delete by scope anchor (productId / variantId / etc.)
             *
             * POST /records/bulk-delete (admin only)
             *
             * @example
             * ```ts
             * // Refs mode
             * await app.records.admin.bulkDelete({
             *   collectionId,
             *   appId,
             *   refs: ['product:prod_abc', 'product:prod_xyz'],
             *   recordType: 'nutrition',
             * });
             *
             * // Scope mode
             * await app.records.admin.bulkDelete({
             *   collectionId,
             *   appId,
             *   scope: { productId: 'prod_abc' },
             * });
             * ```
             */
            async function bulkDelete(params) {
                checkArgs("app.records.admin.bulkDelete({ collectionId, appId, … })", arguments, false);
                const { collectionId, appId } = params, input = __rest(params, ["collectionId", "appId"]);
                const path = `${basePath(collectionId, appId, true)}/bulk-delete`;
                return post(path, input);
            }
            admin.bulkDelete = bulkDelete;
            /**
             * Preview which products in the collection match a given facetRule.
             * Admin only. Use for live "matches N products" feedback while authoring a rule.
             * POST /records/preview-rule
             */
            async function previewRule(params) {
                checkArgs("app.records.admin.previewRule({ collectionId, appId, … })", arguments, false);
                const { collectionId, appId } = params, input = __rest(params, ["collectionId", "appId"]);
                const path = `${basePath(collectionId, appId, true)}/preview-rule`;
                return post(path, input);
            }
            admin.previewRule = previewRule;
        })(admin = records_1.admin || (records_1.admin = {}));
        function adminIf(isAdmin) {
            return pickAdmin('app.records', isAdmin, admin, records);
        }
        records_1.adminIf = adminIf;
    })(records = app.records || (app.records = {}));
})(app || (app = {})); // end namespace app
// ==================== HELPERS ====================
const ZONE_FILTERS = new Set(['dataFilter', 'ownerFilter', 'adminFilter']);
/**
 * The query string of a cases / threads / records list, in the order the options were given. Paging and
 * the standard words (`q`, `orderBy`, a date range) go through `listQuery`. Two filters keep their own
 * spelling: `parentIds` is sent comma-joined, and `dataFilter` (with a case's `ownerFilter` and
 * `adminFilter`) as `dataFilter[key]=value` (repeated for an array of values).
 */
function appListQuery(params) {
    if (!params)
        return '';
    const parts = [];
    for (const [key, value] of Object.entries(params)) {
        if (value === undefined || value === null)
            continue;
        if (ZONE_FILTERS.has(key) && typeof value === 'object' && !Array.isArray(value)) {
            for (const [sub, subValue] of Object.entries(value)) {
                for (const v of Array.isArray(subValue) ? subValue : [subValue]) {
                    if (v === undefined || v === null)
                        continue;
                    parts.push(`${encodeURIComponent(`${key}[${sub}]`)}=${encodeURIComponent(String(v))}`);
                }
            }
            continue;
        }
        const one = listQuery({ [key]: key === 'parentIds' && Array.isArray(value) ? value.join(',') : value });
        if (one)
            parts.push(one.slice(1));
    }
    return parts.length ? `?${parts.join('&')}` : '';
}
