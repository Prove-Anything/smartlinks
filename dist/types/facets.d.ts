import type { JsonValue, ProductSearchOptions } from "./product.js";
import type { ListResult, ListOptions, DateRange } from "./list.js";
export interface FacetDefinition {
    id?: string;
    orgId?: string;
    collectionId?: string | null;
    key: string;
    name: string;
    description?: string | null;
    namespace?: string | null;
    cardinality?: "single" | "multi";
    kind?: "system" | "custom";
    hierarchical?: boolean;
    reserved?: boolean;
    enabled?: boolean;
    sortOrder?: number | null;
    config?: Record<string, JsonValue>;
    createdAt?: string;
    updatedAt?: string;
    deletedAt?: string | null;
    values?: FacetValue[];
}
export interface FacetValue {
    id?: string;
    orgId?: string;
    collectionId?: string | null;
    facetDefinitionId?: string;
    facetKey: string;
    key: string;
    slug?: string | null;
    name: string;
    shortName?: string | null;
    description?: string | null;
    color?: string | null;
    icon?: string | null;
    image?: Record<string, JsonValue> | null;
    metadata?: Record<string, JsonValue>;
    sortOrder?: number | null;
    parentValueId?: string | null;
    parentValueKey?: string | null;
    enabled?: boolean;
    createdAt?: string;
    updatedAt?: string;
    deletedAt?: string | null;
    count?: number;
}
export interface FacetDefinitionWriteInput {
    key?: string;
    name: string;
    description?: string | null;
    namespace?: string | null;
    cardinality?: "single" | "multi";
    kind?: "system" | "custom";
    hierarchical?: boolean;
    reserved?: boolean;
    enabled?: boolean;
    sortOrder?: number | null;
    config?: Record<string, JsonValue>;
}
export interface FacetValueWriteInput {
    key?: string;
    slug?: string | null;
    name: string;
    shortName?: string | null;
    description?: string | null;
    color?: string | null;
    icon?: string | null;
    image?: Record<string, JsonValue> | null;
    metadata?: Record<string, JsonValue>;
    sortOrder?: number | null;
    parentValueKey?: string | null;
    enabled?: boolean;
}
/** What `facets.admin.list` / `facets.list` return: every facet in `items` (`nextCursor` is always null). */
export type FacetListResult = ListResult<FacetDefinition>;
/** What `facets.admin.listValues` / `facets.listValues` return: the facet, and all its values in `items`. */
export interface FacetValueListResult extends ListResult<FacetValue> {
    facet: FacetDefinition;
}
export interface FacetValueResult {
    facet: FacetDefinition;
    item: FacetValue;
}
/**
 * Body for `facets.admin.counts` / `facets.counts`: which facets to count, and which products to count
 * them over (`q`, `createdAt`, `updatedAt` and the filters in `query`, as in `products.search`). The answer
 * is always complete, so there is no `limit` or `cursor`.
 */
export interface FacetCountsInput {
    facetKeys?: string[];
    includeEmpty?: boolean;
    /** `facets.admin.counts` only: count deleted products too. */
    includeDeleted?: boolean;
    namespace?: string | null;
    /** Search text: count only products that match it. */
    q?: string;
    /** Count only products created in this range. */
    createdAt?: DateRange;
    /** Count only products last updated in this range. */
    updatedAt?: DateRange;
    /** The other filters: the product search's, and facet values to match. */
    filter?: ProductSearchOptions["filter"] & {
        facetEquals?: Record<string, JsonValue | JsonValue[]>;
    };
}
export interface FacetBucket {
    facetKey: string;
    valueKey: string;
    name?: string;
    count: number;
}
/**
 * What `facets.admin.counts` / `facets.counts` return: each facet with its values in `items`
 * (`nextCursor` is always null), and the counts in `buckets`.
 */
export interface FacetCountsResult extends ListResult<{
    facet: FacetDefinition;
    values: FacetValue[];
}> {
    buckets: FacetBucket[];
    meta?: {
        source?: "postgres";
        matchedProducts?: number;
    };
}
export interface FacetListOptions {
    includeDeleted?: boolean;
    kind?: "system" | "custom";
    reserved?: boolean;
    namespace?: string;
}
export interface PublicFacetListOptions {
    namespace?: string;
}
/** What `facets.admin.namespaces` / `facets.namespaces` return: the namespace names in `items` (`nextCursor` is always null). */
export type FacetNamespaceListResult = ListResult<string>;
export interface FacetGetOptions {
    includeValues?: boolean;
    includeDeleted?: boolean;
}
/** `facets.admin.listValues` options: `includeDeleted`, plus `limit` (default 50) and `cursor`. */
export interface FacetValueListOptions extends ListOptions {
    includeDeleted?: boolean;
}
export interface FacetValueGetOptions {
    includeDeleted?: boolean;
}
