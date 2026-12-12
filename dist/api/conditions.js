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
     * let page = await conditions.list('coll_123')
     * page.items.map(c => c.title) // ["UK only", "In the stadium"]
     * while (page.nextCursor) page = await conditions.list('coll_123', false, { cursor: page.nextCursor })
     * ```
     */
    async function list(collectionId, options = {}) {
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
     * const ukOnly = await conditions.get('coll_123', 'nfCmuWDY')
     * ```
     */
    async function get(collectionId, conditionId) {
        return _get(false, collectionId, conditionId);
    }
    conditions.get = get;
    async function _get(admin, collectionId, conditionId) {
        return request(`${admin ? adm(collectionId) : pub(collectionId)}/${encodeURIComponent(conditionId)}`);
    }
    /**
     * Save a new condition (admin).
     *
     * @example
     * ```typescript
     * const c = await conditions.create('coll_123', {
     *   title: 'UK only',
     *   type: 'and',
     *   conditions: [{ type: 'country', countries: ['GB'], contains: true }],
     * })
     * ```
     */
    async function create(collectionId, data) {
        return post(adm(collectionId), data);
    }
    conditions.create = create;
    /** Change a saved condition (admin). Send the fields to change; `conditions` is replaced whole. */
    async function update(collectionId, conditionId, data) {
        return put(`${adm(collectionId)}/${encodeURIComponent(conditionId)}`, data);
    }
    conditions.update = update;
    /** Remove a saved condition (admin). It's kept, marked deleted, and passes for everyone from then on. */
    async function remove(collectionId, conditionId) {
        return del(`${adm(collectionId)}/${encodeURIComponent(conditionId)}`);
    }
    conditions.remove = remove;
    /**
     * The same calls through the admin route: the business's own view and actions (Studio, an app's
     * admin screens, server functions). Needs an admin sign-in. The plain functions above are the public ones.
     */
    let admin;
    (function (admin) {
        /** {@link conditions.list} through the admin route. */
        async function list(collectionId, options = {}) {
            return _list(true, collectionId, options);
        }
        admin.list = list;
        /** {@link conditions.get} through the admin route. */
        async function get(collectionId, conditionId) {
            return _get(true, collectionId, conditionId);
        }
        admin.get = get;
    })(admin = conditions.admin || (conditions.admin = {}));
    function adminIf(isAdmin) {
        return pickAdmin('conditions', isAdmin, admin, conditions);
    }
    conditions.adminIf = adminIf;
})(conditions || (conditions = {}));
