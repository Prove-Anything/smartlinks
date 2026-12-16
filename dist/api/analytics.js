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
import { checkArgs } from "../args.js";
import { post, getBaseURL, getApiHeaders } from "../http.js";
const analyticsBrowserState = {
    config: {
        sessionStorageKey: 'smartlinks.analytics.sessionId',
        visitorStorage: 'local',
        visitorStorageKey: 'smartlinks.analytics.visitorId',
        autoCaptureCampaignParams: true,
    },
};
const defaultCampaignParamMap = {
    utmSource: ['utm_source', 'utmSource'],
    utmMedium: ['utm_medium', 'utmMedium'],
    utmCampaign: ['utm_campaign', 'utmCampaign'],
    utmContent: ['utm_content', 'utmContent'],
    utmTerm: ['utm_term', 'utmTerm'],
    entryType: ['entryType', 'entry'],
    group: 'group',
    tag: 'tag',
    campaign: 'campaign',
    placement: 'placement',
    linkGroup: ['linkGroup', 'link_group'],
    linkPlacement: ['linkPlacement', 'link_placement'],
    linkPosition: ['linkPosition', 'link_position'],
    linkTitle: ['linkTitle', 'link_title'],
    destinationDomain: ['destinationDomain', 'destination_domain'],
    pagePath: ['pagePath', 'page_path'],
    pageId: 'pageId',
    qrCodeId: 'qrCodeId',
    scanMethod: ['scanMethod', 'scan_method'],
};
const promotedAnalyticsKeys = new Set([
    'visitorId',
    'referrerHost',
    'pageId',
    'entryType',
    'scanMethod',
]);
function createSessionId() {
    return Date.now() * 1000 + Math.floor(Math.random() * 1000);
}
function createVisitorId() {
    return `visitor_${Date.now()}_${Math.floor(Math.random() * 1000000)}`;
}
function getStorage(mode) {
    try {
        if (mode === 'local' && typeof localStorage !== 'undefined')
            return localStorage;
        if (mode === 'session' && typeof sessionStorage !== 'undefined')
            return sessionStorage;
    }
    catch (_a) {
    }
    return undefined;
}
function parseStoredSessionId(value) {
    if (/^\d+$/.test(value)) {
        const parsed = Number(value);
        if (Number.isSafeInteger(parsed))
            return parsed;
    }
    return undefined;
}
function assertValidSessionId(sessionId) {
    if (sessionId === undefined || sessionId === null)
        return undefined;
    if (typeof sessionId !== 'number' || !Number.isSafeInteger(sessionId)) {
        throw new Error('analytics sessionId must be a safe integer number.');
    }
    return sessionId;
}
function prunePromotedMetadataKeys(metadata) {
    if (!metadata)
        return undefined;
    const entries = Object.entries(metadata).filter(([key]) => !promotedAnalyticsKeys.has(key));
    if (entries.length === 0)
        return undefined;
    return Object.fromEntries(entries);
}
function normalizeAnalyticsEvent(event) {
    return Object.assign(Object.assign({}, event), { sessionId: assertValidSessionId(event.sessionId), metadata: prunePromotedMetadataKeys(event.metadata) });
}
function getOrCreateSessionId() {
    var _a, _b, _c, _d;
    if (analyticsBrowserState.sessionId)
        return analyticsBrowserState.sessionId;
    const key = (_a = analyticsBrowserState.config.sessionStorageKey) !== null && _a !== void 0 ? _a : 'smartlinks.analytics.sessionId';
    const storage = getStorage('session');
    const existing = key ? storage === null || storage === void 0 ? void 0 : storage.getItem(key) : undefined;
    if (existing) {
        const parsed = parseStoredSessionId(existing);
        if (parsed !== undefined) {
            analyticsBrowserState.sessionId = parsed;
            return parsed;
        }
    }
    const generated = assertValidSessionId((_d = (_c = (_b = analyticsBrowserState.config).sessionIdFactory) === null || _c === void 0 ? void 0 : _c.call(_b)) !== null && _d !== void 0 ? _d : createSessionId());
    analyticsBrowserState.sessionId = generated;
    if (key) {
        try {
            storage === null || storage === void 0 ? void 0 : storage.setItem(key, String(generated));
        }
        catch (_e) {
        }
    }
    return generated;
}
function getOrCreateVisitorId() {
    var _a, _b, _c, _d, _e;
    if (analyticsBrowserState.config.visitorStorage === false)
        return undefined;
    if (analyticsBrowserState.visitorId)
        return analyticsBrowserState.visitorId;
    const storageMode = (_a = analyticsBrowserState.config.visitorStorage) !== null && _a !== void 0 ? _a : 'local';
    const key = (_b = analyticsBrowserState.config.visitorStorageKey) !== null && _b !== void 0 ? _b : 'smartlinks.analytics.visitorId';
    const storage = getStorage(storageMode);
    const existing = key ? storage === null || storage === void 0 ? void 0 : storage.getItem(key) : undefined;
    if (existing) {
        analyticsBrowserState.visitorId = existing;
        return existing;
    }
    const generated = (_e = (_d = (_c = analyticsBrowserState.config).visitorIdFactory) === null || _d === void 0 ? void 0 : _d.call(_c)) !== null && _e !== void 0 ? _e : createVisitorId();
    analyticsBrowserState.visitorId = generated;
    if (key) {
        try {
            storage === null || storage === void 0 ? void 0 : storage.setItem(key, generated);
        }
        catch (_f) {
        }
    }
    return generated;
}
function persistVisitorId(visitorId, options = {}) {
    var _a, _b, _c, _d;
    analyticsBrowserState.visitorId = visitorId;
    const storageMode = (_b = (_a = options.storage) !== null && _a !== void 0 ? _a : analyticsBrowserState.config.visitorStorage) !== null && _b !== void 0 ? _b : 'local';
    const storageKey = (_d = (_c = options.storageKey) !== null && _c !== void 0 ? _c : analyticsBrowserState.config.visitorStorageKey) !== null && _d !== void 0 ? _d : 'smartlinks.analytics.visitorId';
    const shouldPersist = options.persist !== false && storageMode !== false;
    const storage = shouldPersist ? getStorage(storageMode) : undefined;
    if (!storageKey || !storage)
        return visitorId;
    try {
        if (visitorId) {
            storage.setItem(storageKey, visitorId);
        }
        else {
            storage.removeItem(storageKey);
        }
    }
    catch (_e) {
    }
    return visitorId;
}
function detectDeviceType() {
    var _a;
    if (typeof navigator === 'undefined' || typeof screen === 'undefined')
        return 'unknown';
    const ua = (_a = navigator.userAgent) !== null && _a !== void 0 ? _a : '';
    if (/Mobi|Android/i.test(ua)) {
        if (Math.min(screen.width, screen.height) >= 768)
            return 'tablet';
        return 'mobile';
    }
    if (/iPad|Tablet/i.test(ua))
        return 'tablet';
    return 'desktop';
}
function getCurrentPath() {
    if (typeof window === 'undefined')
        return undefined;
    return `${window.location.pathname}${window.location.search}`;
}
function getCurrentReferrerFields() {
    if (typeof document === 'undefined' || !document.referrer)
        return {};
    try {
        const referrerUrl = new URL(document.referrer);
        return {
            referrer: document.referrer,
            referrerHost: referrerUrl.hostname,
        };
    }
    catch (_a) {
        return {
            referrer: document.referrer,
        };
    }
}
function getCampaignFields(search) {
    var _a;
    const query = search !== null && search !== void 0 ? search : (typeof window !== 'undefined' ? window.location.search : '');
    if (!query)
        return {};
    const params = new URLSearchParams(query);
    const fields = {};
    const paramMap = Object.assign(Object.assign({}, defaultCampaignParamMap), ((_a = analyticsBrowserState.config.campaignParamMap) !== null && _a !== void 0 ? _a : {}));
    for (const [field, aliases] of Object.entries(paramMap)) {
        const names = Array.isArray(aliases) ? aliases : [aliases];
        for (const name of names) {
            const value = params.get(name);
            if (value) {
                ;
                fields[field] = value;
                break;
            }
        }
    }
    return fields;
}
function getDestinationDomain(href) {
    if (!href)
        return undefined;
    try {
        const base = typeof window !== 'undefined' ? window.location.href : undefined;
        return new URL(href, base).hostname;
    }
    catch (_a) {
        return undefined;
    }
}
function getResolvedLocation() {
    var _a, _b, _c;
    if (analyticsBrowserState.location !== undefined)
        return (_a = analyticsBrowserState.location) !== null && _a !== void 0 ? _a : undefined;
    const configured = (_c = (_b = analyticsBrowserState.config).getLocation) === null || _c === void 0 ? void 0 : _c.call(_b);
    if (configured !== undefined)
        return configured !== null && configured !== void 0 ? configured : undefined;
    return undefined;
}
function mergeCollectionEventDefaults(event) {
    var _a, _b, _c, _d, _e, _f, _g, _h, _j, _k, _l, _m, _o, _p, _q;
    const configuredDefaults = (_a = analyticsBrowserState.config.defaultCollectionEvent) !== null && _a !== void 0 ? _a : {};
    const dynamicDefaults = (_d = (_c = (_b = analyticsBrowserState.config).getCollectionDefaults) === null || _c === void 0 ? void 0 : _c.call(_b)) !== null && _d !== void 0 ? _d : {};
    const campaignFields = analyticsBrowserState.config.autoCaptureCampaignParams === false ? {} : getCampaignFields();
    const path = (_e = event.path) !== null && _e !== void 0 ? _e : getCurrentPath();
    const visitorId = (_f = event.visitorId) !== null && _f !== void 0 ? _f : getOrCreateVisitorId();
    const href = (_h = (_g = event.href) !== null && _g !== void 0 ? _g : dynamicDefaults.href) !== null && _h !== void 0 ? _h : configuredDefaults.href;
    return Object.assign(Object.assign(Object.assign(Object.assign(Object.assign(Object.assign(Object.assign({}, configuredDefaults), dynamicDefaults), campaignFields), getCurrentReferrerFields()), { visitorId, sessionId: assertValidSessionId((_j = event.sessionId) !== null && _j !== void 0 ? _j : getOrCreateSessionId()), deviceType: detectDeviceType(), path, pagePath: (_l = (_k = event.pagePath) !== null && _k !== void 0 ? _k : campaignFields.pagePath) !== null && _l !== void 0 ? _l : path, destinationDomain: (_m = event.destinationDomain) !== null && _m !== void 0 ? _m : getDestinationDomain(href), location: getResolvedLocation(), eventType: 'page_view' }), event), { metadata: prunePromotedMetadataKeys(Object.assign(Object.assign(Object.assign({}, ((_o = configuredDefaults.metadata) !== null && _o !== void 0 ? _o : {})), ((_p = dynamicDefaults.metadata) !== null && _p !== void 0 ? _p : {})), ((_q = event.metadata) !== null && _q !== void 0 ? _q : {}))) });
}
function mergeTagEventDefaults(event) {
    var _a, _b, _c, _d, _e, _f, _g, _h, _j;
    const configuredDefaults = (_a = analyticsBrowserState.config.defaultTagEvent) !== null && _a !== void 0 ? _a : {};
    const dynamicDefaults = (_d = (_c = (_b = analyticsBrowserState.config).getTagDefaults) === null || _c === void 0 ? void 0 : _c.call(_b)) !== null && _d !== void 0 ? _d : {};
    const visitorId = (_e = event.visitorId) !== null && _e !== void 0 ? _e : getOrCreateVisitorId();
    return Object.assign(Object.assign(Object.assign(Object.assign(Object.assign({}, configuredDefaults), dynamicDefaults), { visitorId, sessionId: assertValidSessionId((_f = event.sessionId) !== null && _f !== void 0 ? _f : getOrCreateSessionId()), deviceType: detectDeviceType(), location: getResolvedLocation(), eventType: 'scan_tag' }), event), { metadata: prunePromotedMetadataKeys(Object.assign(Object.assign(Object.assign({}, ((_g = configuredDefaults.metadata) !== null && _g !== void 0 ? _g : {})), ((_h = dynamicDefaults.metadata) !== null && _h !== void 0 ? _h : {})), ((_j = event.metadata) !== null && _j !== void 0 ? _j : {}))) });
}
function isExternalHref(href) {
    if (typeof window === 'undefined')
        return undefined;
    try {
        const url = new URL(href, window.location.href);
        return url.hostname !== window.location.hostname;
    }
    catch (_a) {
        return undefined;
    }
}
function queueAnalytics(path, body, options) {
    const baseURL = getBaseURL();
    if (!baseURL) {
        throw new Error('HTTP client is not initialized. Call initializeApi(...) first.');
    }
    const url = `${baseURL}${path}`;
    const payload = JSON.stringify(body);
    const headers = getApiHeaders();
    const preferBeacon = (options === null || options === void 0 ? void 0 : options.preferBeacon) !== false;
    if (typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function' && preferBeacon) {
        try {
            const blob = new Blob([payload], { type: 'text/plain;charset=UTF-8' });
            const queued = navigator.sendBeacon(url, blob);
            if (queued)
                return { queued: true, transport: 'beacon' };
        }
        catch (_a) {
        }
    }
    if (typeof fetch === 'function') {
        void fetch(url, {
            method: 'POST',
            mode: 'cors',
            keepalive: true,
            headers: {
                'Content-Type': 'text/plain;charset=UTF-8',
            },
            body: payload,
        }).catch(() => { });
        return { queued: true, transport: 'fetch' };
    }
    return { queued: false, transport: 'unavailable' };
}
export var analytics;
(function (analytics) {
    let collection;
    (function (collection) {
        /**
         * Fire-and-forget collection analytics event.
         * Uses `navigator.sendBeacon()` when available, falling back to `fetch(..., { keepalive: true })`.
         */
        function track(event) {
            checkArgs("analytics.collection.track({ collectionId, eventType, …, preferBeacon? })", arguments, false);
            const { preferBeacon } = event, sent = __rest(event, ["preferBeacon"]);
            return queueAnalytics('/public/analytics/collection', normalizeAnalyticsEvent(sent), { preferBeacon });
        }
        collection.track = track;
    })(collection = analytics.collection || (analytics.collection = {}));
    let tag;
    (function (tag) {
        /**
         * Fire-and-forget tag analytics event.
         * Uses `navigator.sendBeacon()` when available, falling back to `fetch(..., { keepalive: true })`.
         */
        function track(event) {
            checkArgs("analytics.tag.track({ collectionId, eventType, …, preferBeacon? })", arguments, false);
            const { preferBeacon } = event, sent = __rest(event, ["preferBeacon"]);
            return queueAnalytics('/public/analytics/tag', normalizeAnalyticsEvent(sent), { preferBeacon });
        }
        tag.track = track;
    })(tag = analytics.tag || (analytics.tag = {}));
    let browser;
    (function (browser) {
        function configure(config) {
            const { visitorId } = config, nextConfig = __rest(config, ["visitorId"]);
            analyticsBrowserState.config = Object.assign(Object.assign({}, analyticsBrowserState.config), nextConfig);
            if (visitorId) {
                setVisitorId(visitorId);
            }
        }
        browser.configure = configure;
        function getSessionId() {
            return getOrCreateSessionId();
        }
        browser.getSessionId = getSessionId;
        function getVisitorId() {
            return getOrCreateVisitorId();
        }
        browser.getVisitorId = getVisitorId;
        function setVisitorId(visitorId, options) {
            var _a;
            return (_a = persistVisitorId(visitorId, options)) !== null && _a !== void 0 ? _a : visitorId;
        }
        browser.setVisitorId = setVisitorId;
        function clearVisitorId(options) {
            persistVisitorId(undefined, Object.assign(Object.assign({}, options), { persist: true }));
        }
        browser.clearVisitorId = clearVisitorId;
        function captureCampaignParams(search) {
            return getCampaignFields(search);
        }
        browser.captureCampaignParams = captureCampaignParams;
        function setLocation(location) {
            analyticsBrowserState.location = location;
        }
        browser.setLocation = setLocation;
        function clearLocation() {
            analyticsBrowserState.location = null;
        }
        browser.clearLocation = clearLocation;
        function getLocation() {
            return getResolvedLocation();
        }
        browser.getLocation = getLocation;
        function detectDevice() {
            return detectDeviceType();
        }
        browser.detectDevice = detectDevice;
        async function captureLocation(options = {}) {
            if (typeof navigator === 'undefined' || !navigator.geolocation)
                return null;
            const location = await new Promise((resolve) => {
                navigator.geolocation.getCurrentPosition(({ coords }) => {
                    const nextLocation = {};
                    if (options.includeCoordinates !== false) {
                        nextLocation.latitude = coords.latitude;
                        nextLocation.longitude = coords.longitude;
                    }
                    if (options.includeAccuracyArea) {
                        nextLocation.area = coords.accuracy;
                    }
                    resolve(nextLocation);
                }, () => resolve(null), options);
            });
            analyticsBrowserState.location = location;
            return location;
        }
        browser.captureLocation = captureLocation;
        function trackCollection(event) {
            checkArgs("analytics.browser.trackCollection({ eventType, …, preferBeacon? })", arguments, false);
            const { preferBeacon } = event, rest = __rest(event, ["preferBeacon"]);
            return collection.track(Object.assign(Object.assign({}, mergeCollectionEventDefaults(rest)), { preferBeacon }));
        }
        browser.trackCollection = trackCollection;
        function trackTag(event) {
            checkArgs("analytics.browser.trackTag({ eventType, …, preferBeacon? })", arguments, false);
            const { preferBeacon } = event, rest = __rest(event, ["preferBeacon"]);
            return tag.track(Object.assign(Object.assign({}, mergeTagEventDefaults(rest)), { preferBeacon }));
        }
        browser.trackTag = trackTag;
        function trackPageView(event) {
            checkArgs("analytics.browser.trackPageView({ …, preferBeacon? })", arguments, false);
            return trackCollection(Object.assign({ eventType: 'page_view' }, event));
        }
        browser.trackPageView = trackPageView;
        function trackLinkClick(event) {
            var _a, _b, _c, _d;
            checkArgs("analytics.browser.trackLinkClick({ href, …, preferBeacon? })", arguments, false);
            return trackCollection(Object.assign({ eventType: 'click_link', path: (_a = event.path) !== null && _a !== void 0 ? _a : getCurrentPath(), pagePath: (_c = (_b = event.pagePath) !== null && _b !== void 0 ? _b : event.path) !== null && _c !== void 0 ? _c : getCurrentPath(), isExternal: (_d = event.isExternal) !== null && _d !== void 0 ? _d : isExternalHref(event.href) }, event));
        }
        browser.trackLinkClick = trackLinkClick;
        function trackTagScan(event) {
            checkArgs("analytics.browser.trackTagScan({ …, preferBeacon? })", arguments, false);
            return trackTag(Object.assign({ eventType: 'scan_tag' }, event));
        }
        browser.trackTagScan = trackTagScan;
        function bindPageViews(binding = {}) {
            if (typeof window === 'undefined' || typeof history === 'undefined')
                return () => { };
            const trackOptions = binding.trackOptions;
            const includeHashChanges = binding.includeHashChanges === true;
            let lastPath;
            const track = () => {
                var _a, _b;
                const path = getCurrentPath();
                if (!path || path === lastPath)
                    return;
                const extraEvent = (_a = binding.getEvent) === null || _a === void 0 ? void 0 : _a.call(binding, path);
                if (extraEvent === null)
                    return;
                lastPath = path;
                trackPageView(Object.assign(Object.assign(Object.assign({ path, pagePath: path }, ((_b = binding.event) !== null && _b !== void 0 ? _b : {})), (extraEvent !== null && extraEvent !== void 0 ? extraEvent : {})), (trackOptions !== null && trackOptions !== void 0 ? trackOptions : {})));
            };
            const originalPushState = history.pushState;
            const originalReplaceState = history.replaceState;
            history.pushState = function (...args) {
                originalPushState.apply(history, args);
                track();
            };
            history.replaceState = function (...args) {
                originalReplaceState.apply(history, args);
                track();
            };
            window.addEventListener('popstate', track);
            if (includeHashChanges) {
                window.addEventListener('hashchange', track);
            }
            if (binding.trackInitialPageView !== false) {
                track();
            }
            else {
                lastPath = getCurrentPath();
            }
            return () => {
                history.pushState = originalPushState;
                history.replaceState = originalReplaceState;
                window.removeEventListener('popstate', track);
                if (includeHashChanges) {
                    window.removeEventListener('hashchange', track);
                }
            };
        }
        browser.bindPageViews = bindPageViews;
        function bindLinkTracking(binding = {}) {
            var _a, _b;
            if (typeof document === 'undefined')
                return () => { };
            const root = (_a = binding.root) !== null && _a !== void 0 ? _a : document;
            const selector = (_b = binding.selector) !== null && _b !== void 0 ? _b : 'a[href]';
            const handler = (event) => {
                var _a, _b, _c, _d, _e, _f, _g, _h;
                const mouseEvent = event;
                const target = mouseEvent.target;
                const anchor = (_a = target === null || target === void 0 ? void 0 : target.closest) === null || _a === void 0 ? void 0 : _a.call(target, selector);
                if (!(anchor === null || anchor === void 0 ? void 0 : anchor.href))
                    return;
                const customEvent = (_b = binding.getEvent) === null || _b === void 0 ? void 0 : _b.call(binding, anchor, mouseEvent);
                if (customEvent === null)
                    return;
                const external = isExternalHref(anchor.href);
                if (binding.trackInternal === false && external === false)
                    return;
                trackLinkClick(Object.assign(Object.assign(Object.assign(Object.assign({ href: anchor.href, linkTitle: ((_c = anchor.textContent) === null || _c === void 0 ? void 0 : _c.trim()) || undefined }, ((_d = binding.event) !== null && _d !== void 0 ? _d : {})), (customEvent !== null && customEvent !== void 0 ? customEvent : {})), { isExternal: (_g = (_e = customEvent === null || customEvent === void 0 ? void 0 : customEvent.isExternal) !== null && _e !== void 0 ? _e : (_f = binding.event) === null || _f === void 0 ? void 0 : _f.isExternal) !== null && _g !== void 0 ? _g : external }), ((_h = binding.trackOptions) !== null && _h !== void 0 ? _h : {})));
            };
            root.addEventListener('click', handler);
            return () => root.removeEventListener('click', handler);
        }
        browser.bindLinkTracking = bindLinkTracking;
    })(browser = analytics.browser || (analytics.browser = {}));
    let admin;
    (function (admin) {
        async function classicBreakdown(collectionId, body, config) {
            const { metric = 'count', limit = 10, source = 'events', eventType } = body, rest = __rest(body, ["metric", "limit", "source", "eventType"]);
            return breakdown(Object.assign({ collectionId,
                source, dimension: config.dimension, metadataKey: config.metadataKey, metric,
                limit, eventType: eventType !== null && eventType !== void 0 ? eventType : config.defaultEventType }, rest));
        }
        async function summary(params) {
            checkArgs("analytics.admin.summary({ collectionId, … })", arguments, false);
            const { collectionId } = params, body = __rest(params, ["collectionId"]);
            return post(`/admin/collection/${encodeURIComponent(collectionId)}/analytics/summary`, body);
        }
        admin.summary = summary;
        async function timeseries(params) {
            checkArgs("analytics.admin.timeseries({ collectionId, … })", arguments, false);
            const { collectionId } = params, body = __rest(params, ["collectionId"]);
            return post(`/admin/collection/${encodeURIComponent(collectionId)}/analytics/timeseries`, body);
        }
        admin.timeseries = timeseries;
        async function breakdown(params) {
            checkArgs("analytics.admin.breakdown({ collectionId, … })", arguments, false);
            const { collectionId } = params, body = __rest(params, ["collectionId"]);
            return post(`/admin/collection/${encodeURIComponent(collectionId)}/analytics/breakdown`, body);
        }
        admin.breakdown = breakdown;
        /**
         * The raw events behind the reports, newest first unless `orderBy` says otherwise. Returns
         * `{ items, nextCursor, source, sort }`: the event rows are in `items`; `nextCursor` is `null` on
         * the last page. Page with `limit` and `cursor`; the time window is `from` / `to`.
         *
         * @example
         * ```typescript
         * const query = { source: 'events' as const, eventType: 'page_view', from: '2026-11-01T00:00:00Z', limit: 100 }
         * let page = await analytics.admin.events({ collectionId, ...query, orderBy: [{ timestamp: 'asc' }] })
         * while (page.nextCursor) {
         *   page = await analytics.admin.events({ collectionId, ...query, orderBy: [{ timestamp: 'asc' }], cursor: page.nextCursor })
         * }
         * ```
         */
        async function events(params) {
            checkArgs("analytics.admin.events({ collectionId, … })", arguments, false);
            const { collectionId } = params, body = __rest(params, ["collectionId"]);
            return post(`/admin/collection/${encodeURIComponent(collectionId)}/analytics/events`, body);
        }
        admin.events = events;
        async function web(params) {
            checkArgs("analytics.admin.web({ collectionId, … })", arguments, false);
            const { collectionId } = params, body = __rest(params, ["collectionId"]);
            return post(`/admin/collection/${encodeURIComponent(collectionId)}/analytics/web`, body);
        }
        admin.web = web;
        async function clicks(params) {
            checkArgs("analytics.admin.clicks({ collectionId, … })", arguments, false);
            const { collectionId } = params, body = __rest(params, ["collectionId"]);
            return post(`/admin/collection/${encodeURIComponent(collectionId)}/analytics/clicks`, body);
        }
        admin.clicks = clicks;
        async function tagScans(params) {
            checkArgs("analytics.admin.tagScans({ collectionId, … })", arguments, false);
            const { collectionId } = params, body = __rest(params, ["collectionId"]);
            return post(`/admin/collection/${encodeURIComponent(collectionId)}/analytics/tag-scans`, body);
        }
        admin.tagScans = tagScans;
        async function products(params) {
            checkArgs("analytics.admin.products({ collectionId, … })", arguments, false);
            const { collectionId } = params, body = __rest(params, ["collectionId"]);
            return post(`/admin/collection/${encodeURIComponent(collectionId)}/analytics/products`, body);
        }
        admin.products = products;
        async function qrCodes(params) {
            checkArgs("analytics.admin.qrCodes({ collectionId, … })", arguments, false);
            const { collectionId } = params, body = __rest(params, ["collectionId"]);
            return post(`/admin/collection/${encodeURIComponent(collectionId)}/analytics/qr-codes`, body);
        }
        admin.qrCodes = qrCodes;
        async function tags(params) {
            checkArgs("analytics.admin.tags({ collectionId, … })", arguments, false);
            const { collectionId } = params, body = __rest(params, ["collectionId"]);
            return post(`/admin/collection/${encodeURIComponent(collectionId)}/analytics/tags`, body);
        }
        admin.tags = tags;
        async function weekly(params) {
            checkArgs("analytics.admin.weekly({ collectionId, … })", arguments, false);
            const { collectionId } = params, body = __rest(params, ["collectionId"]);
            return post(`/admin/collection/${encodeURIComponent(collectionId)}/analytics/weekly`, body);
        }
        admin.weekly = weekly;
        async function country(params) {
            checkArgs("analytics.admin.country({ collectionId, … })", arguments, false);
            const { collectionId } = params, body = __rest(params, ["collectionId"]);
            return post(`/admin/collection/${encodeURIComponent(collectionId)}/analytics/country`, body);
        }
        admin.country = country;
        async function topPages(params) {
            checkArgs("analytics.admin.topPages({ collectionId, … })", arguments, false);
            const { collectionId } = params, body = __rest(params, ["collectionId"]);
            return classicBreakdown(collectionId, body, {
                dimension: 'metadata',
                metadataKey: 'pagePath',
                defaultEventType: 'page_view',
            });
        }
        admin.topPages = topPages;
        async function topReferrers(params) {
            checkArgs("analytics.admin.topReferrers({ collectionId, … })", arguments, false);
            const { collectionId } = params, body = __rest(params, ["collectionId"]);
            return classicBreakdown(collectionId, body, {
                dimension: 'metadata',
                metadataKey: 'referrerHost',
                defaultEventType: 'page_view',
            });
        }
        admin.topReferrers = topReferrers;
        async function topCampaigns(params) {
            checkArgs("analytics.admin.topCampaigns({ collectionId, … })", arguments, false);
            const { collectionId } = params, body = __rest(params, ["collectionId"]);
            return classicBreakdown(collectionId, body, {
                dimension: 'metadata',
                metadataKey: 'utmCampaign',
                defaultEventType: 'page_view',
            });
        }
        admin.topCampaigns = topCampaigns;
        async function topSources(params) {
            checkArgs("analytics.admin.topSources({ collectionId, … })", arguments, false);
            const { collectionId } = params, body = __rest(params, ["collectionId"]);
            return classicBreakdown(collectionId, body, {
                dimension: 'metadata',
                metadataKey: 'utmSource',
                defaultEventType: 'page_view',
            });
        }
        admin.topSources = topSources;
        async function topDestinations(params) {
            checkArgs("analytics.admin.topDestinations({ collectionId, … })", arguments, false);
            const { collectionId } = params, body = __rest(params, ["collectionId"]);
            return classicBreakdown(collectionId, body, {
                dimension: 'metadata',
                metadataKey: 'destinationDomain',
                defaultEventType: 'click_link',
            });
        }
        admin.topDestinations = topDestinations;
    })(admin = analytics.admin || (analytics.admin = {}));
})(analytics || (analytics = {}));
