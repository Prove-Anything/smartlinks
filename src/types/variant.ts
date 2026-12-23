// src/types/variant.ts
/**
 * Represents a Variant object. Dates are ISO 8601 strings (Postgres-backed).
 */
export interface Variant {
  id: string
  name?: string | null
  productId?: string
  collectionId?: string
  createdAt?: string              // ISO 8601
  updatedAt?: string              // ISO 8601
  /** Present only on soft-deleted variants. */
  deleted?: boolean
  deletedAt?: string              // ISO 8601
  [key: string]: any              // Additional (schemaless) variant fields
}

/** What the business gets: the variant with its admin zone. */
export interface AdminVariant extends Variant {
  /** Admin-only zone (e.g. `lastSerialId`). */
  admin?: Record<string, any>
}

/**
 * Request payload for creating a new variant.
 */
export interface VariantInput {
  name?: string
  [key: string]: any
}

/**
 * Request payload for updating a variant. PUT with a new id creates it (upsert).
 */
export interface VariantUpdateInput {
  name?: string
  [key: string]: any
}
