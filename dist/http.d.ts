/** The identity headers for this client: API version, SDK release and (in an app) the app. */
export declare function getClientHeaders(): Record<string, string>;
/** The API version this client asks for (the SDK's own, unless `initializeApi({ apiVersion })` set another). */
export declare function getApiVersion(): string;
export type Logger = {
    debug?: (...args: any[]) => void;
    info?: (...args: any[]) => void;
    warn?: (...args: any[]) => void;
    error?: (...args: any[]) => void;
    log?: (...args: any[]) => void;
} | ((...args: any[]) => void);
/** Snapshot of cache counters + current keys. Call from the console via `window.__slHttpDiag()`. */
export declare function getHttpCacheDiagnostics(): {
    size: number;
    keys: string[];
    inflight: string[];
    cacheEnabled: boolean;
    cacheDefaultTtlMs: number;
    cachePersistence: "none" | "indexeddb";
    cacheClearOnPageLoad: boolean;
    l1Hits: number;
    inflightDedups: number;
    l2Hits: number;
    networkFetches: number;
    skips: number;
    clears: number;
    lastClearReason: string | null;
    lastClearAt: number;
};
/** Reset the diagnostics counters (does not touch the cache itself). */
export declare function resetHttpCacheDiagnostics(): void;
/** Return whether proxy mode is currently enabled. */
export declare function isProxyEnabled(): boolean;
/** The current app context (appId), if the SDK was initialized with one. */
export declare function getAppContext(): string | undefined;
/** Set (or clear) the current app context — the appId used to scope SL.functions calls. */
export declare function setAppContext(id: string | undefined): void;
/** The release channel explicitly set for this app build (initializeApi({ appChannel }) / setAppChannel). */
export declare function getAppChannel(): string | undefined;
/** Set (or clear) the release channel SL.functions calls target. */
export declare function setAppChannel(channel: string | undefined): void;
/**
 * Set the SDK up, once, before any call: where the API is (`baseURL`), who is calling (`apiKey` or
 * `bearerToken`), and, in an app, which app this is (`appId`). Inside Portal or Hub the host has already
 * done this for the app.
 */
export declare function initializeApi(options: {
    baseURL: string;
    apiKey?: string;
    bearerToken?: string;
    proxyMode?: boolean;
    ngrokSkipBrowserWarning?: boolean;
    extraHeaders?: Record<string, string>;
    /**
     * Declares the host platform. Set to `'native'` on native/Capacitor hosts to opt into
     * AuthKit refresh tokens — the SDK then sends `X-Client-Platform: native` on every
     * request, so login endpoints return `refreshToken`/`refreshTokenExpiresAt` and a
     * short-lived access token. Omit (or `'web'`) for standard web behaviour. Preserved
     * across re-initialization when not supplied.
     */
    platform?: 'native' | 'web';
    /**
     * The appId of the micro-app initializing the SDK. When set, `SL.functions.call(...)` and
     * `SL.functions.admin.call(...)` resolve app-scoped by default (no need to pass appId on every call).
     * Preserved across re-initialization when not supplied.
     */
    appId?: string;
    /**
     * The app's own version (its manifest `meta.version`). With `appId`, it tells SmartLinks which release of
     * which app is calling (the `SmartLinks-App` header), so an old route is never retired under an app still using it.
     */
    appVersion?: string;
    /**
     * The API version to ask for, as year-month (for example `"2027-06"`). Defaults to the version this SDK
     * release was built for (`API_VERSION`), which is what you want. A NEWER version can be asked for, to try
     * it; an older one is ignored, because this SDK's functions return the shapes of its own version.
     */
    apiVersion?: string;
    /**
     * For a HOST that has two copies of the SDK on one page (it serves SDK 3 to apps built for it, beside
     * the SDK 2 the page itself runs on): where this copy gets its sign-in. Called for every request; return
     * the other copy's `getApiHeaders()`. This copy then sends exactly the sign-in the host has at that
     * moment (API key, bearer token, grant token), and forgets cached answers when it changes.
     *
     * @example
     * ```ts
     * SL3.initializeApi({ baseURL: SL.getBaseURL()!, signInFrom: () => SL.getApiHeaders() })
     * ```
     */
    signInFrom?: () => Record<string, string>;
    /**
     * The release channel this build is running as ('dev' | 'alpha' | 'beta' | 'stable'). Normally
     * left unset — hosts that run a non-production build (Forge preview of a Test build) pass
     * `appChannel` in the app's context and the SDK picks it up. Preserved across re-initialization
     * when not supplied.
     */
    appChannel?: string;
    /**
     * Declares that a bearer token will arrive asynchronously (e.g. handed by the host over
     * postMessage in a dev/direct embed). Until setBearerToken() is called, outgoing requests wait
     * rather than firing unauthenticated. Ignored if a bearerToken is already present.
     */
    awaitAuth?: boolean;
    /** How long (ms) to wait for the async token before letting requests proceed anyway. Default 8000. */
    awaitAuthTimeoutMs?: number;
    /**
     * proxyMode only: how long (ms) a request waits for the parent host's reply before failing with a
     * 504 SmartlinksApiError (errorCode PROXY_TIMEOUT). Default 90000. 0 = wait indefinitely.
     */
    proxyTimeoutMs?: number;
    iframeAutoResize?: boolean;
    logger?: Logger;
    /**
     * When true, the bearer token is automatically saved to localStorage after login
     * and restored on the next page load. Eliminates the need to manually persist
     * the token across refreshes. Clear it by calling setBearerToken(undefined) or logout().
     */
    persistToken?: boolean;
    /**
     * When true, bypasses the idempotency guard and forces a full re-initialization.
     * Use only when you intentionally need to reset all SDK state (e.g. in tests or
     * when switching accounts). In normal application code, prefer letting the guard
     * protect runtime state such as login tokens.
     */
    force?: boolean;
}): void;
/** Enable/disable automatic "ngrok-skip-browser-warning" header. */
export declare function setNgrokSkipBrowserWarning(flag: boolean): void;
/** Replace or augment globally applied custom headers. */
export declare function setExtraHeaders(headers: Record<string, string>): void;
/**
 * Allows setting the bearerToken at runtime (e.g. after login/logout).
 * Clears the HTTP cache whenever the token actually changes so that stale
 * user-scoped responses (e.g. /account/profile) are not served after a
 * login or logout event.
 */
