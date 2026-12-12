import { checkArgs } from "../args"
import type { StandardQuery, QueryResult, QueryDescription } from "../types/query"
import { del, post, put, request } from "../http"
import {
  JsonValue,
  ProductClaimCreateRequestBody,
  ProductCreateRequest,
  ProductQueryMeta,
  ProductQueryRequest,
  ProductResponse,
  ProductUpdateRequest,
} from "../types/product"
import type { AssetResponse } from "../types/asset"
import type { ListResult, ListOptions } from "../types/list"
import { listQuery } from "../list"
import type { Deleted } from "../types/common"
import { pickAdmin } from "../adminIf"

export namespace products {
  export async function get(productId: string, params: { collectionId: string }): Promise<ProductResponse> {
    checkArgs("products.get(productId, { collectionId })", arguments, true)
    const { collectionId } = params
    return _get(false, collectionId, productId)
  }

  async function _get(admin: boolean, collectionId: string, productId: string): Promise<ProductResponse> {
    const base = admin ? '/admin' : '/public'
    const path = `${base}/collection/${encodeURIComponent(collectionId)}/products/${encodeURIComponent(productId)}`
    return request<ProductResponse>(path)
  }

  /**
   * The products in a collection, a page at a time. For searching, filtering and sorting use
   * `products.query`.
   *
   * @param collectionId - Identifier of the parent collection
   * @param admin - When `true`, targets the `/admin` endpoint; otherwise the `/public` one
   * @param options - `limit` (default 50) and `cursor`; `expand: ['facets']` gives each product's facets
   *   as full values instead of their keys
   *
   * @example
   * ```typescript
   * let page = await products.list({ collectionId, limit: 50 })
   * while (page.nextCursor) {
   *   page = await products.list({ collectionId, limit: 50, cursor: page.nextCursor })
   * }
   *
   * // Admin, with full facet values
   * const { items } = await products.admin.list({ collectionId, expand: ['facets'] })
   * ```
   */
  export async function list(params: { collectionId: string } & (ListOptions & { expand?: Array<'facets'> })): Promise<ListResult<ProductResponse>> {
    checkArgs("products.list({ collectionId, … })", arguments, false)
    const { collectionId, ...options } = params
    return _list(false, collectionId, options)
  }

  async function _list(admin: boolean, collectionId: string, options: ListOptions & { expand?: Array<'facets'> } = {}): Promise<ListResult<ProductResponse>> {
    const base = admin ? '/admin' : '/public'
    const qs = listQuery({ limit: options.limit, cursor: options.cursor, expand: options.expand })
    const path = `${base}/collection/${encodeURIComponent(collectionId)}/products${qs}`
    return request<ListResult<ProductResponse>>(path)
  }

  export async function create(params: { collectionId: string } & ProductCreateRequest
  ): Promise<ProductResponse> {
    checkArgs("products.create({ collectionId, … })", arguments, false)
    const { collectionId, ...data } = params
    const path = `/admin/collection/${encodeURIComponent(collectionId)}/products`
    return post<ProductResponse>(path, data)
  }

  export async function update(productId: string, params: { collectionId: string } & ProductUpdateRequest
  ): Promise<ProductResponse> {
    checkArgs("products.update(productId, { collectionId, … })", arguments, true)
    const { collectionId, ...data } = params
    const path = `/admin/collection/${encodeURIComponent(collectionId)}/products/${encodeURIComponent(productId)}`
    return put<ProductResponse>(path, data)
  }

  export async function remove(productId: string, params: { collectionId: string }
  ): Promise<Deleted> {
    checkArgs("products.remove(productId, { collectionId })", arguments, true)
    const { collectionId } = params
    const path = `/admin/collection/${encodeURIComponent(collectionId)}/products/${encodeURIComponent(productId)}`
    return del<Deleted>(path)
  }

  /**
   * Query products in a collection with search, filtering, sorting, and paging.
   *
   * @param collectionId - Identifier of the parent collection
   * @param body - `q` (search text), `orderBy`, `createdAt` / `updatedAt` (date ranges), `expand: ['facets']`
   *   and the other filters in `query`, plus `limit` (default 50) and `cursor` for paging
   * @param admin - When `true`, targets the `/admin` endpoint (requires an
   *   authenticated admin context). Defaults to `false`, which targets the
   *   `/public` endpoint — consistent with `get`, `list`, and `listAssets`.
   * @returns Promise resolving to `{ items, nextCursor, count?, meta? }`: the matching products, the cursor
   *   for the next page (null on the last), how many match in all where the server counted, and `meta`
   *   (how the query was run)
   *
   * @example
   * ```typescript
   * // Public query (default)
   * const { items, nextCursor, count } = await products.query({ collectionId, q: 'cabernet', limit: 20 })
   *
   * // The next page: the same query with the cursor
   * if (nextCursor) {
   *   await products.query({ collectionId, q: 'cabernet', limit: 20, cursor: nextCursor })
   * }
   *
   * // Newest first, created this month, active only, with full facet values
   * await products.query({
   *   collectionId,
   *   orderBy: [{ createdAt: 'desc' }],
   *   createdAt: { gte: '2026-11-01T00:00:00Z', lte: '2026-11-30T23:59:59Z' },
   *   query: { status: ['active'] },
   *   expand: ['facets'],
   * })
   *
   * // Admin query (authenticated)
   * await products.admin.query({ collectionId, q: 'cabernet' })
   * ```
   */
  export async function query(params: { collectionId: string } & ProductQueryRequest): Promise<ListResult<ProductResponse> & { meta?: ProductQueryMeta }> {
    checkArgs("products.query({ collectionId, … })", arguments, false)
    const { collectionId, ...body } = params
    return _query(false, collectionId, body)
  }

