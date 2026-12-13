import type { AnalyticsTrackOptions, AnalyticsTrackResult, AnalyticsBrowserConfig, AnalyticsGeolocationCaptureOptions, AnalyticsLinkClickInput, AnalyticsLinkBindingOptions, AnalyticsPageViewBindingOptions, AnalyticsClassicReportRequest, AnalyticsVisitorIdOptions, AnalyticsSessionId, CollectionAnalyticsEvent, TagAnalyticsEvent, AnalyticsSummaryRequest, AnalyticsSummaryResponse, AnalyticsTimeseriesRequest, AnalyticsTimeseriesResponse, AnalyticsBreakdownRequest, AnalyticsBreakdownResponse, AnalyticsEventsRequest, AnalyticsEventsResponse, LegacyAnalyticsRequest, AnalyticsDashboardResponse, AnalyticsProductsResponse, AnalyticsQrCodesResponse, AnalyticsTagsResponse, AnalyticsWeeklyRequest, AnalyticsCountryRequest } from "../types/analytics.js";
export type { AnalyticsTrackOptions, AnalyticsTrackResult, AnalyticsBrowserConfig, AnalyticsGeolocationCaptureOptions, AnalyticsLinkClickInput, AnalyticsLinkBindingOptions, AnalyticsPageViewBindingOptions, AnalyticsClassicReportRequest, AnalyticsVisitorIdOptions, AnalyticsSessionId, CollectionAnalyticsEvent, TagAnalyticsEvent, AnalyticsSummaryRequest, AnalyticsSummaryResponse, AnalyticsTimeseriesRequest, AnalyticsTimeseriesResponse, AnalyticsBreakdownRequest, AnalyticsBreakdownResponse, AnalyticsEventsRequest, AnalyticsEventsResponse, LegacyAnalyticsRequest, AnalyticsDashboardResponse, AnalyticsProductsResponse, AnalyticsQrCodesResponse, AnalyticsTagsResponse, AnalyticsWeeklyRequest, AnalyticsCountryRequest, };
export declare namespace analytics {
    namespace collection {
        /**
         * Fire-and-forget collection analytics event.
         * Uses `navigator.sendBeacon()` when available, falling back to `fetch(..., { keepalive: true })`.
         */
        function track(event: CollectionAnalyticsEvent, options?: AnalyticsTrackOptions): AnalyticsTrackResult;
    }
    namespace tag {
        /**
         * Fire-and-forget tag analytics event.
         * Uses `navigator.sendBeacon()` when available, falling back to `fetch(..., { keepalive: true })`.
         */
        function track(event: TagAnalyticsEvent, options?: AnalyticsTrackOptions): AnalyticsTrackResult;
    }
    namespace browser {
        function configure(config: AnalyticsBrowserConfig): void;
        function getSessionId(): AnalyticsSessionId | undefined;
        function getVisitorId(): string | undefined;
        function setVisitorId(visitorId: string, options?: AnalyticsVisitorIdOptions): string;
        function clearVisitorId(options?: Pick<AnalyticsVisitorIdOptions, 'storage' | 'storageKey'>): void;
        function captureCampaignParams(search?: string): Partial<CollectionAnalyticsEvent>;
        function setLocation(location: TagAnalyticsEvent['location'] | null): void;
        function clearLocation(): void;
        function getLocation(): TagAnalyticsEvent['location'] | undefined;
        function detectDevice(): CollectionAnalyticsEvent['deviceType'];
        function captureLocation(options?: AnalyticsGeolocationCaptureOptions): Promise<TagAnalyticsEvent['location'] | null>;
        function trackCollection(event: Partial<CollectionAnalyticsEvent>, options?: AnalyticsTrackOptions): AnalyticsTrackResult;
        function trackTag(event: Partial<TagAnalyticsEvent>, options?: AnalyticsTrackOptions): AnalyticsTrackResult;
        function trackPageView(event: Partial<CollectionAnalyticsEvent>, options?: AnalyticsTrackOptions): AnalyticsTrackResult;
        function trackLinkClick(event: AnalyticsLinkClickInput, options?: AnalyticsTrackOptions): AnalyticsTrackResult;
        function trackTagScan(event: Partial<TagAnalyticsEvent>, options?: AnalyticsTrackOptions): AnalyticsTrackResult;
        function bindPageViews(binding?: AnalyticsPageViewBindingOptions): () => void;
        function bindLinkTracking(binding?: AnalyticsLinkBindingOptions): () => void;
    }
    namespace admin {
        function summary(params: {
            collectionId: string;
        } & AnalyticsSummaryRequest): Promise<AnalyticsSummaryResponse>;
        function timeseries(params: {
            collectionId: string;
        } & AnalyticsTimeseriesRequest): Promise<AnalyticsTimeseriesResponse>;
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
        function web(params: {
            collectionId: string;
        } & LegacyAnalyticsRequest): Promise<AnalyticsDashboardResponse>;
        function clicks(params: {
            collectionId: string;
        } & LegacyAnalyticsRequest): Promise<AnalyticsDashboardResponse>;
        function tagScans(params: {
            collectionId: string;
        } & LegacyAnalyticsRequest): Promise<AnalyticsDashboardResponse>;
        function products(params: {
            collectionId: string;
        } & LegacyAnalyticsRequest): Promise<AnalyticsProductsResponse>;
        function qrCodes(params: {
            collectionId: string;
        } & LegacyAnalyticsRequest): Promise<AnalyticsQrCodesResponse>;
        function tags(params: {
            collectionId: string;
        } & LegacyAnalyticsRequest): Promise<AnalyticsTagsResponse>;
        function weekly(params: {
            collectionId: string;
        } & AnalyticsWeeklyRequest): Promise<AnalyticsTimeseriesResponse>;
        function country(params: {
            collectionId: string;
        } & AnalyticsCountryRequest): Promise<AnalyticsBreakdownResponse>;
        function topPages(params: {
            collectionId: string;
        } & AnalyticsClassicReportRequest): Promise<AnalyticsBreakdownResponse>;
        function topReferrers(params: {
            collectionId: string;
        } & AnalyticsClassicReportRequest): Promise<AnalyticsBreakdownResponse>;
        function topCampaigns(params: {
            collectionId: string;
        } & AnalyticsClassicReportRequest): Promise<AnalyticsBreakdownResponse>;
        function topSources(params: {
            collectionId: string;
        } & AnalyticsClassicReportRequest): Promise<AnalyticsBreakdownResponse>;
        function topDestinations(params: {
            collectionId: string;
        } & AnalyticsClassicReportRequest): Promise<AnalyticsBreakdownResponse>;
    }
}
