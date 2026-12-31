/**
 * Tag Management Types
 *
 * Types for the two-tier tag system:
 *  - Per-org shard (`tags` table) — full tag data, all collection-scoped queries
 *  - Shared shard (`tag_index` table) — tagId → collectionId routing only
 */
import type { ListResult, ListOptions } from './list'
import type { Product } from './product'
import type { Proof } from './proof'
import type { Container } from './containers'

// ─── Core entity ──────────────────────────────────────────────────────────────

/**
 * Full tag record, stored on the per-org shard.
 * Returned by all collection-scoped endpoints.
 */
export interface Tag {
  id:           string                // Internal UUID
  orgId:        string                // Organisation ID
  tagId:        string                // Physical tag identifier (NFC UID, QR code, etc.)
  collectionId: string                // Owning collection
  productId:    string | null         // Linked product
  variantId:    string | null         // Product variant
  batchId:      string | null         // Production batch
  proofId:      string | null         // Proof / serial number
  /**
   * Polymorphic ref type: `'app_record'`, `'app_case'`, `'app_thread'`, etc.
   * Always paired with `refId`. The label on a container is `containerId`, not a ref.
   */
  refType:      string | null
  /** UUID of the referenced object.  Always paired with `refType`. */
  refId:        string | null
  /** The container this tag is the label on (a box, a cask): never where the tag is. Not with `proofId`. */
  containerId?: string | null
  /** The item's global id when the tag is on an item */
  itemUid?:     string | null
  metadata:     Record<string, any>
  createdAt:    string                // ISO 8601
  updatedAt:    string                // ISO 8601
}

/**
 * Lightweight index entry returned by the global resolve endpoint only
 * (`GET /public/tags/:tagId`).
 *
 * Use this when the collection is not yet known — it contains routing info
 * only.  Once `collectionId` is resolved, use the collection-scoped endpoints
 * for full tag data.
 */
export interface TagIndexEntry {
  tagId:        string
  collectionId: string
  /** Only when the business has closed its items: sign the visitor in before the collection's own call. */
  access?:      import("./publicAccess").ScanAccess
}

// ─── Embedded objects ─────────────────────────────────────────────────────────

/**
 * Deduplicated embedded objects attached to collection-scoped tag lookup
 * responses.  Which fields are populated depends on the `expand` option.
 *
 * `expand` takes `'product'`, `'proof'`, `'container'`, `'ref'` and `'place'` (see `TagExpand`).
 */
export interface TagEmbedded {
  /** `productId → the product` (when `expand` includes `'product'`) */
  products?:   Record<string, Product>
  /**
   * `proofId → proof record or virtual serial-number proof`
   * (when `expand` includes `'proof'`)
   */
  proofs?:     Record<string, Proof>
  /**
   * `containerId → Container row`
   * (for tags where `refType === 'container'`, when `expand` includes `'container'`)
   */
  containers?: Record<string, Container>
  /**
   * `refId → app_record | app_case | app_thread | container`
   * (when `expand` includes `'ref'`)
   */
  refs?:       Record<string, any>
  /**
   * `tagId → containerId`: where each tag's thing is now (when `expand` includes `'place'`, and only for an
   * admin of the collection). The containers themselves are in `containers`.
   */
  places?:     Record<string, string>
}

// ─── Admin request bodies ─────────────────────────────────────────────────────

/** Request body to create a single tag mapping. */
export interface TagInput {
  tagId:            string           // Required
  productId?:       string
  variantId?:       string
  batchId?:         string
  proofId?:         string           // Required if productId set, unless useSerialNumber=true
  useSerialNumber?: boolean          // Auto-generate a serial number as proofId
  refType?:         string           // Must be paired with refId
  refId?:           string           // Must be paired with refType
  containerId?:     string           // The label on this container (not with proofId)
  metadata?:        Record<string, any>
  force?:           boolean          // Overwrite if tag already exists in this collection
}

