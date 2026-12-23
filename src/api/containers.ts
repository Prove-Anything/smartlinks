// src/api/containers.ts
import { checkArgs } from "../args"
import { pickAdmin } from "../adminIf"
import { request, post, patch, del, requestWithOptions } from "../http"
import type {
  Container, AdminContainer, AdminContainerItem,
  ContainerItem,
  ContainerInput,
  ContainerUpdateInput,
  AddContainerItemsInput,
  RemoveContainerItemsInput,
  ContainerListOptions,
  PublicListContainersOptions,
  ContainerGetOptions,
  ContainerItemListOptions,
  AddContainerItemsResult,
  RemoveContainerItemsResult,
  FindContainersForItemOptions,
  FindContainersForItemResult,
} from "../types/containers"
import type { ListResult, ListOptions } from "../types/list"
import { listQuery } from "../list"
import type { Deleted } from "../types/common"

// ─── Internal helper ──────────────────────────────────────────────────────────

function buildContainerQuery(params: Record<string, any>): string {
  const q = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null) {
      q.append(key, String(value))
    }
  }
  const qs = q.toString()
  return qs ? `?${qs}` : ''
}

// ─── Namespace ────────────────────────────────────────────────────────────────

/**
 * Container Tracking API.
 *
 * Containers are physical or logical groupings (pallets, fridges, casks,
 * shipping containers, warehouses, etc.) that support **hierarchical nesting**
 * via `parentContainerId`.  Each container can hold items of type `tag`,
 * `proof`, `serial`, `order_item`, or even other `container`s.
 *
 * ### Admin vs Public
 * - **Admin** routes (`/admin/collection/:id/containers`) allow full CRUD and
 *   mutation of item membership.
 * - **Public** routes (`/public/collection/:id/containers`) are read-only.
 *   Soft-deleted containers and containers with `metadata.publicListing === false`
 *   are excluded from list results.
 *
 * Attestations against containers are managed through the `attestations`
 * namespace.  Container-scoped public shortcuts are available via
 * `attestations.publicContainer*` helpers.
 *
 * @see docs/container-tracking.md
 */
export namespace containers {

  // ==========================================================================
  // Public — read-only
  // ==========================================================================

  /**
   * List containers (public), a page at a time.
   *
   * Only active containers are listed; soft-deleted containers and containers with
   * `metadata.publicListing === false` are excluded from results.
   *
   * @param collectionId - Collection context
   * @param params - `containerType`, `parentContainerId`, `topLevel`, plus `limit` and `cursor`
   * @returns `{ items: Container[], nextCursor: string | null }`
   *
   * @example
   * ```typescript
   * const { items, nextCursor } = await containers.list({ collectionId: 'coll_123', containerType: 'cask', limit: 50 })
   * ```
   */
  export async function list(named: { collectionId: string } & PublicListContainersOptions
  ): Promise<ListResult<Container>> {
    checkArgs("containers.list({ collectionId, … })", arguments, false)
    const { collectionId, ...params } = named
    const qs = listQuery(params)
    const path = `/public/collection/${encodeURIComponent(collectionId)}/containers${qs}`
    return request<ListResult<Container>>(path)
  }

  /**
   * Get a single container (public).
   *
   * Soft-deleted containers return a 404.  Same `?tree` and
   * `?includeContents` options as the admin version.
   *
   * @param collectionId - Collection context
   * @param containerId - Container UUID
   * @param params - Optional display options
   * @returns `Container`
   */
  export async function get(containerId: string, named: { collectionId: string } & ContainerGetOptions
  ): Promise<Container> {
    checkArgs("containers.get(containerId, { collectionId, … })", arguments, true)
    const { collectionId, ...params } = named
    const qs = buildContainerQuery(params ?? {})
    const path = `/public/collection/${encodeURIComponent(collectionId)}/containers/${encodeURIComponent(containerId)}${qs}`
    return request<Container>(path)
  }

