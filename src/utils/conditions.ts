// src/utils/conditions.ts

import type { ItemContext } from '../types/itemContext'
import { request } from '../http'

/**
 * Geographic region definitions for country-based conditions
 */
export const REGION_COUNTRIES = {
  // European Union (27 member states as of 2026)
  eu: ['AT', 'BE', 'BG', 'HR', 'CY', 'CZ', 'DK', 'EE', 'FI', 'FR', 'DE', 'GR', 'HU', 'IE', 'IT', 'LV', 'LT', 'LU', 'MT', 'NL', 'PL', 'PT', 'RO', 'SK', 'SI', 'ES', 'SE'],
  
  // European Economic Area (EU + EFTA countries in EEA)
  eea: ['AT', 'BE', 'BG', 'HR', 'CY', 'CZ', 'DK', 'EE', 'FI', 'FR', 'DE', 'GR', 'HU', 'IE', 'IT', 'LV', 'LT', 'LU', 'MT', 'NL', 'PL', 'PT', 'RO', 'SK', 'SI', 'ES', 'SE', 'IS', 'LI', 'NO'],
  
  // United Kingdom
  uk: ['GB'],
  
  // North America
  northamerica: ['US', 'CA', 'MX'],
  
  // Asia Pacific (major markets)
  asiapacific: ['AU', 'NZ', 'JP', 'KR', 'SG', 'HK', 'TW', 'TH', 'MY', 'PH', 'ID', 'VN', 'IN']
} as const

export type RegionKey = keyof typeof REGION_COUNTRIES

/**
 * Base condition structure
 */
export interface BaseCondition {
  type: string
  contains?: boolean
  passes?: boolean
}

/**
 * Country-based condition
 */
export interface CountryCondition extends BaseCondition {
  type: 'country'
  countries?: string[]
  /** @deprecated Regions are applied automatically when regions is provided. */
  useRegions?: boolean
  regions?: RegionKey[]
  contains: boolean
}

/**
 * Version-based condition.
 *
 * A collection can define versions (a title and a code each). A link made for one carries
 * its code as `?v=<code>`; a link with no `v` is the default version. This rule passes or
 * fails by the version on the link the visitor arrived on (see `linkVersion`).
 */
export interface VersionCondition extends BaseCondition {
  type: 'version'
  /**
   * The versions the rule lists. Each entry is a code, or `{ value, title }` as the
   * conditions editor saves it. The default version (a link with no `v`) is `null` or `''`.
   */
  versions: Array<string | null | { value?: string | null; title?: string }>
  /** true = "is one of", anything else = "is not one of" */
  contains?: boolean
}

/**
 * Device/platform condition
 */
export interface DeviceCondition extends BaseCondition {
  type: 'device'
  displays: Array<'android' | 'ios' | 'win' | 'mac' | 'desktop' | 'mobile'>
  contains: boolean
}

/**
 * Nested condition reference
 */
export interface NestedCondition extends BaseCondition {
  type: 'condition'
  conditionId: string
  passes: boolean
}

/**
 * User type condition
 */
export interface UserCondition extends BaseCondition {
  type: 'user'
  userType: 'valid' | 'invalid' | 'owner' | 'admin' | 'group'
  /** `group` only: the user must be in at least one of these user groups (ids or keys). */
  groupIds?: string[]
  /** `group` only: a single user group (id or key). Same as `groupIds: [groupId]`. */
  groupId?: string
}

/**
 * Product-based condition
 */
export interface ProductCondition extends BaseCondition {
  type: 'product'
  productIds: string[]
  contains: boolean
}

/**
 * Tag-based condition
 */
export interface TagCondition extends BaseCondition {
  type: 'tag'
  tags: string[]
  contains: boolean
}

/**
 * Date-based condition
 */
export interface DateCondition extends BaseCondition {
  type: 'date'
  dateTest: 'before' | 'after' | 'between'
  beforeDate?: string
  afterDate?: string
  rangeDate?: [string, string]
}

/**
 * Geofence condition
 */
export interface GeofenceCondition extends BaseCondition {
  type: 'geofence'
  top: number
  bottom: number
  left: number
  right: number
  contains: boolean
}

/**
 * Value comparison condition
 */
export interface ValueCondition extends BaseCondition {
  type: 'value'
  field: string
  fieldType: 'string' | 'boolean' | 'integer' | 'number'
  validationType: 'equal' | 'not' | 'greater' | 'less'
  value: string | number | boolean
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
  type: 'itemStatus'
  statusType:
    | 'isClaimable'
    | 'notClaimable'
    | 'noProof'
    | 'hasProof'
    | 'isVirtual'
    | 'notVirtual'
    | 'isAuthentic'
    | 'notAuthentic'
    | 'invalidProof'
    | 'isRescan'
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
  type: 'facet'
  /** The facet dimension key to inspect (e.g. `'material'`, `'region'`) */
  facetKey: string
  /**
   * How to match against `values`.
   * - `'any'` — pass if the product has at least one of the listed values (default)
   * - `'all'` — pass if the product has every listed value
   * - `'none'` — pass if the product has none of the listed values
   * - `'hasFacet'` — pass if the product has any value on this facet (ignores `values`)
   * - `'notHasFacet'` — pass if the product has no values on this facet (ignores `values`)
   */
  matchMode?: 'any' | 'all' | 'none' | 'hasFacet' | 'notHasFacet'
  /**
   * Facet value keys to test against.
   * Required for `'any'`, `'all'`, and `'none'` match modes.
   * Ignored for `'hasFacet'` and `'notHasFacet'`.
   */
  values?: string[]
}

