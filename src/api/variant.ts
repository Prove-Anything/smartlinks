// src/api/variant.ts
import { checkArgs } from "../args"
import { pickAdmin } from "../adminIf"
import { request, post, put, del } from "../http"
import { AdminVariant, Variant, VariantInput, VariantUpdateInput } from "../types/variant"
import type { ListResult, ListOptions } from "../types/list"
import { listQuery } from "../list"
import type { Deleted } from "../types/common"

/** Variants of a product: a size or colour, with its own data and serial codes. */
export namespace variants {

  // Public read-only operation
  /**
   * Get a single variant by ID for a collection and product (public endpoint).
   * @param collectionId - Identifier of the parent collection
   * @param productId - Identifier of the parent product
   * @param variantId - Identifier of the variant
   * @returns Promise resolving to a Variant object
   * @throws ErrorResponse if the request fails
   */
  export async function get(variantId: string, params: { collectionId: string; productId: string }
  ): Promise<Variant> {
    checkArgs("variants.get(variantId, { collectionId, productId })", arguments, true)
    const { collectionId, productId } = params
    const path = `/public/collection/${encodeURIComponent(
      collectionId
    )}/product/${encodeURIComponent(
      productId
    )}/variant/${encodeURIComponent(variantId)}`
    return request<Variant>(path)
  }

  /**
   * The calls that need an admin sign-in: the business's own view and actions (Studio, an app's admin
   * screens, server functions). They fail for anyone else.
   */
  export namespace admin {
    // Admin CRUD operations
    /**
     * Get a single variant by ID for a collection and product (admin only).
     * @param collectionId - Identifier of the parent collection
     * @param productId - Identifier of the parent product
     * @param variantId - Identifier of the variant
     * @returns Promise resolving to a AdminVariant object
     * @throws ErrorResponse if the request fails
     */
    export async function get(variantId: string, params: { collectionId: string; productId: string }
    ): Promise<AdminVariant> {
      checkArgs("variants.admin.get(variantId, { collectionId, productId })", arguments, true)
      const { collectionId, productId } = params
      const path = `/admin/collection/${encodeURIComponent(
      collectionId
    )}/product/${encodeURIComponent(
      productId
    )}/variant/${encodeURIComponent(variantId)}`
      return request<AdminVariant>(path)
    }

    /**
     * List the variants for a collection and product (admin only), 50 at a time unless you give a
     * `limit` (at most 1000). Pass `nextCursor` back as `cursor` for the next page; `null` means that
     * was the last one.
     * @param collectionId - Identifier of the parent collection
     * @param productId - Identifier of the parent product
     * @param options - Paging: `limit` and `cursor`
     * @returns Promise resolving to `{ items: AdminVariant[], nextCursor, count }`
     * @throws ErrorResponse if the request fails
     *
     * @example
     * ```typescript
     * let page = await variants.admin.list({ collectionId: 'coll_123', productId: 'prod_456', limit: 100 })
     * page.items.map((v) => v.name)
     * while (page.nextCursor) page = await variants.admin.list({ collectionId: 'coll_123', productId: 'prod_456', limit: 100, cursor: page.nextCursor })
     * ```
     */
    export async function list(params: { collectionId: string; productId: string } & ListOptions
    ): Promise<ListResult<AdminVariant>> {
      checkArgs("variants.admin.list({ collectionId, productId, … })", arguments, false)
      const { collectionId, productId, ...options } = params
      const path = `/admin/collection/${encodeURIComponent(
      collectionId
    )}/product/${encodeURIComponent(productId)}/variant${listQuery({ limit: options.limit, cursor: options.cursor })}`
      return request<ListResult<AdminVariant>>(path)
    }

    /**
     * Create a new variant for a collection and product (admin only).
     * @param collectionId - Identifier of the parent collection
     * @param productId - Identifier of the parent product
     * @param data - Variant creation data
     * @returns Promise resolving to a AdminVariant object
     * @throws ErrorResponse if the request fails
     */
    export async function create(params: { collectionId: string; productId: string } & VariantInput
    ): Promise<AdminVariant> {
      checkArgs("variants.admin.create({ collectionId, productId, … })", arguments, false)
      const { collectionId, productId, ...data } = params
      const path = `/admin/collection/${encodeURIComponent(
      collectionId
    )}/product/${encodeURIComponent(productId)}/variant`
      return post<AdminVariant>(path, data)
    }

