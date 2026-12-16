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
import { request, post, put, del } from "../http.js";
import { listQuery } from "../list.js";
import { pickAdmin } from "../adminIf.js";
/**
 * Saved conditions: named rule sets kept per collection (e.g. "UK only", "In the stadium"), so the same rule can be
 * reused by id. They're checked on the device with `utils.validateCondition({ conditionId, collection })`, which
 * loads a saved condition through `conditions.get` by itself.
 *
 * - Anyone can read a collection's saved conditions (`list`, `get`): they decide what a page shows.
 * - Admins create and change them (`create`, `update`, `remove`).
 */
export var conditions;
(function (conditions) {
    const pub = (collectionId) => `/public/collection/${encodeURIComponent(collectionId)}/condition`;
    const adm = (collectionId) => `/admin/collection/${encodeURIComponent(collectionId)}/condition`;
    /**
     * The collection's saved conditions (removed ones left out), a page at a time. Page with `limit`
     * (50 unless you say) and `cursor`.
     *
     * @example
     * ```typescript
     * let page = await conditions.list({ collectionId: 'coll_123' })
     * page.items.map(c => c.title) // ["UK only", "In the stadium"]
     * while (page.nextCursor) page = await conditions.list({ collectionId: 'coll_123', cursor: page.nextCursor })
     * ```
     */
    async function list(params) {
        checkArgs("conditions.list({ collectionId, … })", arguments, false);
        const { collectionId } = params, options = __rest(params, ["collectionId"]);
        return _list(false, collectionId, options);
    }
    conditions.list = list;
    async function _list(admin, collectionId, options = {}) {
        return request(`${admin ? adm(collectionId) : pub(collectionId)}${listQuery(options)}`);
    }
    /**
     * One saved condition. Public reads 404 for a removed one; an admin read returns it with `deleted: true`.
     *
     * @example
     * ```typescript
     * const ukOnly = await conditions.get('nfCmuWDY', { collectionId: 'coll_123' })
     * ```
     */
    async function get(conditionId, params) {
        checkArgs("conditions.get(conditionId, { collectionId })", arguments, true);
        const { collectionId } = params;
        return _get(false, collectionId, conditionId);
    }
    conditions.get = get;
    async function _get(admin, collectionId, conditionId) {
        return request(`${admin ? adm(collectionId) : pub(collectionId)}/${encodeURIComponent(conditionId)}`);
    }
    /**
     * The same calls through the admin route: the business's own view and actions (Studio, an app's
     * admin screens, server functions). Needs an admin sign-in. The plain functions above are the public ones.
     */
    let admin;
    (function (admin) {
        /** {@link conditions.list} through the admin route. */
        async function list(params) {
            checkArgs("conditions.admin.list({ collectionId, … })", arguments, false);
            const { collectionId } = params, options = __rest(params, ["collectionId"]);
            return _list(true, collectionId, options);
        }
        admin.list = list;
        /** {@link conditions.get} through the admin route. */
        async function get(conditionId, params) {
            checkArgs("conditions.admin.get(conditionId, { collectionId })", arguments, true);
            const { collectionId } = params;
            return _get(true, collectionId, conditionId);
        }
        admin.get = get;
        /**
         * Save a new condition (admin).
         *
         * @example
         * ```typescript
         * const c = await conditions.admin.create({
         *   collectionId: 'coll_123',
         *   title: 'UK only',
         *   type: 'and',
         *   conditions: [{ type: 'country', countries: ['GB'], contains: true }],
         * })
         * ```
         */
        async function create(params) {
            checkArgs("conditions.admin.create({ collectionId, … })", arguments, false);
            const { collectionId } = params, data = __rest(params, ["collectionId"]);
            return post(adm(collectionId), data);
        }
        admin.create = create;
        /** Change a saved condition (admin). Send the fields to change; `conditions` is replaced whole. */
        async function update(conditionId, params) {
            checkArgs("conditions.admin.update(conditionId, { collectionId, … })", arguments, true);
            const { collectionId } = params, data = __rest(params, ["collectionId"]);
            return put(`${adm(collectionId)}/${encodeURIComponent(conditionId)}`, data);
        }
        admin.update = update;
        /** Remove a saved condition (admin). It's kept, marked deleted, and passes for everyone from then on. */
        async function remove(conditionId, params) {
            checkArgs("conditions.admin.remove(conditionId, { collectionId })", arguments, true);
            const { collectionId } = params;
            return del(`${adm(collectionId)}/${encodeURIComponent(conditionId)}`);
        }
        admin.remove = remove;
    })(admin = conditions.admin || (conditions.admin = {}));
    function adminIf(isAdmin) {
        return pickAdmin('conditions', isAdmin, admin, conditions);
    }
    conditions.adminIf = adminIf;
})(conditions || (conditions = {}));
