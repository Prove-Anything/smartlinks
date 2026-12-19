import type { FacetDefinition, FacetDefinitionWriteInput, FacetGetParams, FacetListParams, FacetListResponse, FacetNamespaceListResponse, FacetCountsRequest, FacetCountsResponse, FacetValueGetParams, FacetValueListParams, FacetValueListResponse, FacetValueResponse, FacetValueWriteInput, PublicFacetListParams } from "../types/facets.js";
import type { ListOptions } from "../types/list.js";
import type { Deleted } from "../types/common.js";
/**
 * Facet management and aggregation endpoints.
 *
 * Facets are collection-scoped resources mounted directly under `/facets`.
 * Use this namespace to manage facet definitions and values, and to fetch
 * aggregation buckets for browse and filter UIs.
 */
export declare namespace facets {
    /**
     * The collection's facets (public). A small fixed set: all of them come back in one answer, so there is
     * no `limit` or `cursor` and `nextCursor` is always null.
     *
     * @example
     * ```typescript
     * const { items } = await facets.list({ collectionId: 'coll_123', namespace: 'catalog' })
     * ```
     */
    function list(named: {
        collectionId: string;
    } & PublicFacetListParams): Promise<FacetListResponse>;
    /** One facet definition by its key, as a visitor sees it (public). */
    function get(facetKey: string, named: {
        collectionId: string;
    } & PublicFacetListParams): Promise<FacetDefinition>;
    /**
     * One facet and its values (public), a page at a time. The values are in `items`; pass `nextCursor`
     * back as `cursor` for the next page (null means that was the last one).
     *
     * @param options - `limit` (default 50) and `cursor`
     *
     * @example
     * ```typescript
     * const { facet, items, nextCursor } = await facets.listValues({ collectionId: 'coll_123', facetKey: 'brand', limit: 50 })
     * ```
     */
    function listValues(params: {
        collectionId: string;
        facetKey: string;
    } & ListOptions): Promise<FacetValueListResponse>;
    /** One value of a facet, as a visitor sees it (public). */
    function getValue(valueKey: string, params: {
        collectionId: string;
        facetKey: string;
    }): Promise<FacetValueResponse>;
    /**
     * Facet counts for a set of products (public): each facet with its values in `items`, and the
     * count for each value in `buckets`. Everything comes back in one answer, so there is no `limit` or
     * `cursor` and `nextCursor` is always null.
     *
     * Which products are counted: `q` (search text), `createdAt` / `updatedAt` (date ranges) and the
     * filters in `query`, the same as `products.search`.
     *
     * @example
     * ```typescript
     * const { items, buckets } = await facets.counts({ collectionId: 'coll_123', facetKeys: ['brand'], q: 'oak' })
     * ```
     */
    function counts(params: {
        collectionId: string;
    } & FacetCountsRequest): Promise<FacetCountsResponse>;
    /**
     * The facet namespaces in use (public). A small fixed set: all the names are in `items`, there is no
     * `limit` or `cursor`, and `nextCursor` is always null.
     *
     * @example
     * ```typescript
     * const { items } = await facets.namespaces({ collectionId: 'coll_123' }) // items: string[]
     * ```
     */
    function namespaces(params: {
        collectionId: string;
    }): Promise<FacetNamespaceListResponse>;
    /**
     * The calls that need an admin sign-in: the business's own view and actions (Studio, an app's admin
     * screens, server functions). They fail for anyone else.
     */
    namespace admin {
        /**
         * The collection's facets (admin). A small fixed set: all of them come back in one answer, so there is
         * no `limit` or `cursor` and `nextCursor` is always null.
         *
         * @example
         * ```typescript
         * const { items } = await facets.admin.list({ collectionId: 'coll_123', kind: 'custom' })
         * items.map(f => f.key) // ["brand", "material", …]
         * ```
         */
        function list(named: {
            collectionId: string;
        } & FacetListParams): Promise<FacetListResponse>;
        /** Create a facet definition (admin only). */
        function create(params: {
            collectionId: string;
        } & FacetDefinitionWriteInput): Promise<FacetDefinition>;
        /**
         * One facet definition by its key, as the business sees it (admin only). A visitor's view is
         * `facets.get`.
         */
        function get(facetKey: string, named: {
            collectionId: string;
        } & FacetGetParams): Promise<FacetDefinition>;
        /** Change a facet definition (admin only). */
        function update(facetKey: string, params: {
            collectionId: string;
        } & FacetDefinitionWriteInput): Promise<FacetDefinition>;
        /** Delete a facet definition (admin only). */
        function remove(facetKey: string, params: {
            collectionId: string;
        }): Promise<Deleted>;
        /**
         * One facet and its values (admin), a page at a time. The values are in `items`; pass `nextCursor` back
         * as `cursor` for the next page (null means that was the last one).
         *
         * @param params - `includeDeleted`, plus `limit` (default 50) and `cursor`
         *
         * @example
         * ```typescript
         * let page = await facets.admin.listValues({ collectionId: 'coll_123', facetKey: 'brand', limit: 50 })
         * const names = page.items.map(v => v.name)
         * while (page.nextCursor) {
         *   page = await facets.admin.listValues({ collectionId: 'coll_123', facetKey: 'brand', limit: 50, cursor: page.nextCursor })
         *   names.push(...page.items.map(v => v.name))
         * }
         * ```
         */
        function listValues(named: {
            collectionId: string;
            facetKey: string;
        } & FacetValueListParams): Promise<FacetValueListResponse>;
        /** Add a value to a facet (admin only). */
        function createValue(params: {
            collectionId: string;
            facetKey: string;
        } & FacetValueWriteInput): Promise<FacetValueResponse>;
        /** One value of a facet, as the business sees it (admin only). A visitor's view is `facets.getValue`. */
        function getValue(valueKey: string, named: {
            collectionId: string;
            facetKey: string;
        } & FacetValueGetParams): Promise<FacetValueResponse>;
        /** Change a value of a facet (admin only). */
        function updateValue(valueKey: string, params: {
            collectionId: string;
            facetKey: string;
        } & FacetValueWriteInput): Promise<FacetValueResponse>;
        /** Delete a value of a facet (admin only). */
        function removeValue(valueKey: string, params: {
            collectionId: string;
            facetKey: string;
        }): Promise<Deleted & {
            facetKey: string;
        }>;
        /**
         * Facet counts for a set of products (admin): each facet with its values in `items`, and the
         * count for each value in `buckets`. Everything comes back in one answer, so there is no `limit` or
         * `cursor` and `nextCursor` is always null.
         *
         * Which products are counted: `q` (search text), `createdAt` / `updatedAt` (date ranges) and the
         * filters in `query`, the same as `products.search`.
         *
         * @example
         * ```typescript
         * const { items, buckets, meta } = await facets.admin.counts({
         *   collectionId: 'coll_123',
         *   facetKeys: ['brand', 'material'],
         *   q: 'oak',
         *   createdAt: { gte: '2026-11-01T00:00:00Z' },
         *   filter: { facetEquals: { brand: 'acme' } },
         * })
         * ```
         */
        function counts(params: {
            collectionId: string;
        } & FacetCountsRequest): Promise<FacetCountsResponse>;
        /**
         * The facet namespaces in use (admin). A small fixed set: all the names are in `items`, there is no
         * `limit` or `cursor`, and `nextCursor` is always null.
         *
         * @example
         * ```typescript
         * const { items } = await facets.admin.namespaces({ collectionId: 'coll_123' }) // items: string[]
         * ```
         */
        function namespaces(params: {
            collectionId: string;
        }): Promise<FacetNamespaceListResponse>;
    }
    /**
     * The admin functions or the public ones, by the `isAdmin` the host passed in:
     * `facets.adminIf(isAdmin).get(…)`. Always admin is `facets.admin.get(…)`; always public is
     * `facets.get(…)`. Only functions both have can be called through it. It makes no request.
     */
    function adminIf(isAdmin: true): typeof admin;
    function adminIf(isAdmin: false): typeof facets;
    function adminIf(isAdmin: boolean): typeof admin | typeof facets;
}
