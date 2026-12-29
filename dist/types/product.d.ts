import { AssetRef } from "./asset.js";
import type { ListOptions, OrderBy, DateRange } from "./list.js";
import type { FieldOption } from "./config.js";
export type JsonPrimitive = string | number | boolean | null;
export type JsonValue = JsonPrimitive | JsonValue[] | {
    [key: string]: JsonValue;
};
export type ISODateString = string;
export interface ProductKey {
    collectionId: string;
    id: string;
}
export interface ProductImageUrlInput {
    url: string;
}
export interface AdditionalGtin {
    gtin: string;
    owner?: boolean | null;
}
/**
 * Slim facet assignments on a product: maps each facet key to an array of assigned
 * value slugs/keys. Full value metadata lives in the Facets API.
 *
 * @example
 * { type: ['website'], certifications: ['organic', 'recycled'] }
 */
export type ProductFacetMap = Record<string, string[]>;
/**
 * Body for products.search(): search, sorting, date ranges and filters, with `limit` (default 50) and
 * `cursor` for paging.
 *
 * @example
 * ```typescript
 * await products.search({
 *   collectionId,
 *   q: 'cabernet',
 *   orderBy: [{ updatedAt: 'desc' }, { name: 'asc' }],
 *   createdAt: { gte: '2026-11-01T00:00:00Z' },
 *   expand: ['facets'],
 *   filter: { status: ['active'] },
 *   limit: 20,
 * })
 * ```
 */
