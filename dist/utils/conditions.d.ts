import type { ItemContext } from '../types/itemContext.js';
/**
 * Geographic region definitions for country-based conditions
 */
export declare const REGION_COUNTRIES: {
    readonly eu: readonly ["AT", "BE", "BG", "HR", "CY", "CZ", "DK", "EE", "FI", "FR", "DE", "GR", "HU", "IE", "IT", "LV", "LT", "LU", "MT", "NL", "PL", "PT", "RO", "SK", "SI", "ES", "SE"];
    readonly eea: readonly ["AT", "BE", "BG", "HR", "CY", "CZ", "DK", "EE", "FI", "FR", "DE", "GR", "HU", "IE", "IT", "LV", "LT", "LU", "MT", "NL", "PL", "PT", "RO", "SK", "SI", "ES", "SE", "IS", "LI", "NO"];
    readonly uk: readonly ["GB"];
    readonly northamerica: readonly ["US", "CA", "MX"];
    readonly asiapacific: readonly ["AU", "NZ", "JP", "KR", "SG", "HK", "TW", "TH", "MY", "PH", "ID", "VN", "IN"];
};
export type RegionKey = keyof typeof REGION_COUNTRIES;
/**
 * Base condition structure
 */
export interface BaseCondition {
    type: string;
    contains?: boolean;
    passes?: boolean;
}
/**
 * Country-based condition
 */
export interface CountryCondition extends BaseCondition {
    type: 'country';
    countries?: string[];
    /** @deprecated Regions are applied automatically when regions is provided. */
    useRegions?: boolean;
    regions?: RegionKey[];
    contains: boolean;
}
/**
 * Version-based condition.
 *
 * A collection can define versions (a title and a code each). A link made for one carries
 * its code as `?v=<code>`; a link with no `v` is the default version. This rule passes or
 * fails by the version on the link the visitor arrived on (see `linkVersion`).
 */
export interface VersionCondition extends BaseCondition {
    type: 'version';
    /**
     * The versions the rule lists. Each entry is a code, or `{ value, title }` as the
     * conditions editor saves it. The default version (a link with no `v`) is `null` or `''`.
     */
    versions: Array<string | null | {
        value?: string | null;
        title?: string;
    }>;
    /** true = "is one of", anything else = "is not one of" */
    contains?: boolean;
}
/**
 * Device/platform condition
 */
export interface DeviceCondition extends BaseCondition {
    type: 'device';
    displays: Array<'android' | 'ios' | 'win' | 'mac' | 'desktop' | 'mobile'>;
    contains: boolean;
}
/**
 * Nested condition reference
 */
export interface NestedCondition extends BaseCondition {
    type: 'condition';
    conditionId: string;
    passes: boolean;
}
/**
 * User type condition
 */
export interface UserCondition extends BaseCondition {
    type: 'user';
    userType: 'valid' | 'invalid' | 'owner' | 'admin' | 'group';
    /** `group` only: the user must be in at least one of these user groups (ids or keys). */
    groupIds?: string[];
    /** `group` only: a single user group (id or key). Same as `groupIds: [groupId]`. */
    groupId?: string;
}
/**
 * Product-based condition
 */
export interface ProductCondition extends BaseCondition {
    type: 'product';
    productIds: string[];
    contains: boolean;
}
/**
 * Tag-based condition
 */
export interface TagCondition extends BaseCondition {
    type: 'tag';
    tags: string[];
    contains: boolean;
}
/**
 * Date-based condition
 */
export interface DateCondition extends BaseCondition {
    type: 'date';
    dateTest: 'before' | 'after' | 'between';
    beforeDate?: string;
    afterDate?: string;
    rangeDate?: [string, string];
}
/**
 * Geofence condition
 */
export interface GeofenceCondition extends BaseCondition {
    type: 'geofence';
    top: number;
    bottom: number;
    left: number;
    right: number;
    contains: boolean;
}
/**
 * Value comparison condition
 */
