// SDK 3's one rule for arguments (docs/conventions.md): at most one positional argument, the id of the thing
// the call is about; everything else is named, in one object. A call still made the SDK 2 way (ids in a row)
// is a mistake no type-check sees where the app's types are loose, so each function checks its own
// arguments and says so at once, before anything is sent.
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
/** A function was called the SDK 2 way: ids in a row where SDK 3 names them. `smartlinks-upgrade` moves these calls. */
export class SdkArgumentsError extends Error {
    constructor(fn, usage) {
        super(`${fn} was called the SDK 2 way. In SDK 3 it is ${usage}: only the thing's own id comes first, and everything else is named in one object. Run \`npx smartlinks-upgrade\` to move these calls.`);
        this.fn = fn;
        this.usage = usage;
        this.code = 'SDK_ARGUMENTS';
        this.name = 'SdkArgumentsError';
    }
}
const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
/**
 * Check a call's arguments against the rule. `usage` is how the call is written now, e.g.
 * `products.get(productId, { collectionId })` (an own id first) or `products.list({ collectionId, … })`.
 */
export function checkArgs(usage, args, ownId) {
    const ok = ownId
        ? typeof args[0] === 'string' && args.length <= 2 && (args[1] === undefined || isObject(args[1]))
        : args.length <= 1 && (args[0] === undefined || isObject(args[0]));
    if (!ok)
        throw new SdkArgumentsError(usage.slice(0, usage.indexOf('(')), usage);
}
/**
 * A listener takes the one named object, then the function to call, and returns the function that stops it:
 * `realtime.onChange({ collectionId, where }, onChange)`. A call with the filter as its own argument is SDK 2's.
 */
export function checkListenerArgs(usage, args) {
    const ok = args.length === 2 && isObject(args[0]) && typeof args[1] === 'function';
    if (!ok)
        throw new SdkArgumentsError(usage.slice(0, usage.indexOf('(')), usage);
}
/**
 * A search's own filters are written `filter` (`products.search({ collectionId, q, filter: { status } })`) and
 * sent to the API as `query`, its word for them. A call that still says `query` was written before
 * 3.0.0-alpha.18: refused, so its filters are never silently dropped.
 */
export function searchBody(usage, body) {
    if (body.query !== undefined) {
        const fn = usage.slice(0, usage.indexOf('('));
        throw new SdkRenamedCallError(fn, fn + ' before 3.0.0-alpha.18', `The filters are \`filter\` now, not \`query\`: ${usage}. \`query\` is only the standard query's name.`);
    }
    const { filter } = body, rest = __rest(body, ["filter"]);
    return (filter === undefined ? rest : Object.assign(Object.assign({}, rest), { query: filter }));
}
/** A call was written for the function that used to have this name. */
export class SdkRenamedCallError extends Error {
    constructor(fn, now, detail) {
        super(`${fn} was called with the arguments of ${now}. ${detail}`);
        this.fn = fn;
        this.now = now;
        this.code = 'SDK_RENAMED_CALL';
        this.name = 'SdkRenamedCallError';
    }
}
/**
 * `products.admin.query` was the product search until 3.0.0-alpha.13 and is the standard query now. A body with
 * the search's own words is a call that still means the search: say so before anything is sent.
 */
export function checkNotSearch(fn, search, params, words) {
    if (!isObject(params))
        return;
    const found = words.filter((w) => params[w] !== undefined);
    if (found.length) {
        throw new SdkRenamedCallError(fn, search, `${fn} is the standard query (where, orderBy, select, count, groupBy, aggregates, expand); ${found.map((w) => '`' + w + '`').join(', ')} belong${found.length === 1 ? 's' : ''} to ${search}, which takes the same arguments this call was written with.`);
    }
}
