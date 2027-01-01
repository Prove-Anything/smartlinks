// src/http.ts
// This module replaces the ApiClient constructor. It keeps baseURL, apiKey, bearerToken
// in module-scope variables, and provides a shared `request<T>(path)` helper that will
// be used by all namespaced files (collection.ts, product.ts, etc.).
var __rest = (this && this.__rest) || function (s, e) {
    var t = {};
    for (var p in s) if (Object.prototype.hasOwnProperty.call(s, p) && e.indexOf(p) < 0)
        t[p] = s[p];
    if (s != null && typeof Object.getOwnPropertySymbols === "function")
        for (var i = 0, p = Object.getOwnPropertySymbols(s); i < p.length; i++) {
            if (e.indexOf(p[i]) < 0 && Object.prototype.propertyIsEnumerable.call(s, p[i]))
                t[p[i]] = s[p[i]];
        }
    return t;
};
var __await = (this && this.__await) || function (v) { return this instanceof __await ? (this.v = v, this) : new __await(v); }
var __asyncGenerator = (this && this.__asyncGenerator) || function (thisArg, _arguments, generator) {
    if (!Symbol.asyncIterator) throw new TypeError("Symbol.asyncIterator is not defined.");
    var g = generator.apply(thisArg, _arguments || []), i, q = [];
    return i = {}, verb("next"), verb("throw"), verb("return"), i[Symbol.asyncIterator] = function () { return this; }, i;
    function verb(n) { if (g[n]) i[n] = function (v) { return new Promise(function (a, b) { q.push([n, v, a, b]) > 1 || resume(n, v); }); }; }
    function resume(n, v) { try { step(g[n](v)); } catch (e) { settle(q[0][3], e); } }
    function step(r) { r.value instanceof __await ? Promise.resolve(r.value.v).then(fulfill, reject) : settle(q[0][2], r); }
    function fulfill(value) { resume("next", value); }
    function reject(value) { resume("throw", value); }
    function settle(f, v) { if (f(v), q.shift(), q.length) resume(q[0][0], q[0][1]); }
};
import { API_VERSION, API_VERSION_HEADER, SDK_HEADER, APP_HEADER, SDK_VERSION } from "./apiVersion.js";
import { SmartlinksApiError, SmartlinksOfflineError } from "./types/error.js";
import { idbGet, idbSet, idbClear } from './persistentCache.js';
let baseURL = null;
let apiKey = undefined;
let bearerToken = undefined;
let proxyMode = false;
// How long a request through the parent (proxyMode) waits for the host's reply. Without a limit, a host
// that never answers (no responder, a dropped message) leaves the call pending forever: no network
// request in the frame, no error. 90 s covers the longest platform call (a 60 s function deadline).
let proxyTimeoutMs = 90000;
let ngrokSkipBrowserWarning = false;
let extraHeadersGlobal = {};
// Which API contract this client was built for, and who it is (see ./apiVersion). Sent on every request
// the SDK makes itself, and passed to the host when the app runs in a frame. NOT part of getApiHeaders():
// a host uses that to make calls on a framed app's behalf, and must send the APP's version, not its own.
let apiVersionSent = API_VERSION;
let clientAppVersion = null;
/** The identity headers for this client: API version, SDK release and (in an app) the app. */
export function getClientHeaders() {
    const h = { [API_VERSION_HEADER]: apiVersionSent, [SDK_HEADER]: `js/${SDK_VERSION}` };
    // The app is whichever app the SDK is running for (initializeApi({ appId }) / setAppContext).
    if (appContextId)
        h[APP_HEADER] = `${String(appContextId).slice(0, 80)}${clientAppVersion ? `@${clientAppVersion}` : ""}`;
    return h;
}
/** The API version this client asks for (the SDK's own, unless `initializeApi({ apiVersion })` set another). */
export function getApiVersion() {
    return apiVersionSent;
}
// A second copy of the SDK on one page (a host that serves SDK 3 beside SDK 2) has no sign-in of its own:
// it asks the host's copy for the current one each time (initializeApi({ signInFrom })), so the two can
// never disagree about who is signed in.
let signInFrom = null;
let signInSeen = '';
/** The host's sign-in headers right now ({} when this copy doesn't follow a host). */
function hostSignIn() {
    if (!signInFrom)
        return {};
    let h = {};
    try {
        h = Object.assign({}, (signInFrom() || {}));
    }
    catch (_a) {
        h = {};
    }
    // Only sign-in travels across. Which API version and SDK this copy is, it says itself.
    for (const k of Object.keys(h))
        if (/^smartlinks-(version|sdk|app)$/i.test(k))
            delete h[k];
    // A different person (or none) since the last look: what was cached for the last one must go.
    const seen = JSON.stringify(Object.keys(h).sort().map((k) => [k.toLowerCase(), h[k]]));
    if (seen !== signInSeen) {
        const first = signInSeen === '';
        signInSeen = seen;
        if (!first) {
            clearHttpCache('host sign-in changed');
            if (cachePersistence !== 'none')
                idbClear().catch(() => { });
        }
    }
    return h;
}
function addClientHeaders(headers) {
    // The host's sign-in replaces whatever this copy holds (it holds none of its own).
    const host = hostSignIn();
    for (const [k, v] of Object.entries(host)) {
        for (const mine of Object.keys(headers))
            if (mine.toLowerCase() === k.toLowerCase())
                delete headers[mine];
        headers[k] = v;
    }
    const lower = new Set(Object.keys(headers).map((k) => k.toLowerCase()));
    for (const [k, v] of Object.entries(getClientHeaders()))
        if (!lower.has(k.toLowerCase()))
            headers[k] = v;
}
/**
 * Client platform opt-in. When set to 'native', every request carries the
 * `X-Client-Platform: native` header, which tells AuthKit login endpoints to
 * issue refresh tokens and short-lived access tokens. Undefined → web behaviour.
 */
let clientPlatform = undefined;
/**
 * Per-proof share-grant bearer token. When set (via setGrantToken), it is attached
 * as `X-Grant-Token` on every request so the server can evaluate the grant on any
 * data call that touches the granted proof (attestations, threads, app data).
 */
let grantToken = undefined;
/**
 * The current app context — the appId of the micro-app this SDK instance belongs to.
 * Set via initializeApi({ appId }) or setAppContext(). Lets an app call its OWN server
 * functions without repeating its id: SL.functions.call(name, { collectionId }) resolves
 * app-scoped when this is set. Explicit `appId` on a call always overrides it.
 */
let appContextId = undefined;
/**
 * The release CHANNEL this app build is running as ('dev' | 'alpha' | 'beta' | 'stable'), when the
 * host says so — e.g. Forge's preview of a Test build. SL.functions then calls that channel's
 * release (/app/:appId/<channel>/functions/:name). Unset = production behaviour: the server runs the
 * release the collection has installed. Set via initializeApi({ appChannel }) / setAppChannel(), or
 * picked up from the host's `appChannel` context param (see functions.ts).
 */
let appChannelId = undefined;
/**
 * Auth-ready gate. When an app declares (initializeApi({ awaitAuth: true })) that its bearer token
 * will arrive ASYNCHRONOUSLY — e.g. a dev app embedded in the console that receives its token over
 * postMessage — outgoing requests await this until setBearerToken() is called, so the app's first
 * calls don't race the token and 401. Resolved by default (no gating); a timeout resolves it anyway
 * so a token that never arrives can't hang the app forever.
 */
let authReady = Promise.resolve();
let resolveAuthReady = null;
function ensureAuthReady() { return authReady; }
/** Whether initializeApi has been successfully called at least once. */
let initialized = false;
/** Safely returns the current browser hostname, or an empty string in non-browser / Node environments. */
function getSourceDomain() {
    var _a;
    try {
        return (typeof window !== 'undefined' && ((_a = window.location) === null || _a === void 0 ? void 0 : _a.hostname)) || '';
    }
    catch (_b) {
        return '';
    }
}
const httpCache = new Map();
let cacheEnabled = true;
/** Default TTL used when no per-resource rule matches (milliseconds). */
let cacheDefaultTtlMs = 15000; // 15 seconds
/** Maximum number of entries before the oldest (LRU) entry is evicted. */
let cacheMaxEntries = 200;
/** Persistence backend for the L2 cache. 'none' (default) disables IndexedDB persistence. */
let cachePersistence = 'none';
/** When true (default), clear in-memory and sessionStorage caches on page load/refresh. */
let cacheClearOnPageLoad = true;
/** When true, the bearer token is saved to localStorage and restored automatically on init. */
let tokenPersistenceEnabled = false;
const TOKEN_STORAGE_KEY = 'sl:token';
/**
 * How long L2 (IndexedDB) entries are considered valid as an offline stale fallback,
 * measured from the original network fetch time (default: 7 days).
 * This is independent of the in-memory TTL — it only governs whether a stale
 * L2 entry is served when the network is unavailable.
 */
let cachePersistenceTtlMs = 7 * 24 * 60 * 60000;
/** When true (default), serve stale L2 data via SmartlinksOfflineError on network failure. */
let cacheServeStaleOnOffline = true;
let logger;
const httpCacheStats = {
    l1Hits: 0, inflightDedups: 0, l2Hits: 0, networkFetches: 0, skips: 0,
    clears: 0, lastClearReason: null, lastClearAt: 0,
};
function httpDebugEnabled() {
    var _a;
    try {
        if (typeof window !== 'undefined') {
            if (window.__SL_HTTP_DEBUG__)
                return true;
            // URL opt-in so boot-time GETs can be traced on a deployed app without any
            // code change: just append ?__slhttpdebug=1 (or &…) to the page URL and reload.
            if (/[?&]__slhttpdebug=1\b/.test(((_a = window.location) === null || _a === void 0 ? void 0 : _a.search) || ''))
                return true;
        }
    }
    catch (_b) { }
    return !!logger;
}
function httpDebug(...args) {
    if (!httpDebugEnabled())
        return;
    try {
        (console.info || console.log).call(console, '[sl-http]', ...args);
    }
    catch (_a) { }
}
/**
 * Single choke-point for wiping the in-memory GET cache. Routing every clear
 * through here means each one is counted and logged with a reason — so a test
 * run shows exactly which cache clears fired and why (e.g. token change on a
 * public page that should never have cleared).
 */