export interface ValueCondition extends BaseCondition {
    type: 'value';
    field: string;
    fieldType: 'string' | 'boolean' | 'integer' | 'number';
    validationType: 'equal' | 'not' | 'greater' | 'less';
    value: string | number | boolean;
}
/**
 * Item status condition — one condition type for everything conditions
 * need to know about "the item," so sub-apps don't have to juggle a
 * separate authenticity condition alongside this one.
 *
 * Two families of `statusType`, kept in one enum on purpose:
 * - **Claim/ownership** (unchanged): `isClaimable`, `notClaimable`,
 *   `isVirtual`, `notVirtual`, `hasProof`, `noProof`. These read
 *   `params.proof` — whether a resolved proof record was supplied at all,
 *   and its claim/virtual flags. `noProof` only means "nothing was even
 *   attempted"; it does NOT distinguish that from "an identifier was
 *   passed but didn't resolve" — see `invalidProof` below for that case.
 * - **Authenticity** (reads `params.itemContext` — see `ItemContext`,
 *   docs/item-context.md): `isAuthentic`, `notAuthentic`, `invalidProof`,
 *   `isRescan`.
 *   - `invalidProof` is specifically "an identifier was passed and resolution
 *     was attempted, but it came back invalid or not-found" — the "someone
 *     scanned a fake tag / typed a bad serial" case, as opposed to `noProof`
 *     ("nothing was on the URL to check at all").
 *   - `isAuthentic` is true for both a fresh tap and a rescan. `isRescan` is
 *     authentic but a duplicate/replayed tap (`status === 'rescan'`) — e.g.
 *     a page refresh or the back button — for suppressing "first scan"
 *     celebration UX without treating the tag as fake.
 */
export interface ItemStatusCondition extends BaseCondition {
    type: 'itemStatus';
    statusType: 'isClaimable' | 'notClaimable' | 'noProof' | 'hasProof' | 'isVirtual' | 'notVirtual' | 'isAuthentic' | 'notAuthentic' | 'invalidProof' | 'isRescan';
}
/**
 * Facet-based condition — gates on the facet values assigned to the current product.
 *
 * The `facetKey` identifies which facet dimension to inspect (e.g. `'material'`, `'region'`,
 * `'certifications'`).  The optional `values` array lists the value `key`s to test.
 *
 * ### Match modes (`matchMode`)
 *
 * | Mode | Passes when |
 * |------|-------------|
 * | `'any'` (default) | The product has **at least one** of the listed values on this facet |
 * | `'all'` | The product has **every** listed value (multi-value facets only) |
 * | `'none'` | The product has **none** of the listed values |
 * | `'hasFacet'` | The product has **any** value on this facet (ignores `values`) |
 * | `'notHasFacet'` | The product has **no** values on this facet (ignores `values`) |
 *
 * ### Examples
 *
 * ```typescript
 * // Must carry the 'cotton' or 'linen' value on the 'material' facet
 * { type: 'facet', facetKey: 'material', matchMode: 'any', values: ['cotton', 'linen'] }
 *
 * // Must carry BOTH 'organic' and 'recycled' on the 'certifications' facet
 * { type: 'facet', facetKey: 'certifications', matchMode: 'all', values: ['organic', 'recycled'] }
 *
 * // Must NOT carry 'discontinued' on the 'status' facet
 * { type: 'facet', facetKey: 'status', matchMode: 'none', values: ['discontinued'] }
 *
 * // Product must have at least one value on the 'region' facet
 * { type: 'facet', facetKey: 'region', matchMode: 'hasFacet' }
 * ```
 */
export interface FacetCondition extends BaseCondition {
    type: 'facet';
    /** The facet dimension key to inspect (e.g. `'material'`, `'region'`) */
    facetKey: string;
    /**
     * How to match against `values`.
     * - `'any'` — pass if the product has at least one of the listed values (default)
     * - `'all'` — pass if the product has every listed value
     * - `'none'` — pass if the product has none of the listed values
     * - `'hasFacet'` — pass if the product has any value on this facet (ignores `values`)
     * - `'notHasFacet'` — pass if the product has no values on this facet (ignores `values`)
     */
    matchMode?: 'any' | 'all' | 'none' | 'hasFacet' | 'notHasFacet';
    /**
     * Facet value keys to test against.
     * Required for `'any'`, `'all'`, and `'none'` match modes.
     * Ignored for `'hasFacet'` and `'notHasFacet'`.
     */
    values?: string[];
}
/**
 * Union of all condition types
 */
export type Condition = CountryCondition | VersionCondition | DeviceCondition | NestedCondition | UserCondition | ProductCondition | TagCondition | FacetCondition | DateCondition | GeofenceCondition | ValueCondition | ItemStatusCondition;
/**
 * Condition set that combines multiple conditions
 */
