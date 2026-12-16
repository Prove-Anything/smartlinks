import type { ListResult } from "./types/list.js";
/**
 * Every item of a list, page by page, as an async iterator, with no upper limit. Give it a function that
 * fetches one page.
 *
 * @example
 * ```typescript
 * for await (const c of each((cursor) => contacts.admin.list({ collectionId: 'coll_123', limit: 100, cursor }))) {
 *   console.log(c.email)
 * }
 * ```
 */
export declare function each<T>(page: (cursor?: string) => Promise<ListResult<T>>): AsyncGenerator<T, void, void>;
/**
 * Every item of a list in one array, up to `max` items (default 10,000). At the limit it returns what it
 * has and throws nothing, so a mistake can't fetch a whole database: for a list that may be longer, raise
 * `max` on purpose or walk it with `each`.
 *
 * @example
 * ```typescript
 * const tags = await all((cursor) => tags.admin.list({ collectionId: 'coll_123', cursor }))
 * ```
 */
export declare function all<T>(page: (cursor?: string) => Promise<ListResult<T>>, opts?: {
    max?: number;
}): Promise<T[]>;
/**
 * The query string for a list: `?limit=…&cursor=…` plus the list's own filters, with the standard words
 * written the one way the API reads them (API version 2027-01):
 *
 * - `orderBy: [{ createdAt: 'desc' }, { name: 'asc' }]` → `orderBy=createdAt:desc,name:asc`
 * - a date range `createdAt: { gte, lte }` → `createdAt[gte]=…&createdAt[lte]=…` (a Date becomes ISO)
 * - `expand: ['items', 'facets']` → `expand=items,facets`
 * - any other array → the parameter repeated (`tags=a&tags=b`); a Date → ISO; undefined, null and '' are left out
 *
 * Returns '' when there is nothing to send. SDK-internal: every list function with options uses it.
 */
export declare function listQuery(params?: Record<string, any> | null): string;
