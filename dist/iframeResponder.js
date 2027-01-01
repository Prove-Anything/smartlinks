// =============================================================================
// IframeResponder - Parent-side iframe communication handler
// =============================================================================
import * as cache from './cache.js';
import { collections } from './api/collection.js';
import { getBaseURL, hasAuthCredentials } from './http.js';
import { API_VERSION, API_VERSION_HEADER } from './apiVersion.js';
import { trackTranslation } from './translationActivity.js';
import { currentAppUrl } from './utils/appAddress.js';
import { postDataChanged } from './dataChanged.js';
/**
 * What an app in the frame may ask the visitor for (a camera to scan with, where they are). The browser gives these
 * to a frame from another address only when the page passes them on, and still asks the visitor itself.
 */
const FRAME_ALLOW = 'camera; microphone; geolocation; fullscreen; clipboard-read; clipboard-write; autoplay; encrypted-media; picture-in-picture; web-share; payment';
/**
 * Parent-side iframe responder for SmartLinks microapp embedding.
 *
 * Handles all bidirectional communication with embedded iframes:
 * - API proxy requests (with caching)
 * - Authentication state synchronization
 * - Deep linking / route changes
 * - Resize management
 * - Chunked file upload proxying
 *
 * @example
 * ```typescript
 * const responder = new IframeResponder({
 *   collectionId: 'my-collection',
 *   appId: 'warranty',
 *   onAuthLogin: async (token, user) => {
 *     smartlinks.setBearerToken(token);
 *   },
 * });
 *
 * const src = await responder.attach(iframeElement);
 * iframeElement.src = src;
 *
 * // Cleanup
 * responder.destroy();
 * ```
 */