export declare function setBearerToken(token: string | undefined): void;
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
export declare function setGrantToken(token: string | undefined): void;
/** Returns the currently-set share-grant token, or `undefined`. */
export declare function getGrantToken(): string | undefined;
/**
 * Returns the bearer token currently held by the SDK, or `undefined` if none is set.
 * In proxy mode, credentials are held by the parent frame, not the local SDK,
 * so this returns `undefined` even when the caller is authenticated.
 */
export declare function getBearerToken(): string | undefined;
/**
 * Get the currently configured API base URL.
 * Returns null if initializeApi() has not been called yet.
 */
export declare function getBaseURL(): string | null;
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
export declare function isInitialized(): boolean;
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
export declare function hasAuthCredentials(): boolean;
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
export declare function configureSdkCache(options: {
    enabled?: boolean;
    ttlMs?: number;
    maxEntries?: number;
    persistence?: 'none' | 'indexeddb';
    persistenceTtlMs?: number;
    serveStaleOnOffline?: boolean;
    clearOnPageLoad?: boolean;
}): void;
/** Options for {@link invalidateCache}. */
export interface InvalidateCacheOptions {
    /**
     * Match the path **exactly** (ignoring any query string) instead of the default
     * substring match. Use this to clear one resource without wiping everything
     * nested under it — e.g. `invalidateCache('/collection/abc', { exact: true })`
     * drops only that entry, not `/collection/abc/settings|widgets|products|proofs`.
     */
    exact?: boolean;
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
export declare function invalidateCache(urlPattern?: string, options?: InvalidateCacheOptions): void;
/**
 * Upload a FormData payload via proxy with progress events using chunked postMessage.
 * Parent is expected to implement the counterpart protocol.
 */
export declare function proxyUploadFormData<T>(path: string, formData: FormData, onProgress?: (percent: number) => void): Promise<T>;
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
export declare function request<T>(path: string): Promise<T>;
/**
 * Internal helper that performs a POST request to `${baseURL}${path}`,
 * injecting headers for apiKey or bearerToken if present.
 * If body is FormData, Content-Type is not set.
 * Returns the parsed JSON as T, or throws an Error.
 */
export declare function post<T>(path: string, body: any, extraHeaders?: Record<string, string>): Promise<T>;
/**
 * Internal helper that performs a PUT request to `${baseURL}${path}`,
 * injecting headers for apiKey or bearerToken if present.
 * If body is FormData, Content-Type is not set.
 * Returns the parsed JSON as T, or throws an Error.
 */
export declare function put<T>(path: string, body: any, extraHeaders?: Record<string, string>): Promise<T>;
/**
 * Internal helper that performs a PATCH request to `${baseURL}${path}`,
 * injecting headers for apiKey or bearerToken if present.
 * If body is FormData, Content-Type is not set.
 * Returns the parsed JSON as T, or throws an Error.
 */
export declare function patch<T>(path: string, body: any, extraHeaders?: Record<string, string>): Promise<T>;
/**
 * Internal helper that performs a request to `${baseURL}${path}` with custom options,
 * injecting headers for apiKey or bearerToken if present.
 * Returns the parsed JSON as T, or throws an Error.
 */
export declare function requestWithOptions<T>(path: string, options: RequestInit): Promise<T>;
/**
 * Internal helper that performs a streaming request using the shared auth and proxy transport.
 * The response is expected to be `text/event-stream` with JSON payloads in `data:` frames.
 */
export declare function requestStream<T>(path: string, options?: {
    method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
    body?: any;
    headers?: Record<string, string>;
}): Promise<AsyncIterable<T>>;
/**
 * Internal helper that performs a DELETE request to `${baseURL}${path}`,
 * injecting headers for apiKey or bearerToken if present.
 * Returns the parsed JSON as T, or throws an Error.
 */
export declare function del<T>(path: string, extraHeaders?: Record<string, string>): Promise<T>;
/**
 * Returns the common headers used for API requests, including apiKey and bearerToken if set.
 */
export declare function getApiHeaders(): Record<string, string>;
/**
 * Sends a custom proxy message to the parent Smartlinks application when running in an iframe.
 * This function is used to communicate with the parent window when the SDK is embedded in an iframe
 * and proxyMode is enabled. It sends a message to the parent and waits for a response.
 * @param request - The request type string to identify the message type
 * @param params - The parameters object containing data to send to the parent
 * @returns The data from the proxy response
 */
export declare function sendCustomProxyMessage<T = any>(request: string, params: any): Promise<T>;
