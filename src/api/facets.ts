import { checkArgs, searchBody } from "../args"
import { pickAdmin } from "../adminIf"
import { del, post, put, request } from "../http"
import type {
  FacetDefinition,
  FacetDefinitionWriteInput,
  FacetGetOptions,
  FacetListOptions,
  FacetListResult,
  FacetNamespaceListResult,
  FacetCountsInput,
  FacetCountsResult,
  FacetValueGetOptions,
  FacetValueListOptions,
  FacetValueListResult,
  FacetValueResult,
  FacetValueWriteInput,
  PublicFacetListOptions,
} from "../types/facets"
import type { ListOptions } from "../types/list"
import { listQuery } from "../list"
import type { Deleted } from "../types/common"

function appendSearchParam(searchParams: URLSearchParams, key: string, value: unknown): void {
  if (value === undefined || value === null) return
  searchParams.set(key, String(value))
}

function buildQueryString(params?: object): string {
  if (!params) return ""

  const searchParams = new URLSearchParams()

  for (const [key, value] of Object.entries(params)) {
    appendSearchParam(searchParams, key, value)
  }

  const query = searchParams.toString()
  return query ? `?${query}` : ""
}

/**
 * Facet management and aggregation endpoints.
 *
 * Facets are collection-scoped resources mounted directly under `/facets`.
 * Use this namespace to manage facet definitions and values, and to fetch
 * aggregation buckets for browse and filter UIs.
 */
export namespace facets {

  /**
   * The collection's facets (public). A small fixed set: all of them come back in one answer, so there is
   * no `limit` or `cursor` and `nextCursor` is always null.
   *
   * @example
   * ```typescript
   * const { items } = await facets.list({ collectionId: 'coll_123', namespace: 'catalog' })
   * ```
   */
  export async function list(named: { collectionId: string } & PublicFacetListOptions
  ): Promise<FacetListResult> {
    checkArgs("facets.list({ collectionId, … })", arguments, false)
    const { collectionId, ...params } = named
    const path = `/public/collection/${encodeURIComponent(collectionId)}/facets${buildQueryString(params)}`
    return request<FacetListResult>(path)
  }

  /** One facet definition by its key, as a visitor sees it (public). */
  export async function get(facetKey: string, named: { collectionId: string } & PublicFacetListOptions
  ): Promise<FacetDefinition> {
    checkArgs("facets.get(facetKey, { collectionId, … })", arguments, true)
    const { collectionId, ...params } = named
    const path = `/public/collection/${encodeURIComponent(collectionId)}/facets/${encodeURIComponent(facetKey)}${buildQueryString(params)}`
    return request<FacetDefinition>(path)
  }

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
  export async function listValues(params: { collectionId: string; facetKey: string } & ListOptions
  ): Promise<FacetValueListResult> {
    checkArgs("facets.listValues({ collectionId, facetKey, … })", arguments, false)
    const { collectionId, facetKey, ...options } = params
    const path = `/public/collection/${encodeURIComponent(collectionId)}/facets/${encodeURIComponent(facetKey)}/values${listQuery({ limit: options.limit, cursor: options.cursor })}`
    return request<FacetValueListResult>(path)
  }

  /** One value of a facet, as a visitor sees it (public). */
  export async function getValue(valueKey: string, params: { collectionId: string; facetKey: string }
  ): Promise<FacetValueResult> {
    checkArgs("facets.getValue(valueKey, { collectionId, facetKey })", arguments, true)
    const { collectionId, facetKey } = params
    const path = `/public/collection/${encodeURIComponent(collectionId)}/facets/${encodeURIComponent(facetKey)}/values/${encodeURIComponent(valueKey)}`
    return request<FacetValueResult>(path)
  }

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
  export async function counts(params: { collectionId: string } & Omit<FacetCountsInput, 'includeDeleted'>
  ): Promise<FacetCountsResult> {
    checkArgs("facets.counts({ collectionId, … })", arguments, false)
    const { collectionId, ...body } = params
    const path = `/public/collection/${encodeURIComponent(collectionId)}/facets/query`
    return post<FacetCountsResult>(path, searchBody("facets.counts({ collectionId, facetKeys?, q?, filter?, … })", body))
  }

