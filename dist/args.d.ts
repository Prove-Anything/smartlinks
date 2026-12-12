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