/**
 * Union of all condition types
 */
export type Condition = 
  | CountryCondition
  | VersionCondition
  | DeviceCondition
  | NestedCondition
  | UserCondition
  | ProductCondition
  | TagCondition
  | FacetCondition
  | DateCondition
  | GeofenceCondition
  | ValueCondition
  | ItemStatusCondition

/**
 * Condition set that combines multiple conditions
 */
export interface ConditionSet {
  id?: string
  type?: 'and' | 'or'
  conditions?: Condition[]
}

/**
 * User location information
 */
export interface UserLocation {
  country?: string
  latitude?: number
  longitude?: number
}

/**
 * Platform detection information
 */
export interface PlatformInfo {
  android?: boolean
  ios?: boolean
  win?: boolean
  mac?: boolean
}

/**
 * Statistics/tracking information
 */
export interface StatsInfo {
  /**
   * The version on the visitor's link. Leave it out and a version rule reads it from the
   * address itself (`linkVersion()`); pass `null` to say "the default version" outright.
   */
  version?: string | null
  platform?: PlatformInfo
  mobile?: boolean
}

/**
 * User information for condition validation
 */
export interface UserInfo {
  valid: boolean
  uid?: string
  location?: UserLocation
  /**
   * The user groups this person is in: keys and/or ids. Fill it from `userGroups.mine({ collectionId })`
   * (`[...userGroups, ...userGroupIds]`) so a `group` condition can be checked.
   */
  groups?: string[]
}

/**
 * Product information for condition validation
 */
export interface ProductInfo {
  id: string
  tags?: Record<string, any>
  /**
   * Facet assignments on this product: maps each facet key to an array of assigned
   * value slugs/keys. Matches the slim shape returned by the Products API.
   *
   * @example
   * ```ts
   * { material: ['cotton'], certifications: ['organic', 'recycled'] }
   * ```
   */
  facets?: Record<string, string[]>
}

/**
 * Proof information for condition validation
 */
export interface ProofInfo {
  id?: string
  userId?: string
  claimable?: boolean
  virtual?: boolean
}

/**
 * Collection information for condition validation
 */
export interface CollectionInfo {
  id: string
  roles?: Record<string, any>
}

/**
 * Parameters for condition validation
 */
export interface ConditionOptions {
  /** The condition set to validate (if not using conditionId) */
  condition?: ConditionSet
  /** ID of a condition to load and validate */
  conditionId?: string
  /** Stack to prevent infinite recursion in nested conditions */
  conditionStack?: string[]
  /** User information */
  user?: UserInfo
  /** Product information */
  product?: ProductInfo
  /** Proof information */
  proof?: ProofInfo
  /** Collection information */
  collection?: CollectionInfo
  /** Authenticity context for the item (proof) the URL points at, if any */
  itemContext?: ItemContext
  /** Statistics/tracking information */
  stats?: StatsInfo
  /** Load a saved condition by id (optional; by default the collection's saved conditions are read with `conditions.get`) */
  fetchCondition?: (collectionId: string, conditionId: string) => Promise<ConditionSet | null>
  /** Function to get user's current location (optional) */
  getLocation?: () => Promise<{ latitude: number; longitude: number }>
  /** Enable verbose condition evaluation logging for this invocation */
  debugConditions?: boolean | ConditionDebugOptions
  /** Any additional custom fields for value-based conditions */
  [key: string]: any
}

export type ConditionDebugLogger = (...args: any[]) => void

export interface ConditionDebugOptions {
  enabled?: boolean
  logger?: ConditionDebugLogger
  label?: string
}

type ConditionCheckResult = {
  passed: boolean
  detail?: string
  context?: Record<string, unknown>
}

type ConditionDebugState = {
  depth: number
  logger: ConditionDebugLogger
  label?: string
}

type InternalConditionParams = ConditionOptions & {
  __conditionDebugState?: ConditionDebugState
}

// Condition cache
const conditionCache: Record<string, ConditionSet> = {}

/** The default loader: a collection's saved condition, from the public API; null when there isn't one. */
async function fetchSavedCondition(collectionId: string, conditionId: string): Promise<ConditionSet | null> {
  try {
    return await request<ConditionSet>(`/public/collection/${encodeURIComponent(collectionId)}/condition/${encodeURIComponent(conditionId)}`)
  } catch {
    return null
  }
}
const CONDITION_DEBUG_GLOBAL_KEY = 'SMARTLINKS_CONDITION_DEBUG'

function defaultConditionDebugLogger(...args: any[]) {
  if (typeof console === 'undefined') return
  if (typeof console.debug === 'function') {
    console.debug(...args)
    return
  }
  if (typeof console.log === 'function') {
    console.log(...args)
  }
}