    /**
     * Update a variant for a collection and product (admin only).
     * @param collectionId - Identifier of the parent collection
     * @param productId - Identifier of the parent product
     * @param variantId - Identifier of the variant
     * @param data - Variant update data
     * @returns Promise resolving to a AdminVariant object
     * @throws ErrorResponse if the request fails
     *
     * **Merges:** `admin` is merged into the stored one, key by key (one level), and so is any key the variant has no field of its own for. Every other field you send replaces what was there.
     */
    export async function update(variantId: string, params: { collectionId: string; productId: string } & VariantUpdateInput
    ): Promise<AdminVariant> {
      checkArgs("variants.admin.update(variantId, { collectionId, productId, … })", arguments, true)
      const { collectionId, productId, ...data } = params
      const path = `/admin/collection/${encodeURIComponent(
      collectionId
    )}/product/${encodeURIComponent(
      productId
    )}/variant/${encodeURIComponent(variantId)}`
      return put<AdminVariant>(path, data)
    }

    /**
     * Delete a variant for a collection and product (admin only).
     * @param collectionId - Identifier of the parent collection
     * @param productId - Identifier of the parent product
     * @param variantId - Identifier of the variant
     * @returns Promise resolving to `{ id, deleted: true }`
     * @throws ErrorResponse if the request fails
     */
    export async function remove(variantId: string, params: { collectionId: string; productId: string }
    ): Promise<Deleted> {
      checkArgs("variants.admin.remove(variantId, { collectionId, productId })", arguments, true)
      const { collectionId, productId } = params
      const path = `/admin/collection/${encodeURIComponent(
      collectionId
    )}/product/${encodeURIComponent(
      productId
    )}/variant/${encodeURIComponent(variantId)}`
      return del<Deleted>(path)
    }

    /**
     * Get serial numbers for a variant (admin only).
     * @param collectionId - Identifier of the parent collection
     * @param productId - Identifier of the parent product
     * @param variantId - Identifier of the variant
     * @param startIndex - Not used: the codes always carry on from the variant's own counter
     * @param count - Number of serial codes to hand out (default: 10)
     * @returns Promise resolving to the new codes, in order. Every call gives codes never given before.
     * @throws ErrorResponse if the request fails
     */
    export async function listSerials(params: { collectionId: string; productId: string; variantId: string; startIndex?: number; count?: number }
    ): Promise<string[]> {
      checkArgs("variants.admin.listSerials({ collectionId, productId, variantId, startIndex, count })", arguments, false)
      const { collectionId, productId, variantId, startIndex = 0, count = 10 } = params
      const queryParams = new URLSearchParams({
        startIndex: startIndex.toString(),
        count: count.toString()
      })
      const path = `/admin/collection/${encodeURIComponent(collectionId)}/product/${encodeURIComponent(productId)}/variant/${encodeURIComponent(variantId)}/getSN?${queryParams}`
      return request<string[]>(path)
    }

    /**
     * Look up a serial number by code for a variant (admin only).
     * @param collectionId - Identifier of the parent collection
     * @param productId - Identifier of the parent product
     * @param variantId - Identifier of the variant
     * @param codeId - The serial number code to look up
     * @returns Promise resolving to the code's place in the series (1 = the first code handed out), or
     *   null when it is not one of this variant's codes
     * @throws ErrorResponse if the request fails
     */
    export async function getBySerial(codeId: string, params: { collectionId: string; productId: string; variantId: string }
    ): Promise<number | null> {
      checkArgs("variants.admin.getBySerial(codeId, { collectionId, productId, variantId })", arguments, true)
      const { collectionId, productId, variantId } = params
      const path = `/admin/collection/${encodeURIComponent(collectionId)}/product/${encodeURIComponent(productId)}/variant/${encodeURIComponent(variantId)}/lookupSN/${encodeURIComponent(codeId)}`
      return request<number | null>(path)
    }
  }

  /**
   * The admin functions or the public ones, by the `isAdmin` the host passed in:
   * `variants.adminIf(isAdmin).get(…)`. Always admin is `variants.admin.get(…)`; always public is
   * `variants.get(…)`. Only functions both have can be called through it. It makes no request.
   */
  export function adminIf(isAdmin: true): typeof admin
  export function adminIf(isAdmin: false): typeof variants
  export function adminIf(isAdmin: boolean): typeof admin | typeof variants
  export function adminIf(isAdmin: boolean): typeof admin | typeof variants {
    return pickAdmin('variants', isAdmin, admin, variants)
  }
}
