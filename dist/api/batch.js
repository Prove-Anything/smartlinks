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
// src/api/batch.ts
import { checkArgs } from "../args.js";
import { pickAdmin } from "../adminIf.js";
import { request, post, put, del } from "../http.js";
import { listQuery } from "../list.js";
/** Batches of a product: one production run, with its own data and serial codes. */
export var batches;
(function (batches) {
    // Public read-only operation
    /**
     * Get a single batch by ID for a collection and product (public endpoint).
     * @param collectionId - Identifier of the parent collection
     * @param productId - Identifier of the parent product
     * @param batchId - Identifier of the batch
     * @returns Promise resolving to a Batch object
     * @throws ErrorResponse if the request fails
     */
    async function get(batchId, params) {
        checkArgs("batches.get(batchId, { collectionId, productId })", arguments, true);
        const { collectionId, productId } = params;
        const path = `/public/collection/${encodeURIComponent(collectionId)}/product/${encodeURIComponent(productId)}/batch/${encodeURIComponent(batchId)}`;
        return request(path);
    }
    batches.get = get;
    /**
     * The calls that need an admin sign-in: the business's own view and actions (Studio, an app's admin
     * screens, server functions). They fail for anyone else.
     */
    let admin;
    (function (admin) {
        // Admin CRUD operations
        /**
         * Get a single batch by ID for a collection and product (admin only).
         * @param collectionId - Identifier of the parent collection
         * @param productId - Identifier of the parent product
         * @param batchId - Identifier of the batch
         * @returns Promise resolving to a AdminBatch object
         * @throws ErrorResponse if the request fails
         */
        async function get(batchId, params) {
            checkArgs("batches.admin.get(batchId, { collectionId, productId })", arguments, true);
            const { collectionId, productId } = params;
            const path = `/admin/collection/${encodeURIComponent(collectionId)}/product/${encodeURIComponent(productId)}/batch/${encodeURIComponent(batchId)}`;
            return request(path);
        }
        admin.get = get;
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
        async function list(params) {
            checkArgs("batches.admin.list({ collectionId, productId, … })", arguments, false);
            const { collectionId, productId } = params, options = __rest(params, ["collectionId", "productId"]);
            const path = `/admin/collection/${encodeURIComponent(collectionId)}/product/${encodeURIComponent(productId)}/batch${listQuery({ limit: options.limit, cursor: options.cursor })}`;
            return request(path);
        }
        admin.list = list;
        /**
         * Create a new batch for a collection and product (admin only).
         * @param collectionId - Identifier of the parent collection
         * @param productId - Identifier of the parent product
         * @param data - Batch creation data
         * @returns Promise resolving to a AdminBatch object
         * @throws ErrorResponse if the request fails
         */
        async function create(params) {
            checkArgs("batches.admin.create({ collectionId, productId, … })", arguments, false);
            const { collectionId, productId } = params, data = __rest(params, ["collectionId", "productId"]);
            const path = `/admin/collection/${encodeURIComponent(collectionId)}/product/${encodeURIComponent(productId)}/batch`;
            return post(path, data);
        }
        admin.create = create;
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
        async function update(batchId, params) {
            checkArgs("batches.admin.update(batchId, { collectionId, productId, … })", arguments, true);
            const { collectionId, productId } = params, data = __rest(params, ["collectionId", "productId"]);
            const path = `/admin/collection/${encodeURIComponent(collectionId)}/product/${encodeURIComponent(productId)}/batch/${encodeURIComponent(batchId)}`;
            return put(path, data);
        }
        admin.update = update;
        /**
         * Delete a batch for a collection and product (admin only).
         * @param collectionId - Identifier of the parent collection
         * @param productId - Identifier of the parent product
         * @param batchId - Identifier of the batch
         * @returns Promise resolving to `{ id, deleted: true }`
         * @throws ErrorResponse if the request fails
         */
        async function remove(batchId, params) {
            checkArgs("batches.admin.remove(batchId, { collectionId, productId })", arguments, true);
            const { collectionId, productId } = params;
            const path = `/admin/collection/${encodeURIComponent(collectionId)}/product/${encodeURIComponent(productId)}/batch/${encodeURIComponent(batchId)}`;
            return del(path);
        }
        admin.remove = remove;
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
        async function listSerials(params) {
            checkArgs("batches.admin.listSerials({ collectionId, productId, batchId, startIndex, count })", arguments, false);
            const { collectionId, productId, batchId, startIndex = 0, count = 10 } = params;
            const queryParams = new URLSearchParams({
                startIndex: startIndex.toString(),
                count: count.toString()
            });
            const path = `/admin/collection/${encodeURIComponent(collectionId)}/product/${encodeURIComponent(productId)}/batch/${encodeURIComponent(batchId)}/getSN?${queryParams}`;
            return request(path);
        }
        admin.listSerials = listSerials;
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
        async function getBySerial(codeId, params) {
            checkArgs("batches.admin.getBySerial(codeId, { collectionId, productId, batchId })", arguments, true);
            const { collectionId, productId, batchId } = params;
            const path = `/admin/collection/${encodeURIComponent(collectionId)}/product/${encodeURIComponent(productId)}/batch/${encodeURIComponent(batchId)}/lookupSN/${encodeURIComponent(codeId)}`;
            return request(path);
        }
        admin.getBySerial = getBySerial;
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
        async function searchInCollection(named) {
            checkArgs("batches.admin.searchInCollection({ collectionId, … })", arguments, false);
            const { collectionId } = named, params = __rest(named, ["collectionId"]);
            const query = listQuery({
                q: params === null || params === void 0 ? void 0 : params.q,
                productId: params === null || params === void 0 ? void 0 : params.productId,
                limit: (params === null || params === void 0 ? void 0 : params.limit) || undefined,
                cursor: params === null || params === void 0 ? void 0 : params.cursor,
            });
            const path = `/admin/collection/${encodeURIComponent(collectionId)}/batch${query}`;
            return request(path);
        }
        admin.searchInCollection = searchInCollection;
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
        async function resolve(params) {
            checkArgs("batches.admin.resolve({ collectionId, batchId })", arguments, false);
            const { collectionId, batchId } = params;
            const path = `/admin/collection/${encodeURIComponent(collectionId)}/batch/${encodeURIComponent(batchId)}`;
            return request(path);
        }
        admin.resolve = resolve;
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
        async function listTags(params) {
            checkArgs("batches.admin.listTags({ collectionId, batchId, claimSetId, … })", arguments, false);
            const { collectionId, batchId, claimSetId } = params, options = __rest(params, ["collectionId", "batchId", "claimSetId"]);
            const query = listQuery({ claimSetId, limit: options.limit, cursor: options.cursor });
            const path = `/admin/collection/${encodeURIComponent(collectionId)}/batch/${encodeURIComponent(batchId)}/tags${query}`;
            return request(path);
        }
        admin.listTags = listTags;
    })(admin = batches.admin || (batches.admin = {}));
    function adminIf(isAdmin) {
        return pickAdmin('batches', isAdmin, admin, batches);
    }
    batches.adminIf = adminIf;
})(batches || (batches = {}));