  /**
   * The facet namespaces in use (public). A small fixed set: all the names are in `items`, there is no
   * `limit` or `cursor`, and `nextCursor` is always null.
   *
   * @example
   * ```typescript
   * const { items } = await facets.namespaces({ collectionId: 'coll_123' }) // items: string[]
   * ```
   */
  export async function namespaces(params: { collectionId: string }
  ): Promise<FacetNamespaceListResult> {
    checkArgs("facets.namespaces({ collectionId })", arguments, false)
    const { collectionId } = params
    const path = `/public/collection/${encodeURIComponent(collectionId)}/facets/namespaces`
    return request<FacetNamespaceListResult>(path)
  }

  /**
   * The calls that need an admin sign-in: the business's own view and actions (Studio, an app's admin
   * screens, server functions). They fail for anyone else.
   */
  export namespace admin {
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
    export async function list(named: { collectionId: string } & FacetListOptions
    ): Promise<FacetListResult> {
      checkArgs("facets.admin.list({ collectionId, … })", arguments, false)
      const { collectionId, ...params } = named
      const path = `/admin/collection/${encodeURIComponent(collectionId)}/facets${buildQueryString(params)}`
      return request<FacetListResult>(path)
    }

    /** Create a facet definition (admin only). */
    export async function create(params: { collectionId: string } & FacetDefinitionWriteInput
    ): Promise<FacetDefinition> {
      checkArgs("facets.admin.create({ collectionId, … })", arguments, false)
      const { collectionId, ...data } = params
      const path = `/admin/collection/${encodeURIComponent(collectionId)}/facets`
      return post<FacetDefinition>(path, data)
    }

    /**
     * One facet definition by its key, as the business sees it (admin only). A visitor's view is
     * `facets.get`.
     */
    export async function get(facetKey: string, named: { collectionId: string } & FacetGetOptions
    ): Promise<FacetDefinition> {
      checkArgs("facets.admin.get(facetKey, { collectionId, … })", arguments, true)
      const { collectionId, ...params } = named
      const path = `/admin/collection/${encodeURIComponent(collectionId)}/facets/${encodeURIComponent(facetKey)}${buildQueryString(params)}`
      return request<FacetDefinition>(path)
    }

    /** Change a facet definition (admin only). */
    export async function update(facetKey: string, params: { collectionId: string } & FacetDefinitionWriteInput
    ): Promise<FacetDefinition> {
      checkArgs("facets.admin.update(facetKey, { collectionId, … })", arguments, true)
      const { collectionId, ...data } = params
      const path = `/admin/collection/${encodeURIComponent(collectionId)}/facets/${encodeURIComponent(facetKey)}`
      return put<FacetDefinition>(path, data)
    }

    /** Delete a facet definition (admin only). */
    export async function remove(facetKey: string, params: { collectionId: string }
    ): Promise<Deleted> {
      checkArgs("facets.admin.remove(facetKey, { collectionId })", arguments, true)
      const { collectionId } = params
      const path = `/admin/collection/${encodeURIComponent(collectionId)}/facets/${encodeURIComponent(facetKey)}`
      return del<Deleted>(path)
    }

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
    export async function listValues(named: { collectionId: string; facetKey: string } & FacetValueListOptions
    ): Promise<FacetValueListResult> {
      checkArgs("facets.admin.listValues({ collectionId, facetKey, … })", arguments, false)
      const { collectionId, facetKey, ...params } = named
      const path = `/admin/collection/${encodeURIComponent(collectionId)}/facets/${encodeURIComponent(facetKey)}/values${listQuery(params)}`
      return request<FacetValueListResult>(path)
    }

