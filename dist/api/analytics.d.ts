import type { AnalyticsTrackOptions, AnalyticsTrackResult, AnalyticsBrowserConfig, AnalyticsGeolocationCaptureOptions, AnalyticsLinkClickInput, AnalyticsLinkBindingOptions, AnalyticsPageViewBindingOptions, AnalyticsClassicReportRequest, AnalyticsVisitorIdOptions, AnalyticsSessionId, CollectionAnalyticsEvent, TagAnalyticsEvent, AnalyticsSummaryRequest, AnalyticsSummaryResponse, AnalyticsTimeseriesRequest, AnalyticsTimeseriesResponse, AnalyticsBreakdownRequest, AnalyticsBreakdownResponse, AnalyticsEventsRequest, AnalyticsEventsResponse, LegacyAnalyticsRequest, AnalyticsDashboardResponse, AnalyticsProductsResponse, AnalyticsQrCodesResponse, AnalyticsTagsResponse, AnalyticsWeeklyRequest, AnalyticsCountryRequest } from "../types/analytics.js";
export type { AnalyticsTrackOptions, AnalyticsTrackResult, AnalyticsBrowserConfig, AnalyticsGeolocationCaptureOptions, AnalyticsLinkClickInput, AnalyticsLinkBindingOptions, AnalyticsPageViewBindingOptions, AnalyticsClassicReportRequest, AnalyticsVisitorIdOptions, AnalyticsSessionId, CollectionAnalyticsEvent, TagAnalyticsEvent, AnalyticsSummaryRequest, AnalyticsSummaryResponse, AnalyticsTimeseriesRequest, AnalyticsTimeseriesResponse, AnalyticsBreakdownRequest, AnalyticsBreakdownResponse, AnalyticsEventsRequest, AnalyticsEventsResponse, LegacyAnalyticsRequest, AnalyticsDashboardResponse, AnalyticsProductsResponse, AnalyticsQrCodesResponse, AnalyticsTagsResponse, AnalyticsWeeklyRequest, AnalyticsCountryRequest, };
/** Web and tag analytics: send events (page views, clicks, scans) and read the reports. */
export declare namespace analytics {
    /**
     * Send a web event (a page view, a click) for a collection. From a page prefer `analytics.browser`, which
     * fills in what the browser knows.
     */
    namespace collection {
        /**
         * Fire-and-forget collection analytics event.
         * Uses `navigator.sendBeacon()` when available, falling back to `fetch(..., { keepalive: true })`.
         */
        function track(event: CollectionAnalyticsEvent & AnalyticsTrackOptions): AnalyticsTrackResult;
    }
    /**
     * Send a tag event (a scan) for a collection. From a page prefer `analytics.browser`, which fills in what
     * the browser knows.
     */
    namespace tag {
        /**
         * Fire-and-forget tag analytics event.
         * Uses `navigator.sendBeacon()` when available, falling back to `fetch(..., { keepalive: true })`.
         */
        function track(event: TagAnalyticsEvent & AnalyticsTrackOptions): AnalyticsTrackResult;
    }
    /**
     * Helpers for a page: they add the session, visitor, device, page and campaign to each event, and can track
     * page views and link clicks by themselves.
     */
    namespace browser {
        /**
         * Set defaults for every event the browser helpers send: fixed fields, a function that supplies fields at
         * send time, and whether campaign parameters are read from the address.
         */
        function configure(config: AnalyticsBrowserConfig): void;
        /** This visit's session id; made on first use. */
        function getSessionId(): AnalyticsSessionId | undefined;
        /** This browser's visitor id; made and remembered on first use. */
        function getVisitorId(): string | undefined;
        /** Use your own visitor id from now on, and remember it. */
        function setVisitorId(visitorId: string, options?: AnalyticsVisitorIdOptions): string;
        /** Forget the remembered visitor id. */
        function clearVisitorId(options?: Pick<AnalyticsVisitorIdOptions, 'storage' | 'storageKey'>): void;
        /** The campaign fields (utm and the like) read from the page's address, or from the query string given. */
        function captureCampaignParams(search?: string): Partial<CollectionAnalyticsEvent>;
        /** Set the location that later tag events carry; null clears it. */
        function setLocation(location: TagAnalyticsEvent['location'] | null): void;
        /** Stop adding a location to later events. */
        function clearLocation(): void;
        /** The location later events will carry, if one is set. */
        function getLocation(): TagAnalyticsEvent['location'] | undefined;
        /** The kind of device this browser is on. */
        function detectDevice(): CollectionAnalyticsEvent['deviceType'];
        /**
         * Ask the browser where the device is (the visitor is asked to allow it) and keep the answer for later
         * events. Null when refused or unavailable.
         */
        function captureLocation(options?: AnalyticsGeolocationCaptureOptions): Promise<TagAnalyticsEvent['location'] | null>;
        /**
         * Send a web event after filling in what the browser knows: session, visitor, device, page, referrer and
         * campaign. Nothing to await: the event is queued. Use this, not `analytics.collection.track`, from a
         * page.
         */
        function trackCollection(event: Partial<CollectionAnalyticsEvent> & AnalyticsTrackOptions): AnalyticsTrackResult;
        /**
         * Send a tag event after filling in what the browser knows (session, visitor, device, location). Nothing
         * to await: the event is queued.
         */
        function trackTag(event: Partial<TagAnalyticsEvent> & AnalyticsTrackOptions): AnalyticsTrackResult;
        /**
         * Record that the visitor saw a page: `trackCollection` with `eventType` already `'page_view'`. Pass
         * `collectionId` and whatever the page is about (`productId`, `appId`).
         */
        function trackPageView(event: Partial<CollectionAnalyticsEvent> & AnalyticsTrackOptions): AnalyticsTrackResult;
        /**
         * Record a click on a link: `trackCollection` with `eventType` `'click_link'`, the page it was on, and
         * whether the link leaves the site.
         */
        function trackLinkClick(event: AnalyticsLinkClickInput & AnalyticsTrackOptions): AnalyticsTrackResult;
        /** Record a tag scan: `trackTag` with `eventType` already `'scan_tag'`. */
        function trackTagScan(event: Partial<TagAnalyticsEvent> & AnalyticsTrackOptions): AnalyticsTrackResult;
        /**
         * Record a page view on load and on every later change of address in a single-page app. Returns the
         * function that stops it.
         */
        function bindPageViews(binding?: AnalyticsPageViewBindingOptions): () => void;
        /**
         * Record every click on a link inside `root` (the whole page by default). Returns the function that stops
         * it.
         */
        function bindLinkTracking(binding?: AnalyticsLinkBindingOptions): () => void;
    }
    /** The reports: totals, counts over time and breakdowns (admin only). */
    namespace admin {
        /** Totals for a period, with the filters given (admin only). */
        function summary(params: {
            collectionId: string;
        } & AnalyticsSummaryRequest): Promise<AnalyticsSummaryResponse>;
        /** A count for each day, week or month of a period (admin only). */
        function timeseries(params: {
            collectionId: string;
        } & AnalyticsTimeseriesRequest): Promise<AnalyticsTimeseriesResponse>;
        /** A count for each value of one field, such as page, country or device (admin only). */
        function breakdown(params: {
            collectionId: string;
        } & AnalyticsBreakdownRequest): Promise<AnalyticsBreakdownResponse>;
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
        function events(params: {
            collectionId: string;
        } & AnalyticsEventsRequest): Promise<AnalyticsEventsResponse>;
        /** The older web dashboard report (admin only). New code uses `summary`, `timeseries` and `breakdown`. */
        function web(params: {
            collectionId: string;
        } & LegacyAnalyticsRequest): Promise<AnalyticsDashboardResponse>;
        /**
         * The older link-clicks dashboard report (admin only). New code uses `summary`, `timeseries` and
         * `breakdown`.
         */
        function clicks(params: {
            collectionId: string;
        } & LegacyAnalyticsRequest): Promise<AnalyticsDashboardResponse>;
        /**
         * The older tag-scans dashboard report (admin only). New code uses `summary`, `timeseries` and
         * `breakdown`.
         */
        function tagScans(params: {
            collectionId: string;
        } & LegacyAnalyticsRequest): Promise<AnalyticsDashboardResponse>;
        /** The older per-product report (admin only). */
        function products(params: {
            collectionId: string;
        } & LegacyAnalyticsRequest): Promise<AnalyticsProductsResponse>;
        /** The older per-QR-code report (admin only). */
        function qrCodes(params: {
            collectionId: string;
        } & LegacyAnalyticsRequest): Promise<AnalyticsQrCodesResponse>;
        /** The older per-tag report (admin only). */
        function tags(params: {
            collectionId: string;
        } & LegacyAnalyticsRequest): Promise<AnalyticsTagsResponse>;
        /** A count for each week of a period (admin only). */
        function weekly(params: {
            collectionId: string;
        } & AnalyticsWeeklyRequest): Promise<AnalyticsTimeseriesResponse>;
        /** A count for each country (admin only). */
        function country(params: {
            collectionId: string;
        } & AnalyticsCountryRequest): Promise<AnalyticsBreakdownResponse>;
        /** The most-viewed pages in a period (admin only). */
        function topPages(params: {
            collectionId: string;
        } & AnalyticsClassicReportRequest): Promise<AnalyticsBreakdownResponse>;
        /** The sites that sent the most visitors in a period (admin only). */
        function topReferrers(params: {
            collectionId: string;
        } & AnalyticsClassicReportRequest): Promise<AnalyticsBreakdownResponse>;
        /** The campaigns that brought the most visitors in a period (admin only). */
        function topCampaigns(params: {
            collectionId: string;
        } & AnalyticsClassicReportRequest): Promise<AnalyticsBreakdownResponse>;
        /** The campaign sources that brought the most visitors in a period (admin only). */
        function topSources(params: {
            collectionId: string;
        } & AnalyticsClassicReportRequest): Promise<AnalyticsBreakdownResponse>;
        /** The outside sites visitors clicked through to most in a period (admin only). */
        function topDestinations(params: {
            collectionId: string;
        } & AnalyticsClassicReportRequest): Promise<AnalyticsBreakdownResponse>;
    }
}
