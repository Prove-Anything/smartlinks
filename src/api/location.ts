// src/api/location.ts
import { checkArgs } from "../args"
import { request, post } from "../http"
import type {
  Location,
  LocationPayload,
  LocationSearchQuery,
} from "../types/location"
import type { ListResult } from "../types/list"
import { listQuery } from "../list"

/** Places: shops, venues and sites. Create them, search them and read one. */
export namespace locations {

  /**
   * Public: Fetch a global location by ID
   * GET /public/location/:locationId
   */
  export async function get(locationId: string): Promise<Location> {
    const path = `/public/location/${encodeURIComponent(locationId)}`
    return request<Location>(path)
  }

  /**
   * Public: Fetch a location for a collection; returns either a collection-owned or global fallback
   * GET /public/collection/:collectionId/location/:locationId
   */
  export async function getPublicForCollection(locationId: string, params: { collectionId: string }
  ): Promise<Location> {
    checkArgs("locations.getPublicForCollection(locationId, { collectionId })", arguments, true)
    const { collectionId } = params
    const path = `/public/collection/${encodeURIComponent(collectionId)}/location/${encodeURIComponent(locationId)}`
    return request<Location>(path)
  }

  /**
   * The calls that need an admin sign-in: the business's own view and actions (Studio, an app's admin
   * screens, server functions). They fail for anyone else.
   */
  export namespace admin {
    /**
     * Platform: Create a global location (super admin; requires features.adminApps)
     * POST /platform/location
     */
    export async function createGlobal(params: LocationPayload): Promise<Location> {
      const path = `/platform/location`
      return post<Location>(path, params)
    }

    /**
     * Admin: Create a collection-scoped location
     * POST /admin/collection/:collectionId/location
     */
    export async function create(named: { collectionId: string } & LocationPayload): Promise<Location> {
      checkArgs("locations.admin.create({ collectionId, … })", arguments, false)
      const { collectionId, ...params } = named
      const path = `/admin/collection/${encodeURIComponent(collectionId)}/location`
      return post<Location>(path, params)
    }

    /**
     * Admin: Search locations to pick during setup (combines collection + global). `q` is the search
     * text. `limit` says how many (default 20, at most 100) and `cursor` is the previous page's
     * `nextCursor`. `orderBy` sorts by one field: `name` (the default), `countryCode` or `countryName`.
     * GET /admin/collection/:collectionId/location/search
     *
     * @example
     * ```typescript
     * const { items, nextCursor } = await locations.admin.search({
     *   collectionId: 'coll_123',
     *   q: 'distillery', countryCode: 'GB', limit: 10, orderBy: [{ countryName: 'asc' }],
     * })
     * ```
     */
    export async function search(params: { collectionId: string } & LocationSearchQuery
    ): Promise<ListResult<Location>> {
      checkArgs("locations.admin.search({ collectionId, … })", arguments, false)
      const { collectionId, ...query } = params
      const qs = listQuery(query)
      const path = `/admin/collection/${encodeURIComponent(collectionId)}/location/search${qs}`
      return request<ListResult<Location>>(path)
    }
  }
}