  /**
   * List current contents of a container (public), a page at a time.
   *
   * Returns only items where `removedAt` is null.  No `?history` option on
   * the public side.
   *
   * @param collectionId - Collection context
   * @param containerId - Container UUID
   * @param options - `limit` (default 50) and `cursor`
   * @returns `{ items: ContainerItem[], nextCursor: string | null }`
   *
   * @example
   * ```typescript
   * let page = await containers.listItems({ collectionId: 'coll_123', containerId: 'cask-uuid', limit: 50 })
   * while (page.nextCursor) {
   *   page = await containers.listItems({ collectionId: 'coll_123', containerId: 'cask-uuid', limit: 50, cursor: page.nextCursor })
   * }
   * ```
   */
  export async function listItems(params: { collectionId: string; containerId: string } & ListOptions
  ): Promise<ListResult<ContainerItem>> {
    checkArgs("containers.listItems({ collectionId, containerId, … })", arguments, false)
    const { collectionId, containerId, ...options } = params
    const path = `/public/collection/${encodeURIComponent(collectionId)}/containers/${encodeURIComponent(containerId)}/items${listQuery({ limit: options.limit, cursor: options.cursor })}`
    return request<ListResult<ContainerItem>>(path)
  }

  /**
   * The calls that need an admin sign-in: the business's own view and actions (Studio, an app's admin
   * screens, server functions). They fail for anyone else.
   */
  export namespace admin {
    // ==========================================================================
    // Admin — containers
    // ==========================================================================

    /**
     * Create a new container (admin).
     *
     * @param collectionId - Collection context
     * @param data - AdminContainer definition; `containerType` is required
     * @returns The created `AdminContainer` record
     *
     * @example
     * ```typescript
     * const cask = await containers.admin.create({
     *   collectionId: 'coll_123',
     *   containerType: 'cask',
     *   ref:           'CASK-0042',
     *   name:          'Cask 42 — Single Malt',
     *   metadata:      { distilleryYear: 2019, capacity: 200 },
     * })
     * ```
     */
    export async function create(params: { collectionId: string } & ContainerInput
    ): Promise<AdminContainer> {
      checkArgs("containers.admin.create({ collectionId, … })", arguments, false)
      const { collectionId, ...data } = params
      const path = `/admin/collection/${encodeURIComponent(collectionId)}/containers`
      return post<AdminContainer>(path, data)
    }

    /**
     * List containers (admin), a page at a time.
     *
     * Supports filtering by type, status, ref, parent, and top-level flag.
     *
     * @param collectionId - Collection context
     * @param params - Optional filters, plus `limit` and `cursor`
     * @returns `{ items: AdminContainer[], nextCursor: string | null }`
     *
     * @example
     * ```typescript
     * // All active pallets
     * let page = await containers.admin.list({
     *   collectionId: 'coll_123',
     *   containerType: 'pallet',
     *   status:        'active',
     *   limit:         50,
     * })
     * const pallets = page.items
     * while (page.nextCursor) {
     *   page = await containers.admin.list({ collectionId: 'coll_123', containerType: 'pallet', status: 'active', limit: 50, cursor: page.nextCursor })
     *   pallets.push(...page.items)
     * }
     *
     * // Top-level containers only
     * const { items: roots } = await containers.admin.list({ collectionId: 'coll_123', topLevel: true })
     * ```
     */
    export async function list(named: { collectionId: string } & ContainerListOptions
    ): Promise<ListResult<AdminContainer>> {
      checkArgs("containers.admin.list({ collectionId, … })", arguments, false)
      const { collectionId, ...params } = named
      const qs = listQuery(params)
      const path = `/admin/collection/${encodeURIComponent(collectionId)}/containers${qs}`
      return request<ListResult<AdminContainer>>(path)
    }