    /** Add a value to a facet (admin only). */
    export async function createValue(params: { collectionId: string; facetKey: string } & FacetValueWriteInput
    ): Promise<FacetValueResult> {
      checkArgs("facets.admin.createValue({ collectionId, facetKey, … })", arguments, false)
      const { collectionId, facetKey, ...data } = params
      const path = `/admin/collection/${encodeURIComponent(collectionId)}/facets/${encodeURIComponent(facetKey)}/values`
      return post<FacetValueResult>(path, data)
    }

    /** One value of a facet, as the business sees it (admin only). A visitor's view is `facets.getValue`. */
    export async function getValue(valueKey: string, named: { collectionId: string; facetKey: string } & FacetValueGetOptions
    ): Promise<FacetValueResult> {
      checkArgs("facets.admin.getValue(valueKey, { collectionId, facetKey, … })", arguments, true)
      const { collectionId, facetKey, ...params } = named
      const path = `/admin/collection/${encodeURIComponent(collectionId)}/facets/${encodeURIComponent(facetKey)}/values/${encodeURIComponent(valueKey)}${buildQueryString(params)}`
      return request<FacetValueResult>(path)
    }

    /** Change a value of a facet (admin only). */
    export async function updateValue(valueKey: string, params: { collectionId: string; facetKey: string } & FacetValueWriteInput
    ): Promise<FacetValueResult> {
      checkArgs("facets.admin.updateValue(valueKey, { collectionId, facetKey, … })", arguments, true)
      const { collectionId, facetKey, ...data } = params
      const path = `/admin/collection/${encodeURIComponent(collectionId)}/facets/${encodeURIComponent(facetKey)}/values/${encodeURIComponent(valueKey)}`
      return put<FacetValueResult>(path, data)
    }

    /** Delete a value of a facet (admin only). */
    export async function removeValue(valueKey: string, params: { collectionId: string; facetKey: string }
    ): Promise<Deleted & { facetKey: string }> {
      checkArgs("facets.admin.removeValue(valueKey, { collectionId, facetKey })", arguments, true)
      const { collectionId, facetKey } = params
      const path = `/admin/collection/${encodeURIComponent(collectionId)}/facets/${encodeURIComponent(facetKey)}/values/${encodeURIComponent(valueKey)}`
      return del<Deleted & { facetKey: string }>(path)
    }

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
    export async function counts(params: { collectionId: string } & FacetCountsInput
    ): Promise<FacetCountsResult> {
      checkArgs("facets.admin.counts({ collectionId, … })", arguments, false)
      const { collectionId, ...body } = params
      const path = `/admin/collection/${encodeURIComponent(collectionId)}/facets/query`
      return post<FacetCountsResult>(path, searchBody("facets.admin.counts({ collectionId, facetKeys?, q?, filter?, … })", body))
    }

    /**
     * The facet namespaces in use (admin). A small fixed set: all the names are in `items`, there is no
     * `limit` or `cursor`, and `nextCursor` is always null.
     *
     * @example
     * ```typescript
     * const { items } = await facets.admin.namespaces({ collectionId: 'coll_123' }) // items: string[]
     * ```
     */
    export async function namespaces(params: { collectionId: string }
    ): Promise<FacetNamespaceListResult> {
      checkArgs("facets.admin.namespaces({ collectionId })", arguments, false)
      const { collectionId } = params
      const path = `/admin/collection/${encodeURIComponent(collectionId)}/facets/namespaces`
      return request<FacetNamespaceListResult>(path)
    }
  }

  /**
   * The admin functions or the public ones, by the `isAdmin` the host passed in:
   * `facets.adminIf(isAdmin).get(…)`. Always admin is `facets.admin.get(…)`; always public is
   * `facets.get(…)`. Only functions both have can be called through it. It makes no request.
   */
  export function adminIf(isAdmin: true): typeof admin
  export function adminIf(isAdmin: false): typeof facets
  export function adminIf(isAdmin: boolean): typeof admin | typeof facets
  export function adminIf(isAdmin: boolean): typeof admin | typeof facets {
    return pickAdmin('facets', isAdmin, admin, facets)
  }
}
