import { Lot, AdminLot, LotInput, LotUpdateInput, LotListOptions, ResolveLotResult, LotProductSummary } from "../types/lots.js";
import type { ListResult, ListOptions } from "../types/list.js";
import type { Deleted } from "../types/common.js";
/**
 * Lots — collection-scoped production groupings that span one or more products.
 * Writes and admin reads hit `/admin/collection/:cid/lots`; the `public*` reads hit
 * `/public/collection/:cid/lots` for cross-app consumers. Admin vs public is the path
 * prefix (auth is the ambient bearer token); there is no `admin` flag in this SDK.
 */
export declare namespace lots {
    /**
     * List lots from a public context (summary rows), a page at a time. Filter by `status`, search text
     * (`q`), or containing `productId`; page with `limit` (default 50) and `cursor`.
     *
     * @example
     * ```typescript
     * const { items, nextCursor } = await lots.list({ collectionId: 'coll_123', productId: 'prod_789', limit: 50 })
     * ```
     */
    function list(named: {
        collectionId: string;
    } & Omit<LotListOptions, 'includeDeleted'>): Promise<ListResult<Lot>>;
    /** One lot by id, as a visitor sees it (public). */
    function get(lotId: string, params: {
        collectionId: string;
    }): Promise<Lot>;
    /** One lot by its lot number, as a visitor sees it (public). */
    function getByNumber(lotNumber: string, params: {
        collectionId: string;
    }): Promise<Lot>;
    /**
     * A lot's member products (summaries) from a public context, a page at a time.
     *
     * @example
     * ```typescript
     * const { items, nextCursor, count } = await lots.listProducts({ collectionId: 'coll_123', lotId, limit: 50 })
     * ```
     */
    function listProducts(params: {
        collectionId: string;
        lotId: string;
    } & ListOptions): Promise<ListResult<LotProductSummary>>;
    /**
     * The calls that need an admin sign-in: the business's own view and actions (Studio, an app's admin
     * screens, server functions). They fail for anyone else.
     */
    namespace admin {
        /** Create a lot (resolves its selector into members). */
        function create(params: {
            collectionId: string;
        } & LotInput): Promise<AdminLot>;
        /**
         * List lots (summary rows; `payload`/`productIds` omitted), a page at a time. Filter by `status`, search
         * text (`q`), or containing `productId`; page with `limit` (default 50) and `cursor`.
         *
         * @example
         * ```typescript
         * let page = await lots.admin.list({ collectionId: 'coll_123', status: 'open', q: 'spring', limit: 50 })
         * while (page.nextCursor) {
         *   page = await lots.admin.list({ collectionId: 'coll_123', status: 'open', q: 'spring', limit: 50, cursor: page.nextCursor })
         * }
         * ```
         */
        function list(named: {
            collectionId: string;
        } & LotListOptions): Promise<ListResult<AdminLot>>;
        /** Get the full lot record. Pass `{ includeDeleted: true }` to fetch a soft-deleted one. */
        function get(lotId: string, params: {
            collectionId: string;
        } & {
            includeDeleted?: boolean;
        }): Promise<AdminLot>;
        /** Look up a lot by its number (case-insensitive) — used by scan/resolver flows. */
        function getByNumber(lotNumber: string, params: {
            collectionId: string;
        } & {
            includeDeleted?: boolean;
        }): Promise<AdminLot>;
        /** Update a lot. Re-resolves members if the selector changed (response then carries `diff`). */
        function update(lotId: string, params: {
            collectionId: string;
        } & LotUpdateInput): Promise<AdminLot>;
        /**
         * Soft-delete a lot — recoverable, and frees its `lotNumber` for reuse. Distinct from
         * {@link archive}. Hidden from reads unless `{ includeDeleted: true }`; undo with {@link restore}.
         */
        function remove(lotId: string, params: {
            collectionId: string;
        }): Promise<Deleted>;
        /** Archive a lot — a live lifecycle state (stays visible, keeps its number). Not a delete. */
        function archive(lotId: string, params: {
            collectionId: string;
        }): Promise<{
            success: boolean;
        }>;
        /** Restore a soft-deleted lot. Rejects (409) if a live lot now uses the same number. */
        function restore(lotId: string, params: {
            collectionId: string;
        }): Promise<AdminLot>;
        /** Re-resolve members from the current selector; returns the lot + a member diff. */
        function resolve(params: {
            collectionId: string;
            lotId: string;
        }): Promise<ResolveLotResult>;
        /**
         * A lot's member products (summaries), a page at a time. `count` is how many members there are in all.
         *
         * @example
         * ```typescript
         * let page = await lots.admin.listProducts({ collectionId: 'coll_123', lotId, limit: 50 })
         * while (page.nextCursor) page = await lots.admin.listProducts({ collectionId: 'coll_123', lotId, limit: 50, cursor: page.nextCursor })
         * ```
         */
        function listProducts(params: {
            collectionId: string;
            lotId: string;
        } & ListOptions): Promise<ListResult<LotProductSummary>>;
    }
    /**
     * The admin functions or the public ones, by the `isAdmin` the host passed in:
     * `lots.adminIf(isAdmin).get(…)`. Always admin is `lots.admin.get(…)`; always public is
     * `lots.get(…)`. Only functions both have can be called through it. It makes no request.
     */
    function adminIf(isAdmin: true): typeof admin;
    function adminIf(isAdmin: false): typeof lots;
    function adminIf(isAdmin: boolean): typeof admin | typeof lots;
}
