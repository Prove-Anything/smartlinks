/**
 * Container Tracking Types
 *
 * Physical or logical grouping entities (pallets, casks, fridges, shipping
 * containers, warehouses, etc.) with support for hierarchical nesting and
 * item membership tracking.
 *
 * @see docs/container-tracking.md
 */

import type { ListResult, ListOptions } from './list'

// ─── Shared primitives ────────────────────────────────────────────────────────

/** Lifecycle status of a container. Custom strings are permitted. */
export type ContainerStatus = 'active' | 'archived' | string

/**
 * Types of items that can be placed inside a container.
 * A `container` item type allows containers to nest inside other containers.
 */
/** What a container holds: items (proofs) and tags. A container goes inside another by its parent, never as an entry. */
export type ContainerItemType = 'tag' | 'proof'

// ─── Core entities ────────────────────────────────────────────────────────────

/**
 * A physical or logical container entity.
 *
 * Containers can nest arbitrarily via `parentContainerId`.  The `children`
 * field is only populated when `?tree=true` is included in the request.
 * The `items` field is only populated when `?includeContents=true` is set.
 */
export interface Container {
  /** UUID primary key */
  id: string
  collectionId: string
  /**
   * Domain label describing what kind of container this is.
   * Examples: `'pallet'`, `'fridge'`, `'cask'`, `'warehouse'`, `'shipping_container'`
   */
  containerType: string
  /** Human-readable identifier, e.g. a barcode, reference number, or QR code value */
  ref?: string
  name?: string
  description?: string
  /** Default `'active'` */
  status: ContainerStatus
  /** Arbitrary key/value store for application-specific data */
  metadata?: Record<string, any>
  /** UUID of the parent container; `undefined` / `null` for top-level containers */
  parentContainerId?: string
  /**
   * A place that doesn't move (a site, a rack, a bin) rather than something carried (a pallet, a drum).
   * "Where is this pallet?" is the first fixed container above it. Default `false`.
   */
  fixed?: boolean
  /** Recursively nested children — populated only when `?tree=true` */
  children?: Container[]
  /** Current (or historical) items — populated only when `?includeContents=true` */
  items?: ContainerItem[]
  /** ISO 8601 */
  createdAt: string
  /** ISO 8601 */
  updatedAt: string
}

/** What the business gets: the container with its organisation and, when deleted, when. */
export interface AdminContainer extends Container {
  orgId: string
  deletedAt?: string
  children?: AdminContainer[]
  items?: AdminContainerItem[]
}

/**
 * A membership record linking a single item to a container.
 *
 * `removedAt` being `null` / `undefined` means the item is currently inside
 * the container.  When non-null the item has been removed; the record is
 * preserved in the history log.
 */
export interface ContainerItem {
  id: string
  containerId: string
  collectionId?: string
  itemType: ContainerItemType
  /** UUID or physical identifier of the item (tag ID, proof ID, serial, etc.) */
  itemId: string
  /** Convenience denormalisation — product UUID if applicable */
  productId?: string
  /** Convenience denormalisation — proof / serial UUID if applicable */
  proofId?: string
  /** The item's global id (`itm_…`) for itemType 'proof': how the platform tells same-id items under different products apart */
  itemUid?: string | null
  /** ISO 8601 — when the item was placed into the container */
  addedAt: string
  /** ISO 8601 — when the item was removed; `null` / `undefined` = still inside */
  removedAt?: string
  /** Arbitrary extra metadata */
  metadata?: Record<string, any>
}

/** What the business gets: the item with its organisation. */
export interface AdminContainerItem extends ContainerItem {
  orgId: string
}

// ─── Input / request shapes ───────────────────────────────────────────────────

/** Request body for `POST /containers` — creates a new container. */
export interface ContainerInput {
  /** Required — domain label for this container */
  containerType: string
  /** Human-readable reference / barcode */
  ref?: string
  name?: string
  description?: string
  /** Default `'active'` */
  status?: ContainerStatus
  metadata?: Record<string, any>
  /** UUID of the parent container; omit to create a top-level container */
  parentContainerId?: string
  /** A place that doesn't move (a bin), rather than something carried (a pallet). Default `false`. */
  fixed?: boolean
}

/**
 * Request body for `PATCH /containers/:id`.
 * Only provided fields are updated; all are optional.
 */
export interface ContainerUpdateInput {
  containerType?: string
  ref?: string
  name?: string
  description?: string
  status?: ContainerStatus
  metadata?: Record<string, any>
  /** Pass `null` to promote the container to top-level. */
  parentContainerId?: string | null
  fixed?: boolean
}

/** Request body for `POST /containers/:id/items` — adds items to a container. */
export interface AddContainerItemsInput {
  items: Array<{
    /** Required */
    itemType: ContainerItemType
    /** Required — UUID or physical identifier of the item */
    itemId: string
    productId?: string
    proofId?: string
    metadata?: Record<string, any>
  }>
}

/** Request body for `DELETE /containers/:id/items` — soft-removes items. */
export interface RemoveContainerItemsInput {
  /** `ContainerItem` UUIDs to mark as removed */
  ids: string[]
}

// ─── Response shapes ──────────────────────────────────────────────────────────

/**
 * What listForItem answers: the item's current membership rows in `items` (each has `containerId`) and
 * those containers. All of them in one answer: `nextCursor` is always null.
 */
export interface FindContainersForItemResult extends ListResult<AdminContainerItem> {
  containers: AdminContainer[]
}

export interface AddContainerItemsResult {
  items: AdminContainerItem[]
}

export interface RemoveContainerItemsResult {
  success: true
  removedCount: number
}

// ─── Query-parameter shapes ───────────────────────────────────────────────────

/** `containers.admin.list` / `containers.list` options: the filters, plus `limit` (default 100) and `cursor`. */
export interface ContainerListOptions extends ListOptions {
  /** Filter by container type label */
  containerType?: string
  /** Filter by status */
  status?: ContainerStatus
  /** Filter by human-readable reference */
  ref?: string
  /** Filter by parent container UUID */
  parentContainerId?: string
  /** When `true`, return only top-level containers (no `parentContainerId`) */
  topLevel?: boolean
}

/** What `containers.list` takes: the public list is always the active containers, so it has no `status` or `ref`. */
export type PublicListContainersOptions = Omit<ContainerListOptions, 'status' | 'ref'>

export interface ContainerGetOptions {
  /** When `true`, recursively embed child containers up to `treeDepth` levels */
  tree?: boolean
  /** Max nesting depth for the tree; default unlimited */
  treeDepth?: number
  /** When `true`, embed the current `items` array */
  includeContents?: boolean
}

/**
 * `containers.admin.listItems` options. `limit` (default 200) and `cursor` page the membership log
 * (`history: true`); the current contents come back whole.
 */
export interface ContainerItemListOptions extends ListOptions {
  /** When `true`, include removed items (full membership log); default `false` */
  history?: boolean
}

/** `containers.admin.listForItem` options: the item to look for, plus `limit` (default 50) and `cursor`. */
export interface FindContainersForItemOptions extends ListOptions {
  /** Required */
  itemType: ContainerItemType
  /** Required: a tag's id, or an item's proof id (or its uid, `itm_…`) */
  itemId: string
  /** For an item: its product. Needed when the proof id repeats across products (else 400 AMBIGUOUS_ITEM). */
  productId?: string
}