export class IframeResponder {
    constructor(options) {
        this.iframe = null;
        /**
         * Timestamp of the last anonymous (`401`) `/account` result, so a burst of
         * "am I logged in?" checks on one page load doesn't re-hit the API 3–4 times.
         * Only used while `cache.user` is unset; cleared the moment a login lands.
         */
        this.lastAnonAccountAt = 0;
        this.uploads = new Map();
        this.activeStreams = new Map();
        this.isInitialLoad = true;
        /** The app follows `smartlinks:navigate` (it said so with `smartlinks:navigable`). */
        this.navigable = false;
        this.messageHandler = null;
        this.resizeHandler = null;
        this.appUrl = null;
        this.resolveReady = null;
        this.options = options;
        this.cache = options.cache || {};
        // Create ready promise
        this.ready = new Promise((resolve) => {
            this.resolveReady = resolve;
        });
        // Start resolving app URL
        this.resolveAppUrl()
            .then(() => {
            var _a;
            (_a = this.resolveReady) === null || _a === void 0 ? void 0 : _a.call(this);
        })
            .catch((err) => {
            var _a, _b, _c;
            console.error('[IframeResponder] App URL resolution failed:', err);
            (_b = (_a = this.options).onError) === null || _b === void 0 ? void 0 : _b.call(_a, err);
            // Still resolve to prevent hanging, but with null URL
            (_c = this.resolveReady) === null || _c === void 0 ? void 0 : _c.call(this);
        });
    }
    /**
     * Attach to an iframe element.
     * Returns the src URL to set on the iframe.
     */
    async attach(iframe) {
        var _a, _b;
        await this.ready;
        this.iframe = iframe;
        // Before the src is set, or it has no effect. A host that chose its own keeps it.
        if (!((_a = iframe.getAttribute) === null || _a === void 0 ? void 0 : _a.call(iframe, 'allow')))
            (_b = iframe.setAttribute) === null || _b === void 0 ? void 0 : _b.call(iframe, 'allow', FRAME_ALLOW);
        // Set up message listener
        this.messageHandler = this.handleMessage.bind(this);
        window.addEventListener('message', this.messageHandler);
        // autoHeight: sized to the app's content, so the iframe has nothing to scroll. Its own scrolling is
        // left on: an app on an older SDK may still under-report its height, and a scrollbar beats content
        // cut off.
        if (!this.options.autoHeight) {
            // Set up resize listener for viewport-based calculations (a full-screen host)
            this.resizeHandler = this.calculateViewportHeight.bind(this);
            window.addEventListener('resize', this.resizeHandler);
            window.addEventListener('orientationchange', this.resizeHandler);
        }
        const src = this.buildIframeSrc();
        return src;
    }
    /**
     * Ask the app to open one of its admin views (or a hash path) without reloading. Returns false when
     * the app hasn't said it follows navigate (an older build): reload the frame at the new path instead.
     * See docs/admin-views.md.
     */
    navigate(req) {
        var _a;
        const win = (_a = this.iframe) === null || _a === void 0 ? void 0 : _a.contentWindow;
        if (!this.navigable || !win)
            return false;
        try {
            win.postMessage(Object.assign({ type: 'smartlinks:navigate' }, req), '*');
            return true;
        }
        catch (_b) {
            return false;
        }
    }
    /**
     * Tell the app that records changed behind its back (an assistant's change applied, a save in another
     * app): its SDK forgets the reads it kept and its open screen reads again. Leave `changes` out when you
     * can't say what changed. See docs/data-changed.md.
     */
    dataChanged(message = {}) {
        var _a;
        postDataChanged((_a = this.iframe) === null || _a === void 0 ? void 0 : _a.contentWindow, message);
    }
    /** True once the app has said it follows `smartlinks:navigate`. */
    get isNavigable() {
        return this.navigable;
    }
    /**
     * Update cached data (e.g., after user logs in).
     */
    updateCache(data) {
        this.cache = Object.assign(Object.assign({}, this.cache), data);
    }
    /**
     * Cleanup - remove event listeners and clear state.
     */
    destroy() {
        if (this.messageHandler) {
            window.removeEventListener('message', this.messageHandler);
            this.messageHandler = null;
        }
        if (this.resizeHandler) {
            window.removeEventListener('resize', this.resizeHandler);
            window.removeEventListener('orientationchange', this.resizeHandler);
            this.resizeHandler = null;
        }
        this.uploads.clear();
        this.activeStreams.forEach(controller => controller.abort());
        this.activeStreams.clear();
        this.iframe = null;
    }
    // ===========================================================================
    // URL Resolution
    // ===========================================================================
    async resolveAppUrl() {
        var _a, _b;
        // Use explicit override if provided
        if (this.options.appUrl) {
            this.appUrl = currentAppUrl(this.options.appUrl);
            return;
        }
        // Check pre-populated cache
        const cachedApps = this.cache.apps;
        if (cachedApps) {
            const app = cachedApps.find(a => a.id === this.options.appId);
            if (app) {
                this.appUrl = this.getVersionUrl(app);
                return;
            }
        }
        // Fetch from API with caching
        try {
            const appsConfig = await cache.getOrFetch(`apps:${this.options.collectionId}`, () => collections.getAppsConfig(this.options.collectionId), { ttl: 5 * 60 * 1000, storage: 'session' });
            const apps = appsConfig.apps;
            const app = apps.find(a => a.id === this.options.appId);
            if (!app) {
                console.error('[IframeResponder] App not found:', this.options.appId, 'Available:', apps.map(a => a.id));
                throw new Error(`App "${this.options.appId}" not found in collection "${this.options.collectionId}"`);
            }
            this.appUrl = this.getVersionUrl(app);
        }
        catch (err) {
            console.error('[IframeResponder] resolveAppUrl error:', err);
            (_b = (_a = this.options).onError) === null || _b === void 0 ? void 0 : _b.call(_a, err);
            throw err;
        }
    }
    getVersionUrl(app) {
        // Use publicIframeUrl from AppConfig
        if (!app.publicIframeUrl) {
            throw new Error(`App "${app.id}" does not have a publicIframeUrl configured`);
        }
        return currentAppUrl(app.publicIframeUrl);
    }
    // ===========================================================================
    // URL Building
    // ===========================================================================
    buildIframeSrc() {
        var _a, _b, _c;
        if (!this.appUrl) {
            throw new Error('App URL not resolved');
        }
        const params = new URLSearchParams();
        // The page's own params first: the platform's context below always wins.
        for (const [key, value] of Object.entries((_a = this.options.params) !== null && _a !== void 0 ? _a : {})) {
            if (value != null && value !== '')
                params.set(key, String(value));
        }
        // Required context
        params.set('collectionId', this.options.collectionId);
        params.set('appId', this.options.appId);
        // Optional context
        if (this.options.productId)
            params.set('productId', this.options.productId);
        if (this.options.proofId)
            params.set('proofId', this.options.proofId);
        if (this.options.isAdmin)
            params.set('isAdmin', 'true');
        // Dark mode from collection
        const isDark = (_c = (_b = this.cache.collection) === null || _b === void 0 ? void 0 : _b.dark) !== null && _c !== void 0 ? _c : false;
        params.set('dark', isDark ? '1' : '0');
        // Parent URL for redirects
        try {
            params.set('parentUrl', window.location.href);
        }
        catch (_d) {
            // Ignore if can't access location
        }
        // Encode theme from collection
        if (this.cache.collection) {
            try {
                const themeData = {
                    p: this.cache.collection.primaryColor,
                    s: this.cache.collection.secondaryColor,
                    m: this.cache.collection.dark ? 'd' : 'l',
                };
                if (themeData.p || themeData.s) {
                    params.set('theme', btoa(JSON.stringify(themeData)));
                }
            }
            catch (_e) {
                // Ignore encoding errors
            }
        }
        // Build URL - respect the URL format from server (hash routing or not)
        let finalUrl = this.appUrl;
        // Check if this URL uses hash routing (has a # in it)
        const hasHash = finalUrl.includes('#');
        if (hasHash) {
            // Hash-routed app - build params into the hash portion
            const [baseWithHash, existingQuery = ''] = finalUrl.split('?');
            const existingParams = new URLSearchParams(existingQuery);
            params.forEach((value, key) => existingParams.set(key, value));
            // Add initialPath if provided
            if (this.options.initialPath) {
                const path = this.options.initialPath.startsWith('/') ? this.options.initialPath : '/' + this.options.initialPath;
                // Insert path before the ?
                const [beforeHash, afterHash] = baseWithHash.split('#');
                // App addresses end in "#/": join without doubling the slash ("#//my-bookings" matches no route).
                finalUrl = `${beforeHash}#${(afterHash || '').replace(/\/+$/, '')}${path}?${existingParams.toString()}`;
            }
            else {
                finalUrl = `${baseWithHash}?${existingParams.toString()}`;
            }
        }
        else {
            // Path-routed app - use URL API to add params normally
            const url = new URL(finalUrl);
            // Add initialPath if provided
            if (this.options.initialPath) {
                const path = this.options.initialPath.startsWith('/') ? this.options.initialPath : '/' + this.options.initialPath;
                url.pathname = url.pathname.replace(/\/$/, '') + path;
            }
            // Add query params
            params.forEach((value, key) => url.searchParams.set(key, value));
            finalUrl = url.toString();
        }
        return finalUrl;
    }
    // ===========================================================================
    // Viewport Resize Calculation
    // ===========================================================================
    /**
     * autoHeight: the iframe exactly as tall as the app's content. The height set on an element with
     * box-sizing: border-box (Tailwind's default) includes its border and padding, so those are added — a
     * 1px border otherwise left the page 2px short and the iframe showed a pointless scrollbar.
     */
    applyContentHeight(contentHeight) {
        var _a;
        const iframe = this.iframe;
        if (!iframe)
            return;
        const min = typeof this.options.autoHeight === 'object' ? (_a = this.options.autoHeight.minHeight) !== null && _a !== void 0 ? _a : 0 : 0;
        let extra = 0;
        try {
            const cs = window.getComputedStyle(iframe);
            if (cs.boxSizing === 'border-box') {
                extra = ['borderTopWidth', 'borderBottomWidth', 'paddingTop', 'paddingBottom']
                    .reduce((n, k) => n + (parseFloat(cs[k]) || 0), 0);
            }
        }
        catch (_b) {
            /* no computed style (not in a document): the content height as it is */
        }
        iframe.style.height = `${Math.ceil(Math.max(min, contentHeight + extra))}px`;
    }
    calculateViewportHeight() {
        var _a, _b;
        if (!this.iframe)
            return;
        const container = this.iframe.parentElement;
        if (!container)
            return;
        const rect = container.getBoundingClientRect();
        const viewportHeight = window.innerHeight;
        const calculatedHeight = Math.max(0, viewportHeight - rect.top);
        (_b = (_a = this.options).onResize) === null || _b === void 0 ? void 0 : _b.call(_a, calculatedHeight);
    }
    // ===========================================================================
    // Message Handling
    // ===========================================================================
    async handleMessage(event) {
        // Validate source is our iframe
        if (!this.iframe || event.source !== this.iframe.contentWindow) {
            return;
        }
        const data = event.data;
        if (!data || typeof data !== 'object') {
            return;
        }
        // Route changes (deep linking)
        if (data.type === 'smartlinks-route-change') {
            this.handleRouteChange(data);
            return;
        }
        // Standardized iframe messages
        if (data._smartlinksIframeMessage) {
            await this.handleStandardMessage(data, event);
            return;
        }
        // File upload proxy
        if (data._smartlinksProxyUpload) {
            await this.handleUpload(data, event);
            return;
        }
        // Stream proxy aborts
        if (data._smartlinksProxyStreamAbort) {
            this.handleProxyStreamAbort(data);
            return;
        }
        // Stream proxy requests
        if (data._smartlinksProxyStreamRequest) {
            await this.handleProxyStreamRequest(data, event);
            return;
        }
        // API proxy requests
        if (data._smartlinksProxyRequest || data._smartlinksCustomProxyRequest) {
            await this.handleProxyRequest(data, event);
            return;
        }
    }
    // ===========================================================================
    // Route Changes (Deep Linking)
    // ===========================================================================
    handleRouteChange(data) {
        var _a, _b;
        // Skip initial load to prevent duplicating path
        if (this.isInitialLoad) {
            this.isInitialLoad = false;
            return;
        }
        const { context = {}, state = {}, path = '' } = data;
        // Filter out known iframe params, keep only app-specific state
        const KNOWN_PARAMS = new Set([
            'collectionId', 'appId', 'productId', 'proofId',
            'isAdmin', 'dark', 'parentUrl', 'theme', 'lang',
        ]);
        const filteredState = {};
        Object.entries(context).forEach(([key, value]) => {
            if (value != null && !KNOWN_PARAMS.has(key)) {
                filteredState[key] = value;
            }
        });
        Object.entries(state).forEach(([key, value]) => {
            if (value != null && !KNOWN_PARAMS.has(key)) {
                filteredState[key] = value;
            }
        });
        (_b = (_a = this.options).onRouteChange) === null || _b === void 0 ? void 0 : _b.call(_a, path, filteredState);
    }
    // ===========================================================================
    // Standard Iframe Messages
    // ===========================================================================
    async handleStandardMessage(data, event) {
        var _a, _b, _c, _d, _e, _f, _g, _h, _j, _k, _l;
        switch (data.type) {
            case 'smartlinks:resize': {
                const contentHeight = (_a = data.payload) === null || _a === void 0 ? void 0 : _a.height;
                if (typeof contentHeight === 'number' && contentHeight > 0) {
                    if (this.options.autoHeight)
                        this.applyContentHeight(contentHeight);
                    (_c = (_b = this.options).onResize) === null || _c === void 0 ? void 0 : _c.call(_b, contentHeight);
                }
                break;
            }
            case 'smartlinks:redirect': {
                const url = (_d = data.payload) === null || _d === void 0 ? void 0 : _d.url;
                if (url && typeof url === 'string') {
                    window.location.href = url;
                }
                break;
            }
            case 'smartlinks:authkit:login': {
                const { token, user, accountData, messageId } = data.payload || {};
                if (!this.options.onAuthLogin) {
                    this.sendResponse(event, {
                        type: 'smartlinks:authkit:login-acknowledged',
                        messageId,
                        success: false,
                        error: 'No auth handler available',
                    });
                    break;
                }
                try {
                    // TODO: Validate token using SDK auth utilities when available
                    // await auth.verifyToken(token);
                    await this.options.onAuthLogin(token, user, accountData);
                    // Update cache with new user; drop any stale "anonymous" account marker
                    // so the next check reflects the fresh login immediately.
                    this.cache.user = user;
                    this.lastAnonAccountAt = 0;
                    this.sendResponse(event, {
                        type: 'smartlinks:authkit:login-acknowledged',
                        messageId,
                        success: true,
                    });
                }
                catch (err) {
                    this.sendResponse(event, {
                        type: 'smartlinks:authkit:login-acknowledged',
                        messageId,
                        success: false,
                        error: (err === null || err === void 0 ? void 0 : err.message) || 'Auth failed',
                    });
                    (_f = (_e = this.options).onError) === null || _f === void 0 ? void 0 : _f.call(_e, err);
                }
                break;
            }
            case 'smartlinks:authkit:logout': {
                if (this.options.onAuthLogout) {
                    await this.options.onAuthLogout();
                    this.cache.user = null;
                }
                break;
            }
            case 'smartlinks:authkit:redirect': {
                const url = (_g = data.payload) === null || _g === void 0 ? void 0 : _g.url;
                if (url && typeof url === 'string') {
                    window.location.href = url;
                }
                break;
            }
            case 'smartlinks:navigable': {
                this.navigable = true;
                const p = data.payload || {};
                (_j = (_h = this.options).onNavigable) === null || _j === void 0 ? void 0 : _j.call(_h, {
                    views: Array.isArray(p.views) ? p.views.filter((v) => typeof v === 'string') : [],
                    chrome: p.chrome === 'none' ? 'none' : 'full',
                });
                break;
            }
            case 'smartlinks:navigate-result': {
                const p = data.payload || {};
                (_l = (_k = this.options).onNavigateResult) === null || _l === void 0 ? void 0 : _l.call(_k, Object.assign({ ok: p.ok === true, view: typeof p.view === 'string' ? p.view : null, path: typeof p.path === 'string' ? p.path : null }, (typeof p.reason === 'string' ? { reason: p.reason } : {})));
                break;
            }
        }
    }
    // ===========================================================================
    // API Proxy
    // ===========================================================================
    async handleProxyRequest(data, event) {
        var _a, _b, _c;
        const response = {
            _smartlinksProxyResponse: true,
            id: data.id,
        };
        // Handle custom proxy requests (redirects, etc.)
        if ('_smartlinksCustomProxyRequest' in data && data._smartlinksCustomProxyRequest) {
            if (data.request === 'REDIRECT') {
                const url = (_a = data.params) === null || _a === void 0 ? void 0 : _a.url;
                if (url) {
                    window.location.href = url;
                }
                response.data = { success: true };
                this.sendResponse(event, response);
                return;
            }
        }
        const proxyData = data;
        try {
            const path = proxyData.path.startsWith('/') ? proxyData.path.slice(1) : proxyData.path;
            // Check for cached data matches on GET requests
            if (proxyData.method === 'GET') {
                const cachedResponse = this.getCachedResponse(path);
                if (cachedResponse !== null) {
                    response.data = cachedResponse;
                    this.sendResponse(event, response);
                    return;
                }
            }
            // "Am I logged in?" (GET /account) with no logged-in user cached. The positive
            // path above already served logged-in users (cache.user set).
            if (proxyData.method === 'GET' && path.includes('/account') && !this.cache.user) {
                const headers = (proxyData.headers || {});
                const notAuthenticated = () => {
                    var _a;
                    // As the server names it for the version the framed app asks for: an app on SDK 2 keeps its old code.
                    const version = (_a = Object.entries(headers).find(([k]) => k.toLowerCase() === API_VERSION_HEADER.toLowerCase())) === null || _a === void 0 ? void 0 : _a[1];
                    response.statusCode = 401;
                    response.error = 'Not authenticated';
                    response.errorBody = { account: null, errorCode: version && version >= API_VERSION ? 'NOT_SIGNED_IN' : 'NOT_AUTHENTICATED' };
                    this.sendResponse(event, response);
                };
                // Pre-emptive gate: will this request carry ANY credential the server could
                // validate? The portal authenticates by bearer token (not cookie), and the
                // proxy fetch forwards no cookie, so if neither the parent SDK nor the
                // forwarded headers carry a token, the call is provably pointless — answer
                // "not authenticated" locally, zero network calls.
                const hasHeaderAuth = Object.keys(headers).some((k) => k.toLowerCase() === 'authorization' && !!headers[k]);
                if (!hasAuthCredentials() && !hasHeaderAuth) {
                    notAuthenticated();
                    return;
                }
                // A credential IS present but no user is cached (e.g. an expired token):
                // the first check goes to the network, then its 401 is remembered briefly
                // so repeat checks in the same page load don't re-hit the API.
                const ANON_ACCOUNT_TTL_MS = 30000;
                if (this.lastAnonAccountAt && Date.now() - this.lastAnonAccountAt < ANON_ACCOUNT_TTL_MS) {
                    notAuthenticated();
                    return;
                }
            }
            // Forward to actual API using SDK's configured baseURL
            const baseUrl = getBaseURL();
            if (!baseUrl) {
                throw new Error('SDK not initialized - call initializeApi() first');
            }
            const fullUrl = `${baseUrl}/${path}`;
            const fetchOptions = {
                method: proxyData.method,
                headers: proxyData.headers,
            };
            if (proxyData.body && proxyData.method !== 'GET') {
                fetchOptions.body = JSON.stringify(proxyData.body);
                fetchOptions.headers = Object.assign(Object.assign({}, fetchOptions.headers), { 'Content-Type': 'application/json' });
            }
            // An app's content translation: let the host show "translating this page" while it runs.
            const settleTranslation = translationLookupTarget(proxyData.method, path, proxyData.body);
            let fetchResponse;
            let responseData;
            try {
                fetchResponse = await fetch(fullUrl, fetchOptions);
                responseData = await fetchResponse.json().catch(() => null);
            }
            finally {
                settleTranslation === null || settleTranslation === void 0 ? void 0 : settleTranslation();
            }
            if (!fetchResponse.ok) {
                response.error = (responseData === null || responseData === void 0 ? void 0 : responseData.message) || (responseData === null || responseData === void 0 ? void 0 : responseData.errorText) || `Request failed with status ${fetchResponse.status}`;
                response.statusCode = fetchResponse.status;
                response.errorBody = responseData;
                // Remember an anonymous /account result so repeat checks skip the network.
                if (fetchResponse.status === 401 && path.includes('/account') && !this.cache.user) {
                    this.lastAnonAccountAt = Date.now();
                }
            }
            else {
                response.data = responseData;
            }
        }
        catch (err) {
            console.error('[IframeResponder] Proxy request error:', err);
            response.error = (err === null || err === void 0 ? void 0 : err.message) || 'Unknown error';
            (_c = (_b = this.options).onError) === null || _c === void 0 ? void 0 : _c.call(_b, err);
        }
        this.sendResponse(event, response);
    }
    handleProxyStreamAbort(data) {
        const controller = this.activeStreams.get(data.id);
        if (!controller) {
            return;
        }
        controller.abort();
        this.activeStreams.delete(data.id);
    }
    async handleProxyStreamRequest(data, event) {
        var _a, _b, _c;
        const controller = new AbortController();
        this.activeStreams.set(data.id, controller);
        try {
            const path = data.path.startsWith('/') ? data.path.slice(1) : data.path;
            const baseUrl = getBaseURL();
            if (!baseUrl) {
                throw new Error('SDK not initialized - call initializeApi() first');
            }
            const fetchOptions = {
                method: data.method,
                headers: data.headers,
                signal: controller.signal,
            };
            if (data.body && data.method !== 'GET') {
                fetchOptions.body = JSON.stringify(data.body);
                fetchOptions.headers = Object.assign(Object.assign({}, fetchOptions.headers), { 'Content-Type': 'application/json' });
            }
            const response = await fetch(`${baseUrl}/${path}`, fetchOptions);
            if (!response.ok) {
                let responseBody = null;
                try {
                    responseBody = await response.json();
                }
                catch (_d) {
                    responseBody = null;
                }
                const message = (responseBody === null || responseBody === void 0 ? void 0 : responseBody.message) || ((_a = responseBody === null || responseBody === void 0 ? void 0 : responseBody.error) === null || _a === void 0 ? void 0 : _a.message) || `Request failed with status ${response.status}`;
                this.sendResponse(event, {
                    _smartlinksProxyStream: true,
                    id: data.id,
                    phase: 'error',
                    status: response.status,
                    error: message,
                });
                return;
            }
            if (!response.body) {
                throw new Error('Streaming response body is unavailable in this environment');
            }
            this.sendResponse(event, {
                _smartlinksProxyStream: true,
                id: data.id,
                phase: 'open',
            });
            await this.forwardProxyStream(data.id, response.body, event);
            this.sendResponse(event, {
                _smartlinksProxyStream: true,
                id: data.id,
                phase: 'end',
            });
        }
        catch (err) {
            if ((err === null || err === void 0 ? void 0 : err.name) === 'AbortError') {
                return;
            }
            console.error('[IframeResponder] Proxy stream error:', err);
            this.sendResponse(event, {
                _smartlinksProxyStream: true,
                id: data.id,
                phase: 'error',
                error: (err === null || err === void 0 ? void 0 : err.message) || 'Unknown streaming error',
            });
            (_c = (_b = this.options).onError) === null || _c === void 0 ? void 0 : _c.call(_b, err);
        }
        finally {
            this.activeStreams.delete(data.id);
        }
    }
    async forwardProxyStream(id, stream, event) {
        const reader = stream.getReader();
        const decoder = new TextDecoder();
        let buffer = '';
        let dataLines = [];
        while (true) {
            const { done, value } = await reader.read();
            if (done) {
                break;
            }
            buffer += decoder.decode(value, { stream: true });
            const lines = buffer.split(/\r?\n/);
            buffer = lines.pop() || '';
            for (const rawLine of lines) {
                const line = rawLine.trimEnd();
                if (!line) {
                    if (!dataLines.length) {
                        continue;
                    }
                    const payload = dataLines.join('\n');
                    dataLines = [];
                    if (payload === '[DONE]') {
                        return;
                    }
                    try {
                        const parsed = JSON.parse(payload);
                        this.sendResponse(event, {
                            _smartlinksProxyStream: true,
                            id,
                            phase: 'event',
                            data: parsed,
                        });
                    }
                    catch (_a) {
                        // Ignore malformed event chunks
                    }
                    continue;
                }
                if (line.startsWith('data:')) {
                    dataLines.push(line.slice(5).trimStart());
                }
            }
        }
        if (dataLines.length) {
            const payload = dataLines.join('\n');
            if (payload !== '[DONE]') {
                try {
                    const parsed = JSON.parse(payload);
                    this.sendResponse(event, {
                        _smartlinksProxyStream: true,
                        id,
                        phase: 'event',
                        data: parsed,
                    });
                }
                catch (_b) {
                    // Ignore malformed trailing event chunk
                }
            }
        }
    }
    getCachedResponse(path) {
        // App data endpoints should NOT be cached - they need fresh data from API
        // These are the new separated app config endpoints
        if (path.includes('/app/') && (path.includes('/data') || path.match(/\/app\/[^/]+$/))) {
            return null;
        }
        // Collection request - ONLY match direct collection endpoint, not app config endpoints
        if (this.cache.collection) {
            const collectionMatch = path.match(/^public\/collection\/([^/]+)$/);
            if (collectionMatch && collectionMatch[1] === this.options.collectionId) {
                return JSON.parse(JSON.stringify(this.cache.collection));
            }
        }
        // Product request - ONLY match direct product endpoint, not app config endpoints
        if (this.cache.product && this.options.productId) {
            const productMatch = path.match(/^public\/collection\/[^/]+\/products?\/([^/]+)$/);
            if (productMatch && productMatch[1] === this.options.productId) {
                return JSON.parse(JSON.stringify(this.cache.product));
            }
        }
        // Proof request
        if (this.cache.proof && this.options.proofId) {
            const proofMatch = path.match(/^public\/proof\/([^/]+)$/);
            if (proofMatch && proofMatch[1] === this.options.proofId) {
                return JSON.parse(JSON.stringify(this.cache.proof));
            }
        }
        // Account request
        if (path.includes('/account') && this.cache.user) {
            return JSON.parse(JSON.stringify(Object.assign(Object.assign({}, this.cache.user.accountData), { uid: this.cache.user.uid, email: this.cache.user.email, displayName: this.cache.user.displayName })));
        }
        return null;
    }
    // ===========================================================================
    // Chunked File Uploads
    // ===========================================================================
    async handleUpload(data, event) {
        var _a, _b;
        switch (data.phase) {
            case 'start': {
                const startData = data;
                this.uploads.set(startData.id, {
                    chunks: [],
                    fields: startData.fields,
                    fileInfo: startData.fileInfo,
                    path: startData.path,
                });
                break;
            }
            case 'chunk': {
                const chunkData = data;
                const upload = this.uploads.get(chunkData.id);
                if (upload) {
                    const uint8Array = new Uint8Array(chunkData.chunk);
                    upload.chunks.push(uint8Array);
                    this.sendResponse(event, {
                        _smartlinksProxyUpload: true,
                        phase: 'ack',
                        id: chunkData.id,
                        seq: chunkData.seq,
                    });
                }
                break;
            }
            case 'end': {
                const endData = data;
                const upload = this.uploads.get(endData.id);
                if (!upload)
                    break;
                try {
                    const blobParts = upload.chunks.map(chunk => chunk.buffer.slice(0));
                    const blob = new Blob(blobParts, {
                        type: upload.fileInfo.type || 'application/octet-stream'
                    });
                    const formData = new FormData();
                    upload.fields.forEach(([key, value]) => formData.append(key, value));
                    formData.append(upload.fileInfo.key || 'file', blob, upload.fileInfo.name || 'upload.bin');
                    const path = upload.path.startsWith('/') ? upload.path.slice(1) : upload.path;
                    const baseUrl = getBaseURL();
                    if (!baseUrl) {
                        throw new Error('SDK not initialized - call initializeApi() first');
                    }
                    const response = await fetch(`${baseUrl}/${path}`, {
                        method: 'POST',
                        body: formData,
                    });
                    if (!response.ok) {
                        throw new Error(`Upload failed: ${response.status}`);
                    }
                    const result = await response.json();
                    this.sendResponse(event, {
                        _smartlinksProxyUpload: true,
                        phase: 'done',
                        id: endData.id,
                        ok: true,
                        data: result,
                    });
                }
                catch (err) {
                    this.sendResponse(event, {
                        _smartlinksProxyUpload: true,
                        phase: 'done',
                        id: endData.id,
                        ok: false,
                        error: (err === null || err === void 0 ? void 0 : err.message) || 'Upload failed',
                    });
                    (_b = (_a = this.options).onError) === null || _b === void 0 ? void 0 : _b.call(_a, err);
                }
                this.uploads.delete(endData.id);
                break;
            }
        }
    }
    // ===========================================================================
    // Utilities
    // ===========================================================================
    sendResponse(event, message) {
        if (event.source && 'postMessage' in event.source) {
            event.source.postMessage(message, event.origin);
        }
    }
}
// =============================================================================
// Helper Functions
// =============================================================================
/**
 * Determine admin status from collection/proof roles.
 */
