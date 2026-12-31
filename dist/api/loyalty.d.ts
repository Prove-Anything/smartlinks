import type { AdminLoyaltyScheme, LoyaltyScheme, LoyaltyMember, LoyaltyTransaction, AdminLoyaltyEarningRule, LoyaltyEarningRule, LoyaltySchemeWithMembership, LoyaltyTransactionResult, LoyaltySchemeInput, LoyaltySchemeUpdateInput, LoyaltyEarningRuleInput, LoyaltyEarningRuleUpdateInput, RecordLoyaltyTransactionInput } from "../types/loyalty.js";
import type { ListResult, ListOptions } from "../types/list.js";
import type { Deleted } from "../types/common.js";
/** Loyalty schemes: points, the rules that earn them, and members' balances. */
export declare namespace loyalty {
    /**
     * List active schemes for a collection, a page at a time. No authentication required. Page with
     * `limit` (50 unless you say) and `cursor`.
     *
     * @example
     * ```typescript
     * let page = await loyalty.list({ collectionId: 'coll_123', limit: 50 })
     * while (page.nextCursor) page = await loyalty.list({ collectionId: 'coll_123', limit: 50, cursor: page.nextCursor })
     * ```
     */
    function list(params: {
        collectionId: string;
    } & ListOptions): Promise<ListResult<LoyaltyScheme>>;
    /**
     * Get a single active scheme. No authentication required.
     */
    function get(schemeId: string, params: {
        collectionId: string;
    }): Promise<LoyaltyScheme>;
    /**
     * List active earning rules for a scheme — useful for showing "how to earn"
     * in a loyalty UI. No authentication required. A page at a time: page with `limit` (50 unless you
     * say) and `cursor`.
     *
     * @example
     * ```typescript
     * let page = await loyalty.listEarningRules({ collectionId: 'coll_123', schemeId, limit: 50 })
     * while (page.nextCursor) page = await loyalty.listEarningRules({ collectionId: 'coll_123', schemeId, limit: 50, cursor: page.nextCursor })
     * ```
     */
    function listEarningRules(params: {
        collectionId: string;
        schemeId: string;
    } & ListOptions): Promise<ListResult<LoyaltyEarningRule>>;
    /**
     * Get all active schemes with the caller's membership embedded in each.
     *
     * This is the primary entry point for a loyalty widget — one call gives
     * you everything needed to render a user's loyalty status across all
     * programs in a collection.
     *
     * - Authenticated: `member` is populated with balance + lifetimePoints
     *   (or null if not yet enrolled in that scheme)
     * - Unauthenticated: `member` is null on all schemes
     *
     * A page at a time: page with `limit` (50 unless you say) and `cursor`.
     *
     * @example
     * ```typescript
     * let page = await loyalty.listMine({ collectionId: 'coll_123' })
     * for (const scheme of page.items) console.log(scheme.name, scheme.member?.balance ?? 0)
     * while (page.nextCursor) page = await loyalty.listMine({ collectionId: 'coll_123', cursor: page.nextCursor })
     * ```
     */
    function listMine(params: {
        collectionId: string;
    } & ListOptions): Promise<ListResult<LoyaltySchemeWithMembership>>;
    /**
     * Get the authenticated caller's membership (balance + lifetimePoints)
     * on a specific scheme. Requires authentication.
     */
    function getMine(schemeId: string, params: {
        collectionId: string;
    }): Promise<LoyaltyMember>;
    /**
     * Get the authenticated caller's transaction history on a specific scheme.
     * Ordered newest first, a page at a time. Requires authentication.
     *
     * @example
     * ```typescript
     * let page = await loyalty.listMineHistory({ collectionId: 'coll_123', schemeId, limit: 20 })
     * while (page.nextCursor) page = await loyalty.listMineHistory({ collectionId: 'coll_123', schemeId, limit: 20, cursor: page.nextCursor })
     * ```
     */
    function listMineHistory(named: {
        collectionId: string;
        schemeId: string;
    } & ListOptions): Promise<ListResult<LoyaltyTransaction>>;
    /**
     * The calls that need an admin sign-in: the business's own view and actions (Studio, an app's admin
     * screens, server functions). They fail for anyone else.
     */
    namespace admin {
        /**
         * The collection's loyalty schemes (admin), a page at a time. Page with `limit` (50 unless you
         * say) and `cursor`. Pass `includeDeleted: true` to include deleted schemes.
         *
         * @example
         * ```typescript
         * let page = await loyalty.admin.list({ collectionId: 'coll_123', limit: 50 })
         * while (page.nextCursor) page = await loyalty.admin.list({ collectionId: 'coll_123', limit: 50, cursor: page.nextCursor })
         * ```
         */
        function list(named: {
            collectionId: string;
        } & (ListOptions & {
            includeDeleted?: boolean;
        })): Promise<ListResult<AdminLoyaltyScheme>>;
        /** One loyalty scheme by id (admin only). */
        function get(schemeId: string, params: {
            collectionId: string;
        }): Promise<AdminLoyaltyScheme>;
        /** Create a loyalty scheme (admin only). */
        function create(params: {
            collectionId: string;
        } & LoyaltySchemeInput): Promise<AdminLoyaltyScheme>;
        /**
         * Change a loyalty scheme: only the fields given (admin only).
         *
         * **Merges:** `data`, `owner` and `admin` are each merged into the stored one, key by key (one level); a list inside them, such as `data.levels`, is replaced whole.
         */
        function update(schemeId: string, params: {
            collectionId: string;
        } & LoyaltySchemeUpdateInput): Promise<AdminLoyaltyScheme>;
        /** Delete a loyalty scheme (admin only). */
        function remove(schemeId: string, params: {
            collectionId: string;
        }): Promise<Deleted>;
        /**
         * A scheme's earning rules (admin), a page at a time. Page with `limit` (50 unless you say) and
         * `cursor`.
         *
         * @example
         * ```typescript
         * let page = await loyalty.admin.listEarningRules({ collectionId: 'coll_123', schemeId, limit: 50 })
         * while (page.nextCursor) page = await loyalty.admin.listEarningRules({ collectionId: 'coll_123', schemeId, limit: 50, cursor: page.nextCursor })
         * ```
         */
        function listEarningRules(params: {
            collectionId: string;
            schemeId: string;
        } & ListOptions): Promise<ListResult<AdminLoyaltyEarningRule>>;
        /** One of a scheme's earning rules (admin only). */
        function getEarningRule(ruleId: string, params: {
            collectionId: string;
            schemeId: string;
        }): Promise<AdminLoyaltyEarningRule>;
        /** Add an earning rule to a scheme (admin only). */
        function createEarningRule(params: {
            collectionId: string;
            schemeId: string;
        } & LoyaltyEarningRuleInput): Promise<AdminLoyaltyEarningRule>;
        /**
         * Change an earning rule: only the fields given (admin only).
         *
         * **Merges:** `data` is merged into the stored one, key by key (one level). `conditions` is replaced whole.
         */
        function updateEarningRule(ruleId: string, params: {
            collectionId: string;
            schemeId: string;
        } & LoyaltyEarningRuleUpdateInput): Promise<AdminLoyaltyEarningRule>;
        /** Delete an earning rule (admin only). */
        function removeEarningRule(ruleId: string, params: {
            collectionId: string;
            schemeId: string;
        }): Promise<Deleted>;
        /**
         * A scheme's members (admin), a page at a time (default 50, at most 200).
         *
         * @example
         * ```typescript
         * let page = await loyalty.admin.listMembers({ collectionId: 'coll_123', schemeId, limit: 100 })
         * while (page.nextCursor) page = await loyalty.admin.listMembers({ collectionId: 'coll_123', schemeId, limit: 100, cursor: page.nextCursor })
         * ```
         */
        function listMembers(named: {
            collectionId: string;
            schemeId: string;
        } & ListOptions): Promise<ListResult<LoyaltyMember>>;
        /** One contact's membership of a scheme, with their balance (admin only). */
        function getMember(contactId: string, params: {
            collectionId: string;
            schemeId: string;
        }): Promise<LoyaltyMember>;
        /**
         * Manually award or deduct points for a contact.
         *
         * - `points` must be a non-zero integer
         * - Positive = award, negative = deduct
         * - Deducting below zero returns HTTP 422 `INSUFFICIENT_BALANCE`
         * - Supply `idempotencyKey` to safely retry without double-crediting
         *
         * Points earned via interaction events are awarded automatically by the
         * server — this endpoint is for manual adjustments and admin overrides.
         */
        function recordTransaction(contactId: string, params: {
            collectionId: string;
            schemeId: string;
        } & RecordLoyaltyTransactionInput): Promise<LoyaltyTransactionResult>;
        /**
         * One member's points transactions (admin), newest first, a page at a time.
         *
         * @example
         * ```typescript
         * const { items, nextCursor } = await loyalty.admin.listMemberHistory({ collectionId: 'coll_123', schemeId, contactId, limit: 50 })
         * ```
         */
        function listMemberHistory(named: {
            collectionId: string;
            schemeId: string;
            contactId: string;
        } & ListOptions): Promise<ListResult<LoyaltyTransaction>>;
    }
    /**
     * The admin functions or the public ones, by the `isAdmin` the host passed in:
     * `loyalty.adminIf(isAdmin).get(…)`. Always admin is `loyalty.admin.get(…)`; always public is
     * `loyalty.get(…)`. Only functions both have can be called through it. It makes no request.
     */
    function adminIf(isAdmin: true): typeof admin;
    function adminIf(isAdmin: false): typeof loyalty;
    function adminIf(isAdmin: boolean): typeof admin | typeof loyalty;
}
