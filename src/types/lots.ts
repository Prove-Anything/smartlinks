// src/types/lots.ts
//
// A Lot is a collection-scoped production grouping that spans one or more products
// (SKUs). Unlike a batch (a single production run of a single product), a lot is a
// first-class entity with a selector (how members are matched), a materialised
// product list, and a shared payload. Lots are never fanned out into batches.
import type { ListOptions } from './list'

export type LotStatus = 'open' | 'closed' | 'recalled' | 'archived'

/** How a lot's member products are resolved. */
export type LotSelector =
  | { mode: 'facets'; rules: Array<{ key: string; values: string[] }> }  // AND across rules, OR within a rule
  | { mode: 'products'; productIds: string[] }                            // explicit list

/**
 * Shared lot data (single source of truth — not copied to batches). Anyone can read it through
 * `lots.get` / `lots.getByNumber`, except `admin`.
 */
export interface LotData {
  manufacturedAt?: string | null
  expiresAt?: string | null
  location?: string | null
  custom?: Record<string, any>
  /** The business's own part (supplier details, costs, internal notes): only `lots.admin` reads get it. */
  admin?: Record<string, any>
  [key: string]: any
}

export interface Lot {
  id: string
  collectionId: string
  /** Human / GS1 AI(10) identifier, ≤20 chars, unique per collection (case-insensitive). */
  lotNumber: string
  name?: string | null
  description?: string | null
  status: LotStatus
  /** Omitted on list summaries. */
  payload?: LotData
  /** Optional lot-level redirect/destination; wins over the product's destination on a lot hit. */
  destination?: Record<string, any> | null
  productCount: number
  /** Materialised member product ids. Omitted on list summaries. */
  productIds?: string[]
  resolvedAt?: string | null
  createdAt: string
  updatedAt: string
}

/** What the business gets: the lot with the rule that picks its products, and who changed it. */
export interface AdminLot extends Lot {
  selector: LotSelector
  createdBy?: string | null
  updatedBy?: string | null
  /** Soft-delete timestamp (recoverable). `null` for live lots. Distinct from `status:'archived'`. */
  deletedAt?: string | null
}

export interface LotInput {
  lotNumber: string
  name?: string
  description?: string
  selector?: LotSelector
  payload?: LotData
  destination?: Record<string, any> | null
  status?: LotStatus
  /** Optional client-supplied id; the server generates one otherwise. */
  id?: string
}

export type LotUpdateInput = Partial<LotInput>

/** `lots.admin.list` / `lots.list` options: the filters, plus `limit` (default 50) and `cursor`. */
export interface LotListOptions extends ListOptions {
  status?: LotStatus
  /** Search text. */
  q?: string
  /** Reverse lookup — lots containing this product id. */
  productId?: string
  /** Admin only: include soft-deleted lots (default false). */
  includeDeleted?: boolean
}

/** Member changes returned by resolve/update-with-selector-change. */
export interface LotMemberDiff { added: string[]; removed: string[] }
export interface ResolveLotResult { lot: AdminLot; diff: LotMemberDiff }

export interface LotProductSummary { id: string; name?: string; gtin?: string | null }

/**
 * Typed result of GS1 AI(10) resolution. The server decides batch-vs-lot based on
 * the collection's flags (batch first — unique to one product — then lot).
 */
export interface LotResolutionResult {
  match: 'batch' | 'lot' | 'product' | 'none'
  productId: string
  batchId: string | null
  lotId: string | null
  ai10: string | null
  destination?: any
}
