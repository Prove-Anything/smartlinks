import type { LoyaltyScheme, LoyaltyMember, LoyaltyTransaction, LoyaltyEarningRule, LoyaltySchemeWithMembership, LoyaltyTransactionResult, CreateLoyaltySchemeBody, UpdateLoyaltySchemeBody, CreateLoyaltyEarningRuleBody, UpdateLoyaltyEarningRuleBody, RecordLoyaltyTransactionBody } from "../types/loyalty.js";
import type { ListResult, ListOptions } from "../types/list.js";
import type { Deleted } from "../types/common.js";
export declare namespace loyalty {
    /**
     * The collection's loyalty schemes (admin), a page at a time. Page with `limit` (50 unless you
     * say) and `cursor`. Pass `includeDeleted: true` to include deleted schemes.
     *
     * @example
     * ```typescript
     * let page = await loyalty.list({ collectionId: 'coll_123', limit: 50 })
     * while (page.nextCursor) page = await loyalty.list({ collectionId: 'coll_123', limit: 50, cursor: page.nextCursor })
     * ```
     */
    function list(named: {
        collectionId: string;
    } & (ListOptions & {
        includeDeleted?: boolean;
    })): Promise<ListResult<LoyaltyScheme>>;
    function get(schemeId: string, params: {
        collectionId: string;
    }): Promise<LoyaltyScheme>;
    function create(params: {
        collectionId: string;
    } & CreateLoyaltySchemeBody): Promise<LoyaltyScheme>;
    function update(schemeId: string, params: {
        collectionId: string;
    } & UpdateLoyaltySchemeBody): Promise<LoyaltyScheme>;
    function remove(schemeId: string, params: {
        collectionId: string;
    }): Promise<Deleted>;
    /**
     * A scheme's earning rules (admin), a page at a time. Page with `limit` (50 unless you say) and
     * `cursor`.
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
    function getEarningRule(ruleId: string, params: {
        collectionId: string;
        schemeId: string;
    }): Promise<LoyaltyEarningRule>;
    function createEarningRule(params: {
        collectionId: string;
        schemeId: string;
    } & CreateLoyaltyEarningRuleBody): Promise<LoyaltyEarningRule>;
    function updateEarningRule(ruleId: string, params: {
        collectionId: string;
        schemeId: string;
    } & UpdateLoyaltyEarningRuleBody): Promise<LoyaltyEarningRule>;
    function removeEarningRule(ruleId: string, params: {
        collectionId: string;
        schemeId: string;
    }): Promise<Deleted>;
    /**
     * A scheme's members (admin), a page at a time (default 50, at most 200).
     *
     * @example
     * ```typescript
     * let page = await loyalty.listMembers({ collectionId: 'coll_123', schemeId, limit: 100 })
     * while (page.nextCursor) page = await loyalty.listMembers({ collectionId: 'coll_123', schemeId, limit: 100, cursor: page.nextCursor })
     * ```
     */
    function listMembers(named: {
        collectionId: string;
        schemeId: string;
    } & ListOptions): Promise<ListResult<LoyaltyMember>>;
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
    } & RecordLoyaltyTransactionBody): Promise<LoyaltyTransactionResult>;
    /**
     * One member's points transactions (admin), newest first, a page at a time.
     *
     * @example
     * ```typescript
     * const { items, nextCursor } = await loyalty.listMemberHistory({ collectionId: 'coll_123', schemeId, contactId, limit: 50 })
     * ```
     */
    function listMemberHistory(named: {
        collectionId: string;
        schemeId: string;
        contactId: string;
    } & ListOptions): Promise<ListResult<LoyaltyTransaction>>;
    /**
     * List active schemes for a collection, a page at a time. No authentication required. Page with
     * `limit` (50 unless you say) and `cursor`.
     *
     * @example
     * ```typescript
     * let page = await loyalty.publicList({ collectionId: 'coll_123', limit: 50 })
     * while (page.nextCursor) page = await loyalty.publicList({ collectionId: 'coll_123', limit: 50, cursor: page.nextCursor })
     * ```
     */
    function publicList(params: {
        collectionId: string;
    } & ListOptions): Promise<ListResult<LoyaltyScheme>>;
    /**
     * Get a single active scheme. No authentication required.
     */
    function publicGet(schemeId: string, params: {
        collectionId: string;
    }): Promise<LoyaltyScheme>;
    /**
     * List active earning rules for a scheme — useful for showing "how to earn"
     * in a loyalty UI. No authentication required. A page at a time: page with `limit` (50 unless you
     * say) and `cursor`.
     *
     * @example
     * ```typescript
     * let page = await loyalty.publicListEarningRules({ collectionId: 'coll_123', schemeId, limit: 50 })
     * while (page.nextCursor) page = await loyalty.publicListEarningRules({ collectionId: 'coll_123', schemeId, limit: 50, cursor: page.nextCursor })
     * ```
     */
    function publicListEarningRules(params: {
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
     * let page = await loyalty.publicListMine({ collectionId: 'coll_123' })
     * for (const scheme of page.items) console.log(scheme.name, scheme.member?.balance ?? 0)
     * while (page.nextCursor) page = await loyalty.publicListMine({ collectionId: 'coll_123', cursor: page.nextCursor })
     * ```
     */
    function publicListMine(params: {
        collectionId: string;
    } & ListOptions): Promise<ListResult<LoyaltySchemeWithMembership>>;
    /**
     * Get the authenticated caller's membership (balance + lifetimePoints)
     * on a specific scheme. Requires authentication.
     */
    function publicGetMine(schemeId: string, params: {
        collectionId: string;
    }): Promise<LoyaltyMember>;
    /**
     * Get the authenticated caller's transaction history on a specific scheme.
     * Ordered newest first, a page at a time. Requires authentication.
     *
     * @example
     * ```typescript
     * let page = await loyalty.publicListMineHistory({ collectionId: 'coll_123', schemeId, limit: 20 })
     * while (page.nextCursor) page = await loyalty.publicListMineHistory({ collectionId: 'coll_123', schemeId, limit: 20, cursor: page.nextCursor })
     * ```
     */
    function publicListMineHistory(named: {
        collectionId: string;
        schemeId: string;
    } & ListOptions): Promise<ListResult<LoyaltyTransaction>>;
}
