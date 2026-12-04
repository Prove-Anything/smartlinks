import type { IframeResponderOptions, CachedData } from './types/iframeResponder.js';
import type { DataChangedMessage } from './dataChanged.js';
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
export declare class IframeResponder {
    private iframe;
    private options;
    private cache;
    /**
     * Timestamp of the last anonymous (`401`) `/account` result, so a burst of
     * "am I logged in?" checks on one page load doesn't re-hit the API 3–4 times.
     * Only used while `cache.user` is unset; cleared the moment a login lands.
     */
    private lastAnonAccountAt;
    private uploads;
    private activeStreams;
    private isInitialLoad;
    /** The app follows `smartlinks:navigate` (it said so with `smartlinks:navigable`). */
    private navigable;
    private messageHandler;
    private resizeHandler;
    private appUrl;
    private ready;
    private resolveReady;
    constructor(options: IframeResponderOptions);
    /**
     * Attach to an iframe element.
     * Returns the src URL to set on the iframe.
     */
    attach(iframe: HTMLIFrameElement): Promise<string>;
    /**
     * Ask the app to open one of its admin views (or a hash path) without reloading. Returns false when
     * the app hasn't said it follows navigate (an older build): reload the frame at the new path instead.
     * See docs/admin-views.md.
     */
    navigate(req: {
        view?: string;
        path?: string;
        params?: Record<string, string>;
        highlight?: string;
    }): boolean;
    /**
     * Tell the app that records changed behind its back (an assistant's change applied, a save in another
     * app): its SDK forgets the reads it kept and its open screen reads again. Leave `changes` out when you
     * can't say what changed. See docs/data-changed.md.
     */
    dataChanged(message?: DataChangedMessage): void;
    /** True once the app has said it follows `smartlinks:navigate`. */
    get isNavigable(): boolean;
    /**
     * Update cached data (e.g., after user logs in).
     */
    updateCache(data: Partial<CachedData>): void;
    /**
     * Cleanup - remove event listeners and clear state.
     */
    destroy(): void;
    private resolveAppUrl;
    private getVersionUrl;
    private buildIframeSrc;
    /**
     * autoHeight: the iframe exactly as tall as the app's content. The height set on an element with
     * box-sizing: border-box (Tailwind's default) includes its border and padding, so those are added — a
     * 1px border otherwise left the page 2px short and the iframe showed a pointless scrollbar.
     */
    private applyContentHeight;
    private calculateViewportHeight;
    private handleMessage;
    private handleRouteChange;
    private handleStandardMessage;
    private handleProxyRequest;
    private handleProxyStreamAbort;
    private handleProxyStreamRequest;
    private forwardProxyStream;
    private getCachedResponse;
    private handleUpload;
    private sendResponse;
}
/**
 * Determine admin status from collection/proof roles.
 */
export declare function isAdminFromRoles(user: {
    uid: string;
} | null | undefined, collection?: {
    roles?: Record<string, any>;
}, proof?: {
    roles?: Record<string, any>;
}): boolean;
/**
 * Build iframe src URL with all context params.
 * Standalone helper for cases where you don't need the full IframeResponder.
 */
export declare function buildIframeSrc(options: {
    appUrl: string;
    collectionId: string;
    appId: string;
    productId?: string;
    proofId?: string;
    isAdmin?: boolean;
    dark?: boolean;
    theme?: {
        primary?: string;
        secondary?: string;
    };
    initialPath?: string;
    /** The page's own params; the context params above always win. */
    params?: Record<string, string>;
}): string;
