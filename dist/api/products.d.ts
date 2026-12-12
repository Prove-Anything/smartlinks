import type { StandardQuery, QueryResult, QueryDescription } from "../types/query.js";
import { JsonValue, ProductClaimCreateRequestBody, ProductCreateRequest, ProductQueryMeta, ProductQueryRequest, Product, AdminProduct, ProductUpdateRequest } from "../types/product.js";
import type { Asset, AdminAsset } from "../types/asset.js";
import type { ListResult, ListOptions } from "../types/list.js";
import type { Deleted } from "../types/common.js";
export declare namespace products {
    function get(productId: string, params: {
        collectionId: string;
    }): Promise<Product>;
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
    function list(params: {
        collectionId: string;
    } & (ListOptions & {
        expand?: Array<'facets'>;
    })): Promise<ListResult<Product>>;
    function create(params: {
        collectionId: string;
    } & ProductCreateRequest): Promise<AdminProduct>;
    function update(productId: string, params: {
        collectionId: string;
    } & ProductUpdateRequest): Promise<AdminProduct>;
    function remove(productId: string, params: {
        collectionId: string;
    }): Promise<Deleted>;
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
    function query(params: {
        collectionId: string;
    } & ProductQueryRequest): Promise<ListResult<Product> & {
        meta?: ProductQueryMeta;
    }>;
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
    function standardQuery(params: {
        collectionId: string;
    } & StandardQuery): Promise<QueryResult>;
    /**
     * What a products standard query can use: its fields and what each can filter, sort, group or total.
     * GET /admin/collection/:collectionId/products/standard/query
     */
    function standardQueryFields(params: {
        collectionId: string;
    }): Promise<QueryDescription>;
    function clone(productId: string, params: {
        collectionId: string;
        data?: Record<string, JsonValue>;
    }): Promise<AdminProduct>;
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
    function listAssets(params: {
        collectionId: string;
        productId: string;
    } & ListOptions): Promise<ListResult<Asset>>;
    function createClaimWindow(params: {
        collectionId: string;
        productId: string;
        data: Record<string, JsonValue>;
    }): Promise<unknown>;
    function updateClaimWindow(claimId: string, params: {
        collectionId: string;
        productId: string;
        data: Record<string, JsonValue>;
    }): Promise<unknown>;
    function refresh(productId: string, params: {
        collectionId: string;
    }): Promise<AdminProduct>;
    function listSerials(params: {
        collectionId: string;
        productId: string;
        startIndex?: number;
        count?: number;
    }): Promise<string[]>;
    function getBySerial(codeId: string, params: {
        collectionId: string;
        productId: string;
    }): Promise<number | null>;
    function publicLookupClaim(claimId: string, params: {
        collectionId: string;
        productId: string;
    }): Promise<unknown>;
    function publicCreateClaim(params: {
        collectionId: string;
        productId: string;
    } & ProductClaimCreateRequestBody): Promise<unknown>;
    /**
     * The same calls through the admin route: the business's own view and actions (Studio, an app's
     * admin screens, server functions). Needs an admin sign-in. The plain functions above are the public ones.
     */
    namespace admin {
        /** {@link products.get} through the admin route. */
        function get(productId: string, params: {
            collectionId: string;
        }): Promise<AdminProduct>;
        /** {@link products.list} through the admin route. */
        function list(params: {
            collectionId: string;
        } & (ListOptions & {
            expand?: Array<'facets'>;
        })): Promise<ListResult<AdminProduct>>;
        /** {@link products.query} through the admin route. */
        function query(params: {
            collectionId: string;
        } & ProductQueryRequest): Promise<ListResult<AdminProduct> & {
            meta?: ProductQueryMeta;
        }>;
        /** {@link products.listAssets} through the admin route. */
        function listAssets(params: {
            collectionId: string;
            productId: string;
        } & ListOptions): Promise<ListResult<AdminAsset>>;
    }
    /**
     * The admin functions or the public ones, by the `isAdmin` the host passed in:
     * `products.adminIf(isAdmin).get(…)`. Always admin is `products.admin.get(…)`; always public is
     * `products.get(…)`. Only functions both have can be called through it. It makes no request.
     */
    function adminIf(isAdmin: true): typeof admin;
    function adminIf(isAdmin: false): typeof products;
    function adminIf(isAdmin: boolean): typeof admin | typeof products;
}
