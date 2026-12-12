/**
 * Represents a standardized error response from the server.
 */
export interface ErrorResponse {
    /** Numeric error code (typically the HTTP status code: 400, 401, 500, etc.) */
    code: number;
    /** Server-specific error code string (e.g., "NOT_AUTHORIZED", "broadcasts.topic.invalid") */
    errorCode?: string;
    /** Human-readable error message in English (should be translated/customized by the application) */
    message: string;
    /** Additional error details from the server (optional) */
    details?: Record<string, any>;
}
/**
 * SDK error class that preserves all error context from HTTP responses.
 * Provides programmatic access to status codes, error codes, and response details.
 *
 * Important: Server-defined string error codes (e.g., "NOT_AUTHORIZED", "broadcasts.topic.invalid")
 * are preserved in the `details` property, not in the numeric `code` property.
 */
export declare class SmartlinksApiError extends Error {
    readonly statusCode: number;
    readonly errorResponse?: ErrorResponse | undefined;
    readonly url?: string | undefined;
    /**
     * @param message - Human-readable error message (English text from server)
     * @param statusCode - HTTP status code (e.g., 400, 401, 500)
     * @param errorResponse - Parsed error response from the server (if available)
     * @param url - The URL that was requested
     */
    constructor(message: string, statusCode: number, errorResponse?: ErrorResponse | undefined, url?: string | undefined);
    /**
     * Returns the numeric error code from the server response, if available.
     * This is typically the HTTP status code (400, 401, 500, etc.).
     *
     * For the server's own code (a string such as "NOT_FOUND" or "UNKNOWN_PARAMETER"), use `error.errorCode`.
     */
    get code(): number | undefined;
    /**
     * The server's code for what went wrong, in UPPER_SNAKE: "NOT_FOUND", "UNKNOWN_PARAMETER",
     * "INVALID_QUERY". This is what to check in code; the message is for people and may change.
     */
    get errorCode(): string | undefined;
    /**
     * Returns additional error details from the server, if available.
     * This object contains various server-specific fields that may vary by endpoint.
     */
    get details(): Record<string, any> | undefined;
    /**
     * The id of the request on the server, when the answer carried one. Quote it when reporting a problem:
     * it finds the request in the logs.
     */
    get requestId(): string | undefined;
    /**
     * Check if this is a client error (4xx status code).
     */
    isClientError(): boolean;
    /**
     * Check if this is a server error (5xx status code).
     */
    isServerError(): boolean;
    /**
     * Check if this is an authentication error (401 or 403).
     */
    isAuthError(): boolean;
    /**
     * Check if this is a not found error (404).
     */
    isNotFound(): boolean;
    /**
     * Check if this is a rate limit error (429).
     */
    isRateLimited(): boolean;
    /**
     * Returns a JSON representation of the error for logging/debugging.
     */
    toJSON(): Record<string, any>;
}
/**
 * Thrown when a GET request fails due to network unavailability AND the
 * persistent cache (IndexedDB) has a previously stored response for that
 * resource. The `staleData` property contains the cached payload so the
 * application can render in a degraded/offline state.
 *
 * Only thrown when persistence is enabled:
 * `configureSdkCache({ persistence: 'indexeddb' })`
 *
 * @example
 * ```ts
 * import { SmartlinksOfflineError } from '@proveanything/smartlinks'
 *
 * try {
 *   const data = await collections.get('abc123')
 * } catch (err) {
 *   if (err instanceof SmartlinksOfflineError) {
 *     showOfflineBanner()
 *     renderWithData(err.staleData) // use the cached payload
 *   }
 * }
 * ```
 */
export declare class SmartlinksOfflineError extends Error {
    /** The stale cached payload available when the network request failed. */
    readonly staleData: any;
    /** Unix ms timestamp of when the stale data was originally fetched from the server. */
    readonly cachedAt: number;
    constructor(message: string, 
    /** The stale cached payload available when the network request failed. */
    staleData: any, 
    /** Unix ms timestamp of when the stale data was originally fetched from the server. */
    cachedAt: number);
    /** Age of the stale data in milliseconds at the time this error was thrown. */
    get staleAgeMs(): number;
}