/** Request body to batch-create tags. `force` applies to all entries in the batch. */
export interface BatchCreateTagInput {
  tags:  Omit<TagInput, 'force'>[]
  force?: boolean
}

/** Partial update request — `metadata` is deep-merged with existing values. */
export interface TagUpdateInput {
  productId?:  string
  variantId?:  string
  batchId?:    string
  proofId?:    string
  /** Pass `null` to clear the polymorphic ref.  Must be paired with `refId`. */
  refType?:    string | null
  /** Pass `null` to clear the polymorphic ref.  Must be paired with `refType`. */
  refId?:      string | null
  /** The label on this container; `null` to clear. Putting the tag on an item clears it. */
  containerId?: string | null
  metadata?:   Record<string, any>   // Merged with existing metadata
}

// ─── Admin response types ─────────────────────────────────────────────────────

/** Returned when creating a single tag (`wasUpdated: true` when force triggered an update). */
export interface TagCreateResult extends Tag {
  wasUpdated?: boolean
}

/** Result of a batch tag creation. Partial success is possible. */
export interface BatchCreateResult {
  summary: {
    total:     number
    created:   number
    updated:   number
    failed:    number
    conflicts: number
  }
  results: {
    created:   Tag[]
    updated:   Tag[]
    failed:    Array<{ tagId: string; reason: string; message: string }>
    conflicts: Array<{ tagId: string; reason: string; message: string; existingTag: Tag }>
  }
}

// ─── List / filter ────────────────────────────────────────────────────────────

/** `tags.admin.list` options: the filters, plus `limit` and `cursor`. */
export interface TagListOptions extends ListOptions {
  productId?: string
  variantId?: string
  batchId?:   string
  /** Filter by polymorphic ref type (e.g. `'container'`, `'app_record'`) */
  refType?:   string
  /** Filter by polymorphic ref UUID */
  refId?:     string
}

// ─── Public request bodies ────────────────────────────────────────────────────

/**
 * What a public tag read can bring along with the tags, in `embedded`: the `product`, the `proof`, the
 * `container`, the `ref` (whatever the tag points at) and the `place` (where the tag's thing is; only an
 * admin of the collection is told).
 */
export type TagExpand = 'product' | 'proof' | 'container' | 'ref' | 'place'

/**
 * Request body / params for the collection-scoped batch lookup.
 *
 * `expand` — what to bring along (see `TagExpand`), as a list: `expand: ['product', 'proof']`.
 * Every tag found comes back in the one answer: a look-up by ids is never paged.
 */
export interface LookupTagsInput {
  tagIds: string[]
  expand?: TagExpand[]
}

/**
 * Options for the collection-scoped public by-ref lookup.
 * `expand` — what to bring along (see `TagExpand`), as a list: `expand: ['container']`.
 * The linked tags come back a page at a time: `limit` (default 50) and `cursor`.
 */
export interface ByRefOptions extends ListOptions {
  refType: string
  refId:   string
  expand?: TagExpand[]
}

// ─── Public response types ────────────────────────────────────────────────────

/**
 * Response from the collection-scoped single-tag public endpoint.
 * `GET /public/collection/:collectionId/tags/:tagId?expand=product,proof,ref`
 */
export interface PublicGetTagResult {
  tag:      Tag
  embedded: TagEmbedded
}

/**
 * Response from the collection-scoped batch lookup endpoints.
 * `POST /public/collection/:collectionId/tags/lookup`
 * `GET  /public/collection/:collectionId/tags/lookup?tagIds=...`
 */
export interface TagLookupResult extends ListResult<Tag> {
  /** How many tags were found. */
  count:    number
  embedded: TagEmbedded
}

/**
 * Response from the public by-ref endpoints (supports `expand`).
 * `GET  /public/collection/:collectionId/tags/by-ref?refType=&refId=&expand=`
 * `POST /public/collection/:collectionId/tags/by-ref`
 */
export interface ByRefResult extends ListResult<Tag> {
  embedded: TagEmbedded
}
