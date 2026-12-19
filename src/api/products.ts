import { checkArgs, checkNotSearch, searchBody } from "../args"
import type { StandardQuery, QueryResult, QueryDescription } from "../types/query"
import { del, post, put, request } from "../http"
import {
  JsonValue,
  ProductClaimCreateRequestBody,
  ProductCreateRequest,
  ProductSearchMeta,
  ProductSearchRequest,
  Product,
  AdminProduct,
  ProductUpdateRequest,
} from "../types/product"
import type { Asset, AdminAsset } from "../types/asset"
import type { ListResult, ListOptions } from "../types/list"
import { listQuery } from "../list"
import type { Deleted } from "../types/common"
import { pickAdmin } from "../adminIf"

/** The search's own words: none of them is part of the standard query, so one in `products.admin.query` is a call that means the search. */
const SEARCH_WORDS = ['q', 'query', 'filter', 'includeDeleted', 'createdAt', 'updatedAt', 'page', 'sort']

/** The products in a collection: read them (public), and create, change, search and query them (admin). */
export namespace products {
  /**
   * One product, as a visitor sees it (public). The business's own view, with the fields visitors don't get,
   * is `products.admin.get`.
   */
  export async function get(productId: string, params: { collectionId: string }): Promise<Product> {
    checkArgs("products.get(productId, { collectionId })", arguments, true)
    const { collectionId } = params
    return _get(false, collectionId, productId)
  }

  async function _get(admin: boolean, collectionId: string, productId: string): Promise<AdminProduct> {
    const base = admin ? '/admin' : '/public'
    const path = `${base}/collection/${encodeURIComponent(collectionId)}/products/${encodeURIComponent(productId)}`
    return request<AdminProduct>(path)
  }

  /**
   * The products in a collection, a page at a time. For searching, filtering and sorting use
   * `products.search`.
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
  export async function list(params: { collectionId: string } & (ListOptions & { expand?: Array<'facets'> })): Promise<ListResult<Product>> {
    checkArgs("products.list({ collectionId, … })", arguments, false)
    const { collectionId, ...options } = params
    return _list(false, collectionId, options)
  }

  async function _list(admin: boolean, collectionId: string, options: ListOptions & { expand?: Array<'facets'> } = {}): Promise<ListResult<AdminProduct>> {
    const base = admin ? '/admin' : '/public'
    const qs = listQuery({ limit: options.limit, cursor: options.cursor, expand: options.expand })
    const path = `${base}/collection/${encodeURIComponent(collectionId)}/products${qs}`
    return request<ListResult<AdminProduct>>(path)
  }

  /**
   * Search products in a collection: free text, the product filters, sorting and paging. Public by
   * default; `products.admin.search` is the same call as the business.
   * POST /public/collection/:collectionId/products/search
   *
   * @param collectionId - Identifier of the parent collection
   * @param body - `q` (search text), `orderBy`, `createdAt` / `updatedAt` (date ranges), `expand: ['facets']`
   *   and the other filters in `filter`, plus `limit` (default 50) and `cursor` for paging
   * @param admin - When `true`, targets the `/admin` endpoint (requires an
   *   authenticated admin context). Defaults to `false`, which targets the
   *   `/public` endpoint — consistent with `get`, `list`, and `listAssets`.
   * @returns Promise resolving to `{ items, nextCursor, count?, meta? }`: the matching products, the cursor
   *   for the next page (null on the last), how many match in all where the server counted, and `meta`
   *   (how the query was run)
   *
   * @example
   * ```typescript
   * // Public search (default)
   * const { items, nextCursor, count } = await products.search({ collectionId, q: 'cabernet', limit: 20 })
   *
   * // The next page: the same search with the cursor
   * if (nextCursor) {
   *   await products.search({ collectionId, q: 'cabernet', limit: 20, cursor: nextCursor })
   * }
   *
   * // Newest first, created this month, active only, with full facet values
   * await products.search({
   *   collectionId,
   *   orderBy: [{ createdAt: 'desc' }],
   *   createdAt: { gte: '2026-11-01T00:00:00Z', lte: '2026-11-30T23:59:59Z' },
   *   filter: { status: ['active'] },
   *   expand: ['facets'],
   * })
   *
   * // As the business
   * await products.admin.search({ collectionId, q: 'cabernet' })
   * ```
   */
  export async function search(params: { collectionId: string } & ProductSearchRequest): Promise<ListResult<Product> & { meta?: ProductSearchMeta }> {
    checkArgs("products.search({ collectionId, … })", arguments, false)
    const { collectionId, ...body } = params
    return _search(false, collectionId, body)
  }

