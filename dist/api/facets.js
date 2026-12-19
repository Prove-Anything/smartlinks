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
import { checkArgs, searchBody } from "../args.js";
import { pickAdmin } from "../adminIf.js";
import { del, post, put, request } from "../http.js";
import { listQuery } from "../list.js";
function appendSearchParam(searchParams, key, value) {
    if (value === undefined || value === null)
        return;
    searchParams.set(key, String(value));
}
function buildQueryString(params) {
    if (!params)
        return "";
    const searchParams = new URLSearchParams();
    for (const [key, value] of Object.entries(params)) {
        appendSearchParam(searchParams, key, value);
    }
    const query = searchParams.toString();
    return query ? `?${query}` : "";
}
/**
 * Facet management and aggregation endpoints.
 *
 * Facets are collection-scoped resources mounted directly under `/facets`.
 * Use this namespace to manage facet definitions and values, and to fetch
 * aggregation buckets for browse and filter UIs.
 */
export var facets;
(function (facets) {
    /**
     * The collection's facets (public). A small fixed set: all of them come back in one answer, so there is
     * no `limit` or `cursor` and `nextCursor` is always null.
     *
     * @example
     * ```typescript
     * const { items } = await facets.list({ collectionId: 'coll_123', namespace: 'catalog' })
     * ```
     */
    async function list(named) {
        checkArgs("facets.list({ collectionId, … })", arguments, false);
        const { collectionId } = named, params = __rest(named, ["collectionId"]);
        const path = `/public/collection/${encodeURIComponent(collectionId)}/facets${buildQueryString(params)}`;
        return request(path);
    }
    facets.list = list;
    /** One facet definition by its key, as a visitor sees it (public). */
    async function get(facetKey, named) {
        checkArgs("facets.get(facetKey, { collectionId, … })", arguments, true);
        const { collectionId } = named, params = __rest(named, ["collectionId"]);
        const path = `/public/collection/${encodeURIComponent(collectionId)}/facets/${encodeURIComponent(facetKey)}${buildQueryString(params)}`;
        return request(path);
    }
    facets.get = get;
    /**
     * One facet and its values (public), a page at a time. The values are in `items`; pass `nextCursor`
     * back as `cursor` for the next page (null means that was the last one).
     *
     * @param options - `limit` (default 50) and `cursor`
     *
     * @example
     * ```typescript
     * const { facet, items, nextCursor } = await facets.listValues({ collectionId: 'coll_123', facetKey: 'brand', limit: 50 })
     * ```
     */
    async function listValues(params) {
        checkArgs("facets.listValues({ collectionId, facetKey, … })", arguments, false);
        const { collectionId, facetKey } = params, options = __rest(params, ["collectionId", "facetKey"]);
        const path = `/public/collection/${encodeURIComponent(collectionId)}/facets/${encodeURIComponent(facetKey)}/values${listQuery({ limit: options.limit, cursor: options.cursor })}`;
        return request(path);
    }
    facets.listValues = listValues;
    /** One value of a facet, as a visitor sees it (public). */
    async function getValue(valueKey, params) {
        checkArgs("facets.getValue(valueKey, { collectionId, facetKey })", arguments, true);
        const { collectionId, facetKey } = params;
        const path = `/public/collection/${encodeURIComponent(collectionId)}/facets/${encodeURIComponent(facetKey)}/values/${encodeURIComponent(valueKey)}`;
        return request(path);
    }
    facets.getValue = getValue;
    /**
     * Facet counts for a set of products (public): each facet with its values in `items`, and the
     * count for each value in `buckets`. Everything comes back in one answer, so there is no `limit` or
     * `cursor` and `nextCursor` is always null.
     *
     * Which products are counted: `q` (search text), `createdAt` / `updatedAt` (date ranges) and the
     * filters in `query`, the same as `products.search`.
     *
     * @example
     * ```typescript
     * const { items, buckets } = await facets.counts({ collectionId: 'coll_123', facetKeys: ['brand'], q: 'oak' })
     * ```
     */
    async function counts(params) {
        checkArgs("facets.counts({ collectionId, … })", arguments, false);
        const { collectionId } = params, body = __rest(params, ["collectionId"]);
        const path = `/public/collection/${encodeURIComponent(collectionId)}/facets/query`;
        return post(path, searchBody("facets.counts({ collectionId, facetKeys?, q?, filter?, … })", body));
    }
    facets.counts = counts;
    /**
     * The facet namespaces in use (public). A small fixed set: all the names are in `items`, there is no
     * `limit` or `cursor`, and `nextCursor` is always null.
     *
     * @example
     * ```typescript
     * const { items } = await facets.namespaces({ collectionId: 'coll_123' }) // items: string[]
     * ```
     */
    async function namespaces(params) {
        checkArgs("facets.namespaces({ collectionId })", arguments, false);
        const { collectionId } = params;
        const path = `/public/collection/${encodeURIComponent(collectionId)}/facets/namespaces`;
        return request(path);
    }
    facets.namespaces = namespaces;
    /**
     * The calls that need an admin sign-in: the business's own view and actions (Studio, an app's admin
     * screens, server functions). They fail for anyone else.
     */
    let admin;
    (function (admin) {
        /**
         * The collection's facets (admin). A small fixed set: all of them come back in one answer, so there is
         * no `limit` or `cursor` and `nextCursor` is always null.
         *
         * @example
         * ```typescript
         * const { items } = await facets.admin.list({ collectionId: 'coll_123', kind: 'custom' })
         * items.map(f => f.key) // ["brand", "material", …]
         * ```
         */
        async function list(named) {
            checkArgs("facets.admin.list({ collectionId, … })", arguments, false);
            const { collectionId } = named, params = __rest(named, ["collectionId"]);
            const path = `/admin/collection/${encodeURIComponent(collectionId)}/facets${buildQueryString(params)}`;
            return request(path);
        }
        admin.list = list;
        /** Create a facet definition (admin only). */
        async function create(params) {
            checkArgs("facets.admin.create({ collectionId, … })", arguments, false);
            const { collectionId } = params, data = __rest(params, ["collectionId"]);
            const path = `/admin/collection/${encodeURIComponent(collectionId)}/facets`;
            return post(path, data);
        }
        admin.create = create;
        /**
         * One facet definition by its key, as the business sees it (admin only). A visitor's view is
         * `facets.get`.
         */
        async function get(facetKey, named) {
            checkArgs("facets.admin.get(facetKey, { collectionId, … })", arguments, true);
            const { collectionId } = named, params = __rest(named, ["collectionId"]);
            const path = `/admin/collection/${encodeURIComponent(collectionId)}/facets/${encodeURIComponent(facetKey)}${buildQueryString(params)}`;
            return request(path);
        }
        admin.get = get;
        /** Change a facet definition (admin only). */
        async function update(facetKey, params) {
            checkArgs("facets.admin.update(facetKey, { collectionId, … })", arguments, true);
            const { collectionId } = params, data = __rest(params, ["collectionId"]);
            const path = `/admin/collection/${encodeURIComponent(collectionId)}/facets/${encodeURIComponent(facetKey)}`;
            return put(path, data);
        }
        admin.update = update;
        /** Delete a facet definition (admin only). */
        async function remove(facetKey, params) {
            checkArgs("facets.admin.remove(facetKey, { collectionId })", arguments, true);
            const { collectionId } = params;
            const path = `/admin/collection/${encodeURIComponent(collectionId)}/facets/${encodeURIComponent(facetKey)}`;
            return del(path);
        }
        admin.remove = remove;
        /**
         * One facet and its values (admin), a page at a time. The values are in `items`; pass `nextCursor` back
         * as `cursor` for the next page (null means that was the last one).
         *
         * @param params - `includeDeleted`, plus `limit` (default 50) and `cursor`
         *
         * @example
         * ```typescript
         * let page = await facets.admin.listValues({ collectionId: 'coll_123', facetKey: 'brand', limit: 50 })
         * const names = page.items.map(v => v.name)
         * while (page.nextCursor) {
         *   page = await facets.admin.listValues({ collectionId: 'coll_123', facetKey: 'brand', limit: 50, cursor: page.nextCursor })
         *   names.push(...page.items.map(v => v.name))
         * }
         * ```
         */
        async function listValues(named) {
            checkArgs("facets.admin.listValues({ collectionId, facetKey, … })", arguments, false);
            const { collectionId, facetKey } = named, params = __rest(named, ["collectionId", "facetKey"]);
            const path = `/admin/collection/${encodeURIComponent(collectionId)}/facets/${encodeURIComponent(facetKey)}/values${listQuery(params)}`;
            return request(path);
        }
        admin.listValues = listValues;
        /** Add a value to a facet (admin only). */
        async function createValue(params) {
            checkArgs("facets.admin.createValue({ collectionId, facetKey, … })", arguments, false);
            const { collectionId, facetKey } = params, data = __rest(params, ["collectionId", "facetKey"]);
            const path = `/admin/collection/${encodeURIComponent(collectionId)}/facets/${encodeURIComponent(facetKey)}/values`;
            return post(path, data);
        }
        admin.createValue = createValue;
        /** One value of a facet, as the business sees it (admin only). A visitor's view is `facets.getValue`. */
        async function getValue(valueKey, named) {
            checkArgs("facets.admin.getValue(valueKey, { collectionId, facetKey, … })", arguments, true);
            const { collectionId, facetKey } = named, params = __rest(named, ["collectionId", "facetKey"]);
            const path = `/admin/collection/${encodeURIComponent(collectionId)}/facets/${encodeURIComponent(facetKey)}/values/${encodeURIComponent(valueKey)}${buildQueryString(params)}`;
            return request(path);
        }
        admin.getValue = getValue;
        /** Change a value of a facet (admin only). */
        async function updateValue(valueKey, params) {
            checkArgs("facets.admin.updateValue(valueKey, { collectionId, facetKey, … })", arguments, true);
            const { collectionId, facetKey } = params, data = __rest(params, ["collectionId", "facetKey"]);
            const path = `/admin/collection/${encodeURIComponent(collectionId)}/facets/${encodeURIComponent(facetKey)}/values/${encodeURIComponent(valueKey)}`;
            return put(path, data);
        }
        admin.updateValue = updateValue;
        /** Delete a value of a facet (admin only). */
        async function removeValue(valueKey, params) {
            checkArgs("facets.admin.removeValue(valueKey, { collectionId, facetKey })", arguments, true);
            const { collectionId, facetKey } = params;
            const path = `/admin/collection/${encodeURIComponent(collectionId)}/facets/${encodeURIComponent(facetKey)}/values/${encodeURIComponent(valueKey)}`;
            return del(path);
        }
        admin.removeValue = removeValue;
        /**
         * Facet counts for a set of products (admin): each facet with its values in `items`, and the
         * count for each value in `buckets`. Everything comes back in one answer, so there is no `limit` or
         * `cursor` and `nextCursor` is always null.
         *
         * Which products are counted: `q` (search text), `createdAt` / `updatedAt` (date ranges) and the
         * filters in `query`, the same as `products.search`.
         *
         * @example
         * ```typescript
         * const { items, buckets, meta } = await facets.admin.counts({
         *   collectionId: 'coll_123',
         *   facetKeys: ['brand', 'material'],
         *   q: 'oak',
         *   createdAt: { gte: '2026-11-01T00:00:00Z' },
         *   filter: { facetEquals: { brand: 'acme' } },
         * })
         * ```
         */
        async function counts(params) {
            checkArgs("facets.admin.counts({ collectionId, … })", arguments, false);
            const { collectionId } = params, body = __rest(params, ["collectionId"]);
            const path = `/admin/collection/${encodeURIComponent(collectionId)}/facets/query`;
            return post(path, searchBody("facets.admin.counts({ collectionId, facetKeys?, q?, filter?, … })", body));
        }
        admin.counts = counts;
        /**
         * The facet namespaces in use (admin). A small fixed set: all the names are in `items`, there is no
         * `limit` or `cursor`, and `nextCursor` is always null.
         *
         * @example
         * ```typescript
         * const { items } = await facets.admin.namespaces({ collectionId: 'coll_123' }) // items: string[]
         * ```
         */
        async function namespaces(params) {
            checkArgs("facets.admin.namespaces({ collectionId })", arguments, false);
            const { collectionId } = params;
            const path = `/admin/collection/${encodeURIComponent(collectionId)}/facets/namespaces`;
            return request(path);
        }
        admin.namespaces = namespaces;
    })(admin = facets.admin || (facets.admin = {}));
    function adminIf(isAdmin) {
        return pickAdmin('facets', isAdmin, admin, facets);
    }
    facets.adminIf = adminIf;
})(facets || (facets = {}));