function clearHttpCache(reason) {
    httpCacheStats.clears++;
    httpCacheStats.lastClearReason = reason;
    httpCacheStats.lastClearAt = Date.now();
    httpDebug('cache CLEAR', { reason, hadEntries: httpCache.size });
    httpCache.clear();
}
/** Snapshot of cache counters + current keys. Call from the console via `window.__slHttpDiag()`. */
export function getHttpCacheDiagnostics() {
    const keys = [...httpCache.keys()];
    return Object.assign(Object.assign({}, httpCacheStats), { size: httpCache.size, keys, inflight: [...httpCache.entries()].filter(([, v]) => v.promise).map(([k]) => k), cacheEnabled, cacheDefaultTtlMs, cachePersistence, cacheClearOnPageLoad });
}
/** Reset the diagnostics counters (does not touch the cache itself). */
export function resetHttpCacheDiagnostics() {
    httpCacheStats.l1Hits = 0;
    httpCacheStats.inflightDedups = 0;
    httpCacheStats.l2Hits = 0;
    httpCacheStats.networkFetches = 0;
    httpCacheStats.skips = 0;
    httpCacheStats.clears = 0;
    httpCacheStats.lastClearReason = null;
    httpCacheStats.lastClearAt = 0;
}
// Expose on window for zero-wiring console access after a build.
try {
    if (typeof window !== 'undefined')
        window.__slHttpDiag = getHttpCacheDiagnostics;
}
catch (_a) { }
/**
 * Per-resource TTL overrides — checked in order, first match wins.
 *
 * Rules are intentionally specific: they match the collection/product/variant
 * *resource itself* (list or detail) but NOT sub-resources nested beneath them
 * (assets, forms, jobs, app-data, etc.).  The regex requires that nothing except
 * an optional query-string follows the matched segment, e.g.:
 *   ✅  /public/collection/abc123
 *   ✅  /public/collection          (list)
 *   ❌  /public/collection/abc123/asset/xyz   → falls to default TTL
 *   ❌  /public/collection/abc123/form/xyz    → falls to default TTL
 *
 * More-specific / shorter TTLs are listed first so they cannot be shadowed.
 */
