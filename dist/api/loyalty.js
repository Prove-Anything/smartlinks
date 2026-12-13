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
import { request, post, patch, del } from "../http.js";
import { listQuery } from "../list.js";
export var loyalty;
(function (loyalty) {
    // ── Admin — Schemes ───────────────────────────────────────────────────────────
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
    async function list(named) {
        checkArgs("loyalty.list({ collectionId, … })", arguments, false);
        const { collectionId } = named, params = __rest(named, ["collectionId"]);
        return request(`/admin/collection/${encodeURIComponent(collectionId)}/loyaltyScheme${listQuery(params)}`);
    }
    loyalty.list = list;
    async function get(schemeId, params) {
        checkArgs("loyalty.get(schemeId, { collectionId })", arguments, true);
        const { collectionId } = params;
        return request(`/admin/collection/${encodeURIComponent(collectionId)}/loyaltyScheme/${encodeURIComponent(schemeId)}`);
    }
    loyalty.get = get;
    async function create(params) {
        checkArgs("loyalty.create({ collectionId, … })", arguments, false);
        const { collectionId } = params, body = __rest(params, ["collectionId"]);
        return post(`/admin/collection/${encodeURIComponent(collectionId)}/loyaltyScheme`, body);
    }
    loyalty.create = create;
    async function update(schemeId, params) {
        checkArgs("loyalty.update(schemeId, { collectionId, … })", arguments, true);
        const { collectionId } = params, body = __rest(params, ["collectionId"]);
        return patch(`/admin/collection/${encodeURIComponent(collectionId)}/loyaltyScheme/${encodeURIComponent(schemeId)}`, body);
    }
    loyalty.update = update;
    async function remove(schemeId, params) {
        checkArgs("loyalty.remove(schemeId, { collectionId })", arguments, true);
        const { collectionId } = params;
        return del(`/admin/collection/${encodeURIComponent(collectionId)}/loyaltyScheme/${encodeURIComponent(schemeId)}`);
    }
    loyalty.remove = remove;
    // ── Admin — Earning Rules ─────────────────────────────────────────────────────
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
    async function listEarningRules(params) {
        checkArgs("loyalty.listEarningRules({ collectionId, schemeId, … })", arguments, false);
        const { collectionId, schemeId } = params, options = __rest(params, ["collectionId", "schemeId"]);
        return request(`/admin/collection/${encodeURIComponent(collectionId)}/loyaltyScheme/${encodeURIComponent(schemeId)}/earningRule${listQuery(options)}`);
    }
    loyalty.listEarningRules = listEarningRules;
    async function getEarningRule(ruleId, params) {
        checkArgs("loyalty.getEarningRule(ruleId, { collectionId, schemeId })", arguments, true);
        const { collectionId, schemeId } = params;
        return request(`/admin/collection/${encodeURIComponent(collectionId)}/loyaltyScheme/${encodeURIComponent(schemeId)}/earningRule/${encodeURIComponent(ruleId)}`);
    }
    loyalty.getEarningRule = getEarningRule;
    async function createEarningRule(params) {
        checkArgs("loyalty.createEarningRule({ collectionId, schemeId, … })", arguments, false);
        const { collectionId, schemeId } = params, body = __rest(params, ["collectionId", "schemeId"]);
        return post(`/admin/collection/${encodeURIComponent(collectionId)}/loyaltyScheme/${encodeURIComponent(schemeId)}/earningRule`, body);
    }
    loyalty.createEarningRule = createEarningRule;
    async function updateEarningRule(ruleId, params) {
        checkArgs("loyalty.updateEarningRule(ruleId, { collectionId, schemeId, … })", arguments, true);
        const { collectionId, schemeId } = params, body = __rest(params, ["collectionId", "schemeId"]);
        return patch(`/admin/collection/${encodeURIComponent(collectionId)}/loyaltyScheme/${encodeURIComponent(schemeId)}/earningRule/${encodeURIComponent(ruleId)}`, body);
    }
    loyalty.updateEarningRule = updateEarningRule;
    async function removeEarningRule(ruleId, params) {
        checkArgs("loyalty.removeEarningRule(ruleId, { collectionId, schemeId })", arguments, true);
        const { collectionId, schemeId } = params;
        return del(`/admin/collection/${encodeURIComponent(collectionId)}/loyaltyScheme/${encodeURIComponent(schemeId)}/earningRule/${encodeURIComponent(ruleId)}`);
    }
    loyalty.removeEarningRule = removeEarningRule;
    // ── Admin — Members ───────────────────────────────────────────────────────────
    /**
     * A scheme's members (admin), a page at a time (default 50, at most 200).
     *
     * @example
     * ```typescript
     * let page = await loyalty.listMembers({ collectionId: 'coll_123', schemeId, limit: 100 })
     * while (page.nextCursor) page = await loyalty.listMembers({ collectionId: 'coll_123', schemeId, limit: 100, cursor: page.nextCursor })
     * ```
     */
    async function listMembers(named) {
        checkArgs("loyalty.listMembers({ collectionId, schemeId, … })", arguments, false);
        const { collectionId, schemeId } = named, params = __rest(named, ["collectionId", "schemeId"]);
        return request(`/admin/collection/${encodeURIComponent(collectionId)}/loyaltyScheme/${encodeURIComponent(schemeId)}/member${listQuery(params)}`);
    }
    loyalty.listMembers = listMembers;
    async function getMember(contactId, params) {
        checkArgs("loyalty.getMember(contactId, { collectionId, schemeId })", arguments, true);
        const { collectionId, schemeId } = params;
        return request(`/admin/collection/${encodeURIComponent(collectionId)}/loyaltyScheme/${encodeURIComponent(schemeId)}/member/${encodeURIComponent(contactId)}`);
    }
    loyalty.getMember = getMember;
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
        checkArgs("loyalty.recordTransaction(contactId, { collectionId, schemeId, … })", arguments, true);
        const { collectionId, schemeId } = params, body = __rest(params, ["collectionId", "schemeId"]);
        return post(`/admin/collection/${encodeURIComponent(collectionId)}/loyaltyScheme/${encodeURIComponent(schemeId)}/member/${encodeURIComponent(contactId)}/transaction`, body);
    }
    loyalty.recordTransaction = recordTransaction;
    /**
     * One member's points transactions (admin), newest first, a page at a time.
     *
     * @example
     * ```typescript
     * const { items, nextCursor } = await loyalty.listMemberHistory({ collectionId: 'coll_123', schemeId, contactId, limit: 50 })
     * ```
     */
    async function listMemberHistory(named) {
        checkArgs("loyalty.listMemberHistory({ collectionId, schemeId, contactId, … })", arguments, false);
        const { collectionId, schemeId, contactId } = named, params = __rest(named, ["collectionId", "schemeId", "contactId"]);
        return request(`/admin/collection/${encodeURIComponent(collectionId)}/loyaltyScheme/${encodeURIComponent(schemeId)}/member/${encodeURIComponent(contactId)}/history${listQuery(params)}`);
    }
    loyalty.listMemberHistory = listMemberHistory;
    // ── Public ────────────────────────────────────────────────────────────────────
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
    async function publicList(params) {
        checkArgs("loyalty.publicList({ collectionId, … })", arguments, false);
        const { collectionId } = params, options = __rest(params, ["collectionId"]);
        return request(`/public/collection/${encodeURIComponent(collectionId)}/loyaltyScheme${listQuery(options)}`);
    }
    loyalty.publicList = publicList;
    /**
     * Get a single active scheme. No authentication required.
     */
    async function publicGet(schemeId, params) {
        checkArgs("loyalty.publicGet(schemeId, { collectionId })", arguments, true);
        const { collectionId } = params;
        return request(`/public/collection/${encodeURIComponent(collectionId)}/loyaltyScheme/${encodeURIComponent(schemeId)}`);
    }
    loyalty.publicGet = publicGet;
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
    async function publicListEarningRules(params) {
        checkArgs("loyalty.publicListEarningRules({ collectionId, schemeId, … })", arguments, false);
        const { collectionId, schemeId } = params, options = __rest(params, ["collectionId", "schemeId"]);
        return request(`/public/collection/${encodeURIComponent(collectionId)}/loyaltyScheme/${encodeURIComponent(schemeId)}/earningRule${listQuery(options)}`);
    }
    loyalty.publicListEarningRules = publicListEarningRules;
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
    async function publicListMine(params) {
        checkArgs("loyalty.publicListMine({ collectionId, … })", arguments, false);
        const { collectionId } = params, options = __rest(params, ["collectionId"]);
        return request(`/public/collection/${encodeURIComponent(collectionId)}/loyaltyScheme/me${listQuery(options)}`);
    }
    loyalty.publicListMine = publicListMine;
    /**
     * Get the authenticated caller's membership (balance + lifetimePoints)
     * on a specific scheme. Requires authentication.
     */
    async function publicGetMine(schemeId, params) {
        checkArgs("loyalty.publicGetMine(schemeId, { collectionId })", arguments, true);
        const { collectionId } = params;
        return request(`/public/collection/${encodeURIComponent(collectionId)}/loyaltyScheme/${encodeURIComponent(schemeId)}/member/me`);
    }
    loyalty.publicGetMine = publicGetMine;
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
    async function publicListMineHistory(named) {
        checkArgs("loyalty.publicListMineHistory({ collectionId, schemeId, … })", arguments, false);
        const { collectionId, schemeId } = named, params = __rest(named, ["collectionId", "schemeId"]);
        return request(`/public/collection/${encodeURIComponent(collectionId)}/loyaltyScheme/${encodeURIComponent(schemeId)}/member/me/history${listQuery(params)}`);
    }
    loyalty.publicListMineHistory = publicListMineHistory;
})(loyalty || (loyalty = {}));
