import { checkArgs } from "../args"
import { del, post, put, request } from "../http"
import type {
  FacetDefinition,
  FacetDefinitionWriteInput,
  FacetGetParams,
  FacetListParams,
  FacetListResponse,
  FacetNamespaceListResponse,
  FacetCountsRequest,
  FacetCountsResponse,
  FacetValueGetParams,
  FacetValueListParams,
  FacetValueListResponse,
  FacetValueResponse,
  FacetValueWriteInput,
  PublicFacetListParams,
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
   * The collection's facets (admin). A small fixed set: all of them come back in one answer, so there is
   * no `limit` or `cursor` and `nextCursor` is always null.
   *
   * @example
   * ```typescript
   * const { items } = await facets.list({ collectionId: 'coll_123', kind: 'custom' })
   * items.map(f => f.key) // ["brand", "material", …]
   * ```
   */
  export async function list(named: { collectionId: string } & FacetListParams
  ): Promise<FacetListResponse> {
    checkArgs("facets.list({ collectionId, … })", arguments, false)
    const { collectionId, ...params } = named
    const path = `/admin/collection/${encodeURIComponent(collectionId)}/facets${buildQueryString(params)}`
    return request<FacetListResponse>(path)
  }

  export async function create(params: { collectionId: string } & FacetDefinitionWriteInput
  ): Promise<FacetDefinition> {
    checkArgs("facets.create({ collectionId, … })", arguments, false)
    const { collectionId, ...data } = params
    const path = `/admin/collection/${encodeURIComponent(collectionId)}/facets`
    return post<FacetDefinition>(path, data)
  }

  export async function get(facetKey: string, named: { collectionId: string } & FacetGetParams
  ): Promise<FacetDefinition> {
    checkArgs("facets.get(facetKey, { collectionId, … })", arguments, true)
    const { collectionId, ...params } = named
    const path = `/admin/collection/${encodeURIComponent(collectionId)}/facets/${encodeURIComponent(facetKey)}${buildQueryString(params)}`
    return request<FacetDefinition>(path)
  }

  export async function update(facetKey: string, params: { collectionId: string } & FacetDefinitionWriteInput
  ): Promise<FacetDefinition> {
    checkArgs("facets.update(facetKey, { collectionId, … })", arguments, true)
    const { collectionId, ...data } = params
    const path = `/admin/collection/${encodeURIComponent(collectionId)}/facets/${encodeURIComponent(facetKey)}`
    return put<FacetDefinition>(path, data)
  }

  export async function remove(facetKey: string, params: { collectionId: string }
  ): Promise<Deleted> {
    checkArgs("facets.remove(facetKey, { collectionId })", arguments, true)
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
   * let page = await facets.listValues({ collectionId: 'coll_123', facetKey: 'brand', limit: 50 })
   * const names = page.items.map(v => v.name)
   * while (page.nextCursor) {
   *   page = await facets.listValues({ collectionId: 'coll_123', facetKey: 'brand', limit: 50, cursor: page.nextCursor })
   *   names.push(...page.items.map(v => v.name))
   * }
   * ```
   */
  export async function listValues(named: { collectionId: string; facetKey: string } & FacetValueListParams
  ): Promise<FacetValueListResponse> {
    checkArgs("facets.listValues({ collectionId, facetKey, … })", arguments, false)
    const { collectionId, facetKey, ...params } = named
    const path = `/admin/collection/${encodeURIComponent(collectionId)}/facets/${encodeURIComponent(facetKey)}/values${listQuery(params)}`
    return request<FacetValueListResponse>(path)
  }

  export async function createValue(params: { collectionId: string; facetKey: string } & FacetValueWriteInput
  ): Promise<FacetValueResponse> {
    checkArgs("facets.createValue({ collectionId, facetKey, … })", arguments, false)
    const { collectionId, facetKey, ...data } = params
    const path = `/admin/collection/${encodeURIComponent(collectionId)}/facets/${encodeURIComponent(facetKey)}/values`
    return post<FacetValueResponse>(path, data)
  }

  export async function getValue(valueKey: string, named: { collectionId: string; facetKey: string } & FacetValueGetParams
  ): Promise<FacetValueResponse> {
    checkArgs("facets.getValue(valueKey, { collectionId, facetKey, … })", arguments, true)
    const { collectionId, facetKey, ...params } = named
    const path = `/admin/collection/${encodeURIComponent(collectionId)}/facets/${encodeURIComponent(facetKey)}/values/${encodeURIComponent(valueKey)}${buildQueryString(params)}`
    return request<FacetValueResponse>(path)
  }

  export async function updateValue(valueKey: string, params: { collectionId: string; facetKey: string } & FacetValueWriteInput
  ): Promise<FacetValueResponse> {
    checkArgs("facets.updateValue(valueKey, { collectionId, facetKey, … })", arguments, true)
    const { collectionId, facetKey, ...data } = params
    const path = `/admin/collection/${encodeURIComponent(collectionId)}/facets/${encodeURIComponent(facetKey)}/values/${encodeURIComponent(valueKey)}`
    return put<FacetValueResponse>(path, data)
  }

  export async function removeValue(valueKey: string, params: { collectionId: string; facetKey: string }
  ): Promise<Deleted & { facetKey: string }> {
    checkArgs("facets.removeValue(valueKey, { collectionId, facetKey })", arguments, true)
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
   * const { items, buckets, meta } = await facets.counts({
   *   collectionId: 'coll_123',
   *   facetKeys: ['brand', 'material'],
   *   q: 'oak',
   *   createdAt: { gte: '2026-11-01T00:00:00Z' },
   *   query: { facetEquals: { brand: 'acme' } },
   * })
   * ```
   */
  export async function counts(params: { collectionId: string } & FacetCountsRequest
  ): Promise<FacetCountsResponse> {
    checkArgs("facets.counts({ collectionId, … })", arguments, false)
    const { collectionId, ...body } = params
    const path = `/admin/collection/${encodeURIComponent(collectionId)}/facets/query`
    return post<FacetCountsResponse>(path, body)
  }

  /**
   * The facet namespaces in use (admin). A small fixed set: all the names are in `items`, there is no
   * `limit` or `cursor`, and `nextCursor` is always null.
   *
   * @example
   * ```typescript
   * const { items } = await facets.namespaces({ collectionId: 'coll_123' }) // items: string[]
   * ```
   */
  export async function namespaces(params: { collectionId: string }
  ): Promise<FacetNamespaceListResponse> {
    checkArgs("facets.namespaces({ collectionId })", arguments, false)
    const { collectionId } = params
    const path = `/admin/collection/${encodeURIComponent(collectionId)}/facets/namespaces`
    return request<FacetNamespaceListResponse>(path)
  }

  /**
   * The collection's facets (public). A small fixed set: all of them come back in one answer, so there is
   * no `limit` or `cursor` and `nextCursor` is always null.
   *
   * @example
   * ```typescript
   * const { items } = await facets.publicList({ collectionId: 'coll_123', namespace: 'catalog' })
   * ```
   */
  export async function publicList(named: { collectionId: string } & PublicFacetListParams
  ): Promise<FacetListResponse> {
    checkArgs("facets.publicList({ collectionId, … })", arguments, false)
    const { collectionId, ...params } = named
    const path = `/public/collection/${encodeURIComponent(collectionId)}/facets${buildQueryString(params)}`
    return request<FacetListResponse>(path)
  }

  export async function publicGet(facetKey: string, named: { collectionId: string } & PublicFacetListParams
  ): Promise<FacetDefinition> {
    checkArgs("facets.publicGet(facetKey, { collectionId, … })", arguments, true)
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
   * const { facet, items, nextCursor } = await facets.publicListValues({ collectionId: 'coll_123', facetKey: 'brand', limit: 50 })
   * ```
   */
  export async function publicListValues(params: { collectionId: string; facetKey: string } & ListOptions
  ): Promise<FacetValueListResponse> {
    checkArgs("facets.publicListValues({ collectionId, facetKey, … })", arguments, false)
    const { collectionId, facetKey, ...options } = params
    const path = `/public/collection/${encodeURIComponent(collectionId)}/facets/${encodeURIComponent(facetKey)}/values${listQuery({ limit: options.limit, cursor: options.cursor })}`
    return request<FacetValueListResponse>(path)
  }

  export async function publicGetValue(valueKey: string, params: { collectionId: string; facetKey: string }
  ): Promise<FacetValueResponse> {
    checkArgs("facets.publicGetValue(valueKey, { collectionId, facetKey })", arguments, true)
    const { collectionId, facetKey } = params
    const path = `/public/collection/${encodeURIComponent(collectionId)}/facets/${encodeURIComponent(facetKey)}/values/${encodeURIComponent(valueKey)}`
    return request<FacetValueResponse>(path)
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
   * const { items, buckets } = await facets.publicCounts({ collectionId: 'coll_123', facetKeys: ['brand'], q: 'oak' })
   * ```
   */
  export async function publicCounts(params: { collectionId: string } & FacetCountsRequest
  ): Promise<FacetCountsResponse> {
    checkArgs("facets.publicCounts({ collectionId, … })", arguments, false)
    const { collectionId, ...body } = params
    const path = `/public/collection/${encodeURIComponent(collectionId)}/facets/query`
    return post<FacetCountsResponse>(path, body)
  }

  /**
   * The facet namespaces in use (public). A small fixed set: all the names are in `items`, there is no
   * `limit` or `cursor`, and `nextCursor` is always null.
   *
   * @example
   * ```typescript
   * const { items } = await facets.publicNamespaces({ collectionId: 'coll_123' }) // items: string[]
   * ```
   */
  export async function publicNamespaces(params: { collectionId: string }
  ): Promise<FacetNamespaceListResponse> {
    checkArgs("facets.publicNamespaces({ collectionId })", arguments, false)
    const { collectionId } = params
    const path = `/public/collection/${encodeURIComponent(collectionId)}/facets/namespaces`
    return request<FacetNamespaceListResponse>(path)
  }
}
