import type { ListOptions } from './list.js';
/**
 * Represents a Batch object. Dates are **ISO 8601 strings**.
 */
export interface Batch {
    id: string;
    name?: string | null;
    /** ISO 8601 date-time (was a Firebase Timestamp; now normalised to a string). */
    expiryDate?: string | null;
    productId?: string;
    collectionId?: string;
    createdAt?: string;
    updatedAt?: string;
    /** Present only on soft-deleted batches. */
    deleted?: boolean;
    deletedAt?: string;
    [key: string]: any;
}
/** What the business gets: the batch with its admin zone. */
export interface AdminBatch extends Batch {
    /** Admin-only zone (e.g. `lastSerialId`). */
    admin?: Record<string, any>;
}
/**
 * Request payload for creating a new batch.
 */
export interface BatchInput {
    name?: string;
    /** A `Date` or an ISO 8601 string. */
    expiryDate?: string | Date;
    [key: string]: any;
}
/**
 * Options for `batches.admin.searchInCollection`. `limit` is how many it returns (100 unless you say); when
 * there are more, pass the answer's `nextCursor` back as `cursor`.
 */
export interface BatchesSearchOptions extends ListOptions {
    q?: string;
    productId?: string;
}
/**
 * Tag/code assigned to a batch.
 */
export interface BatchTag {
    code: string;
    claimSetId: string;
    collectionId?: string;
    productId?: string;
    batchId?: string;
    tagId?: string;
    index?: number;
}
