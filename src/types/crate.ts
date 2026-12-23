/**
 * Crate Management Types
 * 
 * Types for managing crates (containers for tags/products).
 */

import type { ListOptions } from './list'

/**
 * Item within a crate.
 */
export interface CrateItem {
  id: string                      // Item ID (tag ID)
  codeId: string                  // Code identifier
  batchId?: string                // Batch identifier
  productId?: string              // Product identifier
  claimId?: string                // Claim identifier
  productName?: string            // Product name
  productGtin?: string            // Product GTIN
  productImage?: string           // Product image URL
  data?: Record<string, any>      // Additional item data
}

/**
 * Represents a crate containing items.
 */
export interface Crate {
  id: string                      // Crate ID
  items?: CrateItem[]             // Array of items in the crate
  deleted?: boolean               // Whether the crate is soft-deleted
  deletedAt?: string | null       // ISO 8601 timestamp when deleted
}

/**
 * `crates.admin.list` options: `limit` (default 100, max 100) and `cursor`, plus whether to include
 * soft-deleted crates.
 */
export interface CrateListOptions extends ListOptions {
  includeDeleted?: boolean        // Include soft-deleted crates (default: false)
}

/**
 * Request to create a crate.
 */
export interface CrateInput {
  items?: CrateItem[]             // Initial items for the crate
  [key: string]: any              // Additional fields
}

/**
 * Request to update a crate.
 */
export interface CrateUpdateInput {
  items?: CrateItem[]             // Updated items
  [key: string]: any              // Additional fields
}
