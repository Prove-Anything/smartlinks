import { checkArgs } from "../args"
import { request, post, put, del } from "../http"
import {
  Crate,
  GetCrateResponse,
  CreateCrateRequest,
  CreateCrateResponse,
  UpdateCrateRequest,
  UpdateCrateResponse,
  ListCratesRequest
} from "../types/crate"
import type { ListResult } from "../types/list"
import { listQuery } from "../list"
import type { Deleted } from "../types/common"

/**
 * Crate Management API
 * 
 * Manage crates (containers for tags/products) within collections.
 */
export namespace crates {

  /**
   * The calls that need an admin sign-in: the business's own view and actions (Studio, an app's admin
   * screens, server functions). They fail for anyone else.
   */
  export namespace admin {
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
    export async function list(named: { collectionId: string } & ListCratesRequest
    ): Promise<ListResult<Crate>> {
      checkArgs("crates.admin.list({ collectionId, … })", arguments, false)
      const { collectionId, ...params } = named
      const query = listQuery({
        limit: params?.limit || undefined,
        cursor: params?.cursor,
        includeDeleted: params?.includeDeleted ? 'true' : undefined,
      })
      const path = `/admin/collection/${encodeURIComponent(collectionId)}/crate${query}`
      return request<ListResult<Crate>>(path)
    }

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
    export async function get(crateId: string, params: { collectionId: string }
    ): Promise<GetCrateResponse> {
      checkArgs("crates.admin.get(crateId, { collectionId })", arguments, true)
      const { collectionId } = params
      const path = `/admin/collection/${encodeURIComponent(collectionId)}/crate/${encodeURIComponent(crateId)}`
      return request<GetCrateResponse>(path)
    }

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
    export async function create(params: { collectionId: string } & CreateCrateRequest
    ): Promise<CreateCrateResponse> {
      checkArgs("crates.admin.create({ collectionId, … })", arguments, false)
      const { collectionId, ...data } = params
      const path = `/admin/collection/${encodeURIComponent(collectionId)}/crate`
      return post<CreateCrateResponse>(path, data)
    }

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
    export async function update(crateId: string, params: { collectionId: string } & UpdateCrateRequest
    ): Promise<UpdateCrateResponse> {
      checkArgs("crates.admin.update(crateId, { collectionId, … })", arguments, true)
      const { collectionId, ...data } = params
      const path = `/admin/collection/${encodeURIComponent(collectionId)}/crate/${encodeURIComponent(crateId)}`
      return put<UpdateCrateResponse>(path, data)
    }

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
    export async function remove(crateId: string, params: { collectionId: string }
    ): Promise<Deleted> {
      checkArgs("crates.admin.remove(crateId, { collectionId })", arguments, true)
      const { collectionId } = params
      const path = `/admin/collection/${encodeURIComponent(collectionId)}/crate/${encodeURIComponent(crateId)}`
      return del<Deleted>(path)
    }
  }
}