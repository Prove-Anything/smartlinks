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
     * const page1 = await crates.list('coll_123', { limit: 100 })
     * console.log(`Found ${page1.items.length} crates`)
     *
     * // Get next page
     * if (page1.nextCursor) {
     *   const page2 = await crates.list('coll_123', {
     *     limit: 100,
     *     cursor: page1.nextCursor
     *   })
     * }
     *
     * // Include soft-deleted crates
     * const withDeleted = await crates.list('coll_123', {
     *   includeDeleted: true
     * })
     * ```
     */
    async function list(collectionId, params) {
        const query = listQuery({
            limit: (params === null || params === void 0 ? void 0 : params.limit) || undefined,
            cursor: params === null || params === void 0 ? void 0 : params.cursor,
            includeDeleted: (params === null || params === void 0 ? void 0 : params.includeDeleted) ? 'true' : undefined,
        });
        const path = `/admin/collection/${encodeURIComponent(collectionId)}/crate${query}`;
        return request(path);
    }
    crates.list = list;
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
     * const crate = await crates.get('coll_123', 'crate_abc123')
     * console.log(`Crate has ${crate.items?.length ?? 0} items`)
     * ```
     */
    async function get(collectionId, crateId) {
        const path = `/admin/collection/${encodeURIComponent(collectionId)}/crate/${encodeURIComponent(crateId)}`;
        return request(path);
    }
    crates.get = get;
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
     * const newCrate = await crates.create('coll_123', {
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
    async function create(collectionId, data) {
        const path = `/admin/collection/${encodeURIComponent(collectionId)}/crate`;
        return post(path, data);
    }
    crates.create = create;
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
     * const updated = await crates.update('coll_123', 'crate_abc123', {
     *   items: [
     *     { id: 'tag_002', codeId: 'XYZ789', productId: 'prod_2' }
     *   ]
     * })
     * ```
     */
    async function update(collectionId, crateId, data) {
        const path = `/admin/collection/${encodeURIComponent(collectionId)}/crate/${encodeURIComponent(crateId)}`;
        return put(path, data);
    }
    crates.update = update;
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
     * await crates.remove('coll_123', 'crate_abc123')
     * ```
     */
    async function remove(collectionId, crateId) {
        const path = `/admin/collection/${encodeURIComponent(collectionId)}/crate/${encodeURIComponent(crateId)}`;
        return del(path);
    }
    crates.remove = remove;
})(crates || (crates = {}));
