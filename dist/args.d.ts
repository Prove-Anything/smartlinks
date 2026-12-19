/** A function was called the SDK 2 way: ids in a row where SDK 3 names them. `smartlinks-upgrade` moves these calls. */
export declare class SdkArgumentsError extends Error {
    readonly fn: string;
    readonly usage: string;
    readonly code = "SDK_ARGUMENTS";
    constructor(fn: string, usage: string);
}
/**
 * Check a call's arguments against the rule. `usage` is how the call is written now, e.g.
 * `products.get(productId, { collectionId })` (an own id first) or `products.list({ collectionId, … })`.
 */
export declare function checkArgs(usage: string, args: ArrayLike<unknown>, ownId: boolean): void;
/**
 * A listener takes the one named object, then the function to call, and returns the function that stops it:
 * `realtime.onChange({ collectionId, where }, onChange)`. A call with the filter as its own argument is SDK 2's.
 */
export declare function checkListenerArgs(usage: string, args: ArrayLike<unknown>): void;
/**
 * A search's own filters are written `filter` (`products.search({ collectionId, q, filter: { status } })`) and
 * sent to the API as `query`, its word for them. A call that still says `query` was written before
 * 3.0.0-alpha.18: refused, so its filters are never silently dropped.
 */
export declare function searchBody<T extends {
    filter?: unknown;
}>(usage: string, body: T): Omit<T, 'filter'> & {
    query?: T['filter'];
};
/** A call was written for the function that used to have this name. */
export declare class SdkRenamedCallError extends Error {
    readonly fn: string;
    readonly now: string;
    readonly code = "SDK_RENAMED_CALL";
    constructor(fn: string, now: string, detail: string);
}
/**
 * `products.admin.query` was the product search until 3.0.0-alpha.13 and is the standard query now. A body with
 * the search's own words is a call that still means the search: say so before anything is sent.
 */
export declare function checkNotSearch(fn: string, search: string, params: unknown, words: string[]): void;
