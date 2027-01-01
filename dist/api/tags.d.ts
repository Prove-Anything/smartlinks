import type { Tag, TagIndexEntry, TagInput, TagCreateResult, BatchCreateTagInput, BatchCreateResult, TagUpdateInput, TagListOptions, LookupTagsInput, TagExpand, TagLookupResult, PublicGetTagResult, ByRefOptions, ByRefResult } from "../types/tags.js";
import type { ListResult } from "../types/list.js";
import type { Deleted } from "../types/common.js";
/**
 * Tag Management API
 *
 * Manages mappings between physical tag identifiers (NFC UIDs, QR codes, barcodes,
 * etc.) and products, proofs, or any polymorphic object in the platform.
 *
 * ### Two-tier architecture
 * - **Per-org shard** (`tags` table) — full tag data; used for all collection-scoped
 *   queries.
 * - **Shared shard** (`tag_index` table) — `tagId → collectionId` routing only; used
 *   when the collection is not yet known.
 *
 * 99% of callers will know the collection and should use collection-scoped endpoints
 * directly.  Use `resolveTag` only when you have a raw `tagId` and no collection context.
 */
export declare namespace tags {
    /**
     * Global tag resolve — returns `{ tagId, collectionId }` only.
     *
     * Use this **only** when you have a raw `tagId` and do not yet know which
     * collection it belongs to.  Queries the shared `tag_index` shard.
     * Once `collectionId` is resolved, call `publicGetByCollection` for full data.
     *
     * > The global `/public/tags/by-ref` endpoint has been removed.
     * > Use the collection-scoped `publicByRef` instead.
     *
     * @param tagId - Physical tag identifier
     * @returns `{ tagId, collectionId }` — routing info only, no full tag data
     *
     * @example
     * ```typescript
     * // Step 1: resolve collection
     * const { collectionId } = await tags.resolveTag({ tagId: 'NFC-001' })
     *
     * // Step 2: full lookup with embedded data
     * const { tag, embedded } = await tags.getByCollection(
     *   'NFC-001', { collectionId, expand: ['product', 'proof'] }
     * )
     * ```
     */
    function resolveTag(params: {
        tagId: string;
    }): Promise<TagIndexEntry>;
    /**
     * Single tag lookup with optional embedded data (public).
     *
     * `GET /public/collection/:collectionId/tags/:tagId?expand=product,proof,container,ref`
     *
     * `expand` says what to bring along in `embedded`: `'product'`, `'proof'`, `'container'`, `'ref'`,
     * `'place'` (the collection is already known from the address).
     *
     * @param collectionId - Collection context
     * @param tagId - Physical tag identifier
     * @param expand - Optional list of what to bring along
     * @returns `{ tag: Tag, embedded: TagEmbedded }`
     *
     * @example
     * ```typescript
     * const { tag, embedded } = await tags.getByCollection(
     *   'NFC-001', { collectionId: 'coll_123', expand: ['product', 'proof'] }
     * )
     * const product = embedded.products?.[tag.productId!]
     * const proof   = embedded.proofs?.[tag.proofId!]
     * ```
     */
    function getByCollection(tagId: string, params: {
        collectionId: string;
        expand?: TagExpand[];
    }): Promise<PublicGetTagResult>;
    /**
     * Batch tag lookup via POST (public).
     *
     * `POST /public/collection/:collectionId/tags/lookup`
     *
     * Tags not belonging to this collection are filtered out silently.
     * Returns deduplicated embedded objects alongside the tag array.
     *
     * @param collectionId - Collection context
     * @param data - `{ tagIds: string[], expand?: TagExpand[] }`
     * @returns `{ items: Tag[], nextCursor: string | null, count: number, embedded: TagEmbedded }`:
     *   the tags found, a page at a time
     *
     * @example
     * ```typescript
     * const tagIds = ['NFC-001', 'NFC-002', 'NFC-003']
     * // Every tag found comes back in the one answer: a look-up is never paged.
     * const { items, embedded } = await tags.resolve({ collectionId: 'coll_123', tagIds, expand: ['product', 'proof'] })
     * ```
     */
    function resolve(params: {
        collectionId: string;
    } & LookupTagsInput): Promise<TagLookupResult>;
    /**
     * Reverse lookup by ref via GET (public).
     *
     * `GET /public/collection/:collectionId/tags/by-ref?refType=container&refId=<uuid>&expand=ref`
     *
     * @param collectionId - Collection context
     * @param params - `refType` and `refId` are required; `expand` is optional; plus `limit` (default 50) and `cursor`
     * @returns `{ items: Tag[], nextCursor: string | null, embedded: TagEmbedded }`: the linked tags, a page at a time
     *
     * @example
     * ```typescript
     * const { items: linked, embedded, nextCursor } = await tags.byRef({
     *   collectionId: 'coll_123',
     *   refType: 'container',
     *   refId:   'container-uuid',
     *   expand:  ['container'],
     *   limit:   50,
     * })
     * const container = embedded.containers?.[containerId]
     * ```
     */
    function byRef(named: {
        collectionId: string;
    } & ByRefOptions): Promise<ByRefResult>;
    /**
     * Reverse lookup by ref via POST (public).
     *
     * `POST /public/collection/:collectionId/tags/by-ref`
     *
     * @param collectionId - Collection context
     * @param data - `{ refType, refId, expand? }`, plus `limit` (default 50) and `cursor`
     * @returns `{ items: Tag[], nextCursor: string | null, embedded: TagEmbedded }`: the linked tags, a page at a time
     *
     * @example
     * ```typescript
     * const { items: linked, embedded, nextCursor } = await tags.byRefPost({
     *   collectionId: 'coll_123',
     *   refType: 'container',
     *   refId:   'container-uuid',
     *   expand:  ['container'],
     *   limit:   50,
     * })
     * ```
     */
    function byRefPost(params: {
        collectionId: string;
    } & ByRefOptions): Promise<ByRefResult>;
    /**
     * The calls that need an admin sign-in: the business's own view and actions (Studio, an app's admin
     * screens, server functions). They fail for anyone else.
     */
    namespace admin {
        /**
         * Create a single tag mapping (admin).
         *
         * If `productId` is set without `proofId`, a serial number is auto-generated
         * unless `useSerialNumber: true` is explicitly passed.
         * `refType` and `refId` can be set independently of or alongside product/proof.
         *
         * @param collectionId - Collection context
         * @param data - Tag creation payload; `tagId` is required
         * @returns The created tag (`wasUpdated: true` when `force=true` triggered an update)
         *
         * @example
         * ```typescript
         * // Auto-generate serial number
         * const tag = await tags.admin.create({
         *   collectionId: 'coll_123',
         *   tagId:     'NFC-001',
         *   productId: 'prod_456',
         *   batchId:   'batch_2026_01',
         * })
         *
         * // Explicit proof + polymorphic ref
         * const tag2 = await tags.admin.create({
         *   collectionId: 'coll_123',
         *   tagId:   'NFC-002',
         *   refType: 'container',
         *   refId:   'container-uuid',
         * })
         * ```
         */
        function create(params: {
            collectionId: string;
        } & TagInput): Promise<TagCreateResult>;
        /**
         * Batch-create tags (admin).
         *
         * Tags with `productId` but no `proofId` automatically get serial numbers.
         * Serial number generation is grouped by `(productId, variantId, batchId)` for
         * efficiency.  Partial success is possible — check `results` for individual outcomes.
         *
         * @param collectionId - Collection context
         * @param data - Batch payload; `force` applies to all tags in the batch
         * @returns `BatchCreateResult` with summary and per-tag outcomes
         *
         * @example
         * ```typescript
         * const result = await tags.admin.createBatch({
         *   collectionId: 'coll_123',
         *   tags: [
         *     { tagId: 'NFC-001', productId: 'prod_456', batchId: 'batch_2026_01' },
         *     { tagId: 'NFC-002', productId: 'prod_456', batchId: 'batch_2026_01' },
         *   ],
         * })
         * console.log(`Created: ${result.summary.created}, Conflicts: ${result.summary.conflicts}`)
         * ```
         */
        function createBatch(params: {
            collectionId: string;
        } & BatchCreateTagInput): Promise<BatchCreateResult>;
        /**
         * Get a single tag by `tagId` (admin).
         *
         * @param collectionId - Collection context
         * @param tagId - Physical tag identifier
         * @returns Full `Tag` record
         */
        function get(tagId: string, params: {
            collectionId: string;
        }): Promise<Tag>;
        /**
         * Update a tag (admin).
         *
         * Partial update — only provided fields are changed.  `metadata` is
         * deep-merged with the existing value.  Pass `refType: null, refId: null`
         * to clear the polymorphic ref.
         *
         * @param collectionId - Collection context
         * @param tagId - Physical tag identifier
         * @param data - Fields to update
         * @returns Updated `Tag`
         *
         * @example
         * ```typescript
         * const updated = await tags.admin.update('NFC-001', {
         *   collectionId: 'coll_123',
         *   variantId: 'var_premium',
         *   metadata:  { notes: 'Updated to premium variant' },
         * })
         *
         * // Clear polymorphic ref
         * await tags.admin.update('NFC-001', { collectionId: 'coll_123', refType: null, refId: null })
         * ```
         *
         * **Merges:** `metadata` is merged into the stored one, key by key (one level). Every other field you send replaces what was there.
         */
        function update(tagId: string, params: {
            collectionId: string;
        } & TagUpdateInput): Promise<Tag>;
        /**
         * Delete a tag (admin).
         *
         * Permanently removes the tag from the per-org shard and the shared index.
         *
         * @param collectionId - Collection context
         * @param tagId - Physical tag identifier
         * @returns `{ success: true }`
         */
        function remove(tagId: string, params: {
            collectionId: string;
        }): Promise<Deleted>;
        /**
         * List tags with optional filters, a page at a time (admin).
         *
         * @param collectionId - Collection context
         * @param params - Optional filters, plus `limit` and `cursor`
         * @returns `{ items: Tag[], nextCursor: string | null }`
         *
         * @example
         * ```typescript
         * // Tags for a product, page by page
         * let page = await tags.admin.list({ collectionId: 'coll_123', productId: 'prod_456', limit: 100 })
         * while (page.nextCursor) {
         *   page = await tags.admin.list({ collectionId: 'coll_123', productId: 'prod_456', limit: 100, cursor: page.nextCursor })
         * }
         *
         * // Tags linked to a container
         * const { items: linked } = await tags.admin.list({
         *   collectionId: 'coll_123',
         *   refType: 'container',
         *   refId:   'container-uuid',
         * })
         * ```
         */
        function list(named: {
            collectionId: string;
        } & TagListOptions): Promise<ListResult<Tag>>;
        /**
         * Reverse lookup — find all tags linked to a given object (admin).
         *
         * Uses a compound index on `(orgId, refType, refId)` on the per-org shard.
         * No embed support on the admin side.
         *
         * @param collectionId - Collection context
         * @param params - `refType` and `refId` are required; plus `limit` (default 50) and `cursor`
         * @returns `{ items: Tag[], nextCursor: string | null }`: the linked tags, a page at a time
         *
         * @example
         * ```typescript
         * let page = await tags.admin.byRef({ collectionId: 'coll_123', refType: 'container', refId: 'container-uuid', limit: 50 })
         * while (page.nextCursor) {
         *   page = await tags.admin.byRef({ collectionId: 'coll_123', refType: 'container', refId: 'container-uuid', limit: 50, cursor: page.nextCursor })
         * }
         * ```
         */
        function byRef(named: {
            collectionId: string;
        } & ByRefOptions): Promise<ListResult<Tag>>;
    }
    /**
     * The admin functions or the public ones, by the `isAdmin` the host passed in:
     * `tags.adminIf(isAdmin).byRef(…)`. Always admin is `tags.admin.byRef(…)`; always public is
     * `tags.byRef(…)`. Only functions both have can be called through it. It makes no request.
     */
    function adminIf(isAdmin: true): typeof admin;
    function adminIf(isAdmin: false): typeof tags;
    function adminIf(isAdmin: boolean): typeof admin | typeof tags;
}