export function isAdminFromRoles(user, collection, proof) {
    var _a, _b;
    if (!(user === null || user === void 0 ? void 0 : user.uid))
        return false;
    return !!(((_a = collection === null || collection === void 0 ? void 0 : collection.roles) === null || _a === void 0 ? void 0 : _a[user.uid]) || ((_b = proof === null || proof === void 0 ? void 0 : proof.roles) === null || _b === void 0 ? void 0 : _b[user.uid]));
}
/**
 * Build iframe src URL with all context params.
 * Standalone helper for cases where you don't need the full IframeResponder.
 */
export function buildIframeSrc(options) {
    var _a, _b, _c;
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries((_a = options.params) !== null && _a !== void 0 ? _a : {})) {
        if (value != null && value !== '')
            params.set(key, String(value));
    }
    params.set('collectionId', options.collectionId);
    params.set('appId', options.appId);
    if (options.productId)
        params.set('productId', options.productId);
    if (options.proofId)
        params.set('proofId', options.proofId);
    if (options.isAdmin)
        params.set('isAdmin', 'true');
    params.set('dark', options.dark ? '1' : '0');
    if (((_b = options.theme) === null || _b === void 0 ? void 0 : _b.primary) || ((_c = options.theme) === null || _c === void 0 ? void 0 : _c.secondary)) {
        const themeData = { p: options.theme.primary, s: options.theme.secondary };
        params.set('theme', btoa(JSON.stringify(themeData)));
    }
    try {
        params.set('parentUrl', window.location.href);
    }
    catch (_d) {
        // Ignore
    }
    let base = options.appUrl.replace(/#\/?$/, '').replace(/\/$/, '');
    let path = options.initialPath || '';
    if (path && !path.startsWith('/'))
        path = '/' + path;
    return `${base}/#${path}?${params.toString()}`.replace('/#/?', '/#?').replace('/#/', '/#/');
}
/** A proxied translations lookup that may create translations: start counting it (translationActivity.ts). */
function translationLookupTarget(method, path, body) {
    if (String(method).toUpperCase() !== 'POST' || !/\/translations\/lookup(\?|$)/.test(path))
        return null;
    if (!body || typeof body !== 'object' || typeof body.targetLanguage !== 'string')
        return null;
    if (body.mode === 'cache-only')
        return null;
    const source = typeof body.sourceLanguage === 'string' ? body.sourceLanguage : 'en';
    if (source.trim().toLowerCase() === body.targetLanguage.trim().toLowerCase())
        return null;
    const texts = Array.isArray(body.texts) ? body.texts.length : typeof body.text === 'string' ? 1 : 0;
    return trackTranslation(body.targetLanguage, texts);
}
