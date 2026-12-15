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
import { checkArgs, checkNotSearch } from "../args.js";
import { del, post, put, request } from "../http.js";
import { listQuery } from "../list.js";
import { pickAdmin } from "../adminIf.js";
/** The search's own words: none of them is part of the standard query, so one in `products.query` is a call that means the search. */
const SEARCH_WORDS = ['q', 'query', 'includeDeleted', 'createdAt', 'updatedAt', 'page', 'sort'];
export var products;
(function (products) {
    async function get(productId, params) {
        checkArgs("products.get(productId, { collectionId })", arguments, true);
        const { collectionId } = params;
        return _get(false, collectionId, productId);
    }
    products.get = get;
    async function _get(admin, collectionId, productId) {
        const base = admin ? '/admin' : '/public';
        const path = `${base}/collection/${encodeURIComponent(collectionId)}/products/${encodeURIComponent(productId)}`;
        return request(path);
    }
    /**
     * The products in a collection, a page at a time. For searching, filtering and sorting use
     * `products.search`.
     *
     * @param collectionId - Identifier of the parent collection
     * @param admin - When `true`, targets the `/admin` endpoint; otherwise the `/public` one
     * @param options - `limit` (default 50) and `cursor`; `expand: ['facets']` gives each product's facets
     *   as full values instead of their keys
     *
     * @example
     * ```typescript
     * let page = await products.list({ collectionId, limit: 50 })
     * while (page.nextCursor) {
     *   page = await products.list({ collectionId, limit: 50, cursor: page.nextCursor })
     * }
     *
     * // Admin, with full facet values
     * const { items } = await products.admin.list({ collectionId, expand: ['facets'] })
     * ```
     */
    async function list(params) {
        checkArgs("products.list({ collectionId, … })", arguments, false);
        const { collectionId } = params, options = __rest(params, ["collectionId"]);
        return _list(false, collectionId, options);
    }
    products.list = list;
    async function _list(admin, collectionId, options = {}) {
        const base = admin ? '/admin' : '/public';
        const qs = listQuery({ limit: options.limit, cursor: options.cursor, expand: options.expand });
        const path = `${base}/collection/${encodeURIComponent(collectionId)}/products${qs}`;
        return request(path);
    }
    async function create(params) {
        checkArgs("products.create({ collectionId, … })", arguments, false);
        const { collectionId } = params, data = __rest(params, ["collectionId"]);
        const path = `/admin/collection/${encodeURIComponent(collectionId)}/products`;
        return post(path, data);
    }
    products.create = create;
    async function update(productId, params) {
        checkArgs("products.update(productId, { collectionId, … })", arguments, true);
        const { collectionId } = params, data = __rest(params, ["collectionId"]);
        const path = `/admin/collection/${encodeURIComponent(collectionId)}/products/${encodeURIComponent(productId)}`;
        return put(path, data);
    }
    products.update = update;
    async function remove(productId, params) {
        checkArgs("products.remove(productId, { collectionId })", arguments, true);
        const { collectionId } = params;
        const path = `/admin/collection/${encodeURIComponent(collectionId)}/products/${encodeURIComponent(productId)}`;
        return del(path);
    }
    products.remove = remove;
    /**
     * Search products in a collection: free text, the product filters, sorting and paging. Public by
     * default; `products.admin.search` is the same call as the business.
     * POST /public/collection/:collectionId/products/search
     *
     * @param collectionId - Identifier of the parent collection
     * @param body - `q` (search text), `orderBy`, `createdAt` / `updatedAt` (date ranges), `expand: ['facets']`
     *   and the other filters in `query`, plus `limit` (default 50) and `cursor` for paging
     * @param admin - When `true`, targets the `/admin` endpoint (requires an
     *   authenticated admin context). Defaults to `false`, which targets the
     *   `/public` endpoint — consistent with `get`, `list`, and `listAssets`.
     * @returns Promise resolving to `{ items, nextCursor, count?, meta? }`: the matching products, the cursor
     *   for the next page (null on the last), how many match in all where the server counted, and `meta`
     *   (how the query was run)
     *
     * @example
     * ```typescript
     * // Public search (default)
     * const { items, nextCursor, count } = await products.search({ collectionId, q: 'cabernet', limit: 20 })
     *
     * // The next page: the same search with the cursor
     * if (nextCursor) {
     *   await products.search({ collectionId, q: 'cabernet', limit: 20, cursor: nextCursor })
     * }
     *
     * // Newest first, created this month, active only, with full facet values
     * await products.search({
     *   collectionId,
     *   orderBy: [{ createdAt: 'desc' }],
     *   createdAt: { gte: '2026-11-01T00:00:00Z', lte: '2026-11-30T23:59:59Z' },
     *   query: { status: ['active'] },
     *   expand: ['facets'],
     * })
     *
     * // As the business
     * await products.admin.search({ collectionId, q: 'cabernet' })
     * ```
     */
    async function search(params) {
        checkArgs("products.search({ collectionId, … })", arguments, false);
        const { collectionId } = params, body = __rest(params, ["collectionId"]);
        return _search(false, collectionId, body);
    }
    products.search = search;
    async function _search(admin, collectionId, body) {
        const base = admin ? '/admin' : '/public';
        const path = `${base}/collection/${encodeURIComponent(collectionId)}/products/search`;
        return post(path, body);
    }
    /**
     * The standard query on products (admin only): `where`, `orderBy`, `select`, `count`, `groupBy`,
     * `aggregates` and `expand`, the same as on every resource that has `query` (docs/standard-query.md).
     * For free text and the product filters visitors use, see `products.search`.
     * POST /admin/collection/:collectionId/products/query
     *
     * Until 3.0.0-alpha.13 this name was the search. A call that still passes the search's own words
     * (`q`, `query`, `includeDeleted`, `createdAt`, `updatedAt`) throws before anything is sent.
     *
     * Fields: id, name, description, sku, gtin, schemaType, status, sortOrder, createdAt, updatedAt,
     * facets. Facets are filtered by key: the facet by its key or name, the value by its key or name.
     *
     * ```typescript
     * await products.query({
     *   collectionId,
     *   where: { facets: { brand: 'Breville', category: { in: ['Toasters', 'Kettles'] } }, status: 'active' },
     *   select: ['id', 'name', 'sku'], count: true,
     * })
     * ```
     */
    async function query(params) {
        checkArgs("products.query({ collectionId, … })", arguments, false);
        checkNotSearch('products.query', 'products.search', params, SEARCH_WORDS);
        const { collectionId } = params, body = __rest(params, ["collectionId"]);
        const path = `/admin/collection/${encodeURIComponent(collectionId)}/products/query`;
        return post(path, body);
    }
    products.query = query;
    /**
     * What a products standard query can use: its fields and what each can filter, sort, group or total.
     * GET /admin/collection/:collectionId/products/query
     */
    async function queryFields(params) {
        checkArgs("products.queryFields({ collectionId })", arguments, false);
        const { collectionId } = params;
        const path = `/admin/collection/${encodeURIComponent(collectionId)}/products/query`;
        return request(path);
    }
    products.queryFields = queryFields;
    async function clone(productId, params) {
        checkArgs("products.clone(productId, { collectionId, data })", arguments, true);
        const { collectionId, data: body = {} } = params;
        const path = `/admin/collection/${encodeURIComponent(collectionId)}/products/${encodeURIComponent(productId)}/clone`;
        return post(path, body);
    }
    products.clone = clone;
    /**
     * A product's assets (images, documents), a page at a time.
     *
     * @param admin - When `true`, targets the `/admin` endpoint; otherwise the `/public` one
     * @param options - `limit` (default 50) and `cursor`
     *
     * @example
     * ```typescript
     * let page = await products.listAssets({ collectionId, productId, limit: 50 })
     * while (page.nextCursor) {
     *   page = await products.listAssets({ collectionId, productId, limit: 50, cursor: page.nextCursor })
     * }
     * ```
     */
    async function listAssets(params) {
        checkArgs("products.listAssets({ collectionId, productId, … })", arguments, false);
        const { collectionId, productId } = params, options = __rest(params, ["collectionId", "productId"]);
        return _listAssets(false, collectionId, productId, options);
    }
    products.listAssets = listAssets;
    async function _listAssets(admin, collectionId, productId, options = {}) {
        const base = admin ? '/admin' : '/public';
        const path = `${base}/collection/${encodeURIComponent(collectionId)}/products/${encodeURIComponent(productId)}/asset${listQuery({ limit: options.limit, cursor: options.cursor })}`;
        return request(path);
    }
    async function createClaimWindow(params) {
        checkArgs("products.createClaimWindow({ collectionId, productId, data })", arguments, false);
        const { collectionId, productId, data: body } = params;
        const path = `/admin/collection/${encodeURIComponent(collectionId)}/products/${encodeURIComponent(productId)}/claimWindow`;
        return post(path, body);
    }
    products.createClaimWindow = createClaimWindow;
    async function updateClaimWindow(claimId, params) {
        checkArgs("products.updateClaimWindow(claimId, { collectionId, productId, data })", arguments, true);
        const { collectionId, productId, data: body } = params;
        const path = `/admin/collection/${encodeURIComponent(collectionId)}/products/${encodeURIComponent(productId)}/claimWindow/${encodeURIComponent(claimId)}`;
        return put(path, body);
    }
    products.updateClaimWindow = updateClaimWindow;
    async function refresh(productId, params) {
        checkArgs("products.refresh(productId, { collectionId })", arguments, true);
        const { collectionId } = params;
        const path = `/admin/collection/${encodeURIComponent(collectionId)}/products/${encodeURIComponent(productId)}/refresh`;
        return request(path);
    }
    products.refresh = refresh;
    async function listSerials(params) {
        checkArgs("products.listSerials({ collectionId, productId, startIndex, count })", arguments, false);
        const { collectionId, productId, startIndex = 0, count = 10 } = params;
        const queryParams = new URLSearchParams({
            startIndex: startIndex.toString(),
            count: count.toString(),
        });
        const path = `/admin/collection/${encodeURIComponent(collectionId)}/products/${encodeURIComponent(productId)}/getSN?${queryParams}`;
        return request(path);
    }
    products.listSerials = listSerials;
    async function getBySerial(codeId, params) {
        checkArgs("products.getBySerial(codeId, { collectionId, productId })", arguments, true);
        const { collectionId, productId } = params;
        const path = `/admin/collection/${encodeURIComponent(collectionId)}/products/${encodeURIComponent(productId)}/lookupSN/${encodeURIComponent(codeId)}`;
        return request(path);
    }
    products.getBySerial = getBySerial;
    async function publicLookupClaim(claimId, params) {
        checkArgs("products.publicLookupClaim(claimId, { collectionId, productId })", arguments, true);
        const { collectionId, productId } = params;
        const path = `/public/collection/${encodeURIComponent(collectionId)}/products/${encodeURIComponent(productId)}/lookupClaim/${encodeURIComponent(claimId)}`;
        return request(path);
    }
    products.publicLookupClaim = publicLookupClaim;
    async function publicCreateClaim(params) {
        checkArgs("products.publicCreateClaim({ collectionId, productId, … })", arguments, false);
        const { collectionId, productId } = params, body = __rest(params, ["collectionId", "productId"]);
        const path = `/public/collection/${encodeURIComponent(collectionId)}/products/${encodeURIComponent(productId)}/createClaim`;
        return post(path, body);
    }
    products.publicCreateClaim = publicCreateClaim;
    /**
     * The same calls through the admin route: the business's own view and actions (Studio, an app's
     * admin screens, server functions). Needs an admin sign-in. The plain functions above are the public ones.
     */
    let admin;
    (function (admin) {
        /** {@link products.get} through the admin route. */
        async function get(productId, params) {
            checkArgs("products.admin.get(productId, { collectionId })", arguments, true);
            const { collectionId } = params;
            return _get(true, collectionId, productId);
        }
        admin.get = get;
        /** {@link products.list} through the admin route. */
        async function list(params) {
            checkArgs("products.admin.list({ collectionId, … })", arguments, false);
            const { collectionId } = params, options = __rest(params, ["collectionId"]);
            return _list(true, collectionId, options);
        }
        admin.list = list;
        /** {@link products.search} through the admin route. */
        async function search(params) {
            checkArgs("products.admin.search({ collectionId, … })", arguments, false);
            const { collectionId } = params, body = __rest(params, ["collectionId"]);
            return _search(true, collectionId, body);
        }
        admin.search = search;
        /** {@link products.listAssets} through the admin route. */
        async function listAssets(params) {
            checkArgs("products.admin.listAssets({ collectionId, productId, … })", arguments, false);
            const { collectionId, productId } = params, options = __rest(params, ["collectionId", "productId"]);
            return _listAssets(true, collectionId, productId, options);
        }
        admin.listAssets = listAssets;
    })(admin = products.admin || (products.admin = {}));
    function adminIf(isAdmin) {
        return pickAdmin('products', isAdmin, admin, products);
    }
    products.adminIf = adminIf;
})(products || (products = {}));
