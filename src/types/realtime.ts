// src/types/realtime.ts

/**
 * Channel patterns for real-time communications:
 * 
 * With appId: collection:{collectionId}:app:{appId}:*
 * Examples:
 *   - collection:abc:app:xyz:chat:room-1
 *   - collection:abc:app:xyz:notifications:alerts
 *   - collection:abc:app:xyz:users:online
 * 
 * Without appId: collection:{collectionId}:*
 * Examples:
 *   - collection:abc:events:updates
 *   - collection:abc:users:active
 */
export type RealtimeChannelPattern = string

// ---------------------------------------------------------------------------------------------------
// SmartLinks Realtime (realtime.channel / onChange / onMine) — docs/realtime.md
// ---------------------------------------------------------------------------------------------------

/** Where a realtime listener lives: the collection, and (for app channels) the app. */
export interface RealtimeScope {
  collectionId: string
  appId?: string
}

/** A message on a channel. `channel` is the logical name ("draw", "feed:admin"). */
export interface RealtimeMessage {
  channel: string
  event: string
  data: unknown
  /** When it was sent (ms since epoch), when known. */
  at?: number
}

/** "This changed" — ids only; refetch through the normal API. */
export interface RealtimeChangeEvent {
  /**
   * 'product' | 'proof' | 'asset' | 'record' | 'collection' | 'collection.apps' | 'settings' | …
   * and, on an app's staff feed (`onStaffChange`): 'workOrder' | 'container' | 'stock'.
   */
  type: string
  /** The thing that changed. Absent when many of this type changed at once (an import): read them all again. */
  id?: string
  appId?: string
  recordType?: string
  productId?: string
  proofId?: string
  /** 'created' | 'updated' | 'deleted' (records) or 'create' | 'update' | 'delete' (products, proofs…) */
  status?: string
  /** A container's type ("drum", "pallet"), on a 'container' change. */
  kind?: string
  at: number
}

/**
 * Which changes to hear about — every field given must match. One exception: with `type` and `id`
 * given, a change of that type that names no id ("many changed") is heard too.
 */
export interface RealtimeChangeFilter {
  /**
   * What kind of thing changed. On `onChange`: 'product', 'proof', 'asset', 'record' (an app record),
   * 'collection', 'collection.apps' or 'settings'. `onStaffChange` adds the business's own kinds: see the
   * realtime guide.
   */
  type?: string
  /** The id of the thing that changed. */
  id?: string
  /** With `type: 'record'`: only this app's records. */
  appId?: string
  /** With `type: 'record'`: only records of this record type. */
  recordType?: string
  productId?: string
  proofId?: string
  kind?: string
}

/** A channel an app declares in its manifest (`realtime.channels`). */
export interface RealtimeChannelDeclaration {
  /** Lowercase letters, numbers, - and _; up to 40 characters. */
  name: string
  /** Who may listen. Default 'admin'. */
  subscribe?: "public" | "signedIn" | "admin"
  /** Who may send: those levels, or 'server' (only the app's server functions). Default 'server'. */
  publish?: "public" | "signedIn" | "admin" | "server"
}