const CACHE_TTL_RULES = [
    // Sub-resources that change frequently — short TTLs, listed first
    { pattern: /\/proof\/[^/]*(\?.*)?$/i, ttlMs: 30000 },
    { pattern: /\/attestation\/[^/]*(\?.*)?$/i, ttlMs: 2 * 60000 },
    // Slow-changing top-level resources — long TTLs, matched only when path ends at the ID.
    // getByHub maps a stable Hub domain → collection and matches the /collection rule below,
    // so it inherits the same 1h caching as a collection detail.
    { pattern: /\/products?\/[^/]*(\?.*)?$/i, ttlMs: 60 * 60000 },
    { pattern: /\/variant\/[^/]*(\?.*)?$/i, ttlMs: 60 * 60000 },
    { pattern: /\/collection\/[^/]*(\?.*)?$/i, ttlMs: 60 * 60000 }, // 1 hour
];
function getTtlForPath(path) {
    for (const rule of CACHE_TTL_RULES) {
        if (rule.pattern.test(path))
            return rule.ttlMs;
    }
    return cacheDefaultTtlMs;
}
/** Returns true when this path must always bypass the cache. */
function shouldSkipCache(path) {
    if (!cacheEnabled)
        return true;
    // Never cache auth, account, or user-identity endpoints — they depend on session state.
    if (/\/(auth|account)\//i.test(path))
        return true;
    // Realtime tokens are single-use (a reused one is rejected by the provider) — never cache them.
    if (/\/(push\/token|realtime\/)/i.test(path))
        return true;
    // Never cache /me endpoints (contact/me, loyalty/me, etc.) — always user-specific.
    if (/\/me(\?|$)/i.test(path))
        return true;
    // Bookings change by the second (places left, busy times, a booking's status) — never serve them stale.
    if (/\/app\/[^/]+\/bookings(\/|\?|$)/i.test(path))
        return true;
    // A collection's translation revision is how visitors' browsers learn of a correction — never stale.
    if (/\/translations\/revision(\?|$)/i.test(path))
        return true;
    // Tag ranges change as tags are programmed, and carry the tags' keys — never cached, never persisted.
    if (/\/claimSet\/[^/]+\/ranges(\/|\?|$)/i.test(path))
        return true;
    // User groups say who may do what: a change (someone added or removed) must show at once, and
    // `mine` is about one person.
    if (/\/userGroups?(\/|\?|$)/i.test(path))
        return true;
    // Pickers: the server caches them and clears them on every save, and a repeat with `version` costs
    // nothing. Cached here as well, a list just saved would look unchanged for a minute.
    if (/\/app\/[^/]+\/options\//i.test(path))
        return true;
    // A private asset's link is for one caller and expires (docs/private-assets.md): always asked afresh.
    if (/\/asset\/[^/]+\/link(\?|$)/i.test(path))
        return true;
    return false;
}
/**
 * Admin reads are never kept: not in memory, not in IndexedDB.
 *
 * An admin screen is where records change, and not only through this page: another app in another frame,
 * the assistant, another person. Each frame has its own cache and a write only forgets reads of its own
 * address, so a kept answer showed old data, and code that reads a record, changes part of it and saves the
 * whole wrote the old data back over the newer. Admin calls are few; they always go to the network.
 * Identical admin GETs asked at the same moment still share one network call.
 */
function isAdminPath(path) {
    return /^\/?admin(\/|\?|$)/i.test(path);
}
/** Evict the oldest (LRU) entry when the cache is at capacity. */
function evictLruIfNeeded() {
    while (httpCache.size >= cacheMaxEntries) {
        const firstKey = httpCache.keys().next().value;
        if (firstKey !== undefined)
            httpCache.delete(firstKey);
        else
            break;
    }
}
/**
 * Clear session-scoped caches (in-memory + sessionStorage) on page load.
 * This ensures that a page refresh always fetches fresh data, while
 * IndexedDB persists for true offline support.
 *
 * Automatically called once when this module loads in a browser environment.
 */
function clearSessionCachesOnPageLoad() {
    if (typeof window === 'undefined')
        return; // Node.js environment
    clearHttpCache('pageLoad session reset');
    try {
        if (typeof sessionStorage !== 'undefined') {
            const sessionKeys = Object.keys(sessionStorage).filter(k => k.startsWith('smartlinks:cache:'));
            sessionKeys.forEach(k => sessionStorage.removeItem(k));
        }
    }
    catch (_a) {
        // Storage may not be available (private browsing, etc.)
    }
}
// Auto-clear session caches on page load (browser only)
if (typeof window !== 'undefined' && cacheClearOnPageLoad) {
    clearSessionCachesOnPageLoad();
    // Also clear on bfcache restoration (mobile browsers restore JS context without reloading)
    window.addEventListener('pageshow', (e) => {
        if (e.persisted)
            clearSessionCachesOnPageLoad();
    });
}
/**
 * Return cached data for a key if it exists and is within TTL.
 * Promotes the hit to MRU position. Returns null when missing, expired, or in-flight.
 */
function getHttpCacheHit(cacheKey, ttlMs) {
    const entry = httpCache.get(cacheKey);
    if (!entry || entry.promise)
        return null;
    if (Date.now() - entry.timestamp > ttlMs) {
        httpCache.delete(cacheKey);
        return null;
    }
    // Promote to MRU (delete + re-insert at tail of Map)
    httpCache.delete(cacheKey);
    httpCache.set(cacheKey, entry);
    return entry.data;
}
/** Store a resolved response in the cache at MRU position. */
function setHttpCacheEntry(cacheKey, data) {
    httpCache.delete(cacheKey); // ensure insertion at MRU tail
    evictLruIfNeeded();
    httpCache.set(cacheKey, { data, timestamp: Date.now() });
}
/** A shared call that is not kept has finished: drop its entry, unless a newer call has taken the key. */
function forgetInFlight(cacheKey, promise) {
    var _a;
    if (((_a = httpCache.get(cacheKey)) === null || _a === void 0 ? void 0 : _a.promise) === promise)
        httpCache.delete(cacheKey);
}
/**
 * The body of a successful answer. A 204 has none, so there is nothing to parse: the answer is `null`,
 * which is also what a host page hands an app in a frame for the same request.
 */
async function readAnswer(response) {
    if (response.status === 204)
        return null;
    return (await response.json());
}
/**
 * Auto-invalidate all cached GET entries whose key contains `path`.
 * Called automatically after any mutating request (POST / PUT / PATCH / DELETE).
 * Also sweeps the L2 (IndexedDB) cache when persistence is enabled.
 */
function invalidateCacheForPath(path) {
    for (const key of httpCache.keys()) {
        if (key.includes(path))
            httpCache.delete(key);
    }
    if (cachePersistence !== 'none')
        idbClear(path).catch(() => { });
}
/** Build the lookup key for a given request path. */
function buildCacheKey(path) {
    return proxyMode ? `proxy:${path}` : `${baseURL}${path}`;
}
/**
 * Returns true when an error indicates a network-level failure (no connectivity,
 * DNS failure, etc.) rather than an HTTP-level error response.
 * Also returns true when navigator.onLine is explicitly false.
 * Node-safe: navigator is guarded before access.
 */
function isNetworkError(err) {
    // navigator is not available in Node.js — guard before access
    if (typeof navigator !== 'undefined' && navigator.onLine === false)
        return true;
    // fetch() throws TypeError on network failure; SmartlinksApiError is not a TypeError
    return err instanceof TypeError;
}
function logDebug(...args) {
    if (!logger)
        return;
    if (typeof logger === 'function')
        return logger(...args);
    if (logger.debug)
        return logger.debug(...args);
    if (logger.log)
        return logger.log(...args);
}
/** Return whether proxy mode is currently enabled. */
export function isProxyEnabled() {
    return proxyMode;
}
/** The current app context (appId), if the SDK was initialized with one. */
export function getAppContext() {
    return appContextId;
}
/** Set (or clear) the current app context — the appId used to scope SL.functions calls. */
export function setAppContext(id) {
    appContextId = id;
}
/** The release channel explicitly set for this app build (initializeApi({ appChannel }) / setAppChannel). */
export function getAppChannel() {
    return appChannelId;
}
/** Set (or clear) the release channel SL.functions calls target. */
export function setAppChannel(channel) {
    appChannelId = channel;
}
function maskSensitive(value) {
    if (!value)
        return value;
    if (value.length <= 8)
        return '*'.repeat(Math.max(4, value.length));
    return value.slice(0, 2) + '***' + value.slice(-4);
}
function redactHeaders(headers) {
    const h = Object.assign({}, headers);
    for (const key of Object.keys(h)) {
        const k = key.toLowerCase();
        if (k === 'authorization' || k === 'x-api-key' || k === 'auth' || k === 'proxy-authorization') {
            h[key] = maskSensitive(h[key]);
        }
    }
    return h;
}
function safeBodyPreview(body) {
    if (body == null)
        return undefined;
    if (typeof FormData !== 'undefined' && body instanceof FormData)
        return '[FormData]';
    if (typeof body === 'string')
        return body.slice(0, 1000);
    if (typeof body === 'object') {
        const copy = Array.isArray(body) ? [...body] : Object.assign({}, body);
        const redactKeys = ['password', 'token', 'authorization', 'apiKey', 'bearerToken'];
        for (const k of Object.keys(copy)) {
            if (redactKeys.includes(k))
                copy[k] = '[redacted]';
        }
        try {
            return JSON.parse(JSON.stringify(copy));
        }
        catch (_a) {
            return '[Object]';
        }
    }
    return body;
}
/**
 * Normalizes various server error response formats into a consistent ErrorResponse shape.
 * Handles multiple formats:
 * - { code: number, message: string } (standard)
 * - { errorCode: string, errorText: string }
 * - { error: string, message: string }
 * - { error: string } (just error field)
 * - { ok: false, error: string }
 * - Plain string
 *
 * @param responseBody - The parsed JSON response body from the server
 * @param statusCode - HTTP status code
 * @returns Normalized ErrorResponse object
 */
function normalizeErrorResponse(responseBody, statusCode) {
    if (!responseBody || typeof responseBody !== 'object') {
        // Plain string or non-object response
        const message = typeof responseBody === 'string' ? responseBody : 'Request failed';
        return {
            code: statusCode,
            message,
        };
    }
    // The one error shape (API version 2027-01): { error: { code, message, details?, requestId? } }. Also
    // covers OpenAI-style { error: { message, type, code } } from the AI routes, which used to come out
    // as "[object Object]".
    if (responseBody.error && typeof responseBody.error === 'object' && !Array.isArray(responseBody.error)) {
        const e = responseBody.error;
        const d = Object.assign({}, (e.details && typeof e.details === 'object' ? e.details : {}));
        if (e.requestId)
            d.requestId = e.requestId;
        if (e.type)
            d.type = e.type;
        return {
            code: statusCode,
            errorCode: typeof e.code === 'string' ? e.code : typeof e.type === 'string' ? e.type : undefined,
            message: e.message ? String(e.message) : `Request failed with status ${statusCode}`,
            details: Object.keys(d).length > 0 ? d : undefined,
        };
    }
    // { ok: false, errors: [{ code, message }] } (app publishing): every message, and the first code.
    if (Array.isArray(responseBody.errors) && responseBody.errors.length && !responseBody.message && !responseBody.errorText) {
        const list = responseBody.errors;
        const messages = list.map((x) => (x && typeof x === 'object' ? x.message : x)).filter(Boolean).map(String);
        const first = list.find((x) => x && typeof x === 'object' && typeof x.code === 'string');
        return {
            code: statusCode,
            errorCode: first ? first.code : undefined,
            message: messages.join(' ') || 'Request failed',
            details: Object.assign({ errors: list }, (responseBody.ok === false ? { ok: false } : {})),
        };
    }
    // Extract all possible fields from the response
    const { code, errorCode, error, message, errorText, ok } = responseBody, rest = __rest(responseBody
    // Determine the error code (prefer numeric code, fall back to errorCode or error string)
    , ["code", "errorCode", "error", "message", "errorText", "ok"]);
    // Determine the error code (prefer numeric code, fall back to errorCode or error string)
    let normalizedCode = statusCode;
    if (typeof code === 'number') {
        normalizedCode = code;
    }
    else if (typeof errorCode === 'string' || typeof error === 'string') {
        // Keep statusCode as numeric code, but preserve the string code in details
    }
    // Determine the error message
    let normalizedMessage;
    if (message) {
        normalizedMessage = String(message);
    }
    else if (errorText) {
        normalizedMessage = String(errorText);
    }
    else if (error) {
        normalizedMessage = String(error);
    }
    else if (ok === false) {
        normalizedMessage = 'Request failed';
    }
    else {
        normalizedMessage = `Request failed with status ${statusCode}`;
    }
    // Extract the server-specific error code string (distinct from HTTP status code)
    let normalizedErrorCode;
    if (errorCode && typeof errorCode === 'string') {
        normalizedErrorCode = errorCode;
    }
    else if (error && typeof error === 'string') {
        normalizedErrorCode = error;
    }
    // Collect any additional details
    const details = Object.assign({}, rest);
    // Preserve error fields in details for backward compatibility
    if (errorCode && typeof errorCode === 'string') {
        details.errorCode = errorCode;
    }
    if (error && typeof error === 'string') {
        details.error = error;
    }
    if (errorText && errorText !== normalizedMessage) {
        details.errorText = errorText;
    }
    if (ok === false) {
        details.ok = ok;
    }
    return {
        code: normalizedCode,
        errorCode: normalizedErrorCode,
        message: normalizedMessage,
        details: Object.keys(details).length > 0 ? details : undefined,
    };
}
/**
 * Call this once (e.g. at app startup) to configure baseURL/auth.
 *
 * @param options - Configuration options
 * @property {string} options.baseURL - The root URL of the Smartlinks API (e.g. "https://smartlinks.app/api/v1")
 * @property {string} [options.apiKey] - (Optional) API key for X-API-Key header
 * @property {string} [options.bearerToken] - (Optional) Bearer token for AUTHORIZATION header
 * @property {boolean} [options.proxyMode] - (Optional) Tells the API that it is running in an iframe via parent proxy
 */
import { iframe } from './iframe.js';
import { watchDataChanged } from './dataChanged.js';
/**
 * Set the SDK up, once, before any call: where the API is (`baseURL`), who is calling (`apiKey` or
 * `bearerToken`), and, in an app, which app this is (`appId`). Inside Portal or Hub the host has already
 * done this for the app.
 */
export function initializeApi(options) {
    var _a;
    // The host may say records changed behind this page's back (docs/data-changed.md): forget kept reads then.
    watchDataChanged((pathPart) => invalidateCache(pathPart));
    // Normalize baseURL by removing trailing slashes.
    const normalizedBaseURL = options.baseURL.replace(/\/+$/g, "");
    // ------------------------------------------------------------------
    // Firebase-style idempotency guard
    // If we have already been initialized with the same baseURL and the
    // caller is not forcing a reset, return immediately.  This prevents
    // any module – widget, component, or re-rendered page – from
    // accidentally wiping runtime state such as a bearerToken that was
    // set by a sign-in after the first initialization.
    // ------------------------------------------------------------------
    if (initialized && !options.force && baseURL === normalizedBaseURL) {
        logDebug('[smartlinks] initializeApi: already initialized with this baseURL – skipping.', { baseURL });
        return;
    }
    baseURL = normalizedBaseURL;
    apiKey = options.apiKey;
    // Preserve the app context across re-inits that omit it (mirrors platform/token handling).
    if (options.appId !== undefined)
        appContextId = options.appId;
    if (options.appChannel !== undefined)
        appChannelId = options.appChannel;
    // Enable token persistence before restoring the token.
    if (options.persistToken !== undefined)
        tokenPersistenceEnabled = options.persistToken;
    // Only overwrite bearerToken when the caller explicitly supplies one,
    // OR when this is the very first initialization (start with a clean slate).
    // Re-initialization calls that omit bearerToken must NOT clear a token that
    // was acquired at runtime (e.g. from a successful sign-in).
    if (options.bearerToken !== undefined) {
        bearerToken = options.bearerToken;
    }
    else if (!initialized) {
        // On first init with no explicit token, restore from localStorage if persistence is on.
        if (tokenPersistenceEnabled && typeof localStorage !== 'undefined') {
            bearerToken = (_a = localStorage.getItem(TOKEN_STORAGE_KEY)) !== null && _a !== void 0 ? _a : undefined;
        }
        else {
            bearerToken = undefined;
        }
    }
    // else: preserve the existing runtime bearerToken.
    // Open the auth-ready gate when the caller declares a token is coming but none is set yet, so
    // requests wait for setBearerToken() instead of firing unauthenticated. A timeout releases it.
    if (options.awaitAuth && !bearerToken && !resolveAuthReady) {
        authReady = new Promise((res) => {
            var _a;
            resolveAuthReady = res;
            setTimeout(() => { if (resolveAuthReady) {
                resolveAuthReady = null;
                res();
            } }, (_a = options.awaitAuthTimeoutMs) !== null && _a !== void 0 ? _a : 8000);
        });
    }
    proxyMode = !!options.proxyMode;
    if (options.proxyTimeoutMs !== undefined)
        proxyTimeoutMs = Math.max(0, Number(options.proxyTimeoutMs) || 0);
    // Auto-enable ngrok skip header if domain contains .ngrok.io and user did not explicitly set the flag.
    // Infer ngrok usage from common domains (.ngrok.io or .ngrok-free.dev)
    const inferredNgrok = /(\.ngrok\.io|\.ngrok-free\.dev)(\b|\/)/i.test(baseURL);
    ngrokSkipBrowserWarning = options.ngrokSkipBrowserWarning !== undefined
        ? !!options.ngrokSkipBrowserWarning
        : inferredNgrok;
    extraHeadersGlobal = options.extraHeaders ? Object.assign({}, options.extraHeaders) : {};
    // Year-month sorts as text, so "newer" is a plain comparison.
    apiVersionSent = options.apiVersion && /^\d{4}-(0[1-9]|1[0-2])$/.test(options.apiVersion) && options.apiVersion >= API_VERSION ? options.apiVersion : API_VERSION;
    clientAppVersion = options.appVersion ? String(options.appVersion).slice(0, 30) : null;
    signInFrom = typeof options.signInFrom === 'function' ? options.signInFrom : null;
    signInSeen = '';
    // Platform opt-in (native refresh tokens). Preserve an earlier value when a
    // re-init call omits it, so long-lived native sessions aren't downgraded by a
    // later bootstrap that forgot to pass platform.
    if (options.platform !== undefined)
        clientPlatform = options.platform;
    // Auto-enable iframe resize unless explicitly disabled
    if (iframe.isIframe() && options.iframeAutoResize !== false) {
        iframe.enableAutoIframeResize();
    }
    // Clear both cache tiers on forced re-initialization so stale data
    // from the previous configuration cannot bleed through.
    if (options.force) {
        clearHttpCache('initializeApi(force)');
        idbClear().catch(() => { });
    }
    logger = options.logger;
    initialized = true;
    logDebug('[smartlinks] initializeApi', {
        baseURL,
        proxyMode,
        inferredNgrok,
        ngrokSkipBrowserWarning,
        extraHeaders: Object.keys(extraHeadersGlobal),
        iframeAutoResizeEnabled: iframe.isIframe() && options.iframeAutoResize !== false,
    });
}
/** Enable/disable automatic "ngrok-skip-browser-warning" header. */
export function setNgrokSkipBrowserWarning(flag) {
    ngrokSkipBrowserWarning = flag;
}
/** Replace or augment globally applied custom headers. */
export function setExtraHeaders(headers) {
    extraHeadersGlobal = Object.assign({}, headers);
}
/**
 * Allows setting the bearerToken at runtime (e.g. after login/logout).
 * Clears the HTTP cache whenever the token actually changes so that stale
 * user-scoped responses (e.g. /account/profile) are not served after a
 * login or logout event.
 */
export function setBearerToken(token) {
    // Release any auth-ready gate the moment a real token arrives (even if the value is unchanged),
    // so requests that were waiting for the async handoff can proceed.
    if (token && resolveAuthReady) {
        resolveAuthReady();
        resolveAuthReady = null;
    }
    if (token === bearerToken)
        return;
    bearerToken = token;
    // Persist or clear from localStorage when token persistence is enabled.
    if (tokenPersistenceEnabled && typeof localStorage !== 'undefined') {
        if (token) {
            try {
                localStorage.setItem(TOKEN_STORAGE_KEY, token);
            }
            catch (_a) { }
        }
        else {
            try {
                localStorage.removeItem(TOKEN_STORAGE_KEY);
            }
            catch (_b) { }
        }
    }
    clearHttpCache(`setBearerToken(${token ? 'set' : 'cleared'})`);
    if (cachePersistence !== 'none')
        idbClear().catch(() => { });
}
/**
 * Set (or clear) the per-proof share-grant token. When set, it is attached as the
 * `X-Grant-Token` header on every request, so a recipient who has opened a shared
 * link can read/comment on the granted proof's data. Pass `undefined` to clear it.
 *
 * The server re-checks the grant against the database on every request, so calling
 * `revokeGrant` invalidates an in-flight token immediately. Clears the GET cache on
 * change so grant-tier responses are not served after the token changes.
 *
 * @example
 * ```ts
 * // On opening ?proofId=…&shareToken=abc
 * setGrantToken(shareToken)
 * const { attestations } = await proofs.get(...)  // now sees owner-tier memories
 * ```
 */
export function setGrantToken(token) {
    if (token === grantToken)
        return;
    grantToken = token;
    clearHttpCache(`setGrantToken(${token ? 'set' : 'cleared'})`);
    if (cachePersistence !== 'none')
        idbClear().catch(() => { });
}
/** Returns the currently-set share-grant token, or `undefined`. */
export function getGrantToken() {
    return grantToken;
}
/**
 * Returns the bearer token currently held by the SDK, or `undefined` if none is set.
 * In proxy mode, credentials are held by the parent frame, not the local SDK,
 * so this returns `undefined` even when the caller is authenticated.
 */
export function getBearerToken() {
    if (bearerToken || !signInFrom)
        return bearerToken;
    // Following a host: the token is the host's.
    const host = hostSignIn();
    const key = Object.keys(host).find((k) => k.toLowerCase() === 'authorization');
    const m = key ? /^Bearer\s+(.+)$/i.exec(host[key]) : null;
    return m ? m[1] : undefined;
}
/**
 * Get the currently configured API base URL.
 * Returns null if initializeApi() has not been called yet.
 */
export function getBaseURL() {
    return baseURL;
}
/**
 * Returns true if initializeApi() has been called at least once.
 * Useful for guards in widgets or shared modules that want to skip
 * initialization when another module has already done it.
 *
 * @example
 * ```ts
 * if (!isInitialized()) {
 *   initializeApi({ baseURL: 'https://smartlinks.app/api/v1' })
 * }
 * ```
 */
export function isInitialized() {
    return initialized;
}
/**
 * Returns true if the SDK currently has any auth credential set (bearer token
 * or API key). Use this as a cheap pre-flight check before calling endpoints
 * that require authentication, to avoid issuing a network request that you
 * already know will return a 401.
 *
 * @example
 * ```ts
 * if (hasAuthCredentials()) {
 *   const account = await auth.getAccount()
 * }
 * ```
 */
export function hasAuthCredentials() {
    if (bearerToken || apiKey)
        return true;
    // Following a host: what the host holds is what this copy sends.
    return Object.keys(hostSignIn()).some((k) => /^(authorization|x-api-key)$/i.test(k));
}
/**
 * Configure the SDK's built-in in-memory GET cache.
 *
 * The cache is transparent — it sits inside the HTTP layer and requires no
 * changes to your existing API calls. Public GET requests benefit automatically.
 * Admin GETs (`/admin/...`) are never kept, whatever is set here: see docs/caching.md.
 *
 * @param options.enabled            - Turn caching on/off entirely (default: `true`)
 * @param options.ttlMs               - Default time-to-live in milliseconds (default: `60_000`).
 *                                      Per-resource rules (collections/products → 1 h,
 *                                      proofs → 30 s, etc.) override this value.
 * @param options.maxEntries          - L1 LRU eviction threshold (default: `200`)
 * @param options.persistence         - Enable IndexedDB L2 cache (`'indexeddb'`) or keep
 *                                      in-memory only (`'none'`, default). Ignored in Node.js.
 * @param options.persistenceTtlMs    - How long L2 entries are eligible as an offline stale
 *                                      fallback, from the original fetch time (default: 7 days).
 * @param options.serveStaleOnOffline - When `true` (default) and persistence is on, throw
 *                                      `SmartlinksOfflineError` with stale data instead of
 *                                      propagating the network error.
 * @param options.clearOnPageLoad     - When `true` (default), clear in-memory and sessionStorage
 *                                      caches on page load/refresh. IndexedDB persists for offline.
 *
 * @example
 * ```ts
 * // Enable IndexedDB persistence for offline support
 * configureSdkCache({ persistence: 'indexeddb' })
 *
 * // Disable cache entirely in test environments
 * configureSdkCache({ enabled: false })
 *
 * // Keep caches across page refreshes (not recommended for production)
 * configureSdkCache({ clearOnPageLoad: false })
 * ```
 */
export function configureSdkCache(options) {
    if (options.enabled !== undefined)
        cacheEnabled = options.enabled;
    if (options.ttlMs !== undefined)
        cacheDefaultTtlMs = options.ttlMs;
    if (options.maxEntries !== undefined)
        cacheMaxEntries = options.maxEntries;
    if (options.persistence !== undefined)
        cachePersistence = options.persistence;
    if (options.persistenceTtlMs !== undefined)
        cachePersistenceTtlMs = options.persistenceTtlMs;
    if (options.serveStaleOnOffline !== undefined)
        cacheServeStaleOnOffline = options.serveStaleOnOffline;
    if (options.clearOnPageLoad !== undefined)
        cacheClearOnPageLoad = options.clearOnPageLoad;
}
/**
 * Manually invalidate entries in the SDK's GET cache.
 *
 * Note: the GET cache is **in-memory, per page load** (with an optional L2
 * IndexedDB layer when persistence is enabled) — it does not persist across
 * reloads unless you opt into persistence, so it rarely needs disabling "for
 * correctness".
 *
 * @param urlPattern - Substring match by default (every entry whose key
 *   *contains* this string is removed). With `{ exact: true }`, matches the path
 *   precisely. Omit to wipe the entire cache.
 * @param options - See {@link InvalidateCacheOptions}.
 *
 * @example
 * ```ts
 * invalidateCache()                                  // clear everything
 * invalidateCache('/collection/abc123')              // that collection AND everything under it
 * invalidateCache('/collection/abc123', { exact: true }) // ONLY that collection entry
 * invalidateCache('/products/')                      // all canonical plural product responses
 * ```
 */
export function invalidateCache(urlPattern, options) {
    if (!urlPattern) {
        clearHttpCache('invalidateCache(all)');
        if (cachePersistence !== 'none')
            idbClear().catch(() => { });
        return;
    }
    if (options === null || options === void 0 ? void 0 : options.exact) {
        const exactKey = buildCacheKey(urlPattern);
        for (const key of httpCache.keys()) {
            // Compare the path portion (drop query) so exact clears query variants of
            // the same path but never sub-resources beneath it.
            if (key.split('?')[0] === exactKey)
                httpCache.delete(key);
        }
    }
    else {
        for (const key of httpCache.keys()) {
            if (key.includes(urlPattern))
                httpCache.delete(key);
        }
    }
    // L2 (IndexedDB) sweep remains substring-based; the exact win is the in-memory L1.
    if (cachePersistence !== 'none')
        idbClear(urlPattern).catch(() => { });
}
// Map of pending proxy requests: id -> {resolve, reject}
const proxyPending = {};
const proxyStreamPending = new Map();
function generateProxyId() {
    return "proxy_" + Math.random().toString(36).slice(2) + Date.now();
}
async function createFetchError(response, url) {
    let responseBody;
    try {
        responseBody = await response.json();
    }
    catch (_a) {
        responseBody = null;
    }
    const errBody = normalizeErrorResponse(responseBody, response.status);
    return new SmartlinksApiError(`Error ${errBody.code}: ${errBody.message}`, response.status, errBody, url);
}
function createProxyStreamIterable(id) {
    const queue = [];
    const waiters = [];
    let done = false;
    let failure = null;
    const flushDone = () => {
        while (waiters.length) {
            const waiter = waiters.shift();
            waiter === null || waiter === void 0 ? void 0 : waiter.resolve({ value: undefined, done: true });
        }
    };
    const flushError = (error) => {
        while (waiters.length) {
            const waiter = waiters.shift();
            waiter === null || waiter === void 0 ? void 0 : waiter.reject(error);
        }
    };
    const iterator = {
        next() {
            if (queue.length) {
                return Promise.resolve({ value: queue.shift(), done: false });
            }
            if (failure) {
                return Promise.reject(failure);
            }
            if (done) {
                return Promise.resolve({ value: undefined, done: true });
            }
            return new Promise((resolve, reject) => {
                waiters.push({ resolve, reject });
            });
        },
        async return() {
            if (!done && !failure) {
                done = true;
                proxyStreamPending.delete(id);
                try {
                    window.parent.postMessage({ _smartlinksProxyStreamAbort: true, id }, '*');
                }
                catch (_a) { }
            }
            flushDone();
            return { value: undefined, done: true };
        },
        async throw(error) {
            failure = error || new Error('Proxy stream failed');
            done = true;
            proxyStreamPending.delete(id);
            flushError(failure);
            throw failure;
        },
    };
    return {
        push(value) {
            if (done || failure)
                return;
            const waiter = waiters.shift();
            if (waiter) {
                waiter.resolve({ value, done: false });
                return;
            }
            queue.push(value);
        },
        finish() {
            if (done || failure)
                return;
            done = true;
            proxyStreamPending.delete(id);
            flushDone();
        },
        fail(error) {
            if (done || failure)
                return;
            failure = error;
            done = true;
            proxyStreamPending.delete(id);
            flushError(error);
        },
        iterable: {
            [Symbol.asyncIterator]() {
                return iterator;
            },
        },
    };
}
function parseSsePayload(payload) {
    if (!payload || payload === '[DONE]')
        return undefined;
    try {
        return JSON.parse(payload);
    }
    catch (_a) {
        return undefined;
    }
}
function parseSseStream(stream) {
    return __asyncGenerator(this, arguments, function* parseSseStream_1() {
        const reader = stream.getReader();
        const decoder = new TextDecoder();
        let buffer = '';
        let dataLines = [];
        while (true) {
            const { done, value } = yield __await(reader.read());
            if (done)
                break;
            buffer += decoder.decode(value, { stream: true });
            const lines = buffer.split(/\r?\n/);
            buffer = lines.pop() || '';
            for (const rawLine of lines) {
                const line = rawLine.trimEnd();
                if (!line) {
                    if (!dataLines.length)
                        continue;
                    const parsed = parseSsePayload(dataLines.join('\n'));
                    dataLines = [];
                    if (parsed !== undefined) {
                        yield yield __await(parsed);
                    }
                    continue;
                }
                if (line.startsWith('data:')) {
                    dataLines.push(line.slice(5).trimStart());
                }
            }
        }
        if (dataLines.length) {
            const parsed = parseSsePayload(dataLines.join('\n'));
            if (parsed !== undefined) {
                yield yield __await(parsed);
            }
        }
    });
}
// The window this copy of the SDK already listens on. Kept here, not as a mark on the window: a page can
// hold two copies (SDK 2 and SDK 3), and each one's listener only knows that copy's own waiting calls.
let proxyListenerWindow = null;
// This copy's one listener for proxy responses
function ensureProxyListener() {
    if (proxyListenerWindow === window)
        return;
    proxyListenerWindow = window;
    // Older copies do go by a mark on the window. Never add it: that would stop one from listening. But where
    // it is already there, leave it set: Forge's preview clears it before each copy's first call, and an older
    // copy that found it cleared would listen a second time and hear each stream event twice.
    if ('_smartlinksProxyListener' in window)
        window._smartlinksProxyListener = true;
    window.addEventListener("message", (event) => {
        var _a, _b, _c, _d;
        const msg = event.data;
        if ((msg === null || msg === void 0 ? void 0 : msg._smartlinksProxyStream) && msg.id) {
            const pendingStream = proxyStreamPending.get(msg.id);
            if (!pendingStream)
                return;
            if (msg.phase === 'event') {
                pendingStream.push(msg.data);
                return;
            }
            if (msg.phase === 'end') {
                pendingStream.finish();
                return;
            }
            if (msg.phase === 'error') {
                pendingStream.fail(new Error(msg.error || 'Proxy stream failed'));
                return;
            }
            return;
        }
        if (!msg || !msg._smartlinksProxyResponse || !msg.id)
            return;
        logDebug('[smartlinks] proxy:response', { id: msg.id, ok: !msg.error, keys: Object.keys(msg) });
        const pending = proxyPending[msg.id];
        if (pending) {
            if (msg.error) {
                // msg.error may be a string or an object (e.g. { message, statusCode, errorCode, ... })
                const errObj = typeof msg.error === 'object' && msg.error !== null ? msg.error : null;
                const statusCode = (_a = msg.statusCode) !== null && _a !== void 0 ? _a : errObj === null || errObj === void 0 ? void 0 : errObj.statusCode;
                const message = (_b = errObj === null || errObj === void 0 ? void 0 : errObj.message) !== null && _b !== void 0 ? _b : (typeof msg.error === 'string' ? msg.error : 'Request failed');
                const errorBody = (_d = (_c = msg.errorBody) !== null && _c !== void 0 ? _c : errObj) !== null && _d !== void 0 ? _d : msg.error;
                if (statusCode) {
                    const errBody = normalizeErrorResponse(errorBody, statusCode);
                    pending.reject(new SmartlinksApiError(errBody.message, statusCode, errBody));
                }
                else {
                    pending.reject(new Error(message));
                }
            }
            else {
                pending.resolve(msg.data);
            }
            delete proxyPending[msg.id];
        }
    });
}
async function proxyStreamRequest(method, path, body, headers) {
    ensureProxyListener();
    const payloadBody = (typeof FormData !== 'undefined' && body instanceof FormData)
        ? serializeFormDataForProxy(body)
        : sanitizeForPostMessage(body);
    const id = generateProxyId();
    const streamController = createProxyStreamIterable(id);
    proxyStreamPending.set(id, streamController);
    const msg = {
        _smartlinksProxyStreamRequest: true,
        id,
        method,
        path,
        body: payloadBody,
        headers,
    };
    logDebug('[smartlinks] proxy:stream postMessage', {
        id,
        method,
        path,
        headers: headers ? redactHeaders(headers) : undefined,
        hasBody: !!body,
    });
    window.parent.postMessage(msg, '*');
    return streamController.iterable;
}
// Proxy request implementation
function serializeFormDataForProxy(fd) {
    const entries = [];
    // FormData#forEach iterates values which can be string | Blob (File extends Blob)
    fd.forEach((value, key) => {
        entries.push([key, value]);
    });
    return { _isFormData: true, entries };
}
function isAbortSignalLike(value) {
    return !!value
        && typeof value === 'object'
        && 'aborted' in value
        && 'addEventListener' in value
        && 'removeEventListener' in value;
}
function sanitizeForPostMessage(value, seen = new WeakSet()) {
    if (value == null)
        return value;
    const valueType = typeof value;
    if (valueType === 'function' || valueType === 'symbol') {
        return undefined;
    }
    if (valueType !== 'object') {
        return value;
    }
    if (typeof Blob !== 'undefined' && value instanceof Blob) {
        return value;
    }
    if (typeof ArrayBuffer !== 'undefined' && value instanceof ArrayBuffer) {
        return value;
    }
    if (ArrayBuffer.isView(value)) {
        return value;
    }
    if (isAbortSignalLike(value)) {
        return undefined;
    }
    if (seen.has(value)) {
        return undefined;
    }
    seen.add(value);
    if (Array.isArray(value)) {
        return value
            .map(item => sanitizeForPostMessage(item, seen))
            .filter(item => item !== undefined);
    }
    const proto = Object.getPrototypeOf(value);
    if (proto !== Object.prototype && proto !== null) {
        return value;
    }
    const sanitizedEntries = Object.entries(value)
        .map(([key, entryValue]) => [key, sanitizeForPostMessage(entryValue, seen)])
        .filter(([, entryValue]) => entryValue !== undefined);
    return Object.fromEntries(sanitizedEntries);
}
function sanitizeProxyRequestOptions(options) {
    if (!options)
        return undefined;
    const _a = options, { signal, body, headers, method, window, duplex } = _a, rest = __rest(_a, ["signal", "body", "headers", "method", "window", "duplex"]);
    void signal;
    void body;
    void headers;
    void method;
    void window;
    void duplex;
    const sanitized = Object.fromEntries(Object.entries(rest).filter(([, value]) => value !== undefined));
    return Object.keys(sanitized).length ? sanitized : undefined;
}
async function proxyRequest(method, path, body, headers, options) {
    ensureProxyListener();
    const payloadBody = (typeof FormData !== 'undefined' && body instanceof FormData)
        ? serializeFormDataForProxy(body)
        : sanitizeForPostMessage(body);
    const id = generateProxyId();
    const msg = {
        _smartlinksProxyRequest: true,
        id,
        method,
        path,
        body: payloadBody,
        // The app's own API version and identity: the host forwards these, so the answer is shaped for the
        // app's SDK, not the host's.
        headers: Object.assign(Object.assign({}, getClientHeaders()), (headers || {})),
        options: sanitizeProxyRequestOptions(options),
    };
    logDebug('[smartlinks] proxy:postMessage', { id, method, path, headers: headers ? redactHeaders(headers) : undefined, hasBody: !!body });
    return new Promise((resolve, reject) => {
        proxyPending[id] = withProxyTimeout(id, `${method} ${path}`, resolve, reject);
        window.parent.postMessage(msg, "*");
    });
}
/**
 * Wrap a pending proxy request's resolve/reject with the proxy timeout (proxyTimeoutMs): if the host
 * hasn't answered by then, the request fails with a 504 PROXY_TIMEOUT instead of hanging forever.
 */
function withProxyTimeout(id, what, resolve, reject) {
    if (!(proxyTimeoutMs > 0))
        return { resolve, reject };
    const timer = setTimeout(() => {
        if (!proxyPending[id])
            return;
        delete proxyPending[id];
        const message = `The host page did not answer ${what} within ${proxyTimeoutMs >= 1000 ? `${Math.round(proxyTimeoutMs / 1000)}s` : `${proxyTimeoutMs}ms`} (proxyMode). The parent may not be handling SmartLinks proxy requests.`;
        logDebug('[smartlinks] proxy:timeout', { id, what });
        reject(new SmartlinksApiError(message, 504, { code: 504, errorCode: 'PROXY_TIMEOUT', message }));
    }, proxyTimeoutMs);
    return {
        resolve: (data) => { clearTimeout(timer); resolve(data); },
        reject: (err) => { clearTimeout(timer); reject(err); },
    };
}
/**
 * Upload a FormData payload via proxy with progress events using chunked postMessage.
 * Parent is expected to implement the counterpart protocol.
 */
export async function proxyUploadFormData(path, formData, onProgress) {
    var _a;
    if (!proxyMode) {
        throw new Error('proxyUploadFormData called when proxyMode is disabled');
    }
    ensureProxyListener();
    // Extract file and plain fields
    let fileKey = null;
    let file = null;
    const fields = [];
    formData.forEach((value, key) => {
        const isFile = typeof value !== 'string';
        if (!file && isFile) {
            fileKey = key;
            file = value; // File | Blob in browser
        }
        else {
            fields.push([key, String(value)]);
        }
    });
    if (!file || !fileKey) {
        throw new Error('proxyUploadFormData requires a File/Blob in FormData');
    }
    const id = generateProxyId();
    const headers = getApiHeaders();
    let resolveDone;
    let rejectDone;
    const done = new Promise((resolve, reject) => { resolveDone = resolve; rejectDone = reject; });
    function handleMessage(event) {
        const msg = event.data;
        if (!msg || msg.id !== id)
            return;
        // Unified envelope support
        if (msg._smartlinksProxyUpload === true) {
            if (msg.phase === 'progress' && typeof msg.percent === 'number') {
                try {
                    onProgress && onProgress(Math.max(0, Math.min(100, Math.round(msg.percent))));
                }
                catch (_a) { }
                return;
            }
            if (msg.phase === 'done') {
                window.removeEventListener('message', handleMessage);
                if (msg.ok) {
                    resolveDone(msg.data);
                }
                else {
                    rejectDone(new Error(msg.error || 'Upload failed'));
                }
                return;
            }
            return;
        }
        // Backward-compat flags (older docs)
        if (msg._smartlinksProxyUploadProgress === true && typeof msg.percent === 'number') {
            try {
                onProgress && onProgress(Math.max(0, Math.min(100, Math.round(msg.percent))));
            }
            catch (_b) { }
            return;
        }
        if (msg._smartlinksProxyUploadDone === true) {
            window.removeEventListener('message', handleMessage);
            if (msg.ok) {
                resolveDone(msg.data);
            }
            else {
                rejectDone(new Error(msg.error || 'Upload failed'));
            }
            return;
        }
    }
    window.addEventListener('message', handleMessage);
    // Start
    const startMsg = {
        _smartlinksProxyUpload: true,
        phase: 'start',
        id,
        path,
        method: 'POST',
        headers,
        fields,
        fileInfo: { name: file.name || fileKey, size: file.size || undefined, type: file.type || undefined, key: fileKey },
    };
    window.parent.postMessage(startMsg, '*');
    // Send chunks with simple ack pacing
    const CHUNK_SIZE = 256 * 1024; // 256KB
    const totalSize = (_a = file.size) !== null && _a !== void 0 ? _a : 0;
    let offset = 0;
    let seq = 0;
    while (totalSize && offset < totalSize) {
        const end = Math.min(offset + CHUNK_SIZE, totalSize);
        const blob = file.slice(offset, end);
        // eslint-disable-next-line no-await-in-loop
        const buf = await blob.arrayBuffer();
        const chunkMsg = {
            _smartlinksProxyUpload: true,
            phase: 'chunk',
            id,
            seq,
            chunk: buf,
        };
        window.parent.postMessage(chunkMsg, '*', [buf]);
        // Wait for ack for this seq
        // eslint-disable-next-line no-await-in-loop
        await new Promise((res) => {
            function onAck(ev) {
                const m = ev.data;
                // Unified envelope ack
                if (m && m._smartlinksProxyUpload === true && m.id === id && m.phase === 'ack' && m.seq === seq) {
                    window.removeEventListener('message', onAck);
                    res();
                    return;
                }
                // Backward-compat ack
                if (m && m._smartlinksProxyUploadAck === true && m.id === id && m.seq === seq) {
                    window.removeEventListener('message', onAck);
                    res();
                }
            }
            window.addEventListener('message', onAck);
        });
        offset = end;
        seq += 1;
    }
    // End
    const endMsg = { _smartlinksProxyUpload: true, phase: 'end', id };
    window.parent.postMessage(endMsg, '*');
    return done;
}
/**
 * Internal helper that performs a GET request to `${baseURL}${path}`,
 * injecting headers for apiKey or bearerToken if present.
 *
 * Cache pipeline (when caching is not skipped):
 *   L1 hit  → return from memory (no I/O)
 *   L2 hit  → return from IndexedDB, promote to L1 (no network)
 *   Miss    → fetch from network, store in L1 + L2
 *   Offline → serve stale L2 entry via SmartlinksOfflineError (if persistence enabled)
 *
 * Admin paths (`/admin/...`) are never kept (see isAdminPath): every call goes to the network.
 *
 * Concurrent identical GETs share one in-flight promise (deduplication), admin ones included.
 * Node-safe: IndexedDB calls are no-ops when IDB is unavailable.
 */
export async function request(path) {
    await ensureAuthReady();
    hostSignIn(); // before the cache is read: a change of sign-in on the host empties it
    const skipCache = shouldSkipCache(path);
    // keep = the answer may be served again later; without it (admin) only the in-flight call is shared.
    const keep = !skipCache && !isAdminPath(path);
    const cacheKey = buildCacheKey(path);
    const ttl = keep ? getTtlForPath(path) : 0;
    if (!keep) {
        httpCacheStats.skips++;
        httpDebug(skipCache ? 'GET skip-cache' : 'GET admin (not kept)', { path });
    }
    if (!skipCache) {
        // 1. L1 hit — return from memory immediately
        const l1 = keep ? getHttpCacheHit(cacheKey, ttl) : null;
        if (l1 !== null) {
            httpCacheStats.l1Hits++;
            httpDebug('GET L1 hit', { path, ttlMs: ttl });
            logDebug('[smartlinks] GET cache hit (L1)', { path });
            return l1;
        }
        // 2. In-flight deduplication — share an already-pending promise
        const inflight = httpCache.get(cacheKey);
        if (inflight === null || inflight === void 0 ? void 0 : inflight.promise) {
            httpCacheStats.inflightDedups++;
            httpDebug('GET in-flight dedup', { path });
            logDebug('[smartlinks] GET in-flight dedup', { path });
            return inflight.promise;
        }
        httpDebug('GET MISS → will fetch', { path, ttlMs: ttl, cacheKey });
    }
    // 3. Build the fetch promise.
    //    The IIFE starts synchronously until its first `await`, then the outer
    //    code registers it as the in-flight entry before the await resolves.
    const fetchPromise = (async () => {
        // 3a. L2 (IndexedDB) check — warms L1 from persistent storage without a
        //     network round-trip.  First await → in-flight registration runs before this resolves.
        if (keep && cachePersistence !== 'none') {
            const l2 = await idbGet(cacheKey);
            if (l2 && Date.now() - l2.timestamp <= ttl) {
                httpCacheStats.l2Hits++;
                httpDebug('GET L2 hit', { path });
                logDebug('[smartlinks] GET cache hit (L2)', { path });
                setHttpCacheEntry(cacheKey, l2.data);
                return l2.data;
            }
        }
        // 3b. Network fetch
        try {
            httpCacheStats.networkFetches++;
            httpDebug('GET NETWORK fetch', { path, skipCache, ttlMs: ttl });
            let data;
            if (proxyMode) {
                logDebug('[smartlinks] GET via proxy', { path });
                data = await proxyRequest("GET", path);
            }
            else {
                if (!baseURL) {
                    throw new Error("HTTP client is not initialized. Call initializeApi(...) first.");
                }
                const url = `${baseURL}${path}`;
                const headers = { "Content-Type": "application/json" };
                if (apiKey)
                    headers["X-API-Key"] = apiKey;
                if (bearerToken)
                    headers["AUTHORIZATION"] = `Bearer ${bearerToken}`;
                if (clientPlatform)
                    headers["X-Client-Platform"] = clientPlatform;
                if (grantToken)
                    headers["X-Grant-Token"] = grantToken;
                if (ngrokSkipBrowserWarning)
                    headers["ngrok-skip-browser-warning"] = "true";
                const _getDomain = getSourceDomain();
                if (_getDomain)
                    headers["X-Source-Domain"] = _getDomain;
                for (const [k, v] of Object.entries(extraHeadersGlobal))
                    headers[k] = v;
                addClientHeaders(headers);
                logDebug('[smartlinks] GET fetch', { url, headers: redactHeaders(headers) });
                const response = await fetch(url, { method: "GET", headers });
                logDebug('[smartlinks] GET response', { url, status: response.status, ok: response.ok });
                if (!response.ok) {
                    let responseBody;
                    try {
                        responseBody = await response.json();
                    }
                    catch (_a) {
                        responseBody = null;
                    }
                    const errBody = normalizeErrorResponse(responseBody, response.status);
                    throw new SmartlinksApiError(`Error ${errBody.code}: ${errBody.message}`, response.status, errBody, url);
                }
                data = await readAnswer(response);
            }
            // Persist to L2 on success (fire-and-forget — never blocks the caller). An empty answer is not kept:
            // what was missing may be there a moment later.
            if (keep && cachePersistence !== 'none' && data != null) {
                idbSet(cacheKey, { data, timestamp: Date.now(), persistedAt: Date.now() }).catch(() => { });
            }
            return data;
        }
        catch (fetchErr) {
            // 3c. Offline fallback: when the network fails, serve stale L2 data if
            //     it's still within the persistence TTL window.
            if (keep && cachePersistence !== 'none' && cacheServeStaleOnOffline && isNetworkError(fetchErr)) {
                const l2 = await idbGet(cacheKey);
                if (l2 && Date.now() - l2.timestamp <= cachePersistenceTtlMs) {
                    logDebug('[smartlinks] GET offline fallback (L2)', { path, cachedAt: l2.timestamp });
                    throw new SmartlinksOfflineError('Network unavailable — serving cached data from persistent storage.', l2.data, l2.timestamp);
                }
            }
            throw fetchErr;
        }
    })();
    // Register the in-flight promise so concurrent identical GETs share it.
    // On resolve → promote to L1 (or, for an answer that is not kept, forget it); on reject → remove so the
    // next call retries.
    if (!skipCache) {
        evictLruIfNeeded();
        httpCache.set(cacheKey, { data: null, timestamp: Date.now(), promise: fetchPromise });
        fetchPromise.then((data) => (keep && data != null ? setHttpCacheEntry(cacheKey, data) : forgetInFlight(cacheKey, fetchPromise)), () => httpCache.delete(cacheKey));
    }
    return fetchPromise;
}
/**
 * Internal helper that performs a POST request to `${baseURL}${path}`,
 * injecting headers for apiKey or bearerToken if present.
 * If body is FormData, Content-Type is not set.
 * Returns the parsed JSON as T, or throws an Error.
 */
export async function post(path, body, extraHeaders) {
    await ensureAuthReady();
    if (proxyMode) {
        logDebug('[smartlinks] POST via proxy', { path, body: safeBodyPreview(body) });
        const result = await proxyRequest("POST", path, body, extraHeaders);
        invalidateCacheForPath(path);
        return result;
    }
    if (!baseURL) {
        throw new Error("HTTP client is not initialized. Call initializeApi(...) first.");
    }
    const url = `${baseURL}${path}`;
    const headers = extraHeaders ? Object.assign({}, extraHeaders) : {};
    if (apiKey)
        headers["X-API-Key"] = apiKey;
    if (bearerToken)
        headers["AUTHORIZATION"] = `Bearer ${bearerToken}`;
    if (clientPlatform)
        headers["X-Client-Platform"] = clientPlatform;
    if (grantToken)
        headers["X-Grant-Token"] = grantToken;
    if (ngrokSkipBrowserWarning)
        headers["ngrok-skip-browser-warning"] = "true";
    const _postDomain = getSourceDomain();
    if (_postDomain)
        headers["X-Source-Domain"] = _postDomain;
    for (const [k, v] of Object.entries(extraHeadersGlobal))
        if (!(k in headers))
            headers[k] = v;
    addClientHeaders(headers);
    // Only set Content-Type for non-FormData bodies
    if (!(body instanceof FormData)) {
        headers["Content-Type"] = "application/json";
    }
    logDebug('[smartlinks] POST fetch', { url, headers: redactHeaders(headers), body: safeBodyPreview(body) });
    const response = await fetch(url, {
        method: "POST",
        headers,
        body: body instanceof FormData ? body : JSON.stringify(body),
    });
    logDebug('[smartlinks] POST response', { url, status: response.status, ok: response.ok });
    if (!response.ok) {
        let responseBody;
        try {
            responseBody = await response.json();
        }
        catch (_a) {
            responseBody = null;
        }
        const errBody = normalizeErrorResponse(responseBody, response.status);
        const message = `Error ${errBody.code}: ${errBody.message}`;
        throw new SmartlinksApiError(message, response.status, errBody, url);
    }
    const postResult = (await response.json());
    invalidateCacheForPath(path);
    return postResult;
}
/**
 * Internal helper that performs a PUT request to `${baseURL}${path}`,
 * injecting headers for apiKey or bearerToken if present.
 * If body is FormData, Content-Type is not set.
 * Returns the parsed JSON as T, or throws an Error.
 */
export async function put(path, body, extraHeaders) {
    await ensureAuthReady();
    if (proxyMode) {
        logDebug('[smartlinks] PUT via proxy', { path, body: safeBodyPreview(body) });
        const result = await proxyRequest("PUT", path, body, extraHeaders);
        invalidateCacheForPath(path);
        return result;
    }
    if (!baseURL) {
        throw new Error("HTTP client is not initialized. Call initializeApi(...) first.");
    }
    const url = `${baseURL}${path}`;
    const headers = extraHeaders ? Object.assign({}, extraHeaders) : {};
    if (apiKey)
        headers["X-API-Key"] = apiKey;
    if (bearerToken)
        headers["AUTHORIZATION"] = `Bearer ${bearerToken}`;
    if (clientPlatform)
        headers["X-Client-Platform"] = clientPlatform;
    if (grantToken)
        headers["X-Grant-Token"] = grantToken;
    if (ngrokSkipBrowserWarning)
        headers["ngrok-skip-browser-warning"] = "true";
    const _putDomain = getSourceDomain();
    if (_putDomain)
        headers["X-Source-Domain"] = _putDomain;
    for (const [k, v] of Object.entries(extraHeadersGlobal))
        if (!(k in headers))
            headers[k] = v;
    addClientHeaders(headers);
    // Only set Content-Type for non-FormData bodies
    if (!(body instanceof FormData)) {
        headers["Content-Type"] = "application/json";
    }
    logDebug('[smartlinks] PUT fetch', { url, headers: redactHeaders(headers), body: safeBodyPreview(body) });
    const response = await fetch(url, {
        method: "PUT",
        headers,
        body: body instanceof FormData ? body : JSON.stringify(body),
    });
    logDebug('[smartlinks] PUT response', { url, status: response.status, ok: response.ok });
    if (!response.ok) {
        let responseBody;
        try {
            responseBody = await response.json();
        }
        catch (_a) {
            responseBody = null;
        }
        const errBody = normalizeErrorResponse(responseBody, response.status);
        const message = `Error ${errBody.code}: ${errBody.message}`;
        throw new SmartlinksApiError(message, response.status, errBody, url);
    }
    const putResult = (await response.json());
    invalidateCacheForPath(path);
    return putResult;
}
/**
 * Internal helper that performs a PATCH request to `${baseURL}${path}`,
 * injecting headers for apiKey or bearerToken if present.
 * If body is FormData, Content-Type is not set.
 * Returns the parsed JSON as T, or throws an Error.
 */
export async function patch(path, body, extraHeaders) {
    await ensureAuthReady();
    if (proxyMode) {
        logDebug('[smartlinks] PATCH via proxy', { path, body: safeBodyPreview(body) });
        const result = await proxyRequest("PATCH", path, body, extraHeaders);
        invalidateCacheForPath(path);
        return result;
    }
    if (!baseURL) {
        throw new Error("HTTP client is not initialized. Call initializeApi(...) first.");
    }
    const url = `${baseURL}${path}`;
    const headers = extraHeaders ? Object.assign({}, extraHeaders) : {};
    if (apiKey)
        headers["X-API-Key"] = apiKey;
    if (bearerToken)
        headers["AUTHORIZATION"] = `Bearer ${bearerToken}`;
    if (clientPlatform)
        headers["X-Client-Platform"] = clientPlatform;
    if (grantToken)
        headers["X-Grant-Token"] = grantToken;
    if (ngrokSkipBrowserWarning)
        headers["ngrok-skip-browser-warning"] = "true";
    const _patchDomain = getSourceDomain();
    if (_patchDomain)
        headers["X-Source-Domain"] = _patchDomain;
    for (const [k, v] of Object.entries(extraHeadersGlobal))
        if (!(k in headers))
            headers[k] = v;
    addClientHeaders(headers);
    // Only set Content-Type for non-FormData bodies
    if (!(body instanceof FormData)) {
        headers["Content-Type"] = "application/json";
    }
    logDebug('[smartlinks] PATCH fetch', { url, headers: redactHeaders(headers), body: safeBodyPreview(body) });
    const response = await fetch(url, {
        method: "PATCH",
        headers,
        body: body instanceof FormData ? body : JSON.stringify(body),
    });
    logDebug('[smartlinks] PATCH response', { url, status: response.status, ok: response.ok });
    if (!response.ok) {
        let responseBody;
        try {
            responseBody = await response.json();
        }
        catch (_a) {
            responseBody = null;
        }
        const errBody = normalizeErrorResponse(responseBody, response.status);
        const message = `Error ${errBody.code}: ${errBody.message}`;
        throw new SmartlinksApiError(message, response.status, errBody, url);
    }
    const patchResult = (await response.json());
    invalidateCacheForPath(path);
    return patchResult;
}
/**
 * Internal helper that performs a request to `${baseURL}${path}` with custom options,
 * injecting headers for apiKey or bearerToken if present.
 * Returns the parsed JSON as T, or throws an Error.
 */
export async function requestWithOptions(path, options) {
    const method = (options.method || 'GET').toUpperCase();
    const isGet = method === 'GET';
    const skipCache = isGet ? shouldSkipCache(path) : true;
    // As in request(): an admin answer is never kept, only its in-flight call is shared.
    const keep = !skipCache && !isAdminPath(path);
    const cacheKey = buildCacheKey(path);
    const ttl = keep ? getTtlForPath(path) : 0;
    if (!skipCache) {
        // L1 hit
        const cached = keep ? getHttpCacheHit(cacheKey, ttl) : null;
        if (cached !== null) {
            logDebug('[smartlinks] GET cache hit (requestWithOptions/L1)', { path });
            return cached;
        }
        // In-flight dedup
        const inflight = httpCache.get(cacheKey);
        if (inflight === null || inflight === void 0 ? void 0 : inflight.promise) {
            logDebug('[smartlinks] GET in-flight dedup (requestWithOptions)', { path });
            return inflight.promise;
        }
    }
    const fetchPromise = (async () => {
        // L2 (IndexedDB) check for GETs — first await, so in-flight registration runs before it resolves
        if (keep && cachePersistence !== 'none') {
            const l2 = await idbGet(cacheKey);
            if (l2 && Date.now() - l2.timestamp <= ttl) {
                logDebug('[smartlinks] GET cache hit (requestWithOptions/L2)', { path });
                setHttpCacheEntry(cacheKey, l2.data);
                return l2.data;
            }
        }
        try {
            if (proxyMode) {
                logDebug('[smartlinks] requestWithOptions via proxy', { path, method: options.method || 'GET' });
                const result = await proxyRequest(options.method || "GET", path, options.body, options.headers, options);
                if (!isGet) {
                    invalidateCacheForPath(path);
                }
                else if (keep && cachePersistence !== 'none') {
                    idbSet(cacheKey, { data: result, timestamp: Date.now(), persistedAt: Date.now() }).catch(() => { });
                }
                return result;
            }
            if (!baseURL) {
                throw new Error("HTTP client is not initialized. Call initializeApi(...) first.");
            }
            const url = `${baseURL}${path}`;
            // Safely merge headers, converting Headers/init to Record<string, string>
            let extraHeaders = {};
            if (options.headers) {
                if (options.headers instanceof Headers) {
                    options.headers.forEach((value, key) => {
                        extraHeaders[key] = value;
                    });
                }
                else if (Array.isArray(options.headers)) {
                    for (const [key, value] of options.headers) {
                        extraHeaders[key] = value;
                    }
                }
                else {
                    extraHeaders = Object.assign({}, options.headers);
                }
            }
            const _rwoDomain = getSourceDomain();
            const headers = Object.assign(Object.assign(Object.assign(Object.assign(Object.assign(Object.assign(Object.assign({ "Content-Type": "application/json" }, (apiKey ? { "X-API-Key": apiKey } : {})), (bearerToken ? { "AUTHORIZATION": `Bearer ${bearerToken}` } : {})), (clientPlatform ? { "X-Client-Platform": clientPlatform } : {})), (grantToken ? { "X-Grant-Token": grantToken } : {})), (ngrokSkipBrowserWarning ? { "ngrok-skip-browser-warning": "true" } : {})), (_rwoDomain ? { "X-Source-Domain": _rwoDomain } : {})), extraHeaders);
            // Merge global custom headers (do not override existing keys from options.headers)
            for (const [k, v] of Object.entries(extraHeadersGlobal))
                if (!(k in headers))
                    headers[k] = v;
            addClientHeaders(headers);
            logDebug('[smartlinks] requestWithOptions fetch', { url, method: options.method || 'GET', headers: redactHeaders(headers), body: safeBodyPreview(options.body) });
            const response = await fetch(url, Object.assign(Object.assign({}, options), { headers }));
            logDebug('[smartlinks] requestWithOptions response', { url, status: response.status, ok: response.ok });
            if (!response.ok) {
                let responseBody;
                try {
                    responseBody = await response.json();
                }
                catch (_a) {
                    responseBody = null;
                }
                const errBody = normalizeErrorResponse(responseBody, response.status);
                throw new SmartlinksApiError(`Error ${errBody.code}: ${errBody.message}`, response.status, errBody, url);
            }
            const rwoResult = await readAnswer(response);
            if (!isGet) {
                invalidateCacheForPath(path);
            }
            else if (keep && cachePersistence !== 'none' && rwoResult != null) {
                idbSet(cacheKey, { data: rwoResult, timestamp: Date.now(), persistedAt: Date.now() }).catch(() => { });
            }
            return rwoResult;
        }
        catch (fetchErr) {
            // Offline fallback for GETs
            if (isGet && keep && cachePersistence !== 'none' && cacheServeStaleOnOffline && isNetworkError(fetchErr)) {
                const l2 = await idbGet(cacheKey);
                if (l2 && Date.now() - l2.timestamp <= cachePersistenceTtlMs) {
                    logDebug('[smartlinks] GET offline fallback (requestWithOptions/L2)', { path, cachedAt: l2.timestamp });
                    throw new SmartlinksOfflineError('Network unavailable — serving cached data from persistent storage.', l2.data, l2.timestamp);
                }
            }
            throw fetchErr;
        }
    })();
    // Register in-flight for GET requests
    if (!skipCache) {
        evictLruIfNeeded();
        httpCache.set(cacheKey, { data: null, timestamp: Date.now(), promise: fetchPromise });
        fetchPromise.then((data) => (keep && data != null ? setHttpCacheEntry(cacheKey, data) : forgetInFlight(cacheKey, fetchPromise)), () => httpCache.delete(cacheKey));
    }
    return fetchPromise;
}
/**
 * Internal helper that performs a streaming request using the shared auth and proxy transport.
 * The response is expected to be `text/event-stream` with JSON payloads in `data:` frames.
 */
export async function requestStream(path, options) {
    const method = (options === null || options === void 0 ? void 0 : options.method) || 'POST';
    const body = options === null || options === void 0 ? void 0 : options.body;
    const extraHeaders = (options === null || options === void 0 ? void 0 : options.headers) || {};
    const headers = Object.assign(Object.assign(Object.assign({}, extraHeaders), getApiHeaders()), { Accept: 'text/event-stream' });
    addClientHeaders(headers);
    if (!(typeof FormData !== 'undefined' && body instanceof FormData) && body !== undefined && !Object.keys(headers).some(k => k.toLowerCase() === 'content-type')) {
        headers['Content-Type'] = 'application/json';
    }
    if (proxyMode) {
        logDebug('[smartlinks] stream via proxy', { path, method });
        return proxyStreamRequest(method, path, body, headers);
    }
    if (!baseURL) {
        throw new Error("HTTP client is not initialized. Call initializeApi(...) first.");
    }
    const url = `${baseURL}${path}`;
    logDebug('[smartlinks] stream fetch', { url, method, headers: redactHeaders(headers), body: safeBodyPreview(body) });
    const response = await fetch(url, {
        method,
        headers,
        body: body === undefined ? undefined : (body instanceof FormData ? body : JSON.stringify(body)),
    });
    logDebug('[smartlinks] stream response', { url, status: response.status, ok: response.ok });
    if (!response.ok) {
        throw await createFetchError(response, url);
    }
    if (!response.body) {
        throw new Error('Streaming response body is unavailable in this environment');
    }
    return parseSseStream(response.body);
}
/**
 * Internal helper that performs a DELETE request to `${baseURL}${path}`,
 * injecting headers for apiKey or bearerToken if present.
 * Returns the parsed JSON as T, or throws an Error.
 */
export async function del(path, extraHeaders) {
    await ensureAuthReady();
    if (proxyMode) {
        logDebug('[smartlinks] DELETE via proxy', { path });
        const result = await proxyRequest("DELETE", path, undefined, extraHeaders);
        invalidateCacheForPath(path);
        return result;
    }
    if (!baseURL) {
        throw new Error("HTTP client is not initialized. Call initializeApi(...) first.");
    }
    const url = `${baseURL}${path}`;
    const headers = extraHeaders ? Object.assign({}, extraHeaders) : {};
    if (apiKey)
        headers["X-API-Key"] = apiKey;
    if (bearerToken)
        headers["AUTHORIZATION"] = `Bearer ${bearerToken}`;
    if (clientPlatform)
        headers["X-Client-Platform"] = clientPlatform;
    if (grantToken)
        headers["X-Grant-Token"] = grantToken;
    if (ngrokSkipBrowserWarning)
        headers["ngrok-skip-browser-warning"] = "true";
    const _delDomain = getSourceDomain();
    if (_delDomain)
        headers["X-Source-Domain"] = _delDomain;
    for (const [k, v] of Object.entries(extraHeadersGlobal))
        if (!(k in headers))
            headers[k] = v;
    addClientHeaders(headers);
    logDebug('[smartlinks] DELETE fetch', { url, headers: redactHeaders(headers) });
    const response = await fetch(url, {
        method: "DELETE",
        headers,
    });
    logDebug('[smartlinks] DELETE response', { url, status: response.status, ok: response.ok });
    if (!response.ok) {
        let responseBody;
        try {
            responseBody = await response.json();
        }
        catch (_a) {
            responseBody = null;
        }
        const errBody = normalizeErrorResponse(responseBody, response.status);
        const message = `Error ${errBody.code}: ${errBody.message}`;
        throw new SmartlinksApiError(message, response.status, errBody, url);
    }
    // If the response is empty, just return undefined
    const delResult = response.status === 204 ? undefined : (await response.json());
    invalidateCacheForPath(path);
    return delResult;
}
/**
 * Returns the common headers used for API requests, including apiKey and bearerToken if set.
 */
export function getApiHeaders() {
    const headers = {};
    if (apiKey)
        headers["X-API-Key"] = apiKey;
    if (bearerToken)
        headers["AUTHORIZATION"] = `Bearer ${bearerToken}`;
    if (clientPlatform)
        headers["X-Client-Platform"] = clientPlatform;
    if (grantToken)
        headers["X-Grant-Token"] = grantToken;
    if (ngrokSkipBrowserWarning)
        headers["ngrok-skip-browser-warning"] = "true";
    const sourceDomain = getSourceDomain();
    if (sourceDomain)
        headers["X-Source-Domain"] = sourceDomain;
    for (const [k, v] of Object.entries(extraHeadersGlobal))
        if (!(k in headers))
            headers[k] = v;
    // A copy that follows a host's sign-in passes that on.
    for (const [k, v] of Object.entries(hostSignIn())) {
        for (const mine of Object.keys(headers))
            if (mine.toLowerCase() === k.toLowerCase())
                delete headers[mine];
        headers[k] = v;
    }
    return headers;
}
/**
 * Sends a custom proxy message to the parent Smartlinks application when running in an iframe.
 * This function is used to communicate with the parent window when the SDK is embedded in an iframe
 * and proxyMode is enabled. It sends a message to the parent and waits for a response.
 * @param request - The request type string to identify the message type
 * @param params - The parameters object containing data to send to the parent
 * @returns The data from the proxy response
 */
export async function sendCustomProxyMessage(request, params) {
    if (!proxyMode) {
        throw new Error("sendCustomProxyMessage can only be used in proxyMode");
    }
    ensureProxyListener();
    const id = generateProxyId();
    const msg = {
        _smartlinksCustomProxyRequest: true,
        id,
        request,
        params: sanitizeForPostMessage(params),
    };
    logDebug('[smartlinks] proxy:custom postMessage', { id, request, params: safeBodyPreview(params) });
    return new Promise((resolve, reject) => {
        proxyPending[id] = withProxyTimeout(id, `custom request ${request}`, resolve, reject);
        window.parent.postMessage(msg, "*");
    });
}
