/**
 * What every failed API call throws. Catch it and narrow with `instanceof SmartlinksApiError`, then read:
 * `statusCode` (the HTTP status), `errorCode` (the server's own code as text, such as "NOT_FOUND": check
 * this in code), `message` (for people; may change), `details` (extra facts) and `requestId`.
 *
 * An app's own server function and the OpenAI-compatible AI routes keep their own error bodies; they are
 * still thrown as this class, with the same `statusCode`, and whatever code they sent in `errorCode`.
 *
 * @example
 * ```ts
 * import { SmartlinksApiError, products } from '@proveanything/smartlinks'
 *
 * try {
 *   return await products.get(productId, { collectionId })
 * } catch (error) {
 *   if (error instanceof SmartlinksApiError && error.isNotFound()) return null
 *   throw error
 * }
 * ```
 */
export class SmartlinksApiError extends Error {
    constructor(
    /** For people, in English. Don't match on it: the wording may change. */
    message, 
    /** The HTTP status: 400, 401, 403, 404, 409, 422, 429 or 5xx. */
    statusCode, 
    /** The server's answer, normalised. Prefer `errorCode`, `details` and `requestId` to reading this. */
    errorResponse, 
    /** The address that was requested. */
    url) {
        super(message);
        this.statusCode = statusCode;
        this.errorResponse = errorResponse;
        this.url = url;
        this.name = 'SmartlinksApiError';
        // Maintains proper stack trace for where our error was thrown (only available on V8)
        if (Error.captureStackTrace) {
            Error.captureStackTrace(this, SmartlinksApiError);
        }
    }
    /**
     * A number: the HTTP status again (the same as `statusCode` on almost every answer). It is NOT the
     * server's code; for that (text such as "NOT_FOUND" or "UNKNOWN_PARAMETER") use `errorCode`.
     */
    get code() {
        var _a;
        return (_a = this.errorResponse) === null || _a === void 0 ? void 0 : _a.code;
    }
    /**
     * The server's code for what went wrong, in UPPER_SNAKE: "NOT_FOUND", "UNKNOWN_PARAMETER",
     * "INVALID_QUERY". This is what to check in code; the message is for people and may change.
     */
    get errorCode() {
        var _a;
        return (_a = this.errorResponse) === null || _a === void 0 ? void 0 : _a.errorCode;
    }
    /**
     * Extra facts the server sent with the error, when it sent any: which option was unknown and which are
     * allowed, which field failed, and so on. What is in it depends on the error.
     */
    get details() {
        var _a;
        return (_a = this.errorResponse) === null || _a === void 0 ? void 0 : _a.details;
    }
    /**
     * The id of the request on the server, when the answer carried one. Quote it when reporting a problem:
     * it finds the request in the logs.
     */
    get requestId() {
        var _a, _b;
        const id = (_b = (_a = this.errorResponse) === null || _a === void 0 ? void 0 : _a.details) === null || _b === void 0 ? void 0 : _b.requestId;
        return typeof id === 'string' ? id : undefined;
    }
    /**
     * True for a 4xx status: something about the request was wrong.
     */
    isClientError() {
        return this.statusCode >= 400 && this.statusCode < 500;
    }
    /**
     * True for a 5xx status: the fault is the server's, and the same call may work later.
     */
    isServerError() {
        return this.statusCode >= 500 && this.statusCode < 600;
    }
    /**
     * True for 401 (not signed in) or 403 (signed in but not allowed).
     */
    isAuthError() {
        return this.statusCode === 401 || this.statusCode === 403;
    }
    /**
     * True when the business has closed this data to people who are not signed in, and signing in could
     * open it (401 `SIGN_IN_REQUIRED`). Show sign-in, then make the call again. See docs/public-access.md.
     */
    needsSignIn() {
        return this.errorCode === 'SIGN_IN_REQUIRED';
    }
    /**
     * True when the business has closed this data to this caller and signing in again would not help
     * (403 `NOT_PUBLIC`): it is for the business's team, or for nobody. Say it isn't available here.
     */
    isNotPublic() {
        return this.errorCode === 'NOT_PUBLIC';
    }
    /**
     * True for a 404, whatever its code: "NOT_FOUND", "ROUTE_NOT_FOUND", or an app function's own.
     */
    isNotFound() {
        return this.statusCode === 404;
    }
    /**
     * True for a 429: too many requests; wait before trying again.
     */
    isRateLimited() {
        return this.statusCode === 429;
    }
    /**
     * Returns a JSON representation of the error for logging/debugging.
     */
    toJSON() {
        return {
            name: this.name,
            message: this.message,
            statusCode: this.statusCode,
            code: this.code,
            errorCode: this.errorCode,
            details: this.details,
            url: this.url,
        };
    }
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
export class SmartlinksOfflineError extends Error {
    constructor(message, 
    /** The stale cached payload available when the network request failed. */
    staleData, 
    /** Unix ms timestamp of when the stale data was originally fetched from the server. */
    cachedAt) {
        super(message);
        this.staleData = staleData;
        this.cachedAt = cachedAt;
        this.name = 'SmartlinksOfflineError';
        if (Error.captureStackTrace) {
            Error.captureStackTrace(this, SmartlinksOfflineError);
        }
    }
    /** Age of the stale data in milliseconds at the time this error was thrown. */
    get staleAgeMs() {
        return Date.now() - this.cachedAt;
    }
}
