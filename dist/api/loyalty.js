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
// src/api/loyalty.ts
import { checkArgs } from "../args.js";
import { pickAdmin } from "../adminIf.js";
import { request, post, put, del } from "../http.js";
import { listQuery } from "../list.js";
/** Loyalty schemes: points, the rules that earn them, and members' balances. */
export var loyalty;
(function (loyalty) {
    // ── Public ────────────────────────────────────────────────────────────────────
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
    async function list(params) {
        checkArgs("loyalty.list({ collectionId, … })", arguments, false);
        const { collectionId } = params, options = __rest(params, ["collectionId"]);
        return request(`/public/collection/${encodeURIComponent(collectionId)}/loyaltyScheme${listQuery(options)}`);
    }
    loyalty.list = list;
    /**
     * Get a single active scheme. No authentication required.
     */
    async function get(schemeId, params) {
        checkArgs("loyalty.get(schemeId, { collectionId })", arguments, true);
        const { collectionId } = params;
        return request(`/public/collection/${encodeURIComponent(collectionId)}/loyaltyScheme/${encodeURIComponent(schemeId)}`);
    }
    loyalty.get = get;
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
    async function listEarningRules(params) {
        checkArgs("loyalty.listEarningRules({ collectionId, schemeId, … })", arguments, false);
        const { collectionId, schemeId } = params, options = __rest(params, ["collectionId", "schemeId"]);
        return request(`/public/collection/${encodeURIComponent(collectionId)}/loyaltyScheme/${encodeURIComponent(schemeId)}/earningRule${listQuery(options)}`);
    }
    loyalty.listEarningRules = listEarningRules;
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
    async function listMine(params) {
        checkArgs("loyalty.listMine({ collectionId, … })", arguments, false);
        const { collectionId } = params, options = __rest(params, ["collectionId"]);
        return request(`/public/collection/${encodeURIComponent(collectionId)}/loyaltyScheme/me${listQuery(options)}`);
    }
    loyalty.listMine = listMine;
    /**
     * Get the authenticated caller's membership (balance + lifetimePoints)
     * on a specific scheme. Requires authentication.
     */
    async function getMine(schemeId, params) {
        checkArgs("loyalty.getMine(schemeId, { collectionId })", arguments, true);
        const { collectionId } = params;
        return request(`/public/collection/${encodeURIComponent(collectionId)}/loyaltyScheme/${encodeURIComponent(schemeId)}/member/me`);
    }
    loyalty.getMine = getMine;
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
    async function listMineHistory(named) {
        checkArgs("loyalty.listMineHistory({ collectionId, schemeId, … })", arguments, false);
        const { collectionId, schemeId } = named, params = __rest(named, ["collectionId", "schemeId"]);
        return request(`/public/collection/${encodeURIComponent(collectionId)}/loyaltyScheme/${encodeURIComponent(schemeId)}/member/me/history${listQuery(params)}`);
    }
    loyalty.listMineHistory = listMineHistory;
    /**
     * The calls that need an admin sign-in: the business's own view and actions (Studio, an app's admin
     * screens, server functions). They fail for anyone else.
     */
    let admin;
    (function (admin) {
        // ── Admin — Schemes ───────────────────────────────────────────────────────────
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
        async function list(named) {
            checkArgs("loyalty.admin.list({ collectionId, … })", arguments, false);
            const { collectionId } = named, params = __rest(named, ["collectionId"]);
            return request(`/admin/collection/${encodeURIComponent(collectionId)}/loyaltyScheme${listQuery(params)}`);
        }
        admin.list = list;
        /** One loyalty scheme by id (admin only). */
        async function get(schemeId, params) {
            checkArgs("loyalty.admin.get(schemeId, { collectionId })", arguments, true);
            const { collectionId } = params;
            return request(`/admin/collection/${encodeURIComponent(collectionId)}/loyaltyScheme/${encodeURIComponent(schemeId)}`);
        }
        admin.get = get;
        /** Create a loyalty scheme (admin only). */
        async function create(params) {
            checkArgs("loyalty.admin.create({ collectionId, … })", arguments, false);
            const { collectionId } = params, body = __rest(params, ["collectionId"]);
            return post(`/admin/collection/${encodeURIComponent(collectionId)}/loyaltyScheme`, body);
        }
        admin.create = create;
        /**
         * Change a loyalty scheme: only the fields given (admin only).
         *
         * **Merges:** `data`, `owner` and `admin` are each merged into the stored one, key by key (one level); a list inside them, such as `data.levels`, is replaced whole.
         */
        async function update(schemeId, params) {
            checkArgs("loyalty.admin.update(schemeId, { collectionId, … })", arguments, true);
            const { collectionId } = params, body = __rest(params, ["collectionId"]);
            return put(`/admin/collection/${encodeURIComponent(collectionId)}/loyaltyScheme/${encodeURIComponent(schemeId)}`, body);
        }
        admin.update = update;
        /** Delete a loyalty scheme (admin only). */
        async function remove(schemeId, params) {
            checkArgs("loyalty.admin.remove(schemeId, { collectionId })", arguments, true);
            const { collectionId } = params;
            return del(`/admin/collection/${encodeURIComponent(collectionId)}/loyaltyScheme/${encodeURIComponent(schemeId)}`);
        }
        admin.remove = remove;
        // ── Admin — Earning Rules ─────────────────────────────────────────────────────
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
        async function listEarningRules(params) {
            checkArgs("loyalty.admin.listEarningRules({ collectionId, schemeId, … })", arguments, false);
            const { collectionId, schemeId } = params, options = __rest(params, ["collectionId", "schemeId"]);
            return request(`/admin/collection/${encodeURIComponent(collectionId)}/loyaltyScheme/${encodeURIComponent(schemeId)}/earningRule${listQuery(options)}`);
        }
        admin.listEarningRules = listEarningRules;
        /** One of a scheme's earning rules (admin only). */
        async function getEarningRule(ruleId, params) {
            checkArgs("loyalty.admin.getEarningRule(ruleId, { collectionId, schemeId })", arguments, true);
            const { collectionId, schemeId } = params;
            return request(`/admin/collection/${encodeURIComponent(collectionId)}/loyaltyScheme/${encodeURIComponent(schemeId)}/earningRule/${encodeURIComponent(ruleId)}`);
        }
        admin.getEarningRule = getEarningRule;
        /** Add an earning rule to a scheme (admin only). */
        async function createEarningRule(params) {
            checkArgs("loyalty.admin.createEarningRule({ collectionId, schemeId, … })", arguments, false);
            const { collectionId, schemeId } = params, body = __rest(params, ["collectionId", "schemeId"]);
            return post(`/admin/collection/${encodeURIComponent(collectionId)}/loyaltyScheme/${encodeURIComponent(schemeId)}/earningRule`, body);
        }
        admin.createEarningRule = createEarningRule;
        /**
         * Change an earning rule: only the fields given (admin only).
         *
         * **Merges:** `data` is merged into the stored one, key by key (one level). `conditions` is replaced whole.
         */
        async function updateEarningRule(ruleId, params) {
            checkArgs("loyalty.admin.updateEarningRule(ruleId, { collectionId, schemeId, … })", arguments, true);
            const { collectionId, schemeId } = params, body = __rest(params, ["collectionId", "schemeId"]);
            return put(`/admin/collection/${encodeURIComponent(collectionId)}/loyaltyScheme/${encodeURIComponent(schemeId)}/earningRule/${encodeURIComponent(ruleId)}`, body);
        }
        admin.updateEarningRule = updateEarningRule;
        /** Delete an earning rule (admin only). */
        async function removeEarningRule(ruleId, params) {
            checkArgs("loyalty.admin.removeEarningRule(ruleId, { collectionId, schemeId })", arguments, true);
            const { collectionId, schemeId } = params;
            return del(`/admin/collection/${encodeURIComponent(collectionId)}/loyaltyScheme/${encodeURIComponent(schemeId)}/earningRule/${encodeURIComponent(ruleId)}`);
        }
        admin.removeEarningRule = removeEarningRule;
        // ── Admin — Members ───────────────────────────────────────────────────────────
        /**
         * A scheme's members (admin), a page at a time (default 50, at most 200).
         *
         * @example
         * ```typescript
         * let page = await loyalty.admin.listMembers({ collectionId: 'coll_123', schemeId, limit: 100 })
         * while (page.nextCursor) page = await loyalty.admin.listMembers({ collectionId: 'coll_123', schemeId, limit: 100, cursor: page.nextCursor })
         * ```
         */
        async function listMembers(named) {
            checkArgs("loyalty.admin.listMembers({ collectionId, schemeId, … })", arguments, false);
            const { collectionId, schemeId } = named, params = __rest(named, ["collectionId", "schemeId"]);
            return request(`/admin/collection/${encodeURIComponent(collectionId)}/loyaltyScheme/${encodeURIComponent(schemeId)}/member${listQuery(params)}`);
        }
        admin.listMembers = listMembers;
        /** One contact's membership of a scheme, with their balance (admin only). */
        async function getMember(contactId, params) {
            checkArgs("loyalty.admin.getMember(contactId, { collectionId, schemeId })", arguments, true);
            const { collectionId, schemeId } = params;
            return request(`/admin/collection/${encodeURIComponent(collectionId)}/loyaltyScheme/${encodeURIComponent(schemeId)}/member/${encodeURIComponent(contactId)}`);
        }
        admin.getMember = getMember;
        // ── Admin — Transactions ──────────────────────────────────────────────────────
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
        async function recordTransaction(contactId, params) {
            checkArgs("loyalty.admin.recordTransaction(contactId, { collectionId, schemeId, … })", arguments, true);
            const { collectionId, schemeId } = params, body = __rest(params, ["collectionId", "schemeId"]);
            return post(`/admin/collection/${encodeURIComponent(collectionId)}/loyaltyScheme/${encodeURIComponent(schemeId)}/member/${encodeURIComponent(contactId)}/transaction`, body);
        }
        admin.recordTransaction = recordTransaction;
        /**
         * One member's points transactions (admin), newest first, a page at a time.
         *
         * @example
         * ```typescript
         * const { items, nextCursor } = await loyalty.admin.listMemberHistory({ collectionId: 'coll_123', schemeId, contactId, limit: 50 })
         * ```
         */
        async function listMemberHistory(named) {
            checkArgs("loyalty.admin.listMemberHistory({ collectionId, schemeId, contactId, … })", arguments, false);
            const { collectionId, schemeId, contactId } = named, params = __rest(named, ["collectionId", "schemeId", "contactId"]);
            return request(`/admin/collection/${encodeURIComponent(collectionId)}/loyaltyScheme/${encodeURIComponent(schemeId)}/member/${encodeURIComponent(contactId)}/history${listQuery(params)}`);
        }
        admin.listMemberHistory = listMemberHistory;
    })(admin = loyalty.admin || (loyalty.admin = {}));
    function adminIf(isAdmin) {
        return pickAdmin('loyalty', isAdmin, admin, loyalty);
    }
    loyalty.adminIf = adminIf;
})(loyalty || (loyalty = {}));