  async function _search(admin: boolean, collectionId: string, body: ProductSearchRequest): Promise<ListResult<AdminProduct> & { meta?: ProductSearchMeta }> {
    const base = admin ? '/admin' : '/public'
    const path = `${base}/collection/${encodeURIComponent(collectionId)}/products/search`
    return post<ListResult<AdminProduct> & { meta?: ProductSearchMeta }>(path, searchBody(`products.${admin ? 'admin.' : ''}search({ collectionId, q?, filter?, … })`, body))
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
  export async function listAssets(params: { collectionId: string; productId: string } & ListOptions): Promise<ListResult<Asset>> {
    checkArgs("products.listAssets({ collectionId, productId, … })", arguments, false)
    const { collectionId, productId, ...options } = params
    return _listAssets(false, collectionId, productId, options)
  }

  async function _listAssets(admin: boolean, collectionId: string, productId: string, options: ListOptions = {}): Promise<ListResult<AdminAsset>> {
    const base = admin ? '/admin' : '/public'
    const path = `${base}/collection/${encodeURIComponent(collectionId)}/products/${encodeURIComponent(productId)}/asset${listQuery({ limit: options.limit, cursor: options.cursor })}`
    return request<ListResult<AdminAsset>>(path)
  }

  /** Look up a claim on a product by the claim's id (public). */
  export async function getByClaim(claimId: string, params: { collectionId: string; productId: string }
  ): Promise<unknown> {
    checkArgs("products.getByClaim(claimId, { collectionId, productId })", arguments, true)
    const { collectionId, productId } = params
    const path = `/public/collection/${encodeURIComponent(collectionId)}/products/${encodeURIComponent(productId)}/lookupClaim/${encodeURIComponent(claimId)}`
    return request<unknown>(path)
  }

  /** Create a claim on a product (public). */
  export async function createClaim(params: { collectionId: string; productId: string } & ProductClaimCreateRequestBody
  ): Promise<unknown> {
    checkArgs("products.createClaim({ collectionId, productId, … })", arguments, false)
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
    export async function get(productId: string, params: { collectionId: string }): Promise<AdminProduct> {
      checkArgs("products.admin.get(productId, { collectionId })", arguments, true)
      const { collectionId } = params
      return _get(true, collectionId, productId)
    }

    /** {@link products.list} through the admin route. */
    export async function list(params: { collectionId: string } & (ListOptions & { expand?: Array<'facets'> })): Promise<ListResult<AdminProduct>> {
      checkArgs("products.admin.list({ collectionId, … })", arguments, false)
      const { collectionId, ...options } = params
      return _list(true, collectionId, options)
    }

    /** {@link products.search} through the admin route. */
    export async function search(params: { collectionId: string } & ProductSearchRequest): Promise<ListResult<AdminProduct> & { meta?: ProductSearchMeta }> {
      checkArgs("products.admin.search({ collectionId, … })", arguments, false)
      const { collectionId, ...body } = params
      return _search(true, collectionId, body)
    }

    /** {@link products.listAssets} through the admin route. */
    export async function listAssets(params: { collectionId: string; productId: string } & ListOptions): Promise<ListResult<AdminAsset>> {
      checkArgs("products.admin.listAssets({ collectionId, productId, … })", arguments, false)
      const { collectionId, productId, ...options } = params
      return _listAssets(true, collectionId, productId, options)
    }

    /** Create a product (admin only). */
    export async function create(params: { collectionId: string } & ProductCreateRequest
    ): Promise<AdminProduct> {
      checkArgs("products.admin.create({ collectionId, … })", arguments, false)
      const { collectionId, ...data } = params
      const path = `/admin/collection/${encodeURIComponent(collectionId)}/products`
      return post<AdminProduct>(path, data)
    }

    /** Change a product (admin only). */
    export async function update(productId: string, params: { collectionId: string } & ProductUpdateRequest
    ): Promise<AdminProduct> {
      checkArgs("products.admin.update(productId, { collectionId, … })", arguments, true)
      const { collectionId, ...data } = params
      const path = `/admin/collection/${encodeURIComponent(collectionId)}/products/${encodeURIComponent(productId)}`
      return put<AdminProduct>(path, data)
    }

    /** Delete a product (admin only). */
    export async function remove(productId: string, params: { collectionId: string }
    ): Promise<Deleted> {
      checkArgs("products.admin.remove(productId, { collectionId })", arguments, true)
      const { collectionId } = params
      const path = `/admin/collection/${encodeURIComponent(collectionId)}/products/${encodeURIComponent(productId)}`
      return del<Deleted>(path)
    }

    /**
     * The standard query on products (admin only): `where`, `orderBy`, `select`, `count`, `groupBy`,
     * `aggregates` and `expand`, the same as on every resource that has `query` (docs/standard-query.md).
     * For free text and the product filters visitors use, see `products.search`.
     * POST /admin/collection/:collectionId/products/query
     *
     * Until 3.0.0-alpha.13 this name was the search. A call that still passes the search's own words
     * (`q`, `filter`, `includeDeleted`, `createdAt`, `updatedAt`) throws before anything is sent.
     *
     * Fields: id, name, description, sku, gtin, schemaType, status, sortOrder, createdAt, updatedAt,
     * facets. Facets are filtered by key: the facet by its key or name, the value by its key or name.
     *
     * ```typescript
     * await products.admin.query({
     *   collectionId,
     *   where: { facets: { brand: 'Breville', category: { in: ['Toasters', 'Kettles'] } }, status: 'active' },
     *   select: ['id', 'name', 'sku'], count: true,
     * })
     * ```
     */
    export async function query(params: { collectionId: string } & StandardQuery
    ): Promise<QueryResult> {
      checkArgs("products.admin.query({ collectionId, … })", arguments, false)
      checkNotSearch('products.admin.query', 'products.search', params, SEARCH_WORDS)
      const { collectionId, ...body } = params
      const path = `/admin/collection/${encodeURIComponent(collectionId)}/products/query`
      return post<QueryResult>(path, body)
    }

    /**
     * What a products standard query can use: its fields and what each can filter, sort, group or total.
     * GET /admin/collection/:collectionId/products/query
     */
    export async function queryFields(params: { collectionId: string }): Promise<QueryDescription> {
      checkArgs("products.admin.queryFields({ collectionId })", arguments, false)
      const { collectionId } = params
      const path = `/admin/collection/${encodeURIComponent(collectionId)}/products/query`
      return request<QueryDescription>(path)
    }

    /**
     * Make a new product as a copy of this one, without its GTINs; `data.newProductId` chooses the copy's id
     * (admin only).
     */
    export async function clone(productId: string, params: { collectionId: string; data?: Record<string, JsonValue> }
    ): Promise<AdminProduct> {
      checkArgs("products.admin.clone(productId, { collectionId, data })", arguments, true)
      const { collectionId, data: body = {} } = params
      const path = `/admin/collection/${encodeURIComponent(collectionId)}/products/${encodeURIComponent(productId)}/clone`
      return post<AdminProduct>(path, body)
    }

    /** Create a claim window on a product (admin only). */
    export async function createClaimWindow(params: { collectionId: string; productId: string; data: Record<string, JsonValue> }
    ): Promise<unknown> {
      checkArgs("products.admin.createClaimWindow({ collectionId, productId, data })", arguments, false)
      const { collectionId, productId, data: body } = params
      const path = `/admin/collection/${encodeURIComponent(collectionId)}/products/${encodeURIComponent(productId)}/claimWindow`
      return post<unknown>(path, body)
    }

    /** Change a claim window on a product (admin only). */
    export async function updateClaimWindow(claimId: string, params: { collectionId: string; productId: string; data: Record<string, JsonValue> }
    ): Promise<unknown> {
      checkArgs("products.admin.updateClaimWindow(claimId, { collectionId, productId, data })", arguments, true)
      const { collectionId, productId, data: body } = params
      const path = `/admin/collection/${encodeURIComponent(collectionId)}/products/${encodeURIComponent(productId)}/claimWindow/${encodeURIComponent(claimId)}`
      return put<unknown>(path, body)
    }

    /**
     * Does nothing now (admin only). It used to re-read who owns the product's items from a blockchain, and that
     * look-up is switched off, so the route only answers `{ success: true }`. It never returned the product.
     */
    export async function refresh(productId: string, params: { collectionId: string }
    ): Promise<{ success: true }> {
      checkArgs("products.admin.refresh(productId, { collectionId })", arguments, true)
      const { collectionId } = params
      const path = `/admin/collection/${encodeURIComponent(collectionId)}/products/${encodeURIComponent(productId)}/refresh`
      return request<{ success: true }>(path)
    }

    /** Serial codes for a product: `count` of them, starting at `startIndex` (admin only). */
    export async function listSerials(params: { collectionId: string; productId: string; startIndex?: number; count?: number }
    ): Promise<string[]> {
      checkArgs("products.admin.listSerials({ collectionId, productId, startIndex, count })", arguments, false)
      const { collectionId, productId, startIndex = 0, count = 10 } = params
      const queryParams = new URLSearchParams({
        startIndex: startIndex.toString(),
        count: count.toString(),
      })
      const path = `/admin/collection/${encodeURIComponent(collectionId)}/products/${encodeURIComponent(productId)}/getSN?${queryParams}`
      return request<string[]>(path)
    }

    /** Look up a serial code on a product. Null when the code isn't one of the product's (admin only). */
    export async function getBySerial(codeId: string, params: { collectionId: string; productId: string }
    ): Promise<number | null> {
      checkArgs("products.admin.getBySerial(codeId, { collectionId, productId })", arguments, true)
      const { collectionId, productId } = params
      const path = `/admin/collection/${encodeURIComponent(collectionId)}/products/${encodeURIComponent(productId)}/lookupSN/${encodeURIComponent(codeId)}`
      return request<number | null>(path)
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