function getGlobalConditionDebugOptions(): boolean | ConditionDebugOptions | undefined {
  if (typeof globalThis === 'undefined') {
    return undefined
  }

  const value = (globalThis as Record<string, unknown>)[CONDITION_DEBUG_GLOBAL_KEY]
  if (typeof value === 'boolean') {
    return value
  }
  if (value && typeof value === 'object') {
    return value as ConditionDebugOptions
  }
  return undefined
}

function resolveConditionDebugState(params: ConditionOptions): ConditionDebugState | undefined {
  const globalOptions = getGlobalConditionDebugOptions()
  const localOptions = params.debugConditions
  const mergedOptions: ConditionDebugOptions = {
    ...(typeof globalOptions === 'object' ? globalOptions : {}),
    ...(typeof localOptions === 'object' ? localOptions : {}),
  }

  let enabled = false
  if (typeof globalOptions === 'boolean') {
    enabled = globalOptions
  } else if (typeof globalOptions === 'object' && globalOptions) {
    enabled = globalOptions.enabled ?? true
  }

  if (typeof localOptions === 'boolean') {
    enabled = localOptions
  } else if (typeof localOptions === 'object' && localOptions) {
    enabled = localOptions.enabled ?? true
  }

  if (!enabled) {
    return undefined
  }

  return {
    depth: 0,
    label: mergedOptions.label,
    logger: mergedOptions.logger ?? defaultConditionDebugLogger,
  }
}

function createChildDebugState(state: ConditionDebugState | undefined): ConditionDebugState | undefined {
  if (!state) {
    return undefined
  }

  return {
    ...state,
    depth: state.depth + 1,
  }
}

function logConditionDebug(state: ConditionDebugState | undefined, message: string, context?: Record<string, unknown>) {
  if (!state) {
    return
  }

  const indent = '  '.repeat(state.depth)
  const prefix = state.label
    ? `[smartlinks:conditions:${state.label}]`
    : '[smartlinks:conditions]'

  if (context) {
    state.logger(`${prefix} ${indent}${message}`, context)
    return
  }

  state.logger(`${prefix} ${indent}${message}`)
}

function summarizeConditionSet(condition: ConditionSet): string {
  return `${condition.type ?? 'and'} (${condition.conditions?.length ?? 0} conditions)`
}

function summarizeCondition(condition: Condition): string {
  switch (condition.type) {
    case 'country':
      return `country regions=${condition.regions?.join(',') || 'none'} countries=${condition.countries?.join(',') || 'none'} contains=${condition.contains}`
    case 'version':
      return `version [${condition.versions.join(', ')}] contains=${condition.contains}`
    case 'device':
      return `device [${condition.displays.join(', ')}] contains=${condition.contains}`
    case 'condition':
      return `condition ref=${condition.conditionId} passes=${condition.passes}`
    case 'user':
      return `user type=${condition.userType}`
    case 'product':
      return `product ids=${condition.productIds.join(', ')} contains=${condition.contains}`
    case 'tag':
      return `tag tags=${condition.tags.join(', ')} contains=${condition.contains}`
    case 'date':
      return `date test=${condition.dateTest}`
    case 'geofence':
      return `geofence contains=${condition.contains}`
    case 'value':
      return `value field=${condition.field} ${condition.validationType} ${String(condition.value)}`
    case 'facet': {
      const mode = condition.matchMode ?? 'any'
      const vals = condition.values?.join(', ') ?? '—'
      return `facet key=${condition.facetKey} mode=${mode} values=[${vals}]`
    }
    case 'itemStatus':
      return `itemStatus ${condition.statusType}`
    default:
      return 'unknown condition'
  }
}