  async function _query(admin: boolean, collectionId: string, body: ProductQueryRequest): Promise<ListResult<ProductResponse> & { meta?: ProductQueryMeta }> {
    const base = admin ? '/admin' : '/public'
    const path = `${base}/collection/${encodeURIComponent(collectionId)}/products/query`
    return post<ListResult<ProductResponse> & { meta?: ProductQueryMeta }>(path, body)
  }

  /**
   * The standard query on products (admin only): the one query shape every resource is moving to, with
   * counts, totals and filtering by facet. It sits beside `products.query`, whose own body is unchanged.
   * POST /admin/collection/:collectionId/products/standard/query
   *
   * Fields: id, name, description, sku, gtin, schemaType, status, sortOrder, createdAt, updatedAt,
   * facets. Facets are filtered by key: the facet by its key or name, the value by its key or name.
   *
   * ```typescript
   * await products.standardQuery({
   *   collectionId,
   *   where: { facets: { brand: 'Breville', category: { in: ['Toasters', 'Kettles'] } }, status: 'active' },
   *   select: ['id', 'name', 'sku'], count: true,
   * })
   * ```
   */
  export async function standardQuery(params: { collectionId: string } & StandardQuery
  ): Promise<QueryResult> {
    checkArgs("products.standardQuery({ collectionId, … })", arguments, false)
    const { collectionId, ...body } = params
    const path = `/admin/collection/${encodeURIComponent(collectionId)}/products/standard/query`
    return post<QueryResult>(path, body)
  }

  /**
   * What a products standard query can use: its fields and what each can filter, sort, group or total.
   * GET /admin/collection/:collectionId/products/standard/query
   */
  export async function standardQueryFields(params: { collectionId: string }): Promise<QueryDescription> {
    checkArgs("products.standardQueryFields({ collectionId })", arguments, false)
    const { collectionId } = params
    const path = `/admin/collection/${encodeURIComponent(collectionId)}/products/standard/query`
    return request<QueryDescription>(path)
  }

  export async function clone(productId: string, params: { collectionId: string; data?: Record<string, JsonValue> }
  ): Promise<ProductResponse> {
    checkArgs("products.clone(productId, { collectionId, data })", arguments, true)
    const { collectionId, data: body = {} } = params
    const path = `/admin/collection/${encodeURIComponent(collectionId)}/products/${encodeURIComponent(productId)}/clone`
    return post<ProductResponse>(path, body)
  }

  /**
   * A product's assets (images, documents), a page at a time.
   *
   * @param admin - When `true`, targets the `/admin` endpoint; otherwise the `/public` one
   * @param options - `limit` (default 50) and `cursor`
   *
   * @example
   * ```typescript
   * let page = await products.listAssets({ collectionId, productId, limit: 50 })
   * while (page.nextCursor) {
   *   page = await products.listAssets({ collectionId, productId, limit: 50, cursor: page.nextCursor })
   * }
   * ```
   */
  export async function listAssets(params: { collectionId: string; productId: string } & ListOptions): Promise<ListResult<AssetResponse>> {
    checkArgs("products.listAssets({ collectionId, productId, … })", arguments, false)
    const { collectionId, productId, ...options } = params
    return _listAssets(false, collectionId, productId, options)
  }

  async function _listAssets(admin: boolean, collectionId: string, productId: string, options: ListOptions = {}): Promise<ListResult<AssetResponse>> {
    const base = admin ? '/admin' : '/public'
    const path = `${base}/collection/${encodeURIComponent(collectionId)}/products/${encodeURIComponent(productId)}/asset${listQuery({ limit: options.limit, cursor: options.cursor })}`
    return request<ListResult<AssetResponse>>(path)
  }

  export async function createClaimWindow(params: { collectionId: string; productId: string; data: Record<string, JsonValue> }
  ): Promise<unknown> {
    checkArgs("products.createClaimWindow({ collectionId, productId, data })", arguments, false)
    const { collectionId, productId, data: body } = params
    const path = `/admin/collection/${encodeURIComponent(collectionId)}/products/${encodeURIComponent(productId)}/claimWindow`
    return post<unknown>(path, body)
  }

