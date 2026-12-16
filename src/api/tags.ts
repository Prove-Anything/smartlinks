// src/api/tags.ts
import { checkArgs } from "../args"
import { pickAdmin } from "../adminIf"
import { request, post, put, del } from "../http"
import type {
  Tag,
  TagIndexEntry,
  CreateTagRequest,
  CreateTagResponse,
  BatchCreateTagRequest,
  BatchCreateResult,
  UpdateTagRequest,
  UpdateTagResponse,
  GetTagResponse,
  ListTagsRequest,
  LookupTagsRequest,
  TagLookupResponse,
  PublicGetTagResponse,
  ByRefRequest,
  ByRefResponse,
  ReverseTagLookupParams,
} from "../types/tags"
import type { ListResult } from "../types/list"
import { listQuery } from "../list"
import type { Deleted } from "../types/common"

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
export namespace tags {

  // ============================================================================
  // Public Endpoints — global resolve (collection unknown)
  // ============================================================================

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
   *   'NFC-001', { collectionId, embed: 'product,proof' }
   * )
   * ```
   */
  export async function resolveTag(params: { tagId: string }): Promise<TagIndexEntry> {
    checkArgs("tags.resolveTag({ tagId })", arguments, false)
    const { tagId } = params
    const path = `/public/tags/${encodeURIComponent(tagId)}`
    return request<TagIndexEntry>(path)
  }

  // ============================================================================
  // Public Endpoints — collection-scoped
  // ============================================================================

  /**
   * Single tag lookup with optional embedded data (public).
   *
   * `GET /public/collection/:collectionId/tags/:tagId?embed=product,proof,container,ref`
   *
   * Supported `embed` values: `'product'`, `'proof'`, `'container'`, `'ref'`
   * (`'collection'` is not supported — the collection is already known from the URL).
   *
   * @param collectionId - Collection context
   * @param tagId - Physical tag identifier
   * @param embed - Optional comma-separated embed string
   * @returns `{ tag: Tag, embedded: TagEmbedded }`
   *
   * @example
   * ```typescript
   * const { tag, embedded } = await tags.getByCollection(
   *   'NFC-001', { collectionId: 'coll_123', embed: 'product,proof' }
   * )
   * const product = embedded.products?.[tag.productId!]
   * const proof   = embedded.proofs?.[tag.proofId!]
   * ```
   */
  export async function getByCollection(tagId: string, params: { collectionId: string; embed?: string }
  ): Promise<PublicGetTagResponse> {
    checkArgs("tags.getByCollection(tagId, { collectionId, embed })", arguments, true)
    const { collectionId, embed } = params
    const q = new URLSearchParams()
    if (embed) q.append('embed', embed)
    const qs = q.toString()
    const path = `/public/collection/${encodeURIComponent(collectionId)}/tags/${encodeURIComponent(tagId)}${qs ? `?${qs}` : ''}`
    return request<PublicGetTagResponse>(path)
  }

  /**
   * Batch tag lookup via POST (public).
   *
   * `POST /public/collection/:collectionId/tags/lookup`
   *
   * Tags not belonging to this collection are filtered out silently.
   * Returns deduplicated embedded objects alongside the tag array.
   *
   * @param collectionId - Collection context
   * @param data - `{ tagIds: string[], embed?: string }`, plus `limit` (default 50) and `cursor`
   * @returns `{ items: Tag[], nextCursor: string | null, count: number, embedded: TagEmbedded }`:
   *   the tags found, a page at a time
   *
   * @example
   * ```typescript
   * const tagIds = ['NFC-001', 'NFC-002', 'NFC-003']
   * // Every tag found comes back in the one answer: a look-up is never paged.
   * const { items, embedded } = await tags.resolve({ collectionId: 'coll_123', tagIds, embed: 'product,proof' })
   * ```
   */
  export async function resolve(params: { collectionId: string } & LookupTagsRequest
  ): Promise<TagLookupResponse> {
    checkArgs("tags.resolve({ collectionId, … })", arguments, false)
    const { collectionId, ...data } = params
    const path = `/public/collection/${encodeURIComponent(collectionId)}/tags/lookup`
    return post<TagLookupResponse>(path, data)
  }

  /**
   * Reverse lookup by ref via GET (public).
   *
   * `GET /public/collection/:collectionId/tags/by-ref?refType=container&refId=<uuid>&embed=ref`
   *
   * @param collectionId - Collection context
   * @param params - `refType` and `refId` are required; `embed` is optional; plus `limit` (default 50) and `cursor`
   * @returns `{ items: Tag[], nextCursor: string | null, embedded: TagEmbedded }`: the linked tags, a page at a time
   *
   * @example
   * ```typescript
   * const { items: linked, embedded, nextCursor } = await tags.byRef({
   *   collectionId: 'coll_123',
   *   refType: 'container',
   *   refId:   'container-uuid',
   *   embed:   'container',
   *   limit:   50,
   * })
   * const container = embedded.containers?.[containerId]
   * ```
   */
  export async function byRef(named: { collectionId: string } & ReverseTagLookupParams
  ): Promise<ByRefResponse> {
    checkArgs("tags.byRef({ collectionId, … })", arguments, false)
    const { collectionId, ...params } = named
    const qs = listQuery({ refType: params.refType, refId: params.refId, embed: params.embed, limit: params.limit, cursor: params.cursor })
    const path = `/public/collection/${encodeURIComponent(collectionId)}/tags/by-ref${qs}`
    return request<ByRefResponse>(path)
  }

  /**
   * Reverse lookup by ref via POST (public).
   *
   * `POST /public/collection/:collectionId/tags/by-ref`
   *
   * @param collectionId - Collection context
   * @param data - `{ refType, refId, embed? }`, plus `limit` (default 50) and `cursor`
   * @returns `{ items: Tag[], nextCursor: string | null, embedded: TagEmbedded }`: the linked tags, a page at a time
   *
   * @example
   * ```typescript
   * const { items: linked, embedded, nextCursor } = await tags.byRefPost({
   *   collectionId: 'coll_123',
   *   refType: 'container',
   *   refId:   'container-uuid',
   *   embed:   'container',
   *   limit:   50,
   * })
   * ```
   */
  export async function byRefPost(params: { collectionId: string } & ByRefRequest
  ): Promise<ByRefResponse> {
    checkArgs("tags.byRefPost({ collectionId, … })", arguments, false)
    const { collectionId, ...data } = params
    const path = `/public/collection/${encodeURIComponent(collectionId)}/tags/by-ref`
    return post<ByRefResponse>(path, data)
  }

  /**
   * The calls that need an admin sign-in: the business's own view and actions (Studio, an app's admin
   * screens, server functions). They fail for anyone else.
   */
  export namespace admin {
    // ============================================================================
    // Admin Endpoints
    // ============================================================================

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
    export async function create(params: { collectionId: string } & CreateTagRequest
    ): Promise<CreateTagResponse> {
      checkArgs("tags.admin.create({ collectionId, … })", arguments, false)
      const { collectionId, ...data } = params
      const path = `/admin/collection/${encodeURIComponent(collectionId)}/tags`
      return post<CreateTagResponse>(path, data)
    }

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
    export async function createBatch(params: { collectionId: string } & BatchCreateTagRequest
    ): Promise<BatchCreateResult> {
      checkArgs("tags.admin.createBatch({ collectionId, … })", arguments, false)
      const { collectionId, ...data } = params
      const path = `/admin/collection/${encodeURIComponent(collectionId)}/tags/batch`
      return post<BatchCreateResult>(path, data)
    }

    /**
     * Get a single tag by `tagId` (admin).
     *
     * @param collectionId - Collection context
     * @param tagId - Physical tag identifier
     * @returns Full `Tag` record
     */
    export async function get(tagId: string, params: { collectionId: string }
    ): Promise<GetTagResponse> {
      checkArgs("tags.admin.get(tagId, { collectionId })", arguments, true)
      const { collectionId } = params
      const path = `/admin/collection/${encodeURIComponent(collectionId)}/tags/${encodeURIComponent(tagId)}`
      return request<GetTagResponse>(path)
    }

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
     */
    export async function update(tagId: string, params: { collectionId: string } & UpdateTagRequest
    ): Promise<UpdateTagResponse> {
      checkArgs("tags.admin.update(tagId, { collectionId, … })", arguments, true)
      const { collectionId, ...data } = params
      const path = `/admin/collection/${encodeURIComponent(collectionId)}/tags/${encodeURIComponent(tagId)}`
      return put<UpdateTagResponse>(path, data)
    }

    /**
     * Delete a tag (admin).
     *
     * Permanently removes the tag from the per-org shard and the shared index.
     *
     * @param collectionId - Collection context
     * @param tagId - Physical tag identifier
     * @returns `{ success: true }`
     */
    export async function remove(tagId: string, params: { collectionId: string }
    ): Promise<Deleted> {
      checkArgs("tags.admin.remove(tagId, { collectionId })", arguments, true)
      const { collectionId } = params
      const path = `/admin/collection/${encodeURIComponent(collectionId)}/tags/${encodeURIComponent(tagId)}`
      return del<Deleted>(path)
    }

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
    export async function list(named: { collectionId: string } & ListTagsRequest
    ): Promise<ListResult<Tag>> {
      checkArgs("tags.admin.list({ collectionId, … })", arguments, false)
      const { collectionId, ...params } = named
      const qs = listQuery({
        limit:     params?.limit || undefined,
        cursor:    params?.cursor,
        productId: params?.productId,
        variantId: params?.variantId,
        batchId:   params?.batchId,
        refType:   params?.refType,
        refId:     params?.refId,
      })
      const path = `/admin/collection/${encodeURIComponent(collectionId)}/tags${qs}`
      return request<ListResult<Tag>>(path)
    }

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
    export async function byRef(named: { collectionId: string } & ReverseTagLookupParams
    ): Promise<ListResult<Tag>> {
      checkArgs("tags.admin.byRef({ collectionId, … })", arguments, false)
      const { collectionId, ...params } = named
      const qs = listQuery({ refType: params.refType, refId: params.refId, limit: params.limit, cursor: params.cursor })
      const path = `/admin/collection/${encodeURIComponent(collectionId)}/tags/by-ref${qs}`
      return request<ListResult<Tag>>(path)
    }
  }

  /**
   * The admin functions or the public ones, by the `isAdmin` the host passed in:
   * `tags.adminIf(isAdmin).byRef(…)`. Always admin is `tags.admin.byRef(…)`; always public is
   * `tags.byRef(…)`. Only functions both have can be called through it. It makes no request.
   */
  export function adminIf(isAdmin: true): typeof admin
  export function adminIf(isAdmin: false): typeof tags
  export function adminIf(isAdmin: boolean): typeof admin | typeof tags
  export function adminIf(isAdmin: boolean): typeof admin | typeof tags {
    return pickAdmin('tags', isAdmin, admin, tags)
  }
}