async function evaluateConditionEntry(condition: Condition, params: InternalConditionParams): Promise<ConditionCheckResult | undefined> {
  switch (condition.type) {
    case 'country':
      return validateCountry(condition as CountryCondition, params)
    case 'version':
      return validateVersion(condition as VersionCondition, params)
    case 'device':
      return validateDevice(condition as DeviceCondition, params)
    case 'condition':
      return validateNestedCondition(condition as NestedCondition, params)
    case 'user':
      return validateUser(condition as UserCondition, params)
    case 'product':
      return validateProduct(condition as ProductCondition, params)
    case 'tag':
      return validateTag(condition as TagCondition, params)
    case 'date':
      return validateDate(condition as DateCondition, params)
    case 'geofence':
      return validateGeofence(condition as GeofenceCondition, params)
    case 'value':
      return validateValue(condition as ValueCondition, params)
    case 'facet':
      return validateFacet(condition as FacetCondition, params)
    case 'itemStatus':
      return validateItemStatus(condition as ItemStatusCondition, params)
    default:
      return undefined
  }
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
export async function validateCondition(params: ConditionOptions): Promise<boolean> {
  const internalParams = params as InternalConditionParams
  internalParams.__conditionDebugState ??= resolveConditionDebugState(params)
  const debugState = internalParams.__conditionDebugState

  // If no condition specified, pass by default
  if (!params.conditionId && !params.condition) {
    logConditionDebug(debugState, 'No condition supplied; passing by default.')
    return true
  }

  let cond = params.condition

  // Load condition by ID if specified
  if (params.conditionId) {
    // Check cache first
    if (!conditionCache[params.conditionId]) {
      logConditionDebug(debugState, 'Condition cache miss.', { conditionId: params.conditionId })
      // Fetch it: the caller's own loader, else the collection's saved conditions
      if (params.collection) {
        const fetchedCond = await (params.fetchCondition ?? fetchSavedCondition)(params.collection.id, params.conditionId)
        if (fetchedCond) {
          conditionCache[params.conditionId] = fetchedCond
          logConditionDebug(debugState, 'Fetched condition into cache.', {
            conditionId: params.conditionId,
            conditionSet: summarizeConditionSet(fetchedCond),
          })
        }
      }
    }

    if (!conditionCache[params.conditionId]) {
      logConditionDebug(debugState, 'Condition not found; passing by default.', { conditionId: params.conditionId })
      return true
    }

    // Prevent infinite recursion
    params.conditionStack ??= []
    params.conditionStack.push(params.conditionId)

    cond = conditionCache[params.conditionId]
  } else {
    logConditionDebug(debugState, 'Evaluating inline condition set.', {
      conditionSet: cond ? summarizeConditionSet(cond) : 'none',
    })
  }

  // A switched-off condition passes for everyone
  if ((cond as { disabled?: boolean } | undefined)?.disabled) {
    logConditionDebug(debugState, 'Condition is switched off; passing.')
    return true
  }

  if (!cond) {
    logConditionDebug(debugState, 'Resolved condition set is empty; passing by default.')
    return true
  }

  // Default to AND logic
  const conditionType = cond.type ?? 'and'

  // Empty condition set passes
  if (!cond.conditions || cond.conditions.length === 0) {
    logConditionDebug(debugState, 'Condition set has no entries; passing by default.', {
      conditionSet: summarizeConditionSet(cond),
    })
    return true
  }

  logConditionDebug(debugState, 'Condition set start.', {
    logic: conditionType,
    conditionCount: cond.conditions.length,
    conditionId: params.conditionId,
  })

  // Evaluate each condition
  for (const [index, c] of cond.conditions.entries()) {
    logConditionDebug(debugState, `Condition ${index + 1}/${cond.conditions.length} start: ${summarizeCondition(c)}`)
    const evaluation = await evaluateConditionEntry(c, internalParams)

    if (!evaluation) {
      logConditionDebug(debugState, `Condition ${index + 1} skipped: unknown type.`, { type: c.type })
      continue
    }

    logConditionDebug(debugState, `Condition ${index + 1} result: ${evaluation.passed ? 'PASS' : 'FAIL'}`, {
      type: c.type,
      detail: evaluation.detail,
      ...evaluation.context,
    })

    // AND logic: if any condition fails, entire set fails
    if (!evaluation.passed && conditionType === 'and') {
      logConditionDebug(debugState, 'Condition set short-circuited to FAIL (AND logic).')
      return false
    }

    // OR logic: if any condition passes, entire set passes
    if (evaluation.passed && conditionType === 'or') {
      logConditionDebug(debugState, 'Condition set short-circuited to PASS (OR logic).')
      return true
    }
  }

  // AND: all passed
  if (conditionType === 'and') {
    logConditionDebug(debugState, 'Condition set result: PASS.')
    return true
  }

  // OR: all failed
  logConditionDebug(debugState, 'Condition set result: FAIL.')
  return false
}

/**
 * Validate country-based condition
 */
async function validateCountry(condition: CountryCondition, params: ConditionOptions): Promise<ConditionCheckResult> {
  const country = params.user?.location?.country

  if (!country) {
    return {
      passed: false,
      detail: 'User country was not available.',
    }
  }

  // Build country list from direct countries and any configured regions.
  const countryList = [...(condition.countries || [])]

  if (condition.regions?.length) {
    for (const region of condition.regions) {
      if (REGION_COUNTRIES[region]) {
        countryList.push(...REGION_COUNTRIES[region])
      }
    }
  }

  const normalizedCountryList = [...new Set(countryList)]

  if (!normalizedCountryList.length) {
    return {
      passed: false,
      detail: 'No countries or regions were configured on the condition.',
    }
  }

  const inList = normalizedCountryList.includes(country)

  // contains=true: pass if country IS in list
  // contains=false: pass if country is NOT in list
  return {
    passed: condition.contains ? inList : !inList,
    detail: condition.contains
      ? `Country ${country} ${inList ? 'matched' : 'did not match'} the allowed list.`
      : `Country ${country} ${inList ? 'matched' : 'did not match'} the blocked list.`,
    context: {
      country,
      regions: condition.regions,
      countryList: normalizedCountryList,
      contains: condition.contains,
    },
  }
}

/** The query parameter a link carries its version in: `?v=<code>`. */
export const LINK_VERSION_PARAM = 'v'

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
export function linkVersion(location?: { search?: string | null; hash?: string | null } | null): string | null {
  const where = location ?? (typeof window !== 'undefined' ? window.location : undefined)
  if (!where) return null
  try {
    const fromSearch = new URLSearchParams(where.search || '').get(LINK_VERSION_PARAM)
    if (fromSearch) return fromSearch
    const hash = where.hash || ''
    const q = hash.indexOf('?')
    if (q >= 0) {
      const fromHash = new URLSearchParams(hash.slice(q + 1)).get(LINK_VERSION_PARAM)
      if (fromHash) return fromHash
    }
  } catch {
    // an address that can't be read is the default version
  }
  return null
}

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
export function withLinkVersion(url: string, version: string | null | undefined): string {
  if (!url) return url
  const hashAt = url.indexOf('#')
  const hash = hashAt >= 0 ? url.slice(hashAt) : ''
  const beforeHash = hashAt >= 0 ? url.slice(0, hashAt) : url
  const queryAt = beforeHash.indexOf('?')
  const base = queryAt >= 0 ? beforeHash.slice(0, queryAt) : beforeHash
  const query = queryAt >= 0 ? beforeHash.slice(queryAt + 1) : ''
  // Other parameters keep their exact spelling (GS1 data attributes must not be re-encoded).
  const kept = query.split('&').filter((part) => part && decodeQueryKey(part) !== LINK_VERSION_PARAM)
  if (version) kept.push(`${LINK_VERSION_PARAM}=${encodeURIComponent(version)}`)
  return base + (kept.length ? `?${kept.join('&')}` : '') + hash
}

function decodeQueryKey(part: string): string {
  const key = part.split('=')[0]
  try {
    return decodeURIComponent(key.replace(/\+/g, ' '))
  } catch {
    return key
  }
}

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
export function collectionVersions(
  collection: { versions?: unknown } | null | undefined,
): Array<{ title: string; code: string; description?: string }> {
  const list = collection?.versions
  if (!Array.isArray(list)) return []
  const seen = new Set<string>()
  const out: Array<{ title: string; code: string; description?: string }> = []
  for (const entry of list) {
    if (!entry || typeof entry !== 'object') continue
    const { code: rawCode, title: rawTitle, description: rawDescription } = entry as Record<string, unknown>
    const code = typeof rawCode === 'string' ? rawCode.trim() : ''
    if (!code || seen.has(code)) continue
    seen.add(code)
    const title = typeof rawTitle === 'string' && rawTitle.trim() ? rawTitle.trim() : code
    const description = typeof rawDescription === 'string' && rawDescription.trim() ? rawDescription.trim() : undefined
    out.push({ title, code, ...(description ? { description } : {}) })
  }
  return out
}

/** One listed version as a code: `'trade'` and `{ value: 'trade' }` are the same; `''` and `null` are the default. */
function versionCode(entry: unknown): string | null {
  const code = entry && typeof entry === 'object' ? (entry as { value?: unknown }).value : entry
  return typeof code === 'string' && code !== '' ? code : null
}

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
export function versionRulePasses(
  rule: { versions?: VersionCondition['versions'] | null; contains?: boolean | null },
  version: string | null | undefined,
): boolean {
  const inList = (rule.versions || []).map(versionCode).includes(version || null)
  return rule.contains ? inList : !inList
}

/**
 * Validate version-based condition
 */
async function validateVersion(condition: VersionCondition, params: ConditionOptions): Promise<ConditionCheckResult> {
  // The caller's version when it gives one (null = the default); otherwise the one on the link.
  const given = params.stats?.version
  const version = (given === undefined ? linkVersion() : given) || null
  const passed = versionRulePasses(condition, version)
  const inList = condition.contains ? passed : !passed

  return {
    passed,
    detail: `Version ${version ?? 'null'} ${inList ? 'matched' : 'did not match'} the configured list.`,
    context: {
      version,
      versions: condition.versions,
      contains: condition.contains,
    },
  }
}

/**
 * Validate device/platform condition
 */
async function validateDevice(condition: DeviceCondition, params: ConditionOptions): Promise<ConditionCheckResult> {
  const displays = condition.displays
  const platform = params.stats?.platform
  const mobile = params.stats?.mobile

  for (const display of displays) {
    if (display === 'android' && platform?.android) {
      return {
        passed: condition.contains,
        detail: 'Matched android platform.',
        context: { matchedDisplay: display, contains: condition.contains, platform, mobile },
      }
    }
    if (display === 'ios' && platform?.ios) {
      return {
        passed: condition.contains,
        detail: 'Matched ios platform.',
        context: { matchedDisplay: display, contains: condition.contains, platform, mobile },
      }
    }
    if (display === 'win' && platform?.win) {
      return {
        passed: condition.contains,
        detail: 'Matched win platform.',
        context: { matchedDisplay: display, contains: condition.contains, platform, mobile },
      }
    }
    if (display === 'mac' && platform?.mac) {
      return {
        passed: condition.contains,
        detail: 'Matched mac platform.',
        context: { matchedDisplay: display, contains: condition.contains, platform, mobile },
      }
    }
    if (display === 'desktop' && !mobile) {
      return {
        passed: condition.contains,
        detail: 'Matched desktop device mode.',
        context: { matchedDisplay: display, contains: condition.contains, platform, mobile },
      }
    }
    if (display === 'mobile' && mobile) {
      return {
        passed: condition.contains,
        detail: 'Matched mobile device mode.',
        context: { matchedDisplay: display, contains: condition.contains, platform, mobile },
      }
    }
  }

  return {
    passed: !condition.contains,
    detail: 'No configured display matched the current platform/device.',
    context: { displays, contains: condition.contains, platform, mobile },
  }
}

/**
 * Validate nested condition reference
 */
async function validateNestedCondition(condition: NestedCondition, params: InternalConditionParams): Promise<ConditionCheckResult> {
  const newParams: InternalConditionParams = { ...params }
  newParams.conditionId = condition.conditionId
  newParams.__conditionDebugState = createChildDebugState(params.__conditionDebugState)

  // Prevent infinite recursion
  newParams.conditionStack = [...(newParams.conditionStack || [])]
  if (newParams.conditionStack.includes(condition.conditionId)) {
    return {
      passed: true,
      detail: `Nested condition ${condition.conditionId} skipped to avoid recursion.`,
      context: { conditionId: condition.conditionId, conditionStack: newParams.conditionStack },
    }
  }

  const result = await validateCondition(newParams)
  return {
    passed: condition.passes ? result : !result,
    detail: `Nested condition ${condition.conditionId} ${result ? 'passed' : 'failed'} and passes=${condition.passes}.`,
    context: { conditionId: condition.conditionId, nestedResult: result, passes: condition.passes },
  }
}

/**
 * Validate user-based condition
 */
async function validateUser(condition: UserCondition, params: ConditionOptions): Promise<ConditionCheckResult> {
  const userType = condition.userType

  switch (userType) {
    case 'valid':
      // User is logged in
      return {
        passed: params.user?.valid ?? false,
        detail: `User valid flag is ${params.user?.valid ?? false}.`,
      }

    case 'invalid':
      // User is not logged in
      return {
        passed: !(params.user?.valid ?? false),
        detail: `User valid flag is ${params.user?.valid ?? false}.`,
      }

    case 'owner':
      // User owns the proof
      return {
        passed: !!(
        params.proof &&
        params.user?.valid &&
        params.user.uid &&
        params.user.uid === params.proof.userId
        ),
        detail: 'Owner check compares user.uid with proof.userId.',
        context: {
          userId: params.user?.uid,
          proofUserId: params.proof?.userId,
          userValid: params.user?.valid ?? false,
        },
      }

    case 'admin':
      // User is admin of the collection
      return {
        passed: !!(
        params.collection &&
        params.user?.valid &&
        params.user.uid &&
        params.collection.roles &&
        params.collection.roles[params.user.uid]
        ),
        detail: 'Admin check looks for a role entry on collection.roles.',
        context: {
          userId: params.user?.uid,
          userValid: params.user?.valid ?? false,
          hasRoles: !!params.collection?.roles,
        },
      }

    case 'group': {
      // The user is signed in and in at least one of the named user groups (matched by id or key).
      // A condition that names no user group passes nobody. This only shows or hides: what must be
      // protected is limited on the server (a function's `userGroups`).
      const wanted = [
        ...(Array.isArray(condition.groupIds) ? condition.groupIds : []),
        ...(condition.groupId ? [condition.groupId] : []),
      ].filter((g) => typeof g === 'string' && g)
      const mine = Array.isArray(params.user?.groups) ? params.user!.groups! : []
      return {
        passed: !!(params.user?.valid && wanted.length && wanted.some((g) => mine.includes(g))),
        detail: wanted.length
          ? 'Group check passes when the signed-in user is in at least one of the named user groups.'
          : 'Group condition names no user group, so nobody passes.',
        context: {
          groupIds: wanted,
          groups: mine,
          userValid: params.user?.valid ?? false,
        },
      }
    }

    default:
      return {
        passed: true,
        detail: `Unknown userType ${userType}; passing by default.`,
      }
  }
}

/**
 * Validate product-based condition
 */
async function validateProduct(condition: ProductCondition, params: ConditionOptions): Promise<ConditionCheckResult> {
  const productId = params.product?.id

  // No product ID available
  if (!productId) {
    return {
      passed: !condition.contains,
      detail: 'Product ID was not available.',
      context: { contains: condition.contains, productIds: condition.productIds },
    }
  }

  const inList = condition.productIds.includes(productId)
  return {
    passed: condition.contains ? inList : !inList,
    detail: `Product ${productId} ${inList ? 'matched' : 'did not match'} the configured list.`,
    context: { productId, productIds: condition.productIds, contains: condition.contains },
  }
}

/**
 * Validate tag-based condition
 */
async function validateTag(condition: TagCondition, params: ConditionOptions): Promise<ConditionCheckResult> {
  const productId = params.product?.id

  // No product
  if (!productId) {
    return {
      passed: !condition.contains,
      detail: 'Product ID was not available.',
      context: { contains: condition.contains, tags: condition.tags },
    }
  }

  // No tags on product
  if (!params.product?.tags) {
    return {
      passed: !condition.contains,
      detail: 'Product tags were not available.',
      context: { productId, contains: condition.contains, tags: condition.tags },
    }
  }

  // Check if any condition tag exists on product
  for (const tag of condition.tags) {
    if (params.product.tags[tag]) {
      return {
        passed: condition.contains,
        detail: `Product ${productId} matched tag ${tag}.`,
        context: { productId, matchedTag: tag, contains: condition.contains },
      }
    }
  }

  return {
    passed: !condition.contains,
    detail: `Product ${productId} did not match any configured tag.`,
    context: { productId, tags: condition.tags, contains: condition.contains },
  }
}

/**
 * Validate date-based condition
 */
async function validateDate(condition: DateCondition, params: ConditionOptions): Promise<ConditionCheckResult> {
  const now = Date.now()

  switch (condition.dateTest) {
    case 'before':
      if (!condition.beforeDate) {
        return { passed: false, detail: 'beforeDate was not provided.' }
      }
      return {
        passed: now < Date.parse(condition.beforeDate),
        detail: `Current time is ${now < Date.parse(condition.beforeDate) ? 'before' : 'not before'} ${condition.beforeDate}.`,
        context: { now, beforeDate: condition.beforeDate },
      }

    case 'after':
      if (!condition.afterDate) {
        return { passed: false, detail: 'afterDate was not provided.' }
      }
      return {
        passed: now > Date.parse(condition.afterDate),
        detail: `Current time is ${now > Date.parse(condition.afterDate) ? 'after' : 'not after'} ${condition.afterDate}.`,
        context: { now, afterDate: condition.afterDate },
      }

    case 'between':
      if (!condition.rangeDate || condition.rangeDate.length !== 2) {
        return { passed: false, detail: 'rangeDate must contain exactly two entries.' }
      }
      const start = Date.parse(condition.rangeDate[0])
      const end = Date.parse(condition.rangeDate[1])
      return {
        passed: now > start && now < end,
        detail: `Current time is ${now > start && now < end ? 'within' : 'outside'} the configured date range.`,
        context: { now, start, end, rangeDate: condition.rangeDate },
      }

    default:
      return {
        passed: false,
        detail: `Unsupported dateTest ${condition.dateTest}.`,
      }
  }
}

/**
 * Validate geofence-based condition
 */
async function validateGeofence(condition: GeofenceCondition, params: ConditionOptions): Promise<ConditionCheckResult> {
  let lat: number | undefined
  let lng: number | undefined

  // Try to get location from params first
  if (params.user?.location) {
    lat = params.user.location.latitude
    lng = params.user.location.longitude
  }

  // If not available and getLocation function provided, fetch it
  if ((lat === undefined || lng === undefined) && params.getLocation) {
    try {
      const location = await params.getLocation()
      lat = location.latitude
      lng = location.longitude
    } catch (error) {
      return {
        passed: false,
        detail: 'getLocation threw while resolving user coordinates.',
        context: { error },
      }
    }
  }

  if (lat === undefined || lng === undefined) {
    return {
      passed: false,
      detail: 'Latitude/longitude were not available.',
    }
  }

  // Check if outside bounding box
  const outside = 
    lat > condition.top ||
    lat < condition.bottom ||
    lng < condition.left ||
    lng > condition.right

  return {
    passed: condition.contains ? !outside : outside,
    detail: `Coordinates are ${outside ? 'outside' : 'inside'} the configured geofence.`,
    context: {
      latitude: lat,
      longitude: lng,
      contains: condition.contains,
      bounds: {
        top: condition.top,
        bottom: condition.bottom,
        left: condition.left,
        right: condition.right,
      },
    },
  }
}

/**
 * Validate value comparison condition
 */
async function validateValue(condition: ValueCondition, params: ConditionOptions): Promise<ConditionCheckResult> {
  // Navigate to field value using dot notation
  const fieldPath = condition.field.split('.')
  let base: any = params

  for (const field of fieldPath) {
    if (base && typeof base === 'object' && field in base && typeof base[field] !== 'undefined') {
      base = base[field]
    } else {
      return {
        passed: false,
        detail: `Field ${condition.field} was not found in the provided params.`,
      }
    }
  }

  // Convert value to correct type
  let val: any = condition.value

  if (typeof val === 'string' && condition.fieldType === 'boolean') {
    val = val.toLowerCase() === 'true'
  } else if (typeof val === 'string' && condition.fieldType === 'integer') {
    val = parseInt(val, 10)
  }

  // Perform comparison
  let passed = false
  switch (condition.validationType) {
    case 'equal':
      passed = base == val
      break
    case 'not':
      passed = base != val
      break
    case 'greater':
      passed = base > val
      break
    case 'less':
      passed = base < val
      break
    default:
      return {
        passed: false,
        detail: `Unsupported validationType ${condition.validationType}.`,
      }
  }

  return {
    passed,
    detail: `Compared field ${condition.field} (${String(base)}) with ${String(val)} using ${condition.validationType}.`,
    context: {
      field: condition.field,
      fieldValue: base,
      comparisonValue: val,
      fieldType: condition.fieldType,
      validationType: condition.validationType,
    },
  }
}

/**
 * Validate facet-based condition
 */
async function validateFacet(condition: FacetCondition, params: ConditionOptions): Promise<ConditionCheckResult> {
  const { facetKey, matchMode = 'any', values = [] } = condition
  const facets = params.product?.facets

  // No product
  if (!params.product?.id) {
    return {
      passed: false,
      detail: 'Product ID was not available.',
      context: { facetKey, matchMode },
    }
  }

  const assignedKeys: string[] = facets?.[facetKey] ?? []

  // Presence-only modes — ignore `values`
  if (matchMode === 'hasFacet') {
    return {
      passed: assignedKeys.length > 0,
      detail: `Product ${assignedKeys.length > 0 ? 'has' : 'does not have'} values on facet '${facetKey}'.`,
      context: { facetKey, assignedKeys },
    }
  }

  if (matchMode === 'notHasFacet') {
    return {
      passed: assignedKeys.length === 0,
      detail: `Product ${assignedKeys.length === 0 ? 'has no' : 'has'} values on facet '${facetKey}'.`,
      context: { facetKey, assignedKeys },
    }
  }

  // Value-matching modes require at least one value to test
  if (values.length === 0) {
    return {
      passed: false,
      detail: `Facet condition for '${facetKey}' with matchMode '${matchMode}' requires at least one value.`,
      context: { facetKey, matchMode },
    }
  }

  if (matchMode === 'any') {
    const matched = values.filter(v => assignedKeys.includes(v))
    return {
      passed: matched.length > 0,
      detail: matched.length > 0
        ? `Product matched facet '${facetKey}' value(s): [${matched.join(', ')}].`
        : `Product did not match any of [${values.join(', ')}] on facet '${facetKey}'.`,
      context: { facetKey, matchMode, testedValues: values, matched, assignedKeys },
    }
  }

  if (matchMode === 'all') {
    const missing = values.filter(v => !assignedKeys.includes(v))
    return {
      passed: missing.length === 0,
      detail: missing.length === 0
        ? `Product has all required values on facet '${facetKey}'.`
        : `Product is missing [${missing.join(', ')}] on facet '${facetKey}'.`,
      context: { facetKey, matchMode, testedValues: values, missing, assignedKeys },
    }
  }

  if (matchMode === 'none') {
    const matched = values.filter(v => assignedKeys.includes(v))
    return {
      passed: matched.length === 0,
      detail: matched.length === 0
        ? `Product correctly has none of [${values.join(', ')}] on facet '${facetKey}'.`
        : `Product has forbidden value(s) [${matched.join(', ')}] on facet '${facetKey}'.`,
      context: { facetKey, matchMode, testedValues: values, matched, assignedKeys },
    }
  }

  return {
    passed: false,
    detail: `Unsupported facet matchMode '${matchMode}'.`,
    context: { facetKey, matchMode },
  }
}

/**
 * Validate item status condition
 */
async function validateItemStatus(condition: ItemStatusCondition, params: ConditionOptions): Promise<ConditionCheckResult> {
  switch (condition.statusType) {
    case 'isClaimable':
      return {
        passed: !!(params.proof && params.proof.claimable),
        detail: 'Checked proof.claimable for truthiness.',
      }

    case 'notClaimable':
      return {
        passed: !!(params.proof && !params.proof.claimable),
        detail: 'Checked proof.claimable for falsiness.',
      }

    case 'noProof':
      return {
        passed: !params.proof,
        detail: 'Checked that no proof object was provided.',
      }

    case 'hasProof':
      return {
        passed: !!params.proof,
        detail: 'Checked that a proof object was provided.',
      }

    case 'isVirtual':
      return {
        passed: !!(params.proof && params.proof.virtual),
        detail: 'Checked proof.virtual for truthiness.',
      }

    case 'notVirtual':
      return {
        passed: !!(params.proof && !params.proof.virtual),
        detail: 'Checked proof.virtual for falsiness.',
      }

    case 'isAuthentic':
      return {
        passed: !!params.itemContext?.isAuthentic,
        detail: 'Checked itemContext.isAuthentic for truthiness.',
        context: { itemContextStatus: params.itemContext?.status },
      }

    case 'notAuthentic':
      return {
        passed: !!(params.itemContext && !params.itemContext.isAuthentic),
        detail: 'Checked that an itemContext was resolved and isAuthentic is false.',
        context: { itemContextStatus: params.itemContext?.status },
      }

    case 'invalidProof':
      return {
        passed: params.itemContext?.status === 'invalid' || params.itemContext?.status === 'not-found',
        detail: 'Checked that resolution was attempted and came back invalid or not-found (as opposed to noProof, where nothing was attempted at all).',
        context: { itemContextStatus: params.itemContext?.status },
      }

    case 'isRescan':
      return {
        passed: params.itemContext?.status === 'rescan' || !!params.itemContext?.isRescan,
        detail: 'Checked that itemContext is authentic but a duplicate/replayed tap (status === rescan).',
        context: { itemContextStatus: params.itemContext?.status },
      }

    default:
      return {
        passed: false,
        detail: `Unsupported statusType ${condition.statusType}.`,
      }
  }
}

/**
 * Clear the condition cache
 */
export function clearConditionCache(): void {
  Object.keys(conditionCache).forEach(key => delete conditionCache[key])
}
