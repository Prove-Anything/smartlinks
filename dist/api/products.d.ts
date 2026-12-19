import type { StandardQuery, QueryResult, QueryDescription } from "../types/query.js";
import { JsonValue, ProductClaimCreateRequestBody, ProductCreateRequest, ProductSearchMeta, ProductSearchRequest, Product, AdminProduct, ProductUpdateRequest } from "../types/product.js";
import type { Asset, AdminAsset } from "../types/asset.js";
import type { ListResult, ListOptions } from "../types/list.js";
import type { Deleted } from "../types/common.js";
/** The products in a collection: read them (public), and create, change, search and query them (admin). */
export declare namespace products {
    /**
     * One product, as a visitor sees it (public). The business's own view, with the fields visitors don't get,
     * is `products.admin.get`.
     */
    function get(productId: string, params: {
        collectionId: string;
    }): Promise<Product>;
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
    function list(params: {
        collectionId: string;
    } & (ListOptions & {
        expand?: Array<'facets'>;
    })): Promise<ListResult<Product>>;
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
    function search(params: {
        collectionId: string;
    } & ProductSearchRequest): Promise<ListResult<Product> & {
        meta?: ProductSearchMeta;
    }>;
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
    /** Look up a claim on a product by the claim's id (public). */
    function getByClaim(claimId: string, params: {
        collectionId: string;
        productId: string;
    }): Promise<unknown>;
    /** Create a claim on a product (public). */
    function createClaim(params: {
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
        /** {@link products.search} through the admin route. */
        function search(params: {
            collectionId: string;
        } & ProductSearchRequest): Promise<ListResult<AdminProduct> & {
            meta?: ProductSearchMeta;
        }>;
        /** {@link products.listAssets} through the admin route. */
        function listAssets(params: {
            collectionId: string;
            productId: string;
        } & ListOptions): Promise<ListResult<AdminAsset>>;
        /** Create a product (admin only). */
        function create(params: {
            collectionId: string;
        } & ProductCreateRequest): Promise<AdminProduct>;
        /** Change a product (admin only). */
        function update(productId: string, params: {
            collectionId: string;
        } & ProductUpdateRequest): Promise<AdminProduct>;
        /** Delete a product (admin only). */
        function remove(productId: string, params: {
            collectionId: string;
        }): Promise<Deleted>;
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
        function query(params: {
            collectionId: string;
        } & StandardQuery): Promise<QueryResult>;
        /**
         * What a products standard query can use: its fields and what each can filter, sort, group or total.
         * GET /admin/collection/:collectionId/products/query
         */
        function queryFields(params: {
            collectionId: string;
        }): Promise<QueryDescription>;
        /**
         * Make a new product as a copy of this one, without its GTINs; `data.newProductId` chooses the copy's id
         * (admin only).
         */
        function clone(productId: string, params: {
            collectionId: string;
            data?: Record<string, JsonValue>;
        }): Promise<AdminProduct>;
        /** Create a claim window on a product (admin only). */
        function createClaimWindow(params: {
            collectionId: string;
            productId: string;
            data: Record<string, JsonValue>;
        }): Promise<unknown>;
        /** Change a claim window on a product (admin only). */
        function updateClaimWindow(claimId: string, params: {
            collectionId: string;
            productId: string;
            data: Record<string, JsonValue>;
        }): Promise<unknown>;
        /**
         * Does nothing now (admin only). It used to re-read who owns the product's items from a blockchain, and that
         * look-up is switched off, so the route only answers `{ success: true }`. It never returned the product.
         */
        function refresh(productId: string, params: {
            collectionId: string;
        }): Promise<{
            success: true;
        }>;
        /** Serial codes for a product: `count` of them, starting at `startIndex` (admin only). */
        function listSerials(params: {
            collectionId: string;
            productId: string;
            startIndex?: number;
            count?: number;
        }): Promise<string[]>;
        /** Look up a serial code on a product. Null when the code isn't one of the product's (admin only). */
        function getBySerial(codeId: string, params: {
            collectionId: string;
            productId: string;
        }): Promise<number | null>;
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