export interface ConditionSet {
    id?: string;
    type?: 'and' | 'or';
    conditions?: Condition[];
}
/**
 * User location information
 */
export interface UserLocation {
    country?: string;
    latitude?: number;
    longitude?: number;
}
/**
 * Platform detection information
 */
export interface PlatformInfo {
    android?: boolean;
    ios?: boolean;
    win?: boolean;
    mac?: boolean;
}
/**
 * Statistics/tracking information
 */
export interface StatsInfo {
    /**
     * The version on the visitor's link. Leave it out and a version rule reads it from the
     * address itself (`linkVersion()`); pass `null` to say "the default version" outright.
     */
    version?: string | null;
    platform?: PlatformInfo;
    mobile?: boolean;
}
/**
 * User information for condition validation
 */
export interface UserInfo {
    valid: boolean;
    uid?: string;
    location?: UserLocation;
    /**
     * The user groups this person is in: keys and/or ids. Fill it from `userGroups.mine({ collectionId })`
     * (`[...userGroups, ...userGroupIds]`) so a `group` condition can be checked.
     */
    groups?: string[];
}
/**
 * Product information for condition validation
 */
export interface ProductInfo {
    id: string;
    tags?: Record<string, any>;
    /**
     * Facet assignments on this product: maps each facet key to an array of assigned
     * value slugs/keys. Matches the slim shape returned by the Products API.
     *
     * @example
     * ```ts
     * { material: ['cotton'], certifications: ['organic', 'recycled'] }
     * ```
     */
    facets?: Record<string, string[]>;
}
/**
 * Proof information for condition validation
 */
export interface ProofInfo {
    id?: string;
    userId?: string;
    claimable?: boolean;
    virtual?: boolean;
}
/**
 * Collection information for condition validation
 */
export interface CollectionInfo {
    id: string;
    roles?: Record<string, any>;
}
/**
 * Parameters for condition validation
 */
export interface ConditionOptions {
    /** The condition set to validate (if not using conditionId) */
    condition?: ConditionSet;
    /** ID of a condition to load and validate */
    conditionId?: string;
    /** Stack to prevent infinite recursion in nested conditions */
    conditionStack?: string[];
    /** User information */
    user?: UserInfo;
    /** Product information */
    product?: ProductInfo;
    /** Proof information */
    proof?: ProofInfo;
    /** Collection information */
    collection?: CollectionInfo;
    /** Authenticity context for the item (proof) the URL points at, if any */
    itemContext?: ItemContext;
    /** Statistics/tracking information */
    stats?: StatsInfo;
    /** Load a saved condition by id (optional; by default the collection's saved conditions are read with `conditions.get`) */
    fetchCondition?: (collectionId: string, conditionId: string) => Promise<ConditionSet | null>;
    /** Function to get user's current location (optional) */
    getLocation?: () => Promise<{
        latitude: number;
        longitude: number;
    }>;
    /** Enable verbose condition evaluation logging for this invocation */
    debugConditions?: boolean | ConditionDebugOptions;
    /** Any additional custom fields for value-based conditions */
    [key: string]: any;
}
export type ConditionDebugLogger = (...args: any[]) => void;
export interface ConditionDebugOptions {
    enabled?: boolean;
    logger?: ConditionDebugLogger;
    label?: string;
}
/**
 * Validates if a condition set passes based on the provided parameters.
 *
 * Conditions are commonly used for controlling page rendering, content visibility,
 * and feature access based on various criteria like geography, device type, user status, etc.
 *
 * Supports multiple condition types:
 * - **country** - Geographic restrictions (countries or regions like EU, EEA)
 * - **version** - The version on the visitor's link (`?v=code`), e.g. one of two QR codes for a product
 * - **device** - Platform/device targeting (iOS, Android, desktop, mobile)
 * - **user** - User authentication status (logged in, owner, admin)
 * - **product** - Product-specific conditions
 * - **tag** - Product tag-based conditions
 * - **facet** - Product facet-based conditions (any/all/none of specific facet values)
 * - **date** - Time-based conditions (before, after, between dates)
 * - **geofence** - Location-based restrictions
 * - **value** - Custom field comparisons
 * - **itemStatus** - Proof/item status checks: claimable, virtual, presence
 *   (`hasProof`/`noProof`), and authenticity (`isAuthentic`/`notAuthentic`/
 *   `invalidProof`/`isRescan`)
 * - **condition** - Nested condition references
 *
 * Conditions can be combined with AND or OR logic.
 *
 * @param params - Validation parameters including condition and context
 * @returns Promise that resolves to true if condition passes, false otherwise
 *
 * @example
 * ```typescript
 * import { validateCondition } from '@proveanything/smartlinks'
 *
 * // Simple country check
 * const canShow = await validateCondition({
 *   condition: {
 *     type: 'and',
 *     conditions: [{
 *       type: 'country',
 *       regions: ['eu'],
 *       contains: true
 *     }]
 *   },
 *   user: { valid: true, location: { country: 'DE' } }
 * })
 *
 * // Multiple conditions with AND logic
 * const result = await validateCondition({
 *   condition: {
 *     type: 'and',
 *     conditions: [
 *       { type: 'user', userType: 'valid' },
 *       { type: 'device', displays: ['mobile'], contains: true }
 *     ]
 *   },
 *   user: { valid: true },
 *   stats: { mobile: true }
 * })
 *
 * // Date-based condition
 * const isActive = await validateCondition({
 *   condition: {
 *     type: 'and',
 *     conditions: [{
 *       type: 'date',
 *       dateTest: 'between',
 *       rangeDate: ['2026-01-01', '2026-12-31']
 *     }]
 *   }
 * })
 * ```
 */
