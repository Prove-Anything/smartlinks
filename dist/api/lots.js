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
// src/api/lots.ts
import { checkArgs } from "../args.js";
import { request, post, put, del } from "../http.js";
import { listQuery } from "../list.js";
/**
 * Lots — collection-scoped production groupings that span one or more products.
 * Writes and admin reads hit `/admin/collection/:cid/lots`; the `public*` reads hit
 * `/public/collection/:cid/lots` for cross-app consumers. Admin vs public is the path
 * prefix (auth is the ambient bearer token); there is no `admin` flag in this SDK.
 */
export var lots;
(function (lots) {
    function adminBase(collectionId) {
        return `/admin/collection/${encodeURIComponent(collectionId)}/lots`;
    }
    function publicBase(collectionId) {
        return `/public/collection/${encodeURIComponent(collectionId)}/lots`;
    }
    function lotsQuery(params = {}) {
        return listQuery({
            status: params.status,
            q: params.q,
            productId: params.productId,
            includeDeleted: params.includeDeleted ? 'true' : undefined,
            limit: params.limit,
            cursor: params.cursor,
        });
    }
    function pageQuery(opts = {}) {
        return listQuery({ limit: opts.limit || undefined, cursor: opts.cursor });
    }
    // ── Admin (writes + admin reads) ──
    /** Create a lot (resolves its selector into members). */
    async function create(params) {
        checkArgs("lots.create({ collectionId, … })", arguments, false);
        const { collectionId } = params, lot = __rest(params, ["collectionId"]);
        return post(adminBase(collectionId), lot);
    }
    lots.create = create;
    /**
     * List lots (summary rows; `payload`/`productIds` omitted), a page at a time. Filter by `status`, search
     * text (`q`), or containing `productId`; page with `limit` (default 50) and `cursor`.
     *
     * @example
     * ```typescript
     * let page = await lots.list({ collectionId: 'coll_123', status: 'open', q: 'spring', limit: 50 })
     * while (page.nextCursor) {
     *   page = await lots.list({ collectionId: 'coll_123', status: 'open', q: 'spring', limit: 50, cursor: page.nextCursor })
     * }
     * ```
     */
    async function list(named) {
        checkArgs("lots.list({ collectionId, … })", arguments, false);
        const { collectionId } = named, params = __rest(named, ["collectionId"]);
        return request(`${adminBase(collectionId)}${lotsQuery(params)}`);
    }
    lots.list = list;
    /** Get the full lot record. Pass `{ includeDeleted: true }` to fetch a soft-deleted one. */
    async function get(lotId, params) {
        checkArgs("lots.get(lotId, { collectionId, … })", arguments, true);
        const { collectionId } = params, opts = __rest(params, ["collectionId"]);
        const qs = opts.includeDeleted ? '?includeDeleted=true' : '';
        return request(`${adminBase(collectionId)}/${encodeURIComponent(lotId)}${qs}`);
    }
    lots.get = get;
    /** Look up a lot by its number (case-insensitive) — used by scan/resolver flows. */
    async function getByNumber(lotNumber, params) {
        checkArgs("lots.getByNumber(lotNumber, { collectionId, … })", arguments, true);
        const { collectionId } = params, opts = __rest(params, ["collectionId"]);
        const qs = opts.includeDeleted ? '?includeDeleted=true' : '';
        return request(`${adminBase(collectionId)}/by-number/${encodeURIComponent(lotNumber)}${qs}`);
    }
    lots.getByNumber = getByNumber;
    /** Update a lot. Re-resolves members if the selector changed (response then carries `diff`). */
    async function update(lotId, params) {
        checkArgs("lots.update(lotId, { collectionId, … })", arguments, true);
        const { collectionId } = params, lot = __rest(params, ["collectionId"]);
        return put(`${adminBase(collectionId)}/${encodeURIComponent(lotId)}`, lot);
    }
    lots.update = update;
    /**
     * Soft-delete a lot — recoverable, and frees its `lotNumber` for reuse. Distinct from
     * {@link archive}. Hidden from reads unless `{ includeDeleted: true }`; undo with {@link restore}.
     */
    async function remove(lotId, params) {
        checkArgs("lots.remove(lotId, { collectionId })", arguments, true);
        const { collectionId } = params;
        return del(`${adminBase(collectionId)}/${encodeURIComponent(lotId)}`);
    }
    lots.remove = remove;
    /** Archive a lot — a live lifecycle state (stays visible, keeps its number). Not a delete. */
    async function archive(lotId, params) {
        checkArgs("lots.archive(lotId, { collectionId })", arguments, true);
        const { collectionId } = params;
        return post(`${adminBase(collectionId)}/${encodeURIComponent(lotId)}/archive`, {});
    }
    lots.archive = archive;
    /** Restore a soft-deleted lot. Rejects (409) if a live lot now uses the same number. */
    async function restore(lotId, params) {
        checkArgs("lots.restore(lotId, { collectionId })", arguments, true);
        const { collectionId } = params;
        return post(`${adminBase(collectionId)}/${encodeURIComponent(lotId)}/restore`, {});
    }
    lots.restore = restore;
    /** Re-resolve members from the current selector; returns the lot + a member diff. */
    async function resolve(params) {
        checkArgs("lots.resolve({ collectionId, lotId })", arguments, false);
        const { collectionId, lotId } = params;
        return post(`${adminBase(collectionId)}/${encodeURIComponent(lotId)}/resolve`, {});
    }
    lots.resolve = resolve;
    /**
     * A lot's member products (summaries), a page at a time. `count` is how many members there are in all.
     *
     * @example
     * ```typescript
     * let page = await lots.listProducts({ collectionId: 'coll_123', lotId, limit: 50 })
     * while (page.nextCursor) page = await lots.listProducts({ collectionId: 'coll_123', lotId, limit: 50, cursor: page.nextCursor })
     * ```
     */
    async function listProducts(params) {
        checkArgs("lots.listProducts({ collectionId, lotId, … })", arguments, false);
        const { collectionId, lotId } = params, opts = __rest(params, ["collectionId", "lotId"]);
        return request(`${adminBase(collectionId)}/${encodeURIComponent(lotId)}/products${pageQuery(opts)}`);
    }
    lots.listProducts = listProducts;
    // ── Public (cross-app reads) ──
    /**
     * List lots from a public context (summary rows), a page at a time. Filter by `status`, search text
     * (`q`), or containing `productId`; page with `limit` (default 50) and `cursor`.
     *
     * @example
     * ```typescript
     * const { items, nextCursor } = await lots.publicList({ collectionId: 'coll_123', productId: 'prod_789', limit: 50 })
     * ```
     */
    async function publicList(named) {
        checkArgs("lots.publicList({ collectionId, … })", arguments, false);
        const { collectionId } = named, params = __rest(named, ["collectionId"]);
        return request(`${publicBase(collectionId)}${lotsQuery(params)}`);
    }
    lots.publicList = publicList;
    async function publicGet(lotId, params) {
        checkArgs("lots.publicGet(lotId, { collectionId })", arguments, true);
        const { collectionId } = params;
        return request(`${publicBase(collectionId)}/${encodeURIComponent(lotId)}`);
    }
    lots.publicGet = publicGet;
    async function publicGetByNumber(lotNumber, params) {
        checkArgs("lots.publicGetByNumber(lotNumber, { collectionId })", arguments, true);
        const { collectionId } = params;
        return request(`${publicBase(collectionId)}/by-number/${encodeURIComponent(lotNumber)}`);
    }
    lots.publicGetByNumber = publicGetByNumber;
    /**
     * A lot's member products (summaries) from a public context, a page at a time.
     *
     * @example
     * ```typescript
     * const { items, nextCursor, count } = await lots.publicListProducts({ collectionId: 'coll_123', lotId, limit: 50 })
     * ```
     */
    async function publicListProducts(params) {
        checkArgs("lots.publicListProducts({ collectionId, lotId, … })", arguments, false);
        const { collectionId, lotId } = params, opts = __rest(params, ["collectionId", "lotId"]);
        return request(`${publicBase(collectionId)}/${encodeURIComponent(lotId)}/products${pageQuery(opts)}`);
    }
    lots.publicListProducts = publicListProducts;
})(lots || (lots = {}));
