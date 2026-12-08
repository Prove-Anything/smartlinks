import type { ListResult, ListOptions } from "../types/list.js";
import type { Form } from "../types/form.js";
import type { Deleted } from "../types/common.js";
export declare namespace form {
    /**
     * Get a single form by ID for a collection: what was saved, with `id`, `collectionId`, `createdAt`
     * and `updatedAt` beside it. A removed form is still returned, with `deleted: true`. Say what your
     * form holds for typed fields: `form.get<MyForm>(…)`.
     * @param collectionId – The collection identifier
     * @param formId – The form identifier
     * @param admin – If true, use admin endpoint; otherwise, use public
     */
    function get<T = any>(collectionId: string, formId: string, admin?: boolean): Promise<Form<T>>;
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
     * let page = await form.list(collectionId, true, { limit: 100 })
     * while (page.nextCursor) page = await form.list(collectionId, true, { limit: 100, cursor: page.nextCursor })
     * ```
     */
    function list(collectionId: string, admin?: boolean, options?: ListOptions): Promise<ListResult<any>>;
    /**
     * Create a new form for a collection (admin only).
     * @param collectionId – The collection identifier
     * @param data – The form: any object. It is saved as it is (apart from `id`, `collectionId`,
     *   `createdAt`, `updatedAt`, `deleted` and `deletedAt`, which are the server's)
     */
    function create<T = any>(collectionId: string, data: T): Promise<Form<T>>;
    /**
     * Update a form for a collection (admin only).
     * @param collectionId – The collection identifier
     * @param formId – The form identifier
     * @param data – The keys to change: each one replaces what is stored under it (a nested object is
     *   replaced whole). An id that does not exist yet makes a new form with that id.
     */
    function update<T = any>(collectionId: string, formId: string, data: Partial<T>): Promise<Form<T>>;
    /**
     * Delete a form for a collection (admin only).
     * @param collectionId – The collection identifier
     * @param formId – The form identifier
     */
    function remove(collectionId: string, formId: string): Promise<Deleted>;
}
