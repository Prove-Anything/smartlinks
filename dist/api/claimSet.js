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
import { checkArgs } from "../args.js";
import { request, post, put, patch, del } from "../http.js";
import { listQuery } from "../list.js";
/**
 * Returns the base path for claim set endpoints.
 * When collectionId is provided, routes to the collection-scoped admin API.
 * When omitted, routes to the user-scoped admin API (global claim sets).
 */
function base(collectionId) {
    return collectionId
        ? `/admin/collection/${encodeURIComponent(collectionId)}/claimSet`
        : `/admin/claimSet`;
}
/** The range API's base for a scope: a collection's own sets, or a partner's sets. */
function rangesBase(scope, claimSetId) {
    const root = 'partnerId' in scope
        ? `/admin/partner/${encodeURIComponent(scope.partnerId)}/claimSet`
        : base(scope.collectionId);
    return `${root}/${encodeURIComponent(claimSetId)}/ranges`;
}
/**
 * Sets of tag codes (QR and NFC): the sets, the tags in them, and the ranges of tags handed to products or to
 * other collections.
 */
export var claimSets;
(function (claimSets) {
    // ─── Ranges: mint, print, receive, assign ──────────────────────────────────────────────────────
    // A range is a named, contiguous block of tags in one claim set. Scope: { collectionId } for a
    // collection's own sets, { partnerId } for a partner's sets (see partner.*). Owners and admins mint,
    // export, import and program; assigners assign. Responses are never cached (they carry keys).
    /**
     * Ranges of a claim set's tags: reserve a range, follow it through its stages, and say which product or
     * collection its tags belong to.
     */
    let ranges;
    (function (ranges) {
        /** Take the scope and the set out of a call's object; what is left is the call's own. */
        function inSet(params) {
            const _a = params, { collectionId, partnerId, claimSetId } = _a, rest = __rest(_a, ["collectionId", "partnerId", "claimSetId"]);
            const scope = (partnerId ? { partnerId } : { collectionId });
            return { at: rangesBase(scope, claimSetId), rest };
        }
        const one = (at, rangeId) => `${at}/${encodeURIComponent(rangeId)}`;
        /**
         * The calls that need an admin sign-in: the business's own view and actions (Studio, an app's admin
         * screens, server functions). They fail for anyone else.
         */
        let admin;
        (function (admin) {
            /**
             * The ranges in a set, lowest index first, a page at a time (50 unless you give a `limit`). Returns
             * `{ items, nextCursor }`: the ranges are in `items`; pass `nextCursor` back as `cursor` for the next
             * page (`null` means that was the last one).
             *
             * @example
             * ```typescript
             * let page = await claimSets.ranges.admin.list({ collectionId: 'coll_123', claimSetId: '12', limit: 50 })
             * while (page.nextCursor) {
             *   page = await claimSets.ranges.admin.list({ collectionId: 'coll_123', claimSetId: '12', limit: 50, cursor: page.nextCursor })
             * }
             * ```
             */
            async function list(params) {
                checkArgs("claimSets.ranges.admin.list({ collectionId | partnerId, claimSetId, … })", arguments, false);
                const { at, rest } = inSet(params);
                return request(`${at}${listQuery({ limit: rest.limit, cursor: rest.cursor })}`);
            }
            admin.list = list;
            /** Reserve the set's next indexes and mint a code (and, for NTAG 424, a key) for each. */
            async function create(params) {
                checkArgs("claimSets.ranges.admin.create({ collectionId | partnerId, claimSetId, … })", arguments, false);
                const { at, rest } = inSet(params);
                return post(at, rest);
            }
            admin.create = create;
            /** One range, with its counts refreshed. */
            async function get(rangeId, params) {
                checkArgs("claimSets.ranges.admin.get(rangeId, { collectionId | partnerId, claimSetId })", arguments, true);
                return request(one(inSet(params).at, rangeId));
            }
            admin.get = get;
            /** Name, notes, order details, or a stage move (sent to the printer, received). */
            async function update(rangeId, params) {
                checkArgs("claimSets.ranges.admin.update(rangeId, { collectionId | partnerId, claimSetId, … })", arguments, true);
                const { at, rest } = inSet(params);
                return patch(one(at, rangeId), rest);
            }
            admin.update = update;
            /** Finish minting a range that was interrupted. */
            async function resume(rangeId, params) {
                checkArgs("claimSets.ranges.admin.resume(rangeId, { collectionId | partnerId, claimSetId })", arguments, true);
                return post(`${one(inSet(params).at, rangeId)}/resume`, {});
            }
            admin.resume = resume;
            /** Close an open range: it becomes a range with the quantity it reached (removed if nothing was minted). */
            async function close(rangeId, params) {
                checkArgs("claimSets.ranges.admin.close(rangeId, { collectionId | partnerId, claimSetId })", arguments, true);
                return post(`${one(inSet(params).at, rangeId)}/close`, {});
            }
            admin.close = close;
            /**
             * Put an existing tag of the set into a group (by code or chip UID), assigning it if a collection is given.
             * `toCollectionId` is the collection the tag is assigned to; `collectionId` (or `partnerId`) says whose set it is.
             */
            async function addMember(params) {
                checkArgs("claimSets.ranges.admin.addMember({ collectionId | partnerId, claimSetId, groupId, toCollectionId?, … })", arguments, false);
                const { at, rest } = inSet(params);
                const { groupId, toCollectionId } = rest, body = __rest(rest, ["groupId", "toCollectionId"]);
                return post(`${one(at, groupId)}/members`, toCollectionId === undefined ? body : Object.assign(Object.assign({}, body), { collectionId: toCollectionId }));
            }
            admin.addMember = addMember;
            /** Take a tag out of a group. Its assignment is left as it is. */
            async function removeMember(code, params) {
                checkArgs("claimSets.ranges.admin.removeMember(code, { collectionId | partnerId, claimSetId, groupId })", arguments, true);
                const { at, rest } = inSet(params);
                return del(`${one(at, rest.groupId)}/members/${encodeURIComponent(code)}`);
            }
            admin.removeMember = removeMember;
            /**
             * The range's tags in index order, a page at a time (200 unless you give a `limit`, at most 1000).
             * Returns `{ items, nextCursor }`: pass `nextCursor` back as `cursor` for the next page; `null` means
             * that was the last one. `keys: true` includes each tag's key (owners and admins only).
             *
             * @example
             * ```typescript
             * let page = await claimSets.ranges.admin.tags({ collectionId, claimSetId: '12', rangeId, limit: 500 })
             * while (page.nextCursor) {
             *   page = await claimSets.ranges.admin.tags({ collectionId, claimSetId: '12', rangeId, limit: 500, cursor: page.nextCursor })
             * }
             * ```
             */
            async function tags(params) {
                checkArgs("claimSets.ranges.admin.tags({ collectionId | partnerId, claimSetId, rangeId, … })", arguments, false);
                const { at, rest } = inSet(params);
                const qs = listQuery({ limit: rest.limit, cursor: rest.cursor, keys: rest.keys ? '1' : undefined });
                return request(`${one(at, rest.rangeId)}/tags${qs}`);
            }
            admin.tags = tags;
            /** The next tag to program on a phone (lowest index without a chip), with its URL and key. */
            async function next(rangeId, params) {
                checkArgs("claimSets.ranges.admin.next(rangeId, { collectionId | partnerId, claimSetId })", arguments, true);
                return request(`${one(inSet(params).at, rangeId)}/next`);
            }
            admin.next = next;
            /** Record the chip a phone just programmed with this code. */
            async function recordTag(code, params) {
                checkArgs("claimSets.ranges.admin.recordTag(code, { collectionId | partnerId, claimSetId, rangeId, uid, … })", arguments, true);
                const { at, rest } = inSet(params);
                const { rangeId } = rest, body = __rest(rest, ["rangeId"]);
                return put(`${one(at, rangeId)}/tags/${encodeURIComponent(code)}`, body);
            }
            admin.recordTag = recordTag;
            /**
             * The printer file (CSV text in `csv`). Carries the tags' keys: don't keep it around. A computed set's
             * run downloads in parts: `from` / `to` are indexes inside the range, up to 200,000 tags a file.
             */
            async function exportFile(rangeId, params) {
                checkArgs("claimSets.ranges.admin.exportFile(rangeId, { collectionId | partnerId, claimSetId, from?, to? })", arguments, true);
                const { at, rest } = inSet(params);
                const q = new URLSearchParams({ as: 'json' });
                if (rest.from !== undefined)
                    q.set('from', String(rest.from));
                if (rest.to !== undefined)
                    q.set('to', String(rest.to));
                return request(`${one(at, rangeId)}/export?${q.toString()}`);
            }
            admin.exportFile = exportFile;
            /** The manufacturer's instruction sheet: PDF (base64) or Markdown. */
            async function instructions(rangeId, params) {
                checkArgs("claimSets.ranges.admin.instructions(rangeId, { collectionId | partnerId, claimSetId, format? })", arguments, true);
                const { at, rest } = inSet(params);
                return request(`${one(at, rangeId)}/instructions?format=${rest.format || 'pdf'}&as=json`);
            }
            admin.instructions = instructions;
            /** The manufacturer's file back: check it (commit false), then write the chip UIDs (commit true). */
            async function importUids(rangeId, params) {
                checkArgs("claimSets.ranges.admin.importUids(rangeId, { collectionId | partnerId, claimSetId, … })", arguments, true);
                const { at, rest } = inSet(params);
                return post(`${one(at, rangeId)}/import`, rest);
            }
            admin.importUids = importUids;
            /**
             * Point the range (or from–to within it) at a collection / product / batch, or clear it. `toCollectionId` is
             * the collection the tags go to; `collectionId` (or `partnerId`) says whose set it is.
             */
            async function assign(rangeId, params) {
                checkArgs("claimSets.ranges.admin.assign(rangeId, { collectionId | partnerId, claimSetId, toCollectionId?, … })", arguments, true);
                const { at, rest } = inSet(params);
                const { toCollectionId } = rest, body = __rest(rest, ["toCollectionId"]);
                return post(`${one(at, rangeId)}/assign`, toCollectionId === undefined ? body : Object.assign(Object.assign({}, body), { collectionId: toCollectionId }));
            }
            admin.assign = assign;
        })(admin = ranges.admin || (ranges.admin = {}));
    })(ranges = claimSets.ranges || (claimSets.ranges = {}));
    /**
     * The calls that need an admin sign-in: the business's own view and actions (Studio, an app's admin
     * screens, server functions). They fail for anyone else.
     */
    let admin;
    (function (admin) {
        /**
         * Get all claim sets, a page at a time. Returns `{ items, nextCursor }`: the claim sets are in `items`;
         * pass `nextCursor` back as `cursor` for the next page (`null` means that was the last one).
         * When collectionId is provided, returns claim sets for that collection.
         * When omitted, returns all claim sets owned by the authenticated user.
         * @param collectionId – Optional collection identifier
         * @param options – `limit` (default 50) and `cursor`
         *
         * @example
         * ```typescript
         * let page = await claimSets.admin.list({ collectionId: 'coll_123', limit: 50 })
         * while (page.nextCursor) page = await claimSets.admin.list({ collectionId: 'coll_123', limit: 50, cursor: page.nextCursor })
         *
         * // Your own claim sets (no collection)
         * const { items } = await claimSets.admin.list({ limit: 50 })
         * ```
         */
        async function list(params = {}) {
            checkArgs("claimSets.admin.list({ collectionId, … })", arguments, false);
            const { collectionId } = params, options = __rest(params, ["collectionId"]);
            return request(`${base(collectionId)}${listQuery({ limit: options.limit, cursor: options.cursor })}`);
        }
        admin.list = list;
        /**
         * Get a specific claim set by ID. A removed set is still returned, with `deleted: true`.
         * @param claimSetId – The claim set identifier
         * @param collectionId – Optional collection identifier; omit for user-scoped access
         */
        async function get(claimSetId, params = {}) {
            checkArgs("claimSets.admin.get(claimSetId, { collectionId })", arguments, true);
            const { collectionId } = params;
            return request(`${base(collectionId)}/${encodeURIComponent(claimSetId)}`);
        }
        admin.get = get;
        /**
         * Create a new claim set.
         * When collectionId is provided, creates it scoped to that collection.
         * When omitted, creates a global user-owned claim set.
         * @param params – Claim set creation parameters
         * @param collectionId – Optional collection identifier
         */
        async function create(named) {
            checkArgs("claimSets.admin.create({ collectionId, … })", arguments, false);
            const { collectionId } = named, params = __rest(named, ["collectionId"]);
            return post(base(collectionId), params);
        }
        admin.create = create;
        /**
         * Update a claim set. Send `written` back unchanged when you are not adding codes: the server works
         * the new count out from the one you send.
         * @param claimSetId – The claim set identifier
         * @param params – Fields to update
         * @param collectionId – Optional collection identifier; omit for user-scoped access
         */
        async function update(claimSetId, named = {}) {
            checkArgs("claimSets.admin.update(claimSetId, { collectionId, … })", arguments, true);
            const { collectionId } = named, params = __rest(named, ["collectionId"]);
            return put(`${base(collectionId)}/${encodeURIComponent(claimSetId)}`, params);
        }
        admin.update = update;
        /**
         * Delete (soft-delete) a claim set.
         * @param claimSetId – The claim set identifier
         * @param collectionId – Optional collection identifier; omit for user-scoped access
         */
        async function remove(claimSetId, params = {}) {
            checkArgs("claimSets.admin.remove(claimSetId, { collectionId })", arguments, true);
            const { collectionId } = params;
            return del(`${base(collectionId)}/${encodeURIComponent(claimSetId)}`);
        }
        admin.remove = remove;
        /**
         * A claim set's tags: the tags are in `items`, with the claim set's own fields beside them. 50 a page
         * unless you say (at most 1000); follow `nextCursor`, or use `all()`, for the rest.
         * Without a collectionId (your own claim set) each item is the tag's record; with one, each item is
         * `{ code }`, with the tag's `key` too for a secure set.
         * @param claimSetId – The claim set identifier
         * @param collectionId – Optional collection identifier; omit for user-scoped access
         * @param options – `limit` and `cursor`
         */
        async function listTags(params) {
            checkArgs("claimSets.admin.listTags({ claimSetId, collectionId, … })", arguments, false);
            const { claimSetId, collectionId } = params, options = __rest(params, ["claimSetId", "collectionId"]);
            return request(`${base(collectionId)}/${encodeURIComponent(claimSetId)}/tags${listQuery({ limit: options.limit, cursor: options.cursor })}`);
        }
        admin.listTags = listTags;
        /**
         * Get assigned tags for a claim set — tags soft-assigned to a collection or product. Returns
         * `{ items, nextCursor }` with the claim set's own fields (`id`, `name`, …) beside them: the tags are
         * in `items`, a page at a time. Pass `nextCursor` back as `cursor` for the next page (`null` means that
         * was the last one).
         * @param claimSetId – The claim set identifier
         * @param collectionId – Optional collection identifier; omit for user-scoped access
         * @param options – `limit` (default 50) and `cursor`
         *
         * @example
         * ```typescript
         * let page = await claimSets.admin.listAssignedTags({ claimSetId: '12', collectionId: 'coll_123', limit: 50 })
         * console.log(`Assigned tags of ${page.name}:`, page.items)
         * while (page.nextCursor) {
         *   page = await claimSets.admin.listAssignedTags({ claimSetId: '12', collectionId: 'coll_123', limit: 50, cursor: page.nextCursor })
         * }
         * ```
         */
        async function listAssignedTags(params) {
            checkArgs("claimSets.admin.listAssignedTags({ claimSetId, collectionId, … })", arguments, false);
            const { claimSetId, collectionId } = params, options = __rest(params, ["claimSetId", "collectionId"]);
            return request(`${base(collectionId)}/${encodeURIComponent(claimSetId)}/assignedTags${listQuery({ limit: options.limit, cursor: options.cursor })}`);
        }
        admin.listAssignedTags = listAssignedTags;
        /**
         * Create a single tag inside a claim set.
         * @param claimSetId – The claim set identifier
         * @param data – Tag creation parameters
         * @param collectionId – Optional collection identifier; omit for user-scoped access
         */
        async function createTag(params) {
            checkArgs("claimSets.admin.createTag({ claimSetId, collectionId, … })", arguments, false);
            const { claimSetId, collectionId } = params, data = __rest(params, ["claimSetId", "collectionId"]);
            return post(`${base(collectionId)}/${encodeURIComponent(claimSetId)}/createTag`, data);
        }
        admin.createTag = createTag;
        /**
         * Bulk import tags into a claim set.
         * @param claimSetId – The claim set identifier
         * @param data – Import parameters: tags array and optional mode ("upsert" | "replace")
         * @param collectionId – Optional collection identifier; omit for user-scoped access
         */
        async function importTags(claimSetId, params) {
            checkArgs("claimSets.admin.importTags(claimSetId, { collectionId, … })", arguments, true);
            const { collectionId } = params, data = __rest(params, ["collectionId"]);
            return post(`${base(collectionId)}/${encodeURIComponent(claimSetId)}/importTags`, data);
        }
        admin.importTags = importTags;
        // ─── Collection-scoped-only operations ──────────────────────────────────────
        /**
         * How many times each code of a claim set has been tapped (collection-scoped): code id to its count.
         * Codes never tapped are left out.
         * @param collectionId – The collection identifier
         * @param claimSetId – The claim set identifier
         */
        async function getReport(claimSetId, params) {
            checkArgs("claimSets.admin.getReport(claimSetId, { collectionId })", arguments, true);
            const { collectionId } = params;
            return request(`${base(collectionId)}/${encodeURIComponent(claimSetId)}/report`);
        }
        admin.getReport = getReport;
        /**
         * The claim sets a collection uses, and for each how many of its codes are assigned here and to what.
         * @param collectionId – The collection identifier
         */
        async function getTagSummary(params) {
            checkArgs("claimSets.admin.getTagSummary({ collectionId })", arguments, false);
            const { collectionId } = params;
            return request(`${base(collectionId)}/tagSummary`);
        }
        admin.getTagSummary = getTagSummary;
        /**
         * The tag summary (as `getTagSummary`), with the codes assigned to one product added as `tags` on each
         * set that has some. For a secure set those codes include each tag's key.
         * @param collectionId – The collection identifier
         * @param data – The product to look for
         */
        async function getTagSummaryForProduct(params) {
            checkArgs("claimSets.admin.getTagSummaryForProduct({ collectionId, … })", arguments, false);
            const { collectionId } = params, data = __rest(params, ["collectionId"]);
            return post(`${base(collectionId)}/tagQuery`, data);
        }
        admin.getTagSummaryForProduct = getTagSummaryForProduct;
        /**
         * Assign a claim set's codes to a product (or clear them, with `clearClaim`): one code (`codeId`) or a
         * run of them (`start` to `end`). Answers the codes as they are afterwards; for one code, a single
         * item, which is null when there is no such code.
         * @param collectionId – The collection identifier
         * @param data – Claims assignment data
         */
        async function assignClaims(params) {
            checkArgs("claimSets.admin.assignClaims({ collectionId, … })", arguments, false);
            const { collectionId } = params, data = __rest(params, ["collectionId"]);
            return post(`${base(collectionId)}/${encodeURIComponent(data.id)}/assignClaims`, data);
        }
        admin.assignClaims = assignClaims;
        /**
         * Save values on codes (collection-scoped). Answers one item per code asked for, in the same order;
         * null where there is no such code.
         * @param collectionId – The collection identifier
         * @param data – Claim data to update
         *
         * **Merges:** `data` is merged into the stored one, key by key (one level).
         */
        async function updateClaimData(params) {
            checkArgs("claimSets.admin.updateClaimData({ collectionId, … })", arguments, false);
            const { collectionId } = params, data = __rest(params, ["collectionId"]);
            return post(`${base(collectionId)}/updateClaimData`, data);
        }
        admin.updateClaimData = updateClaimData;
    })(admin = claimSets.admin || (claimSets.admin = {}));
})(claimSets || (claimSets = {}));
