import { Crate, GetCrateResponse, CreateCrateRequest, CreateCrateResponse, UpdateCrateRequest, UpdateCrateResponse, ListCratesRequest } from "../types/crate.js";
import type { ListResult } from "../types/list.js";
import type { Deleted } from "../types/common.js";
/**
 * Crate Management API
 *
 * Manage crates (containers for tags/products) within collections.
 */
export declare namespace crates {
    /**
     * The calls that need an admin sign-in: the business's own view and actions (Studio, an app's admin
     * screens, server functions). They fail for anyone else.
     */
    namespace admin {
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
        function list(named: {
            collectionId: string;
        } & ListCratesRequest): Promise<ListResult<Crate>>;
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
        function get(crateId: string, params: {
            collectionId: string;
        }): Promise<GetCrateResponse>;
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
        function create(params: {
            collectionId: string;
        } & CreateCrateRequest): Promise<CreateCrateResponse>;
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
        function update(crateId: string, params: {
            collectionId: string;
        } & UpdateCrateRequest): Promise<UpdateCrateResponse>;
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
        function remove(crateId: string, params: {
            collectionId: string;
        }): Promise<Deleted>;
    }
}
