import { AdminBatch, Batch, BatchInput, BatchesSearchOptions, BatchTag } from "../types/batch.js";
import type { ListResult, ListOptions } from "../types/list.js";
import type { Deleted } from "../types/common.js";
/** Batches of a product: one production run, with its own data and serial codes. */
export declare namespace batches {
    /**
     * Get a single batch by ID for a collection and product (public endpoint).
     * @param collectionId - Identifier of the parent collection
     * @param productId - Identifier of the parent product
     * @param batchId - Identifier of the batch
     * @returns Promise resolving to a Batch object
     * @throws ErrorResponse if the request fails
     */
    function get(batchId: string, params: {
        collectionId: string;
        productId: string;
    }): Promise<Batch>;
    /**
     * The calls that need an admin sign-in: the business's own view and actions (Studio, an app's admin
     * screens, server functions). They fail for anyone else.
     */
    namespace admin {
        /**
         * Get a single batch by ID for a collection and product (admin only).
         * @param collectionId - Identifier of the parent collection
         * @param productId - Identifier of the parent product
         * @param batchId - Identifier of the batch
         * @returns Promise resolving to a AdminBatch object
         * @throws ErrorResponse if the request fails
         */
        function get(batchId: string, params: {
            collectionId: string;
            productId: string;
        }): Promise<AdminBatch>;
        /**
         * List the batches for a collection and product (admin only), 50 at a time unless you give a
         * `limit` (at most 1000). Pass `nextCursor` back as `cursor` for the next page; `null` means that
         * was the last one.
         * @param collectionId - Identifier of the parent collection
         * @param productId - Identifier of the parent product
         * @param options - Paging: `limit` and `cursor`
         * @returns Promise resolving to `{ items, nextCursor, count }`, where `items` are AdminBatch objects
         * @throws ErrorResponse if the request fails
         *
         * @example
         * ```typescript
         * let page = await batches.admin.list({ collectionId: 'coll_123', productId: 'prod_abc', limit: 100 })
         * console.log(`${page.count} batches`)
         * while (page.nextCursor) page = await batches.admin.list({ collectionId: 'coll_123', productId: 'prod_abc', limit: 100, cursor: page.nextCursor })
         * ```
         */
        function list(params: {
            collectionId: string;
            productId: string;
        } & ListOptions): Promise<ListResult<AdminBatch>>;
        /**
         * Create a new batch for a collection and product (admin only).
         * @param collectionId - Identifier of the parent collection
         * @param productId - Identifier of the parent product
         * @param data - Batch creation data
         * @returns Promise resolving to a AdminBatch object
         * @throws ErrorResponse if the request fails
         */
        function create(params: {
            collectionId: string;
            productId: string;
        } & BatchInput): Promise<AdminBatch>;
        /**
         * Update a batch for a collection and product (admin only).
         * @param collectionId - Identifier of the parent collection
         * @param productId - Identifier of the parent product
         * @param batchId - Identifier of the batch
         * @param data - Batch update data
         * @returns Promise resolving to a AdminBatch object
         * @throws ErrorResponse if the request fails
         *
         * **Merges:** `admin` is merged into the stored one, key by key (one level), and so is any key the batch has no field of its own for. Every other field you send replaces what was there.
         */
        function update(batchId: string, params: {
            collectionId: string;
            productId: string;
        } & BatchInput): Promise<AdminBatch>;
        /**
         * Delete a batch for a collection and product (admin only).
         * @param collectionId - Identifier of the parent collection
         * @param productId - Identifier of the parent product
         * @param batchId - Identifier of the batch
         * @returns Promise resolving to `{ id, deleted: true }`
         * @throws ErrorResponse if the request fails
         */
        function remove(batchId: string, params: {
            collectionId: string;
            productId: string;
        }): Promise<Deleted>;
        /**
         * Get serial numbers for a batch (admin only).
         * @param collectionId - Identifier of the parent collection
         * @param productId - Identifier of the parent product
         * @param batchId - Identifier of the batch
         * @param startIndex - Not used: the codes always carry on from the batch's own counter
         * @param count - Number of serial codes to hand out (default: 10)
         * @returns Promise resolving to the new codes, in order. Every call gives codes never given before.
         * @throws ErrorResponse if the request fails
         */
        function listSerials(params: {
            collectionId: string;
            productId: string;
            batchId: string;
            startIndex?: number;
            count?: number;
        }): Promise<string[]>;
        /**
         * Look up a serial number by code for a batch (admin only).
         * @param collectionId - Identifier of the parent collection
         * @param productId - Identifier of the parent product
         * @param batchId - Identifier of the batch
         * @param codeId - The serial number code to look up
         * @returns Promise resolving to the code's place in the series (1 = the first code handed out), or
         *   null when it is not one of this batch's codes
         * @throws ErrorResponse if the request fails
         */
        function getBySerial(codeId: string, params: {
            collectionId: string;
            productId: string;
            batchId: string;
        }): Promise<number | null>;
        /**
         * Search for batches across all products in a collection.
         * Allows searching by batch ID or name (`q`), with optional product filtering.
         * `limit` is how many it returns (100 unless you say). When there are more, pass `nextCursor` back
         * as `cursor` for the next ones; `null` means there are no more.
         *
         * @param collectionId - Identifier of the collection
         * @param params - Optional search parameters (`q`, `productId`) and paging (`limit`, `cursor`)
         * @returns Promise resolving to `{ items, nextCursor }`, where `items` are the matching AdminBatch objects
         * @throws ErrorResponse if the request fails
         *
         * @example
         * ```typescript
         * // Search for batches containing "2024", 50 at a time
         * let page = await batches.admin.searchInCollection({ collectionId: 'coll_123', q: 'BATCH-2024', limit: 50 })
         * const batches = [...page.items]
         * while (page.nextCursor) {
         *   page = await batches.admin.searchInCollection({ collectionId: 'coll_123', q: 'BATCH-2024', limit: 50, cursor: page.nextCursor })
         *   batches.push(...page.items)
         * }
         *
         * // Filter batches for a specific product
         * const productBatches = await batches.admin.searchInCollection({
         *   collectionId: 'coll_123',
         *   productId: 'prod_abc',
         *   limit: 100
         * })
         *
         * // The first batches in the collection
         * const firstBatches = await batches.admin.searchInCollection({ collectionId: 'coll_123' })
         *
         * // Check for expired batches (expiryDate is an ISO 8601 string)
         * batches.forEach(batch => {
         *   if (batch.expiryDate && new Date(batch.expiryDate) < new Date()) {
         *     console.log(`Batch ${batch.id} is expired`)
         *   }
         * })
         * ```
         */
        function searchInCollection(named: {
            collectionId: string;
        } & BatchesSearchOptions): Promise<ListResult<AdminBatch>>;
        /**
         * Find a specific batch by ID across all products in a collection.
         * Returns the batch along with the productId it belongs to.
         *
         * @param collectionId - Identifier of the collection
         * @param batchId - Batch ID to find
         * @returns Promise resolving to a AdminBatch with productId
         * @throws ErrorResponse if the request fails (404 if not found)
         *
         * @example
         * ```typescript
         * // Find which product contains a specific batch
         * const batch = await batches.admin.resolve({ collectionId: 'coll_123', batchId: 'BATCH-2024-001' })
         * console.log(`Batch found in product: ${batch.productId}`)
         * console.log(`Expires: ${batch.expiryDate}`)
         * ```
         */
        function resolve(params: {
            collectionId: string;
            batchId: string;
        }): Promise<AdminBatch>;
        /**
         * Get all tags/codes assigned to a specific batch.
         * Shows which claim set codes have been assigned to this batch, 50 at a time unless you give a
         * `limit` (at most 1000). Pass `nextCursor` back as `cursor` for the next page; `null` means that
         * was the last one. `count` is how many there are in all.
         *
         * @param collectionId - Identifier of the collection
         * @param batchId - Batch ID
         * @param claimSetId - Optional claim set ID to filter results
         * @param options - Paging: `limit` and `cursor`
         * @returns Promise resolving to `{ items, nextCursor, count }`, where `items` are BatchTag objects
         * @throws ErrorResponse if the request fails
         *
         * @example
         * ```typescript
         * // The tags assigned to a batch, 200 at a time
         * let page = await batches.admin.listTags({ collectionId: 'coll_123', batchId: 'BATCH-2024-001', limit: 200 })
         * console.log(`Batch has ${page.count} tags assigned`)
         * page.items.forEach(tag => {
         *   console.log(`Code: ${tag.code}, ClaimSet: ${tag.claimSetId}, TagID: ${tag.tagId}`)
         * })
         * while (page.nextCursor) {
         *   page = await batches.admin.listTags({ collectionId: 'coll_123', batchId: 'BATCH-2024-001', limit: 200, cursor: page.nextCursor })
         * }
         *
         * // Get tags from a specific claim set
         * const claimSetTags = await batches.admin.listTags({ collectionId: 'coll_123', batchId: 'BATCH-2024-001', claimSetId: '000001' })
         * ```
         */
        function listTags(params: {
            collectionId: string;
            batchId: string;
            claimSetId?: string;
        } & ListOptions): Promise<ListResult<BatchTag>>;
    }
    /**
     * The admin functions or the public ones, by the `isAdmin` the host passed in:
     * `batches.adminIf(isAdmin).get(…)`. Always admin is `batches.admin.get(…)`; always public is
     * `batches.get(…)`. Only functions both have can be called through it. It makes no request.
     */
    function adminIf(isAdmin: true): typeof admin;
    function adminIf(isAdmin: false): typeof batches;
    function adminIf(isAdmin: boolean): typeof admin | typeof batches;
}