export declare function validateCondition(params: ConditionOptions): Promise<boolean>;
/** The query parameter a link carries its version in: `?v=<code>`. */
export declare const LINK_VERSION_PARAM = "v";
/**
 * The version on the visitor's link: the `v` in the address, or `null` for the default
 * version (no `v`, or an empty one).
 *
 * A collection can define versions (a title and a code each); a QR code or link made for
 * one carries `?v=<code>`. Read from this window's own address, in the query string or in
 * the query part of a `#/…?…` route. An app shown directly inside the Portal shares the
 * Portal's address, which keeps `v` as the visitor moves around; a framed app is handed `v`
 * among its own parameters. On a server there is no address, so the answer is `null`
 * unless one is passed in.
 *
 * The version is in the link, so anyone can change or remove it: fine for choosing what
 * to show, never for guarding something private.
 *
 * @param location - An address to read instead of the window's (`{ search, hash }`)
 *
 * @example
 * ```typescript
 * utils.linkVersion()                          // 'trade' on …/product/123?v=trade
 * utils.linkVersion({ search: '?v=trade' })    // 'trade'
 * utils.linkVersion({ search: '' })            // null (the default version)
 * ```
 */
export declare function linkVersion(location?: {
    search?: string | null;
    hash?: string | null;
} | null): string | null;
/**
 * The same link for a version: sets `v` on a URL or path, or takes it off for the default
 * version (`null`, `undefined` or `''`). Everything else on the link is left as it is.
 *
 * For a link you are building, pass `version` to `buildGs1DigitalLink` / `buildPortalPath`
 * instead. See docs/versions.md.
 *
 * @example
 * ```typescript
 * utils.withLinkVersion('https://id.brand.com/01/05012345678900?17=260630', 'plain')
 * // 'https://id.brand.com/01/05012345678900?17=260630&v=plain'
 * utils.withLinkVersion('/c/abc123/prod1?v=plain', null)   // '/c/abc123/prod1'
 * ```
 */
export declare function withLinkVersion(url: string, version: string | null | undefined): string;
/**
 * A collection's versions, tidied: entries with a code, in order, each code once, the
 * title falling back to the code. Empty when the collection keeps none.
 *
 * @example
 * ```typescript
 * utils.collectionVersions(collection)
 * // [{ title: 'Marketing', code: 'marketing' }, { title: 'Plain', code: 'plain' }]
 * ```
 */
export declare function collectionVersions(collection: {
    versions?: unknown;
} | null | undefined): Array<{
    title: string;
    code: string;
    description?: string;
}>;
/**
 * Whether a version rule passes for a version code (`null` = the default version).
 * The same reading `validateCondition` uses; for hosts that check their own rules.
 *
 * `contains: true` is "is one of"; anything else is "is not one of".
 *
 * @example
 * ```typescript
 * utils.versionRulePasses({ versions: ['trade'], contains: true }, utils.linkVersion())
 * ```
 */
export declare function versionRulePasses(rule: {
    versions?: VersionCondition['versions'] | null;
    contains?: boolean | null;
}, version: string | null | undefined): boolean;
/**
 * Clear the condition cache
 */
export declare function clearConditionCache(): void;
