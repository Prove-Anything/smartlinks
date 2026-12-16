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
 * Forms a business defines for people to fill in: read one to show it (public), and create and change them
 * (admin).
 */
export var forms;
(function (forms) {
    /**
     * Get a single form by ID for a collection: what was saved, with `id`, `collectionId`, `createdAt`
     * and `updatedAt` beside it. A removed form is still returned, with `deleted: true`. Say what your
     * form holds for typed fields: `forms.get<MyForm>(…)`.
     * @param collectionId – The collection identifier
     * @param formId – The form identifier
     * @param admin – If true, use admin endpoint; otherwise, use public
     */
    async function get(formId, params) {
        checkArgs("forms.get(formId, { collectionId })", arguments, true);
        const { collectionId } = params;
        return _get(false, collectionId, formId);
    }
    forms.get = get;
    async function _get(admin, collectionId, formId) {
        const base = admin ? '/admin' : '/public';
        const path = `${base}/collection/${encodeURIComponent(collectionId)}/form/${encodeURIComponent(formId)}`;
        return request(path);
    }
    /**
     * List the forms for a collection, 50 at a time unless you give a `limit` (at most 1000). Pass
     * `nextCursor` back as `cursor` for the next page; `null` means that was the last one.
     * @param collectionId – The collection identifier
     * @param admin – If true, use admin endpoint; otherwise, use public
     * @param options – Paging: `limit` and `cursor`
     * @returns Promise resolving to `{ items, nextCursor, count }`, where `items` are the forms
     *
     * @example
     * ```typescript
     * let page = await forms.admin.list({ collectionId, limit: 100 })
     * while (page.nextCursor) page = await forms.admin.list({ collectionId, limit: 100, cursor: page.nextCursor })
     * ```
     */
    async function list(params) {
        checkArgs("forms.list({ collectionId, … })", arguments, false);
        const { collectionId } = params, options = __rest(params, ["collectionId"]);
        return _list(false, collectionId, options);
    }
    forms.list = list;
    async function _list(admin, collectionId, options = {}) {
        const base = admin ? '/admin' : '/public';
        const path = `${base}/collection/${encodeURIComponent(collectionId)}/form${listQuery({ limit: options.limit, cursor: options.cursor })}`;
        return request(path);
    }
    /**
     * The same calls through the admin route: the business's own view and actions (Studio, an app's
     * admin screens, server functions). Needs an admin sign-in. The plain functions above are the public ones.
     */
    let admin;
    (function (admin) {
        /** {@link forms.get} through the admin route. */
        async function get(formId, params) {
            checkArgs("forms.admin.get(formId, { collectionId })", arguments, true);
            const { collectionId } = params;
            return _get(true, collectionId, formId);
        }
        admin.get = get;
        /** {@link forms.list} through the admin route. */
        async function list(params) {
            checkArgs("forms.admin.list({ collectionId, … })", arguments, false);
            const { collectionId } = params, options = __rest(params, ["collectionId"]);
            return _list(true, collectionId, options);
        }
        admin.list = list;
        /**
         * Create a new form for a collection (admin only).
         * @param collectionId – The collection identifier
         * @param data – The form: any object. It is saved as it is (apart from `id`, `collectionId`,
         *   `createdAt`, `updatedAt`, `deleted` and `deletedAt`, which are the server's)
         */
        async function create(params) {
            checkArgs("forms.admin.create({ collectionId, … })", arguments, false);
            const { collectionId } = params, data = __rest(params, ["collectionId"]);
            const path = `/admin/collection/${encodeURIComponent(collectionId)}/form`;
            return post(path, data);
        }
        admin.create = create;
        /**
         * Update a form for a collection (admin only).
         * @param collectionId – The collection identifier
         * @param formId – The form identifier
         * @param data – The keys to change: each one replaces what is stored under it (a nested object is
         *   replaced whole). An id that does not exist yet makes a new form with that id.
         */
        async function update(formId, params) {
            checkArgs("forms.admin.update(formId, { collectionId, … })", arguments, true);
            const { collectionId } = params, data = __rest(params, ["collectionId"]);
            const path = `/admin/collection/${encodeURIComponent(collectionId)}/form/${encodeURIComponent(formId)}`;
            return put(path, data);
        }
        admin.update = update;
        /**
         * Delete a form for a collection (admin only).
         * @param collectionId – The collection identifier
         * @param formId – The form identifier
         */
        async function remove(formId, params) {
            checkArgs("forms.admin.remove(formId, { collectionId })", arguments, true);
            const { collectionId } = params;
            const path = `/admin/collection/${encodeURIComponent(collectionId)}/form/${encodeURIComponent(formId)}`;
            return del(path);
        }
        admin.remove = remove;
    })(admin = forms.admin || (forms.admin = {}));
    function adminIf(isAdmin) {
        return pickAdmin('forms', isAdmin, admin, forms);
    }
    forms.adminIf = adminIf;
})(forms || (forms = {}));
