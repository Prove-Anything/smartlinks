import { request, post, put, del } from "../http.js";
import { listQuery } from "../list.js";
import { pickAdmin } from "../adminIf.js";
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
    async function get(collectionId, formId) {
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
     * let page = await forms.list(collectionId, true, { limit: 100 })
     * while (page.nextCursor) page = await forms.list(collectionId, true, { limit: 100, cursor: page.nextCursor })
     * ```
     */
    async function list(collectionId, options = {}) {
        return _list(false, collectionId, options);
    }
    forms.list = list;
    async function _list(admin, collectionId, options = {}) {
        const base = admin ? '/admin' : '/public';
        const path = `${base}/collection/${encodeURIComponent(collectionId)}/form${listQuery({ limit: options.limit, cursor: options.cursor })}`;
        return request(path);
    }
    /**
     * Create a new form for a collection (admin only).
     * @param collectionId – The collection identifier
     * @param data – The form: any object. It is saved as it is (apart from `id`, `collectionId`,
     *   `createdAt`, `updatedAt`, `deleted` and `deletedAt`, which are the server's)
     */
    async function create(collectionId, data) {
        const path = `/admin/collection/${encodeURIComponent(collectionId)}/form`;
        return post(path, data);
    }
    forms.create = create;
    /**
     * Update a form for a collection (admin only).
     * @param collectionId – The collection identifier
     * @param formId – The form identifier
     * @param data – The keys to change: each one replaces what is stored under it (a nested object is
     *   replaced whole). An id that does not exist yet makes a new form with that id.
     */
    async function update(collectionId, formId, data) {
        const path = `/admin/collection/${encodeURIComponent(collectionId)}/form/${encodeURIComponent(formId)}`;
        return put(path, data);
    }
    forms.update = update;
    /**
     * Delete a form for a collection (admin only).
     * @param collectionId – The collection identifier
     * @param formId – The form identifier
     */
    async function remove(collectionId, formId) {
        const path = `/admin/collection/${encodeURIComponent(collectionId)}/form/${encodeURIComponent(formId)}`;
        return del(path);
    }
    forms.remove = remove;
    /**
     * The same calls through the admin route: the business's own view and actions (Studio, an app's
     * admin screens, server functions). Needs an admin sign-in. The plain functions above are the public ones.
     */
    let admin;
    (function (admin) {
        /** {@link forms.get} through the admin route. */
        async function get(collectionId, formId) {
            return _get(true, collectionId, formId);
        }
        admin.get = get;
        /** {@link forms.list} through the admin route. */
        async function list(collectionId, options = {}) {
            return _list(true, collectionId, options);
        }
        admin.list = list;
    })(admin = forms.admin || (forms.admin = {}));
    function adminIf(isAdmin) {
        return pickAdmin('forms', isAdmin, admin, forms);
    }
    forms.adminIf = adminIf;
})(forms || (forms = {}));