    /**
     * Reverse lookup — find all containers currently holding a specific item (admin).
     *
     * @param collectionId - Collection context
     * @param params - `itemType` and `itemId` are required; plus `limit` (default 50) and `cursor`
     * @returns `{ items, containers, nextCursor }`: the current membership rows (`items`) and those
     *   containers, a page at a time. Pass `nextCursor` back as `cursor` for the next page.
     *
     * @example
     * ```typescript
     * const { containers: holding, nextCursor } = await containers.admin.listForItem({
     *   collectionId: 'coll_123',
     *   itemType: 'proof',
     *   itemId:   'unit-0007',
     *   productId: 'drill',
     *   limit:    50,
     * })
     * ```
     */
    export async function listForItem(named: { collectionId: string } & FindContainersForItemOptions
    ): Promise<FindContainersForItemResult> {
      checkArgs("containers.admin.listForItem({ collectionId, … })", arguments, false)
      const { collectionId, ...params } = named
      const qs = listQuery(params)
      const path = `/admin/collection/${encodeURIComponent(collectionId)}/containers/find-for-item${qs}`
      return request<FindContainersForItemResult>(path)
    }

    /**
     * Get a single container by ID (admin).
     *
     * Pass `?tree=true` to recursively embed children, and/or
     * `?includeContents=true` to embed the current item list.
     *
     * @param collectionId - Collection context
     * @param containerId - AdminContainer UUID
     * @param params - Optional display options
     * @returns `AdminContainer` (with optional `children` and `items` arrays)
     *
     * @example
     * ```typescript
     * // Flat
     * const cask = await containers.admin.get('cask-uuid', { collectionId: 'coll_123' })
     *
     * // Full tree with contents
     * const tree = await containers.admin.get('warehouse-uuid', {
     *   collectionId: 'coll_123',
     *   tree:            true,
     *   treeDepth:       3,
     *   includeContents: true,
     * })
     * ```
     */
    export async function get(containerId: string, named: { collectionId: string } & ContainerGetOptions
    ): Promise<AdminContainer> {
      checkArgs("containers.admin.get(containerId, { collectionId, … })", arguments, true)
      const { collectionId, ...params } = named
      const qs = buildContainerQuery(params ?? {})
      const path = `/admin/collection/${encodeURIComponent(collectionId)}/containers/${encodeURIComponent(containerId)}${qs}`
      return request<AdminContainer>(path)
    }

    /**
     * Partially update a container (admin).
     *
     * Only fields present in the request body are modified.
     * Pass `parentContainerId: null` to promote a container to top-level.
     *
     * @param collectionId - Collection context
     * @param containerId - AdminContainer UUID
     * @param data - Fields to update
     * @returns Updated `AdminContainer`
     *
     * @example
     * ```typescript
     * const updated = await containers.admin.update('cask-uuid', {
     *   collectionId: 'coll_123',
     *   status:   'archived',
     *   metadata: { bottledAt: '2025-04-01' },
     * })
     * ```
     */
    export async function update(containerId: string, params: { collectionId: string } & ContainerUpdateInput
    ): Promise<AdminContainer> {
      checkArgs("containers.admin.update(containerId, { collectionId, … })", arguments, true)
      const { collectionId, ...data } = params
      const path = `/admin/collection/${encodeURIComponent(collectionId)}/containers/${encodeURIComponent(containerId)}`
      return patch<AdminContainer>(path, data)
    }

    /**
     * Soft-delete a container (admin).
     *
     * Sets `deletedAt`; the record and its full item history remain queryable
     * by admins.  Public API responses automatically exclude deleted containers.
     *
     * @param collectionId - Collection context
     * @param containerId - AdminContainer UUID
     * @returns `{ success: true }`
     */
    export async function remove(containerId: string, params: { collectionId: string }
    ): Promise<Deleted> {
      checkArgs("containers.admin.remove(containerId, { collectionId })", arguments, true)
      const { collectionId } = params
      const path = `/admin/collection/${encodeURIComponent(collectionId)}/containers/${encodeURIComponent(containerId)}`
      return del<Deleted>(path)
    }

    // ==========================================================================
    // Admin — item membership
    // ==========================================================================

