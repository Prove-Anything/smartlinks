// src/types/batch.ts
import type { ListOptions } from './list'

/**
 * Represents a Batch object. Dates are **ISO 8601 strings**.
 */
export interface Batch {
  id: string                      // Batch ID
  name?: string | null            // Batch name
  /** ISO 8601 date-time (was a Firebase Timestamp; now normalised to a string). */
  expiryDate?: string | null
  productId?: string              // Product ID
  collectionId?: string           // Collection ID
  createdAt?: string              // ISO 8601
  updatedAt?: string              // ISO 8601
  /** Present only on soft-deleted batches. */
  deleted?: boolean
  deletedAt?: string              // ISO 8601
  [key: string]: any              // Additional (schemaless) batch fields
}

/** What the business gets: the batch with its admin zone. */
export interface AdminBatch extends Batch {
  /** Admin-only zone (e.g. `lastSerialId`). */
  admin?: Record<string, any>
}

/**
 * Request payload for creating a new batch.
 */
export interface BatchInput {
  name?: string
  /** A `Date` or an ISO 8601 string. */
  expiryDate?: string | Date
  [key: string]: any              // Additional batch fields
}

/**
 * Options for `batches.admin.searchInCollection`. `limit` is how many it returns (100 unless you say); when
 * there are more, pass the answer's `nextCursor` back as `cursor`.
 */
export interface BatchesSearchOptions extends ListOptions {
  q?: string                      // Search term (batch ID or name)
  productId?: string              // Filter by specific product
}

/**
 * Tag/code assigned to a batch.
 */
export interface BatchTag {
  code: string                    // Code/tag ID
  claimSetId: string              // Claim set ID
  collectionId?: string           // Collection ID
  productId?: string              // Associated product ID
  batchId?: string                // Batch ID
  tagId?: string                  // Tag identifier
  index?: number                  // Position in claim set
}