  export async function updateClaimWindow(claimId: string, params: { collectionId: string; productId: string; data: Record<string, JsonValue> }
  ): Promise<unknown> {
    checkArgs("products.updateClaimWindow(claimId, { collectionId, productId, data })", arguments, true)
    const { collectionId, productId, data: body } = params
    const path = `/admin/collection/${encodeURIComponent(collectionId)}/products/${encodeURIComponent(productId)}/claimWindow/${encodeURIComponent(claimId)}`
    return put<unknown>(path, body)
  }

  export async function refresh(productId: string, params: { collectionId: string }
  ): Promise<ProductResponse> {
    checkArgs("products.refresh(productId, { collectionId })", arguments, true)
    const { collectionId } = params
    const path = `/admin/collection/${encodeURIComponent(collectionId)}/products/${encodeURIComponent(productId)}/refresh`
    return request<ProductResponse>(path)
  }

  export async function listSerials(params: { collectionId: string; productId: string; startIndex?: number; count?: number }
  ): Promise<string[]> {
    checkArgs("products.listSerials({ collectionId, productId, startIndex, count })", arguments, false)
    const { collectionId, productId, startIndex = 0, count = 10 } = params
    const queryParams = new URLSearchParams({
      startIndex: startIndex.toString(),
      count: count.toString(),
    })
    const path = `/admin/collection/${encodeURIComponent(collectionId)}/products/${encodeURIComponent(productId)}/getSN?${queryParams}`
    return request<string[]>(path)
  }

  export async function getBySerial(codeId: string, params: { collectionId: string; productId: string }
  ): Promise<number | null> {
    checkArgs("products.getBySerial(codeId, { collectionId, productId })", arguments, true)
    const { collectionId, productId } = params
    const path = `/admin/collection/${encodeURIComponent(collectionId)}/products/${encodeURIComponent(productId)}/lookupSN/${encodeURIComponent(codeId)}`
    return request<number | null>(path)
  }

  export async function publicLookupClaim(claimId: string, params: { collectionId: string; productId: string }
  ): Promise<unknown> {
    checkArgs("products.publicLookupClaim(claimId, { collectionId, productId })", arguments, true)
    const { collectionId, productId } = params
    const path = `/public/collection/${encodeURIComponent(collectionId)}/products/${encodeURIComponent(productId)}/lookupClaim/${encodeURIComponent(claimId)}`
    return request<unknown>(path)
  }

  export async function publicCreateClaim(params: { collectionId: string; productId: string } & ProductClaimCreateRequestBody
  ): Promise<unknown> {
    checkArgs("products.publicCreateClaim({ collectionId, productId, … })", arguments, false)
    const { collectionId, productId, ...body } = params
    const path = `/public/collection/${encodeURIComponent(collectionId)}/products/${encodeURIComponent(productId)}/createClaim`
    return post<unknown>(path, body)
  }

  /**
   * The same calls through the admin route: the business's own view and actions (Studio, an app's
   * admin screens, server functions). Needs an admin sign-in. The plain functions above are the public ones.
   */
  export namespace admin {
    /** {@link products.get} through the admin route. */
    export async function get(productId: string, params: { collectionId: string }): Promise<ProductResponse> {
      checkArgs("products.admin.get(productId, { collectionId })", arguments, true)
      const { collectionId } = params
      return _get(true, collectionId, productId)
    }

    /** {@link products.list} through the admin route. */
    export async function list(params: { collectionId: string } & (ListOptions & { expand?: Array<'facets'> })): Promise<ListResult<ProductResponse>> {
      checkArgs("products.admin.list({ collectionId, … })", arguments, false)
      const { collectionId, ...options } = params
      return _list(true, collectionId, options)
    }

    /** {@link products.query} through the admin route. */
    export async function query(params: { collectionId: string } & ProductQueryRequest): Promise<ListResult<ProductResponse> & { meta?: ProductQueryMeta }> {
      checkArgs("products.admin.query({ collectionId, … })", arguments, false)
      const { collectionId, ...body } = params
      return _query(true, collectionId, body)
    }

    /** {@link products.listAssets} through the admin route. */
    export async function listAssets(params: { collectionId: string; productId: string } & ListOptions): Promise<ListResult<AssetResponse>> {
      checkArgs("products.admin.listAssets({ collectionId, productId, … })", arguments, false)
      const { collectionId, productId, ...options } = params
      return _listAssets(true, collectionId, productId, options)
    }
  }

  /**
   * The admin functions or the public ones, by the `isAdmin` the host passed in:
   * `products.adminIf(isAdmin).get(…)`. Always admin is `products.admin.get(…)`; always public is
   * `products.get(…)`. Only functions both have can be called through it. It makes no request.
   */
  export function adminIf(isAdmin: true): typeof admin
  export function adminIf(isAdmin: false): typeof products
  export function adminIf(isAdmin: boolean): typeof admin | typeof products
  export function adminIf(isAdmin: boolean): typeof admin | typeof products {
    return pickAdmin('products', isAdmin, admin, products)
  }
}