    /**
     * List items currently (or historically) inside a container (admin).
     *
     * Pass `history: true` to include removed items and see the full membership log, a page at a time
     * (`limit`, `cursor`). The current contents come back whole.
     *
     * @param collectionId - Collection context
     * @param containerId - AdminContainer UUID
     * @param params - `history`, plus `limit` and `cursor`
     * @returns `{ items: AdminContainerItem[], nextCursor: string | null }`
     *
     * @example
     * ```typescript
     * // Current contents
     * const { items } = await containers.admin.listItems({ collectionId: 'coll_123', containerId: 'cask-uuid' })
     *
     * // Full history including removed items
     * const { items: history, nextCursor } = await containers.admin.listItems({ collectionId: 'coll_123', containerId: 'cask-uuid', history: true, limit: 200 })
     * ```
     */
    export async function listItems(named: { collectionId: string; containerId: string } & ContainerItemListOptions
    ): Promise<ListResult<AdminContainerItem>> {
      checkArgs("containers.admin.listItems({ collectionId, containerId, … })", arguments, false)
      const { collectionId, containerId, ...params } = named
      const qs = listQuery(params)
      const path = `/admin/collection/${encodeURIComponent(collectionId)}/containers/${encodeURIComponent(containerId)}/items${qs}`
      return request<ListResult<AdminContainerItem>>(path)
    }

    /**
     * Add one or more items to a container (admin).
     *
     * Each item requires `itemType` and `itemId`.  Pass `productId` / `proofId`
     * for denormalisation convenience.
     *
     * @param collectionId - Collection context
     * @param containerId - AdminContainer UUID
     * @param data - Items to add
     * @returns `{ items: AdminContainerItem[] }` — the newly created membership records
     *
     * @example
     * ```typescript
     * const { items } = await containers.admin.addItems('pallet-uuid', {
     *   collectionId: 'coll_123',
     *   items: [
     *     { itemType: 'tag',   itemId: 'NFC-00AABBCC' },
     *     { itemType: 'proof', itemId: 'proof-uuid', productId: 'product-id' },
     *   ],
     * })
     * ```
     */
    export async function addItems(containerId: string, params: { collectionId: string } & AddContainerItemsInput
    ): Promise<AddContainerItemsResult> {
      checkArgs("containers.admin.addItems(containerId, { collectionId, … })", arguments, true)
      const { collectionId, ...data } = params
      const path = `/admin/collection/${encodeURIComponent(collectionId)}/containers/${encodeURIComponent(containerId)}/items`
      return post<AddContainerItemsResult>(path, data)
    }

    /**
     * Soft-remove items from a container (admin).
     *
     * Sets `removedAt` on the specified `AdminContainerItem` records.  The records
     * are retained in the history log and can be queried with `history: true`.
     *
     * @param collectionId - Collection context
     * @param containerId - AdminContainer UUID
     * @param data - `ids` array of `AdminContainerItem` UUIDs to remove
     * @returns `{ success: true, removedCount: number }`
     *
     * @example
     * ```typescript
     * const result = await containers.admin.removeItems('pallet-uuid', {
     *   collectionId: 'coll_123',
     *   ids: ['container-item-uuid-1', 'container-item-uuid-2'],
     * })
     * console.log(`Removed ${result.removedCount} items`)
     * ```
     */
    export async function removeItems(containerId: string, params: { collectionId: string } & RemoveContainerItemsInput
    ): Promise<RemoveContainerItemsResult> {
      checkArgs("containers.admin.removeItems(containerId, { collectionId, … })", arguments, true)
      const { collectionId, ...data } = params
      const path = `/admin/collection/${encodeURIComponent(collectionId)}/containers/${encodeURIComponent(containerId)}/items`
      return requestWithOptions<RemoveContainerItemsResult>(path, {
        method:  'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify(data),
      })
    }
  }

  /**
   * The admin functions or the public ones, by the `isAdmin` the host passed in:
   * `containers.adminIf(isAdmin).get(…)`. Always admin is `containers.admin.get(…)`; always public is
   * `containers.get(…)`. Only functions both have can be called through it. It makes no request.
   */
  export function adminIf(isAdmin: true): typeof admin
  export function adminIf(isAdmin: false): typeof containers
  export function adminIf(isAdmin: boolean): typeof admin | typeof containers
  export function adminIf(isAdmin: boolean): typeof admin | typeof containers {
    return pickAdmin('containers', isAdmin, admin, containers)
  }
}