export interface ProductSearchOptions extends ListOptions {
    /** Text to find in the product's id, name, SKU or GTIN, ignoring case: a product matches when one of them contains it. It does not rank: results come in the collection's own product order (`sortOrder`, then `name`) unless you give `orderBy`. */
    q?: string;
    /** What to sort by, most important first. Replaces the default order (`sortOrder`, then `name`). */
    orderBy?: OrderBy<'id' | 'name' | 'status' | 'category' | 'type' | 'schemaType' | 'sku' | 'gtin' | 'createdAt' | 'updatedAt' | 'sortOrder' | 'groupKey'>;
    /** Only products created in this range. */
    createdAt?: DateRange;
    /** Only products last updated in this range. */
    updatedAt?: DateRange;
    /** Related things to bring along: `'facets'` gives each product's facets as full values. */
    expand?: Array<'facets'>;
    /** The other filters. A product has to match every one you give. Text is compared ignoring case. */
    filter?: {
        status?: string[];
        productIds?: string[];
        sku?: string;
        gtin?: string;
        /** Only products of one of these kinds: the product's `schemaType`, for example `['exhibit']`. */
        schemaType?: string[];
        /** Only products of one of these types: the product's `type`, which is its `schemaType` when it has none of its own. */
        type?: string[];
        /** Only products in one of these categories. */
        category?: string[];
        /** Only products that carry all of these tags. */
        tags?: string[];
        /** Only the products of this group. */
        groupKey?: string;
        /** Only products with these facet values, by facet key. Give several values and a product must have them all. */
        facetEquals?: Record<string, JsonValue>;
    };
    includeDeleted?: boolean;
}
export interface Product extends ProductKey {
    /**
     * The product's global id (`prd_` + 14 characters): never changes, unique everywhere. Identity only, not an
     * address: links keep using `id`. Accepted wherever a product id goes in a path. Ids can't start with prd_ / itm_.
     */
    uid?: string | null;
    orgId?: string | null;
    name: string;
    description?: string | null;
    gtin?: string | null;
    ownGtin?: string | null;
    additionalGtins?: AdditionalGtin[] | null;
    sku?: string | null;
    /** Canonical type key, e.g. 'ownable-product' */
    schemaType?: string | null;
    /** Alias for schemaType (compat) */
    type?: string | null;
    /** First segment of schemaType, e.g. 'ownable' */
    category?: string | null;
    label?: string | null;
    status?: 'active' | 'deleted' | null;
    sortOrder?: number | null;
    /** The product's main image; null when it has none. A slim reference: `url` is the picture, and `id` fetches the full asset. */
    heroImage?: AssetRef | null;
    /** Ordered array of additional image references */
    additionalImages?: AssetRef[];
    facets?: ProductFacetMap;
    /** Tag keys where value is true */
    tags?: Record<string, boolean>;
    /** Public custom data — readable by everyone, writable by business admins only. */
    data?: Record<string, JsonValue>;
    extra?: Record<string, JsonValue>;
    validCollections?: string[] | null;
    group?: boolean | null;
    groupKey?: string | null;
    createdAt?: ISODateString | null;
    updatedAt?: ISODateString | null;
    deletedAt?: ISODateString | null;
}
/** A product as the business sees it (`products.admin.*`): the public product, plus its business-only data. */
export interface AdminProduct extends Product {
    /** Business-only custom data, never in public reads. See docs/proof-product-data-scoping.md. */
    admin?: Record<string, JsonValue>;
}
export interface ProductInput {
    id?: string;
    name: string;
    description?: string | null;
    gtin?: string | null;
    ownGtin?: string | null;
    additionalGtins?: AdditionalGtin[];
    sku?: string | null;
    schemaType?: string | null;
    label?: string | null;
    status?: string | null;
    sortOrder?: number | null;
    /**
     * Pass the existing `AssetRef` unchanged to keep the current image,
     * or a URL string / `{ url }` object to import a new file.
     */
    heroImage?: AssetRef | ProductImageUrlInput | string | null;
    /**
     * Pass existing `AssetRef` entries unchanged; replace entries with a URL string
     * or `{ url }` object to import new files.
     */
    additionalImages?: Array<AssetRef | ProductImageUrlInput | string>;
    facets?: ProductFacetMap;
    tags?: Record<string, boolean>;
    data?: Record<string, JsonValue>;
    admin?: Record<string, JsonValue>;
    extra?: Record<string, JsonValue>;
    validCollections?: string[];
}
/** How a products.search() was run: returned as `meta` beside the list. */
export interface ProductSearchMeta {
    apiVersion?: 'v1';
    mode?: 'canonical-products' | 'legacy-product-compatibility';
    source?: 'postgres' | 'firestore' | 'compatibility-layer';
    queryMode?: 'canonical' | 'compatibility';
    unsupportedFilters?: string[];
    supportedSortFields?: string[];
}
export interface ProductClaimInput extends ProductKey {
    claimId: string;
    email?: string;
    name?: string;
    emailConfirmation?: boolean;
    data?: Record<string, JsonValue>;
    options?: Record<string, JsonValue>;
}
export type ProductClaimDetails = Omit<ProductClaimInput, 'collectionId' | 'id'>;
export type ProductUpdateInput = Partial<Omit<ProductInput, 'id'>>;
export type ScopedFieldType = 'text' | 'textarea' | 'number' | 'date' | 'select' | 'switch' | 'url';
export interface ScopedFieldDef {
    /** Stable key. Written into the resolved bag at this name. */
    key: string;
    /** Human label for editors and read-only renderers. */
    label: string;
    type: ScopedFieldType;
    required?: boolean;
    placeholder?: string;
    help?: string;
    /** Required when type === 'select'. */
    options?: FieldOption[];
    /** Default value applied when creating a new record. */
    defaultValue?: JsonValue;
    /** Show as a column in the default items table. */
    showInTable?: boolean;
    /** Show on the inline detail / edit view. */
    showInDetail?: boolean;
}
/**
 * `'public'` (default, omitted) reads/writes `product.data[key]`.
 * `'admin'` reads/writes `product.admin[key]` (admin only).
 */
export type ProductFieldScope = 'public' | 'admin';
export type ProductFieldDef = ScopedFieldDef & {
    scope?: ProductFieldScope;
};
/** Shape of the `productFields` collection settings group. */
export interface ProductFieldsConfig {
    fields: ProductFieldDef[];
}
