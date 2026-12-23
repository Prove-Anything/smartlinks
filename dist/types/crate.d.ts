/**
 * Crate Management Types
 *
 * Types for managing crates (containers for tags/products).
 */
import type { ListOptions } from './list.js';
/**
 * Item within a crate.
 */
export interface CrateItem {
    id: string;
    codeId: string;
    batchId?: string;
    productId?: string;
    claimId?: string;
    productName?: string;
    productGtin?: string;
    productImage?: string;
    data?: Record<string, any>;
}
/**
 * Represents a crate containing items.
 */
export interface Crate {
    id: string;
    items?: CrateItem[];
    deleted?: boolean;
    deletedAt?: string | null;
}
/**
 * `crates.admin.list` options: `limit` (default 100, max 100) and `cursor`, plus whether to include
 * soft-deleted crates.
 */
export interface CrateListOptions extends ListOptions {
    includeDeleted?: boolean;
}
/**
 * Request to create a crate.
 */
export interface CrateInput {
    items?: CrateItem[];
    [key: string]: any;
}
/**
 * Request to update a crate.
 */
export interface CrateUpdateInput {
    items?: CrateItem[];
    [key: string]: any;
}
