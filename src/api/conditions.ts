import { checkArgs } from "../args"
import { request, post, put, del } from "../http"
import type { ConditionSet } from "../utils/conditions"
import type { ListResult, ListOptions } from "../types/list"
import { listQuery } from "../list"
import type { Deleted } from "../types/common"
import { pickAdmin } from "../adminIf"

/** A saved condition: a named rule set pages, Hub blocks and apps refer to by id. */
export interface SavedCondition extends ConditionSet {
  id: string
  /** What admins call it, e.g. "In the stadium". */
  title: string
  /** Switched off: it passes for everyone. */
  disabled?: boolean
  /** Removed (kept, marked deleted). Lists leave these out. */
  deleted?: boolean
  [key: string]: any
}

export type SaveConditionRequest = Omit<SavedCondition, "id" | "deleted">

/**
 * Saved conditions: named rule sets kept per collection (e.g. "UK only", "In the stadium"), so the same rule can be
 * reused by id. They're checked on the device with `utils.validateCondition({ conditionId, collection })`, which
 * loads a saved condition through `conditions.get` by itself.
 *
 * - Anyone can read a collection's saved conditions (`list`, `get`): they decide what a page shows.
 * - Admins create and change them (`create`, `update`, `remove`).
 */
export namespace conditions {
  const pub = (collectionId: string) => `/public/collection/${encodeURIComponent(collectionId)}/condition`
  const adm = (collectionId: string) => `/admin/collection/${encodeURIComponent(collectionId)}/condition`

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
  export async function list(params: { collectionId: string } & ListOptions): Promise<ListResult<SavedCondition>> {
    checkArgs("conditions.list({ collectionId, … })", arguments, false)
    const { collectionId, ...options } = params
    return _list(false, collectionId, options)
  }

  async function _list(admin: boolean, collectionId: string, options: ListOptions = {}): Promise<ListResult<SavedCondition>> {
    return request<ListResult<SavedCondition>>(`${admin ? adm(collectionId) : pub(collectionId)}${listQuery(options)}`)
  }

  /**
   * One saved condition. Public reads 404 for a removed one; an admin read returns it with `deleted: true`.
   *
   * @example
   * ```typescript
   * const ukOnly = await conditions.get('nfCmuWDY', { collectionId: 'coll_123' })
   * ```
   */
  export async function get(conditionId: string, params: { collectionId: string }): Promise<SavedCondition> {
    checkArgs("conditions.get(conditionId, { collectionId })", arguments, true)
    const { collectionId } = params
    return _get(false, collectionId, conditionId)
  }

  async function _get(admin: boolean, collectionId: string, conditionId: string): Promise<SavedCondition> {
    return request<SavedCondition>(`${admin ? adm(collectionId) : pub(collectionId)}/${encodeURIComponent(conditionId)}`)
  }

  /**
   * The same calls through the admin route: the business's own view and actions (Studio, an app's
   * admin screens, server functions). Needs an admin sign-in. The plain functions above are the public ones.
   */
  export namespace admin {
    /** {@link conditions.list} through the admin route. */
    export async function list(params: { collectionId: string } & ListOptions): Promise<ListResult<SavedCondition>> {
    checkArgs("conditions.admin.list({ collectionId, … })", arguments, false)
    const { collectionId, ...options } = params
      return _list(true, collectionId, options)
    }

    /** {@link conditions.get} through the admin route. */
    export async function get(conditionId: string, params: { collectionId: string }): Promise<SavedCondition> {
    checkArgs("conditions.admin.get(conditionId, { collectionId })", arguments, true)
    const { collectionId } = params
      return _get(true, collectionId, conditionId)
    }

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
    export async function create(params: { collectionId: string } & SaveConditionRequest): Promise<SavedCondition> {
      checkArgs("conditions.admin.create({ collectionId, … })", arguments, false)
      const { collectionId, ...data } = params
      return post<SavedCondition>(adm(collectionId), data)
    }

    /** Change a saved condition (admin). Send the fields to change; `conditions` is replaced whole. */
    export async function update(conditionId: string, params: { collectionId: string } & Partial<SaveConditionRequest>): Promise<SavedCondition> {
      checkArgs("conditions.admin.update(conditionId, { collectionId, … })", arguments, true)
      const { collectionId, ...data } = params
      return put<SavedCondition>(`${adm(collectionId)}/${encodeURIComponent(conditionId)}`, data)
    }

    /** Remove a saved condition (admin). It's kept, marked deleted, and passes for everyone from then on. */
    export async function remove(conditionId: string, params: { collectionId: string }): Promise<Deleted> {
      checkArgs("conditions.admin.remove(conditionId, { collectionId })", arguments, true)
      const { collectionId } = params
      return del<Deleted>(`${adm(collectionId)}/${encodeURIComponent(conditionId)}`)
    }
    }

  /**
   * The admin functions or the public ones, by the `isAdmin` the host passed in:
   * `conditions.adminIf(isAdmin).get(…)`. Always admin is `conditions.admin.get(…)`; always public is
   * `conditions.get(…)`. Only functions both have can be called through it. It makes no request.
   */
  export function adminIf(isAdmin: true): typeof admin
  export function adminIf(isAdmin: false): typeof conditions
  export function adminIf(isAdmin: boolean): typeof admin | typeof conditions
  export function adminIf(isAdmin: boolean): typeof admin | typeof conditions {
    return pickAdmin('conditions', isAdmin, admin, conditions)
  }
}
