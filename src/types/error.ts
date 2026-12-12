// src/types/error.ts
/**
 * Represents a standardized error response from the server.
 */
export interface ErrorResponse {
  /** Numeric error code (typically the HTTP status code: 400, 401, 500, etc.) */
  code: number
  /** Server-specific error code string (e.g., "NOT_AUTHORIZED", "broadcasts.topic.invalid") */
  errorCode?: string
  /** Human-readable error message in English (should be translated/customized by the application) */
  message: string
  /** Additional error details from the server (optional) */
  details?: Record<string, any>
}

/**
 * SDK error class that preserves all error context from HTTP responses.
 * Provides programmatic access to status codes, error codes, and response details.
 * 
 * Important: Server-defined string error codes (e.g., "NOT_AUTHORIZED", "broadcasts.topic.invalid")
 * are preserved in the `details` property, not in the numeric `code` property.
 */
export class SmartlinksApiError extends Error {
  /**
   * @param message - Human-readable error message (English text from server)
   * @param statusCode - HTTP status code (e.g., 400, 401, 500)
   * @param errorResponse - Parsed error response from the server (if available)
   * @param url - The URL that was requested
   */
  constructor(
    message: string,
    public readonly statusCode: number,
    public readonly errorResponse?: ErrorResponse,
    public readonly url?: string
  ) {
    super(message)
    this.name = 'SmartlinksApiError'
    // Maintains proper stack trace for where our error was thrown (only available on V8)
    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, SmartlinksApiError)
    }
  }

  /**
   * Returns the numeric error code from the server response, if available.
   * This is typically the HTTP status code (400, 401, 500, etc.).
   * 
   * For the server's own code (a string such as "NOT_FOUND" or "UNKNOWN_PARAMETER"), use `error.errorCode`.
   */
  get code(): number | undefined {
    return this.errorResponse?.code
  }

  /**
   * The server's code for what went wrong, in UPPER_SNAKE: "NOT_FOUND", "UNKNOWN_PARAMETER",
   * "INVALID_QUERY". This is what to check in code; the message is for people and may change.
   */
  get errorCode(): string | undefined {
    return this.errorResponse?.errorCode
  }

  /**
   * Returns additional error details from the server, if available.
   * This object contains various server-specific fields that may vary by endpoint.
   */
  get details(): Record<string, any> | undefined {
    return this.errorResponse?.details
  }

  /**
   * The id of the request on the server, when the answer carried one. Quote it when reporting a problem:
   * it finds the request in the logs.
   */
  get requestId(): string | undefined {
    const id = this.errorResponse?.details?.requestId
    return typeof id === 'string' ? id : undefined
  }

  /**
   * Check if this is a client error (4xx status code).
   */
  isClientError(): boolean {
    return this.statusCode >= 400 && this.statusCode < 500
  }

  /**
   * Check if this is a server error (5xx status code).
   */
  isServerError(): boolean {
    return this.statusCode >= 500 && this.statusCode < 600
  }

  /**
   * Check if this is an authentication error (401 or 403).
   */
  isAuthError(): boolean {
    return this.statusCode === 401 || this.statusCode === 403
  }

  /**
   * Check if this is a not found error (404).
   */
  isNotFound(): boolean {
    return this.statusCode === 404
  }

  /**
   * Check if this is a rate limit error (429).
   */
  isRateLimited(): boolean {
    return this.statusCode === 429
  }

  /**
   * Returns a JSON representation of the error for logging/debugging.
   */
  toJSON(): Record<string, any> {
    return {
      name: this.name,
      message: this.message,
      statusCode: this.statusCode,
      code: this.code,
      errorCode: this.errorCode,
      details: this.details,
      url: this.url,
    }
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
  constructor(
    message: string,
    /** The stale cached payload available when the network request failed. */
    public readonly staleData: any,
    /** Unix ms timestamp of when the stale data was originally fetched from the server. */
    public readonly cachedAt: number,
  ) {
    super(message)
    this.name = 'SmartlinksOfflineError'
    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, SmartlinksOfflineError)
    }
  }

  /** Age of the stale data in milliseconds at the time this error was thrown. */
  get staleAgeMs(): number {
    return Date.now() - this.cachedAt
  }
}
