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
import { request, post, put, del } from "../http.js";
import { listQuery } from "../list.js";
/**
 * Crate Management API
 *
 * Manage crates (containers for tags/products) within collections.
 */
export var crates;
(function (crates) {
    /**
     * The calls that need an admin sign-in: the business's own view and actions (Studio, an app's admin
     * screens, server functions). They fail for anyone else.
     */
    let admin;
    (function (admin) {
        /**
         * List crates for a collection, a page at a time.
         * Soft-deleted crates are left out unless `includeDeleted` is set.
         *
         * @param collectionId - Identifier of the parent collection
         * @param params - `limit` (default 100, max 100), `cursor`, and `includeDeleted`
         * @returns Promise resolving to `{ items, nextCursor }`, where `items` are Crate objects
         * @throws ErrorResponse if the request fails
         *
         * @example
         * ```typescript
         * // Get first page
         * const page1 = await crates.admin.list({ collectionId: 'coll_123', limit: 100 })
         * console.log(`Found ${page1.items.length} crates`)
         *
         * // Get next page
         * if (page1.nextCursor) {
         *   const page2 = await crates.admin.list({
         *     collectionId: 'coll_123',
         *     limit: 100,
         *     cursor: page1.nextCursor
         *   })
         * }
         *
         * // Include soft-deleted crates
         * const withDeleted = await crates.admin.list({
         *   collectionId: 'coll_123',
         *   includeDeleted: true
         * })
         * ```
         */
        async function list(named) {
            checkArgs("crates.admin.list({ collectionId, … })", arguments, false);
            const { collectionId } = named, params = __rest(named, ["collectionId"]);
            const query = listQuery({
                limit: (params === null || params === void 0 ? void 0 : params.limit) || undefined,
                cursor: params === null || params === void 0 ? void 0 : params.cursor,
                includeDeleted: (params === null || params === void 0 ? void 0 : params.includeDeleted) ? 'true' : undefined,
            });
            const path = `/admin/collection/${encodeURIComponent(collectionId)}/crate${query}`;
            return request(path);
        }
        admin.list = list;
        /**
         * Get a single crate by ID for a collection (admin only).
         *
         * @param collectionId - Identifier of the parent collection
         * @param crateId - Crate ID
         * @returns Promise resolving to a GetCrateResponse object
         * @throws ErrorResponse if the request fails
         *
         * @example
         * ```typescript
         * const crate = await crates.admin.get('crate_abc123', { collectionId: 'coll_123' })
         * console.log(`Crate has ${crate.items?.length ?? 0} items`)
         * ```
         */
        async function get(crateId, params) {
            checkArgs("crates.admin.get(crateId, { collectionId })", arguments, true);
            const { collectionId } = params;
            const path = `/admin/collection/${encodeURIComponent(collectionId)}/crate/${encodeURIComponent(crateId)}`;
            return request(path);
        }
        admin.get = get;
        /**
         * Create a new crate for a collection (admin only).
         *
         * @param collectionId - Identifier of the parent collection
         * @param data - Crate creation data
         * @returns Promise resolving to a CreateCrateResponse object
         * @throws ErrorResponse if the request fails
         *
         * @example
         * ```typescript
         * const newCrate = await crates.admin.create({
         *   collectionId: 'coll_123',
         *   items: [
         *     {
         *       id: 'tag_001',
         *       codeId: 'ABC123',
         *       productId: 'prod_1',
         *       productName: 'Product Name'
         *     }
         *   ]
         * })
         * console.log(`Created crate ${newCrate.id}`)
         * ```
         */
        async function create(params) {
            checkArgs("crates.admin.create({ collectionId, … })", arguments, false);
            const { collectionId } = params, data = __rest(params, ["collectionId"]);
            const path = `/admin/collection/${encodeURIComponent(collectionId)}/crate`;
            return post(path, data);
        }
        admin.create = create;
        /**
         * Update a crate for a collection (admin only).
         *
         * @param collectionId - Identifier of the parent collection
         * @param crateId - Crate ID
         * @param data - Update data
         * @returns Promise resolving to an UpdateCrateResponse object
         * @throws ErrorResponse if the request fails
         *
         * @example
         * ```typescript
         * const updated = await crates.admin.update('crate_abc123', {
         *   collectionId: 'coll_123',
         *   items: [
         *     { id: 'tag_002', codeId: 'XYZ789', productId: 'prod_2' }
         *   ]
         * })
         * ```
         */
        async function update(crateId, params) {
            checkArgs("crates.admin.update(crateId, { collectionId, … })", arguments, true);
            const { collectionId } = params, data = __rest(params, ["collectionId"]);
            const path = `/admin/collection/${encodeURIComponent(collectionId)}/crate/${encodeURIComponent(crateId)}`;
            return put(path, data);
        }
        admin.update = update;
        /**
         * Delete a crate for a collection (admin only).
         * This performs a soft delete.
         *
         * @param collectionId - Identifier of the parent collection
         * @param crateId - Crate ID
         * @returns Promise resolving to `{ id, deleted: true }`
         * @throws ErrorResponse if the request fails
         *
         * @example
         * ```typescript
         * await crates.admin.remove('crate_abc123', { collectionId: 'coll_123' })
         * ```
         */
        async function remove(crateId, params) {
            checkArgs("crates.admin.remove(crateId, { collectionId })", arguments, true);
            const { collectionId } = params;
            const path = `/admin/collection/${encodeURIComponent(collectionId)}/crate/${encodeURIComponent(crateId)}`;
            return del(path);
        }
        admin.remove = remove;
    })(admin = crates.admin || (crates.admin = {}));
})(crates || (crates = {}));
