import type { ListResult, ListOptions } from "../types/list.js";
import type { Form } from "../types/form.js";
import type { Deleted } from "../types/common.js";
/**
 * Forms a business defines for people to fill in: read one to show it (public), and create and change them
 * (admin).
 */
export declare namespace forms {
    /**
     * Get a single form by ID for a collection: what was saved, with `id`, `collectionId`, `createdAt`
     * and `updatedAt` beside it. A removed form is still returned, with `deleted: true`. Say what your
     * form holds for typed fields: `forms.get<MyForm>(…)`.
     * @param collectionId – The collection identifier
     * @param formId – The form identifier
     * @param admin – If true, use admin endpoint; otherwise, use public
     */
    function get<T = any>(formId: string, params: {
        collectionId: string;
    }): Promise<Form<T>>;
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
    function list(params: {
        collectionId: string;
    } & ListOptions): Promise<ListResult<any>>;
    /**
     * The same calls through the admin route: the business's own view and actions (Studio, an app's
     * admin screens, server functions). Needs an admin sign-in. The plain functions above are the public ones.
     */
    namespace admin {
        /** {@link forms.get} through the admin route. */
        function get<T = any>(formId: string, params: {
            collectionId: string;
        }): Promise<Form<T>>;
        /** {@link forms.list} through the admin route. */
        function list(params: {
            collectionId: string;
        } & ListOptions): Promise<ListResult<any>>;
        /**
         * Create a new form for a collection (admin only).
         * @param collectionId – The collection identifier
         * @param data – The form: any object. It is saved as it is (apart from `id`, `collectionId`,
         *   `createdAt`, `updatedAt`, `deleted` and `deletedAt`, which are the server's)
         */
        function create<T = any>(params: {
            collectionId: string;
        } & T): Promise<Form<T>>;
        /**
         * Update a form for a collection (admin only).
         * @param collectionId – The collection identifier
         * @param formId – The form identifier
         * @param data – The keys to change: each one replaces what is stored under it (a nested object is
         *   replaced whole). An id that does not exist yet makes a new form with that id.
         */
        function update<T = any>(formId: string, params: {
            collectionId: string;
        } & Partial<T>): Promise<Form<T>>;
        /**
         * Delete a form for a collection (admin only).
         * @param collectionId – The collection identifier
         * @param formId – The form identifier
         */
        function remove(formId: string, params: {
            collectionId: string;
        }): Promise<Deleted>;
    }
    /**
     * The admin functions or the public ones, by the `isAdmin` the host passed in:
     * `forms.adminIf(isAdmin).get(…)`. Always admin is `forms.admin.get(…)`; always public is
     * `forms.get(…)`. Only functions both have can be called through it. It makes no request.
     */
    function adminIf(isAdmin: true): typeof admin;
    function adminIf(isAdmin: false): typeof forms;
    function adminIf(isAdmin: boolean): typeof admin | typeof forms;
}
