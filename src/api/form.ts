import { checkArgs } from "../args"
import { request, post, put, del } from "../http";
import type { ListResult, ListOptions } from "../types/list";
import type { Form } from "../types/form";
import { listQuery } from "../list";
import type { Deleted } from "../types/common";
import { pickAdmin } from "../adminIf"

/**
 * Forms a business defines for people to fill in: read one to show it (public), and create and change them
 * (admin).
 */
export namespace forms {
  /**
   * Get a single form by ID for a collection: what was saved, with `id`, `collectionId`, `createdAt`
   * and `updatedAt` beside it. A removed form is still returned, with `deleted: true`. Say what your
   * form holds for typed fields: `forms.get<MyForm>(…)`.
   * @param collectionId – The collection identifier
   * @param formId – The form identifier
   * @param admin – If true, use admin endpoint; otherwise, use public
   */
  export async function get<T = any>(formId: string, params: { collectionId: string }): Promise<Form<T>> {
    checkArgs("forms.get(formId, { collectionId })", arguments, true)
    const { collectionId } = params
    return _get<T>(false, collectionId, formId)
  }

  async function _get<T = any>(admin: boolean, collectionId: string, formId: string): Promise<Form<T>> {
    const base = admin ? '/admin' : '/public';
    const path = `${base}/collection/${encodeURIComponent(collectionId)}/form/${encodeURIComponent(formId)}`;
    return request<Form<T>>(path);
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
  export async function list(params: { collectionId: string } & ListOptions): Promise<ListResult<any>> {
    checkArgs("forms.list({ collectionId, … })", arguments, false)
    const { collectionId, ...options } = params
    return _list(false, collectionId, options)
  }

  async function _list(admin: boolean, collectionId: string, options: ListOptions = {}): Promise<ListResult<any>> {
    const base = admin ? '/admin' : '/public';
    const path = `${base}/collection/${encodeURIComponent(collectionId)}/form${listQuery({ limit: options.limit, cursor: options.cursor })}`;
    return request<ListResult<any>>(path);
  }

  /**
   * The same calls through the admin route: the business's own view and actions (Studio, an app's
   * admin screens, server functions). Needs an admin sign-in. The plain functions above are the public ones.
   */
  export namespace admin {
    /** {@link forms.get} through the admin route. */
    export async function get<T = any>(formId: string, params: { collectionId: string }): Promise<Form<T>> {
    checkArgs("forms.admin.get(formId, { collectionId })", arguments, true)
    const { collectionId } = params
      return _get<T>(true, collectionId, formId)
    }

    /** {@link forms.list} through the admin route. */
    export async function list(params: { collectionId: string } & ListOptions): Promise<ListResult<any>> {
    checkArgs("forms.admin.list({ collectionId, … })", arguments, false)
    const { collectionId, ...options } = params
      return _list(true, collectionId, options)
    }

    /**
     * Create a new form for a collection (admin only).
     * @param collectionId – The collection identifier
     * @param data – The form: any object. It is saved as it is (apart from `id`, `collectionId`,
     *   `createdAt`, `updatedAt`, `deleted` and `deletedAt`, which are the server's)
     */
    export async function create<T = any>(params: { collectionId: string } & T): Promise<Form<T>> {
      checkArgs("forms.admin.create({ collectionId, … })", arguments, false)
      const { collectionId, ...data } = params
      const path = `/admin/collection/${encodeURIComponent(collectionId)}/form`;
      return post<Form<T>>(path, data);
    }

    /**
     * Update a form for a collection (admin only).
     * @param collectionId – The collection identifier
     * @param formId – The form identifier
     * @param data – The keys to change: each one replaces what is stored under it (a nested object is
     *   replaced whole). An id that does not exist yet makes a new form with that id.
     */
    export async function update<T = any>(formId: string, params: { collectionId: string } & Partial<T>): Promise<Form<T>> {
      checkArgs("forms.admin.update(formId, { collectionId, … })", arguments, true)
      const { collectionId, ...data } = params
      const path = `/admin/collection/${encodeURIComponent(collectionId)}/form/${encodeURIComponent(formId)}`;
      return put<Form<T>>(path, data);
    }

    /**
     * Delete a form for a collection (admin only).
     * @param collectionId – The collection identifier
     * @param formId – The form identifier
     */
    export async function remove(formId: string, params: { collectionId: string }): Promise<Deleted> {
      checkArgs("forms.admin.remove(formId, { collectionId })", arguments, true)
      const { collectionId } = params
      const path = `/admin/collection/${encodeURIComponent(collectionId)}/form/${encodeURIComponent(formId)}`;
      return del<Deleted>(path);
    }
    }

  /**
   * The admin functions or the public ones, by the `isAdmin` the host passed in:
   * `forms.adminIf(isAdmin).get(…)`. Always admin is `forms.admin.get(…)`; always public is
   * `forms.get(…)`. Only functions both have can be called through it. It makes no request.
   */
  export function adminIf(isAdmin: true): typeof admin
  export function adminIf(isAdmin: false): typeof forms
  export function adminIf(isAdmin: boolean): typeof admin | typeof forms
  export function adminIf(isAdmin: boolean): typeof admin | typeof forms {
    return pickAdmin('forms', isAdmin, admin, forms)
  }
}
