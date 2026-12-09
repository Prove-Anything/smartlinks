// src/utils/conditions.ts
import { request } from '../http.js';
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
};
// Condition cache
const conditionCache = {};
/** The default loader: a collection's saved condition, from the public API; null when there isn't one. */
async function fetchSavedCondition(collectionId, conditionId) {
    try {
        return await request(`/public/collection/${encodeURIComponent(collectionId)}/condition/${encodeURIComponent(conditionId)}`);
    }
    catch (_a) {
        return null;
    }
}
const CONDITION_DEBUG_GLOBAL_KEY = 'SMARTLINKS_CONDITION_DEBUG';
function defaultConditionDebugLogger(...args) {
    if (typeof console === 'undefined')
        return;
    if (typeof console.debug === 'function') {
        console.debug(...args);
        return;
    }
    if (typeof console.log === 'function') {
        console.log(...args);
    }
}
function getGlobalConditionDebugOptions() {
    if (typeof globalThis === 'undefined') {
        return undefined;
    }
    const value = globalThis[CONDITION_DEBUG_GLOBAL_KEY];
    if (typeof value === 'boolean') {
        return value;
    }
    if (value && typeof value === 'object') {
        return value;
    }
    return undefined;
}
function resolveConditionDebugState(params) {
    var _a, _b, _c;
    const globalOptions = getGlobalConditionDebugOptions();
    const localOptions = params.debugConditions;
    const mergedOptions = Object.assign(Object.assign({}, (typeof globalOptions === 'object' ? globalOptions : {})), (typeof localOptions === 'object' ? localOptions : {}));
    let enabled = false;
    if (typeof globalOptions === 'boolean') {
        enabled = globalOptions;
    }
    else if (typeof globalOptions === 'object' && globalOptions) {
        enabled = (_a = globalOptions.enabled) !== null && _a !== void 0 ? _a : true;
    }
    if (typeof localOptions === 'boolean') {
        enabled = localOptions;
    }
    else if (typeof localOptions === 'object' && localOptions) {
        enabled = (_b = localOptions.enabled) !== null && _b !== void 0 ? _b : true;
    }
    if (!enabled) {
        return undefined;
    }
    return {
        depth: 0,
        label: mergedOptions.label,
        logger: (_c = mergedOptions.logger) !== null && _c !== void 0 ? _c : defaultConditionDebugLogger,
    };
}
function createChildDebugState(state) {
    if (!state) {
        return undefined;
    }
    return Object.assign(Object.assign({}, state), { depth: state.depth + 1 });
}
function logConditionDebug(state, message, context) {
    if (!state) {
        return;
    }
    const indent = '  '.repeat(state.depth);
    const prefix = state.label
        ? `[smartlinks:conditions:${state.label}]`
        : '[smartlinks:conditions]';
    if (context) {
        state.logger(`${prefix} ${indent}${message}`, context);
        return;
    }
    state.logger(`${prefix} ${indent}${message}`);
}
function summarizeConditionSet(condition) {
    var _a, _b, _c;
    return `${(_a = condition.type) !== null && _a !== void 0 ? _a : 'and'} (${(_c = (_b = condition.conditions) === null || _b === void 0 ? void 0 : _b.length) !== null && _c !== void 0 ? _c : 0} conditions)`;
}
function summarizeCondition(condition) {
    var _a, _b, _c, _d, _e;
    switch (condition.type) {
        case 'country':
            return `country regions=${((_a = condition.regions) === null || _a === void 0 ? void 0 : _a.join(',')) || 'none'} countries=${((_b = condition.countries) === null || _b === void 0 ? void 0 : _b.join(',')) || 'none'} contains=${condition.contains}`;
        case 'version':
            return `version [${condition.versions.join(', ')}] contains=${condition.contains}`;
        case 'device':
            return `device [${condition.displays.join(', ')}] contains=${condition.contains}`;
        case 'condition':
            return `condition ref=${condition.conditionId} passes=${condition.passes}`;
        case 'user':
            return `user type=${condition.userType}`;
        case 'product':
            return `product ids=${condition.productIds.join(', ')} contains=${condition.contains}`;
        case 'tag':
            return `tag tags=${condition.tags.join(', ')} contains=${condition.contains}`;
        case 'date':
            return `date test=${condition.dateTest}`;
        case 'geofence':
            return `geofence contains=${condition.contains}`;
        case 'value':
            return `value field=${condition.field} ${condition.validationType} ${String(condition.value)}`;
        case 'facet': {
            const mode = (_c = condition.matchMode) !== null && _c !== void 0 ? _c : 'any';
            const vals = (_e = (_d = condition.values) === null || _d === void 0 ? void 0 : _d.join(', ')) !== null && _e !== void 0 ? _e : '—';
            return `facet key=${condition.facetKey} mode=${mode} values=[${vals}]`;
        }
        case 'itemStatus':
            return `itemStatus ${condition.statusType}`;
        default:
            return 'unknown condition';
    }
}
async function evaluateConditionEntry(condition, params) {
    switch (condition.type) {
        case 'country':
            return validateCountry(condition, params);
        case 'version':
            return validateVersion(condition, params);
        case 'device':
            return validateDevice(condition, params);
        case 'condition':
            return validateNestedCondition(condition, params);
        case 'user':
            return validateUser(condition, params);
        case 'product':
            return validateProduct(condition, params);
        case 'tag':
            return validateTag(condition, params);
        case 'date':
            return validateDate(condition, params);
        case 'geofence':
            return validateGeofence(condition, params);
        case 'value':
            return validateValue(condition, params);
        case 'facet':
            return validateFacet(condition, params);
        case 'itemStatus':
            return validateItemStatus(condition, params);
        default:
            return undefined;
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
export async function validateCondition(params) {
    var _a, _b, _c, _d;
    const internalParams = params;
    (_a = internalParams.__conditionDebugState) !== null && _a !== void 0 ? _a : (internalParams.__conditionDebugState = resolveConditionDebugState(params));
    const debugState = internalParams.__conditionDebugState;
    // If no condition specified, pass by default
    if (!params.conditionId && !params.condition) {
        logConditionDebug(debugState, 'No condition supplied; passing by default.');
        return true;
    }
    let cond = params.condition;
    // Load condition by ID if specified
    if (params.conditionId) {
        // Check cache first
        if (!conditionCache[params.conditionId]) {
            logConditionDebug(debugState, 'Condition cache miss.', { conditionId: params.conditionId });
            // Fetch it: the caller's own loader, else the collection's saved conditions
            if (params.collection) {
                const fetchedCond = await ((_b = params.fetchCondition) !== null && _b !== void 0 ? _b : fetchSavedCondition)(params.collection.id, params.conditionId);
                if (fetchedCond) {
                    conditionCache[params.conditionId] = fetchedCond;
                    logConditionDebug(debugState, 'Fetched condition into cache.', {
                        conditionId: params.conditionId,
                        conditionSet: summarizeConditionSet(fetchedCond),
                    });
                }
            }
        }
        if (!conditionCache[params.conditionId]) {
            logConditionDebug(debugState, 'Condition not found; passing by default.', { conditionId: params.conditionId });
            return true;
        }
        // Prevent infinite recursion
        (_c = params.conditionStack) !== null && _c !== void 0 ? _c : (params.conditionStack = []);
        params.conditionStack.push(params.conditionId);
        cond = conditionCache[params.conditionId];
    }
    else {
        logConditionDebug(debugState, 'Evaluating inline condition set.', {
            conditionSet: cond ? summarizeConditionSet(cond) : 'none',
        });
    }
    // A switched-off condition passes for everyone
    if (cond === null || cond === void 0 ? void 0 : cond.disabled) {
        logConditionDebug(debugState, 'Condition is switched off; passing.');
        return true;
    }
    if (!cond) {
        logConditionDebug(debugState, 'Resolved condition set is empty; passing by default.');
        return true;
    }
    // Default to AND logic
    const conditionType = (_d = cond.type) !== null && _d !== void 0 ? _d : 'and';
    // Empty condition set passes
    if (!cond.conditions || cond.conditions.length === 0) {
        logConditionDebug(debugState, 'Condition set has no entries; passing by default.', {
            conditionSet: summarizeConditionSet(cond),
        });
        return true;
    }
    logConditionDebug(debugState, 'Condition set start.', {
        logic: conditionType,
        conditionCount: cond.conditions.length,
        conditionId: params.conditionId,
    });
    // Evaluate each condition
    for (const [index, c] of cond.conditions.entries()) {
        logConditionDebug(debugState, `Condition ${index + 1}/${cond.conditions.length} start: ${summarizeCondition(c)}`);
        const evaluation = await evaluateConditionEntry(c, internalParams);
        if (!evaluation) {
            logConditionDebug(debugState, `Condition ${index + 1} skipped: unknown type.`, { type: c.type });
            continue;
        }
        logConditionDebug(debugState, `Condition ${index + 1} result: ${evaluation.passed ? 'PASS' : 'FAIL'}`, Object.assign({ type: c.type, detail: evaluation.detail }, evaluation.context));
        // AND logic: if any condition fails, entire set fails
        if (!evaluation.passed && conditionType === 'and') {
            logConditionDebug(debugState, 'Condition set short-circuited to FAIL (AND logic).');
            return false;
        }
        // OR logic: if any condition passes, entire set passes
        if (evaluation.passed && conditionType === 'or') {
            logConditionDebug(debugState, 'Condition set short-circuited to PASS (OR logic).');
            return true;
        }
    }
    // AND: all passed
    if (conditionType === 'and') {
        logConditionDebug(debugState, 'Condition set result: PASS.');
        return true;
    }
    // OR: all failed
    logConditionDebug(debugState, 'Condition set result: FAIL.');
    return false;
}
/**
 * Validate country-based condition
 */
async function validateCountry(condition, params) {
    var _a, _b, _c;
    const country = (_b = (_a = params.user) === null || _a === void 0 ? void 0 : _a.location) === null || _b === void 0 ? void 0 : _b.country;
    if (!country) {
        return {
            passed: false,
            detail: 'User country was not available.',
        };
    }
    // Build country list from direct countries and any configured regions.
    const countryList = [...(condition.countries || [])];
    if ((_c = condition.regions) === null || _c === void 0 ? void 0 : _c.length) {
        for (const region of condition.regions) {
            if (REGION_COUNTRIES[region]) {
                countryList.push(...REGION_COUNTRIES[region]);
            }
        }
    }
    const normalizedCountryList = [...new Set(countryList)];
    if (!normalizedCountryList.length) {
        return {
            passed: false,
            detail: 'No countries or regions were configured on the condition.',
        };
    }
    const inList = normalizedCountryList.includes(country);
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
    };
}
/** The query parameter a link carries its version in: `?v=<code>`. */
export const LINK_VERSION_PARAM = 'v';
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
export function linkVersion(location) {
    const where = location !== null && location !== void 0 ? location : (typeof window !== 'undefined' ? window.location : undefined);
    if (!where)
        return null;
    try {
        const fromSearch = new URLSearchParams(where.search || '').get(LINK_VERSION_PARAM);
        if (fromSearch)
            return fromSearch;
        const hash = where.hash || '';
        const q = hash.indexOf('?');
        if (q >= 0) {
            const fromHash = new URLSearchParams(hash.slice(q + 1)).get(LINK_VERSION_PARAM);
            if (fromHash)
                return fromHash;
        }
    }
    catch (_a) {
        // an address that can't be read is the default version
    }
    return null;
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
export function withLinkVersion(url, version) {
    if (!url)
        return url;
    const hashAt = url.indexOf('#');
    const hash = hashAt >= 0 ? url.slice(hashAt) : '';
    const beforeHash = hashAt >= 0 ? url.slice(0, hashAt) : url;
    const queryAt = beforeHash.indexOf('?');
    const base = queryAt >= 0 ? beforeHash.slice(0, queryAt) : beforeHash;
    const query = queryAt >= 0 ? beforeHash.slice(queryAt + 1) : '';
    // Other parameters keep their exact spelling (GS1 data attributes must not be re-encoded).
    const kept = query.split('&').filter((part) => part && decodeQueryKey(part) !== LINK_VERSION_PARAM);
    if (version)
        kept.push(`${LINK_VERSION_PARAM}=${encodeURIComponent(version)}`);
    return base + (kept.length ? `?${kept.join('&')}` : '') + hash;
}
function decodeQueryKey(part) {
    const key = part.split('=')[0];
    try {
        return decodeURIComponent(key.replace(/\+/g, ' '));
    }
    catch (_a) {
        return key;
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
export function collectionVersions(collection) {
    const list = collection === null || collection === void 0 ? void 0 : collection.versions;
    if (!Array.isArray(list))
        return [];
    const seen = new Set();
    const out = [];
    for (const entry of list) {
        if (!entry || typeof entry !== 'object')
            continue;
        const { code: rawCode, title: rawTitle, description: rawDescription } = entry;
        const code = typeof rawCode === 'string' ? rawCode.trim() : '';
        if (!code || seen.has(code))
            continue;
        seen.add(code);
        const title = typeof rawTitle === 'string' && rawTitle.trim() ? rawTitle.trim() : code;
        const description = typeof rawDescription === 'string' && rawDescription.trim() ? rawDescription.trim() : undefined;
        out.push(Object.assign({ title, code }, (description ? { description } : {})));
    }
    return out;
}
/** One listed version as a code: `'trade'` and `{ value: 'trade' }` are the same; `''` and `null` are the default. */
function versionCode(entry) {
    const code = entry && typeof entry === 'object' ? entry.value : entry;
    return typeof code === 'string' && code !== '' ? code : null;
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
export function versionRulePasses(rule, version) {
    const inList = (rule.versions || []).map(versionCode).includes(version || null);
    return rule.contains ? inList : !inList;
}
/**
 * Validate version-based condition
 */
async function validateVersion(condition, params) {
    var _a;
    // The caller's version when it gives one (null = the default); otherwise the one on the link.
    const given = (_a = params.stats) === null || _a === void 0 ? void 0 : _a.version;
    const version = (given === undefined ? linkVersion() : given) || null;
    const passed = versionRulePasses(condition, version);
    const inList = condition.contains ? passed : !passed;
    return {
        passed,
        detail: `Version ${version !== null && version !== void 0 ? version : 'null'} ${inList ? 'matched' : 'did not match'} the configured list.`,
        context: {
            version,
            versions: condition.versions,
            contains: condition.contains,
        },
    };
}
/**
 * Validate device/platform condition
 */
async function validateDevice(condition, params) {
    var _a, _b;
    const displays = condition.displays;
    const platform = (_a = params.stats) === null || _a === void 0 ? void 0 : _a.platform;
    const mobile = (_b = params.stats) === null || _b === void 0 ? void 0 : _b.mobile;
    for (const display of displays) {
        if (display === 'android' && (platform === null || platform === void 0 ? void 0 : platform.android)) {
            return {
                passed: condition.contains,
                detail: 'Matched android platform.',
                context: { matchedDisplay: display, contains: condition.contains, platform, mobile },
            };
        }
        if (display === 'ios' && (platform === null || platform === void 0 ? void 0 : platform.ios)) {
            return {
                passed: condition.contains,
                detail: 'Matched ios platform.',
                context: { matchedDisplay: display, contains: condition.contains, platform, mobile },
            };
        }
        if (display === 'win' && (platform === null || platform === void 0 ? void 0 : platform.win)) {
            return {
                passed: condition.contains,
                detail: 'Matched win platform.',
                context: { matchedDisplay: display, contains: condition.contains, platform, mobile },
            };
        }
        if (display === 'mac' && (platform === null || platform === void 0 ? void 0 : platform.mac)) {
            return {
                passed: condition.contains,
                detail: 'Matched mac platform.',
                context: { matchedDisplay: display, contains: condition.contains, platform, mobile },
            };
        }
        if (display === 'desktop' && !mobile) {
            return {
                passed: condition.contains,
                detail: 'Matched desktop device mode.',
                context: { matchedDisplay: display, contains: condition.contains, platform, mobile },
            };
        }
        if (display === 'mobile' && mobile) {
            return {
                passed: condition.contains,
                detail: 'Matched mobile device mode.',
                context: { matchedDisplay: display, contains: condition.contains, platform, mobile },
            };
        }
    }
    return {
        passed: !condition.contains,
        detail: 'No configured display matched the current platform/device.',
        context: { displays, contains: condition.contains, platform, mobile },
    };
}
/**
 * Validate nested condition reference
 */
async function validateNestedCondition(condition, params) {
    const newParams = Object.assign({}, params);
    newParams.conditionId = condition.conditionId;
    newParams.__conditionDebugState = createChildDebugState(params.__conditionDebugState);
    // Prevent infinite recursion
    newParams.conditionStack = [...(newParams.conditionStack || [])];
    if (newParams.conditionStack.includes(condition.conditionId)) {
        return {
            passed: true,
            detail: `Nested condition ${condition.conditionId} skipped to avoid recursion.`,
            context: { conditionId: condition.conditionId, conditionStack: newParams.conditionStack },
        };
    }
    const result = await validateCondition(newParams);
    return {
        passed: condition.passes ? result : !result,
        detail: `Nested condition ${condition.conditionId} ${result ? 'passed' : 'failed'} and passes=${condition.passes}.`,
        context: { conditionId: condition.conditionId, nestedResult: result, passes: condition.passes },
    };
}
/**
 * Validate user-based condition
 */
async function validateUser(condition, params) {
    var _a, _b, _c, _d, _e, _f, _g, _h, _j, _k, _l, _m, _o, _p, _q, _r, _s, _t, _u, _v, _w, _x;
    const userType = condition.userType;
    switch (userType) {
        case 'valid':
            // User is logged in
            return {
                passed: (_b = (_a = params.user) === null || _a === void 0 ? void 0 : _a.valid) !== null && _b !== void 0 ? _b : false,
                detail: `User valid flag is ${(_d = (_c = params.user) === null || _c === void 0 ? void 0 : _c.valid) !== null && _d !== void 0 ? _d : false}.`,
            };
        case 'invalid':
            // User is not logged in
            return {
                passed: !((_f = (_e = params.user) === null || _e === void 0 ? void 0 : _e.valid) !== null && _f !== void 0 ? _f : false),
                detail: `User valid flag is ${(_h = (_g = params.user) === null || _g === void 0 ? void 0 : _g.valid) !== null && _h !== void 0 ? _h : false}.`,
            };
        case 'owner':
            // User owns the proof
            return {
                passed: !!(params.proof &&
                    ((_j = params.user) === null || _j === void 0 ? void 0 : _j.valid) &&
                    params.user.uid &&
                    params.user.uid === params.proof.userId),
                detail: 'Owner check compares user.uid with proof.userId.',
                context: {
                    userId: (_k = params.user) === null || _k === void 0 ? void 0 : _k.uid,
                    proofUserId: (_l = params.proof) === null || _l === void 0 ? void 0 : _l.userId,
                    userValid: (_o = (_m = params.user) === null || _m === void 0 ? void 0 : _m.valid) !== null && _o !== void 0 ? _o : false,
                },
            };
        case 'admin':
            // User is admin of the collection
            return {
                passed: !!(params.collection &&
                    ((_p = params.user) === null || _p === void 0 ? void 0 : _p.valid) &&
                    params.user.uid &&
                    params.collection.roles &&
                    params.collection.roles[params.user.uid]),
                detail: 'Admin check looks for a role entry on collection.roles.',
                context: {
                    userId: (_q = params.user) === null || _q === void 0 ? void 0 : _q.uid,
                    userValid: (_s = (_r = params.user) === null || _r === void 0 ? void 0 : _r.valid) !== null && _s !== void 0 ? _s : false,
                    hasRoles: !!((_t = params.collection) === null || _t === void 0 ? void 0 : _t.roles),
                },
            };
        case 'group': {
            // The user is signed in and in at least one of the named user groups (matched by id or key).
            // A condition that names no user group passes nobody. This only shows or hides: what must be
            // protected is limited on the server (a function's `userGroups`).
            const wanted = [
                ...(Array.isArray(condition.groupIds) ? condition.groupIds : []),
                ...(condition.groupId ? [condition.groupId] : []),
            ].filter((g) => typeof g === 'string' && g);
            const mine = Array.isArray((_u = params.user) === null || _u === void 0 ? void 0 : _u.groups) ? params.user.groups : [];
            return {
                passed: !!(((_v = params.user) === null || _v === void 0 ? void 0 : _v.valid) && wanted.length && wanted.some((g) => mine.includes(g))),
                detail: wanted.length
                    ? 'Group check passes when the signed-in user is in at least one of the named user groups.'
                    : 'Group condition names no user group, so nobody passes.',
                context: {
                    groupIds: wanted,
                    groups: mine,
                    userValid: (_x = (_w = params.user) === null || _w === void 0 ? void 0 : _w.valid) !== null && _x !== void 0 ? _x : false,
                },
            };
        }
        default:
            return {
                passed: true,
                detail: `Unknown userType ${userType}; passing by default.`,
            };
    }
}
/**
 * Validate product-based condition
 */
async function validateProduct(condition, params) {
    var _a;
    const productId = (_a = params.product) === null || _a === void 0 ? void 0 : _a.id;
    // No product ID available
    if (!productId) {
        return {
            passed: !condition.contains,
            detail: 'Product ID was not available.',
            context: { contains: condition.contains, productIds: condition.productIds },
        };
    }
    const inList = condition.productIds.includes(productId);
    return {
        passed: condition.contains ? inList : !inList,
        detail: `Product ${productId} ${inList ? 'matched' : 'did not match'} the configured list.`,
        context: { productId, productIds: condition.productIds, contains: condition.contains },
    };
}
/**
 * Validate tag-based condition
 */
async function validateTag(condition, params) {
    var _a, _b;
    const productId = (_a = params.product) === null || _a === void 0 ? void 0 : _a.id;
    // No product
    if (!productId) {
        return {
            passed: !condition.contains,
            detail: 'Product ID was not available.',
            context: { contains: condition.contains, tags: condition.tags },
        };
    }
    // No tags on product
    if (!((_b = params.product) === null || _b === void 0 ? void 0 : _b.tags)) {
        return {
            passed: !condition.contains,
            detail: 'Product tags were not available.',
            context: { productId, contains: condition.contains, tags: condition.tags },
        };
    }
    // Check if any condition tag exists on product
    for (const tag of condition.tags) {
        if (params.product.tags[tag]) {
            return {
                passed: condition.contains,
                detail: `Product ${productId} matched tag ${tag}.`,
                context: { productId, matchedTag: tag, contains: condition.contains },
            };
        }
    }
    return {
        passed: !condition.contains,
        detail: `Product ${productId} did not match any configured tag.`,
        context: { productId, tags: condition.tags, contains: condition.contains },
    };
}
/**
 * Validate date-based condition
 */
async function validateDate(condition, params) {
    const now = Date.now();
    switch (condition.dateTest) {
        case 'before':
            if (!condition.beforeDate) {
                return { passed: false, detail: 'beforeDate was not provided.' };
            }
            return {
                passed: now < Date.parse(condition.beforeDate),
                detail: `Current time is ${now < Date.parse(condition.beforeDate) ? 'before' : 'not before'} ${condition.beforeDate}.`,
                context: { now, beforeDate: condition.beforeDate },
            };
        case 'after':
            if (!condition.afterDate) {
                return { passed: false, detail: 'afterDate was not provided.' };
            }
            return {
                passed: now > Date.parse(condition.afterDate),
                detail: `Current time is ${now > Date.parse(condition.afterDate) ? 'after' : 'not after'} ${condition.afterDate}.`,
                context: { now, afterDate: condition.afterDate },
            };
        case 'between':
            if (!condition.rangeDate || condition.rangeDate.length !== 2) {
                return { passed: false, detail: 'rangeDate must contain exactly two entries.' };
            }
            const start = Date.parse(condition.rangeDate[0]);
            const end = Date.parse(condition.rangeDate[1]);
            return {
                passed: now > start && now < end,
                detail: `Current time is ${now > start && now < end ? 'within' : 'outside'} the configured date range.`,
                context: { now, start, end, rangeDate: condition.rangeDate },
            };
        default:
            return {
                passed: false,
                detail: `Unsupported dateTest ${condition.dateTest}.`,
            };
    }
}
/**
 * Validate geofence-based condition
 */
async function validateGeofence(condition, params) {
    var _a;
    let lat;
    let lng;
    // Try to get location from params first
    if ((_a = params.user) === null || _a === void 0 ? void 0 : _a.location) {
        lat = params.user.location.latitude;
        lng = params.user.location.longitude;
    }
    // If not available and getLocation function provided, fetch it
    if ((lat === undefined || lng === undefined) && params.getLocation) {
        try {
            const location = await params.getLocation();
            lat = location.latitude;
            lng = location.longitude;
        }
        catch (error) {
            return {
                passed: false,
                detail: 'getLocation threw while resolving user coordinates.',
                context: { error },
            };
        }
    }
    if (lat === undefined || lng === undefined) {
        return {
            passed: false,
            detail: 'Latitude/longitude were not available.',
        };
    }
    // Check if outside bounding box
    const outside = lat > condition.top ||
        lat < condition.bottom ||
        lng < condition.left ||
        lng > condition.right;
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
    };
}
/**
 * Validate value comparison condition
 */
async function validateValue(condition, params) {
    // Navigate to field value using dot notation
    const fieldPath = condition.field.split('.');
    let base = params;
    for (const field of fieldPath) {
        if (base && typeof base === 'object' && field in base && typeof base[field] !== 'undefined') {
            base = base[field];
        }
        else {
            return {
                passed: false,
                detail: `Field ${condition.field} was not found in the provided params.`,
            };
        }
    }
    // Convert value to correct type
    let val = condition.value;
    if (typeof val === 'string' && condition.fieldType === 'boolean') {
        val = val.toLowerCase() === 'true';
    }
    else if (typeof val === 'string' && condition.fieldType === 'integer') {
        val = parseInt(val, 10);
    }
    // Perform comparison
    let passed = false;
    switch (condition.validationType) {
        case 'equal':
            passed = base == val;
            break;
        case 'not':
            passed = base != val;
            break;
        case 'greater':
            passed = base > val;
            break;
        case 'less':
            passed = base < val;
            break;
        default:
            return {
                passed: false,
                detail: `Unsupported validationType ${condition.validationType}.`,
            };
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
    };
}
/**
 * Validate facet-based condition
 */
async function validateFacet(condition, params) {
    var _a, _b, _c;
    const { facetKey, matchMode = 'any', values = [] } = condition;
    const facets = (_a = params.product) === null || _a === void 0 ? void 0 : _a.facets;
    // No product
    if (!((_b = params.product) === null || _b === void 0 ? void 0 : _b.id)) {
        return {
            passed: false,
            detail: 'Product ID was not available.',
            context: { facetKey, matchMode },
        };
    }
    const assignedKeys = (_c = facets === null || facets === void 0 ? void 0 : facets[facetKey]) !== null && _c !== void 0 ? _c : [];
    // Presence-only modes — ignore `values`
    if (matchMode === 'hasFacet') {
        return {
            passed: assignedKeys.length > 0,
            detail: `Product ${assignedKeys.length > 0 ? 'has' : 'does not have'} values on facet '${facetKey}'.`,
            context: { facetKey, assignedKeys },
        };
    }
    if (matchMode === 'notHasFacet') {
        return {
            passed: assignedKeys.length === 0,
            detail: `Product ${assignedKeys.length === 0 ? 'has no' : 'has'} values on facet '${facetKey}'.`,
            context: { facetKey, assignedKeys },
        };
    }
    // Value-matching modes require at least one value to test
    if (values.length === 0) {
        return {
            passed: false,
            detail: `Facet condition for '${facetKey}' with matchMode '${matchMode}' requires at least one value.`,
            context: { facetKey, matchMode },
        };
    }
    if (matchMode === 'any') {
        const matched = values.filter(v => assignedKeys.includes(v));
        return {
            passed: matched.length > 0,
            detail: matched.length > 0
                ? `Product matched facet '${facetKey}' value(s): [${matched.join(', ')}].`
                : `Product did not match any of [${values.join(', ')}] on facet '${facetKey}'.`,
            context: { facetKey, matchMode, testedValues: values, matched, assignedKeys },
        };
    }
    if (matchMode === 'all') {
        const missing = values.filter(v => !assignedKeys.includes(v));
        return {
            passed: missing.length === 0,
            detail: missing.length === 0
                ? `Product has all required values on facet '${facetKey}'.`
                : `Product is missing [${missing.join(', ')}] on facet '${facetKey}'.`,
            context: { facetKey, matchMode, testedValues: values, missing, assignedKeys },
        };
    }
    if (matchMode === 'none') {
        const matched = values.filter(v => assignedKeys.includes(v));
        return {
            passed: matched.length === 0,
            detail: matched.length === 0
                ? `Product correctly has none of [${values.join(', ')}] on facet '${facetKey}'.`
                : `Product has forbidden value(s) [${matched.join(', ')}] on facet '${facetKey}'.`,
            context: { facetKey, matchMode, testedValues: values, matched, assignedKeys },
        };
    }
    return {
        passed: false,
        detail: `Unsupported facet matchMode '${matchMode}'.`,
        context: { facetKey, matchMode },
    };
}
/**
 * Validate item status condition
 */
async function validateItemStatus(condition, params) {
    var _a, _b, _c, _d, _e, _f, _g, _h, _j;
    switch (condition.statusType) {
        case 'isClaimable':
            return {
                passed: !!(params.proof && params.proof.claimable),
                detail: 'Checked proof.claimable for truthiness.',
            };
        case 'notClaimable':
            return {
                passed: !!(params.proof && !params.proof.claimable),
                detail: 'Checked proof.claimable for falsiness.',
            };
        case 'noProof':
            return {
                passed: !params.proof,
                detail: 'Checked that no proof object was provided.',
            };
        case 'hasProof':
            return {
                passed: !!params.proof,
                detail: 'Checked that a proof object was provided.',
            };
        case 'isVirtual':
            return {
                passed: !!(params.proof && params.proof.virtual),
                detail: 'Checked proof.virtual for truthiness.',
            };
        case 'notVirtual':
            return {
                passed: !!(params.proof && !params.proof.virtual),
                detail: 'Checked proof.virtual for falsiness.',
            };
        case 'isAuthentic':
            return {
                passed: !!((_a = params.itemContext) === null || _a === void 0 ? void 0 : _a.isAuthentic),
                detail: 'Checked itemContext.isAuthentic for truthiness.',
                context: { itemContextStatus: (_b = params.itemContext) === null || _b === void 0 ? void 0 : _b.status },
            };
        case 'notAuthentic':
            return {
                passed: !!(params.itemContext && !params.itemContext.isAuthentic),
                detail: 'Checked that an itemContext was resolved and isAuthentic is false.',
                context: { itemContextStatus: (_c = params.itemContext) === null || _c === void 0 ? void 0 : _c.status },
            };
        case 'invalidProof':
            return {
                passed: ((_d = params.itemContext) === null || _d === void 0 ? void 0 : _d.status) === 'invalid' || ((_e = params.itemContext) === null || _e === void 0 ? void 0 : _e.status) === 'not-found',
                detail: 'Checked that resolution was attempted and came back invalid or not-found (as opposed to noProof, where nothing was attempted at all).',
                context: { itemContextStatus: (_f = params.itemContext) === null || _f === void 0 ? void 0 : _f.status },
            };
        case 'isRescan':
            return {
                passed: ((_g = params.itemContext) === null || _g === void 0 ? void 0 : _g.status) === 'rescan' || !!((_h = params.itemContext) === null || _h === void 0 ? void 0 : _h.isRescan),
                detail: 'Checked that itemContext is authentic but a duplicate/replayed tap (status === rescan).',
                context: { itemContextStatus: (_j = params.itemContext) === null || _j === void 0 ? void 0 : _j.status },
            };
        default:
            return {
                passed: false,
                detail: `Unsupported statusType ${condition.statusType}.`,
            };
    }
}
/**
 * Clear the condition cache
 */
export function clearConditionCache() {
    Object.keys(conditionCache).forEach(key => delete conditionCache[key]);
}
