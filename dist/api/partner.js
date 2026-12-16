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
import { checkArgs } from "../args.js";
import { request, post } from "../http.js";
import { listQuery } from "../list.js";
/**
 * Partners: organisations above collections (FanConnect, Zenith Coins, …) that own NFC claim sets and
 * assign their tags into collections their people administer. Partners and their members are set up by
 * SmartLinks staff; these calls are what a partner's people use. Ranges inside a partner's sets:
 * claimSets.ranges.* with scope { partnerId }.
 */
export var partners;
(function (partners) {
    /**
     * The calls that need an admin sign-in: the business's own view and actions (Studio, an app's admin
     * screens, server functions). They fail for anyone else.
     */
    let admin;
    (function (admin) {
        /**
         * The partners you belong to, with your role in each. Returns `{ items, nextCursor }`: the partners are
         * in `items` (empty for everyone else). A page at a time (`limit` and `cursor`; 50 unless you say
         * otherwise).
         *
         * @example
         * ```typescript
         * let page = await partners.admin.list()
         * while (page.nextCursor) page = await partners.admin.list({ cursor: page.nextCursor })
         * ```
         */
        async function list(options = {}) {
            return request(`/admin/partner${listQuery(options)}`);
        }
        admin.list = list;
        /** One partner (owners also see its members). */
        async function get(partnerId) {
            return request(`/admin/partner/${encodeURIComponent(partnerId)}`);
        }
        admin.get = get;
        /**
         * The partner's claim sets. Returns `{ items, nextCursor }`: the sets are in `items`. A page at a time
         * (`limit` and `cursor`; 50 unless you say otherwise).
         *
         * @example
         * ```typescript
         * let page = await partners.admin.claimSets(partnerId)
         * while (page.nextCursor) page = await partners.admin.claimSets(partnerId, { cursor: page.nextCursor })
         * ```
         */
        async function claimSets(partnerId, options = {}) {
            return request(`/admin/partner/${encodeURIComponent(partnerId)}/claimSet${listQuery(options)}`);
        }
        admin.claimSets = claimSets;
        /** One of the partner's claim sets. */
        async function getClaimSet(claimSetId, params) {
            checkArgs("partners.admin.getClaimSet(claimSetId, { partnerId })", arguments, true);
            const { partnerId } = params;
            return request(`/admin/partner/${encodeURIComponent(partnerId)}/claimSet/${encodeURIComponent(claimSetId)}`);
        }
        admin.getClaimSet = getClaimSet;
        /** A new claim set for the partner, on one of its tap domains (owners and admins). */
        async function createClaimSet(named) {
            checkArgs("partners.admin.createClaimSet({ partnerId, … })", arguments, false);
            const { partnerId } = named, params = __rest(named, ["partnerId"]);
            return post(`/admin/partner/${encodeURIComponent(partnerId)}/claimSet`, params);
        }
        admin.createClaimSet = createClaimSet;
        /**
         * Find a tag across the partner's sets by its chip UID (8 or 14 hex) or its code (printed or bare).
         * Returns `{ items, nextCursor }`: `items` has one hit for each of the partner's sets the tag is in
         * (usually one; none if the tag isn't the partner's). Never returns keys. A look-up is never paged: every
         * hit comes back in the one answer.
         *
         * @example
         * ```typescript
         * const { items: hits } = await partners.admin.resolveTags({ partnerId, uid: '04A1B2C3D4E5F6' })
         * ```
         */
        async function resolveTags(params) {
            checkArgs("partners.admin.resolveTags({ partnerId, … })", arguments, false);
            const { partnerId } = params, query = __rest(params, ["partnerId"]);
            return request(`/admin/partner/${encodeURIComponent(partnerId)}/tags/lookup${listQuery(query)}`);
        }
        admin.resolveTags = resolveTags;
        /**
         * What phones reported about one chip (errors.admin.report with entityType 'tag'), newest first: a tag that
         * failed to program or register, with the host's NFC log in context. For a chip in the partner's sets,
         * or attempts that named one of them. Returns `{ items, nextCursor }`: the latest reports are in
         * `items` (ten unless `limit` says otherwise); `cursor` is the previous page's `nextCursor`.
         *
         * @example
         * ```typescript
         * const { items: attempts } = await partners.admin.tagAttempts({ partnerId, uid: '04A1B2C3D4E5F6', limit: 20 })
         * ```
         */
        async function tagAttempts(params) {
            checkArgs("partners.admin.tagAttempts({ partnerId, uid, … })", arguments, false);
            const { partnerId, uid } = params, options = __rest(params, ["partnerId", "uid"]);
            return request(`/admin/partner/${encodeURIComponent(partnerId)}/tags/attempts${listQuery(Object.assign({ uid }, options))}`);
        }
        admin.tagAttempts = tagAttempts;
    })(admin = partners.admin || (partners.admin = {}));
})(partners || (partners = {}));
