// src/api/lots.ts
import { checkArgs } from "../args"
import { pickAdmin } from "../adminIf"
import { request, post, put, del } from "../http"
import {
  Lot, AdminLot, LotInput, LotUpdateInput,
  LotListOptions,
  ResolveLotResult, LotProductSummary,
} from "../types/lots"
import type { ListResult, ListOptions } from "../types/list"
import { listQuery } from "../list"
import type { Deleted } from "../types/common"

/**
 * Lots — collection-scoped production groupings that span one or more products.
 * Writes and admin reads hit `/admin/collection/:cid/lots`; the `public*` reads hit
 * `/public/collection/:cid/lots` for cross-app consumers. Admin vs public is the path
 * prefix (auth is the ambient bearer token); there is no `admin` flag in this SDK.
 */
export namespace lots {
  function adminBase(collectionId: string): string {
    return `/admin/collection/${encodeURIComponent(collectionId)}/lots`
  }
  function publicBase(collectionId: string): string {
    return `/public/collection/${encodeURIComponent(collectionId)}/lots`
  }
  function lotsQuery(params: LotListOptions = {}): string {
    return listQuery({
      status: params.status,
      q: params.q,
      productId: params.productId,
      includeDeleted: params.includeDeleted ? 'true' : undefined,
      limit: params.limit,
      cursor: params.cursor,
    })
  }
  function pageQuery(opts: ListOptions = {}): string {
    return listQuery({ limit: opts.limit || undefined, cursor: opts.cursor })
  }

  // ── Public (cross-app reads) ──

  /**
   * List lots from a public context (summary rows), a page at a time. Filter by `status`, search text
   * (`q`), or containing `productId`; page with `limit` (default 50) and `cursor`.
   *
   * @example
   * ```typescript
   * const { items, nextCursor } = await lots.list({ collectionId: 'coll_123', productId: 'prod_789', limit: 50 })
   * ```
   */
  export async function list(named: { collectionId: string } & Omit<LotListOptions, 'includeDeleted'>): Promise<ListResult<Lot>> {
    checkArgs("lots.list({ collectionId, … })", arguments, false)
    const { collectionId, ...params } = named
    return request<ListResult<Lot>>(`${publicBase(collectionId)}${lotsQuery(params)}`)
  }
  /** One lot by id, as a visitor sees it (public). */
  export async function get(lotId: string, params: { collectionId: string }): Promise<Lot> {
    checkArgs("lots.get(lotId, { collectionId })", arguments, true)
    const { collectionId } = params
    return request<Lot>(`${publicBase(collectionId)}/${encodeURIComponent(lotId)}`)
  }
  /** One lot by its lot number, as a visitor sees it (public). */
  export async function getByNumber(lotNumber: string, params: { collectionId: string }): Promise<Lot> {
    checkArgs("lots.getByNumber(lotNumber, { collectionId })", arguments, true)
    const { collectionId } = params
    return request<Lot>(`${publicBase(collectionId)}/by-number/${encodeURIComponent(lotNumber)}`)
  }
  /**
   * A lot's member products (summaries) from a public context, a page at a time.
   *
   * @example
   * ```typescript
   * const { items, nextCursor, count } = await lots.listProducts({ collectionId: 'coll_123', lotId, limit: 50 })
   * ```
   */
  export async function listProducts(params: { collectionId: string; lotId: string } & ListOptions): Promise<ListResult<LotProductSummary>> {
    checkArgs("lots.listProducts({ collectionId, lotId, … })", arguments, false)
    const { collectionId, lotId, ...opts } = params
    return request<ListResult<LotProductSummary>>(`${publicBase(collectionId)}/${encodeURIComponent(lotId)}/products${pageQuery(opts)}`)
  }

  /**
   * The calls that need an admin sign-in: the business's own view and actions (Studio, an app's admin
   * screens, server functions). They fail for anyone else.
   */
  export namespace admin {
    // ── Admin (writes + admin reads) ──

    /** Create a lot (resolves its selector into members). */
    export async function create(params: { collectionId: string } & LotInput): Promise<AdminLot> {
      checkArgs("lots.admin.create({ collectionId, … })", arguments, false)
      const { collectionId, ...lot } = params
      return post<AdminLot>(adminBase(collectionId), lot)
    }

    /**
     * List lots (summary rows; `payload`/`productIds` omitted), a page at a time. Filter by `status`, search
     * text (`q`), or containing `productId`; page with `limit` (default 50) and `cursor`.
     *
     * @example
     * ```typescript
     * let page = await lots.admin.list({ collectionId: 'coll_123', status: 'open', q: 'spring', limit: 50 })
     * while (page.nextCursor) {
     *   page = await lots.admin.list({ collectionId: 'coll_123', status: 'open', q: 'spring', limit: 50, cursor: page.nextCursor })
     * }
     * ```
     */
    export async function list(named: { collectionId: string } & LotListOptions): Promise<ListResult<AdminLot>> {
      checkArgs("lots.admin.list({ collectionId, … })", arguments, false)
      const { collectionId, ...params } = named
      return request<ListResult<AdminLot>>(`${adminBase(collectionId)}${lotsQuery(params)}`)
    }

    /** Get the full lot record. Pass `{ includeDeleted: true }` to fetch a soft-deleted one. */
    export async function get(lotId: string, params: { collectionId: string } & { includeDeleted?: boolean }): Promise<AdminLot> {
      checkArgs("lots.admin.get(lotId, { collectionId, … })", arguments, true)
      const { collectionId, ...opts } = params
      const qs = opts.includeDeleted ? '?includeDeleted=true' : ''
      return request<AdminLot>(`${adminBase(collectionId)}/${encodeURIComponent(lotId)}${qs}`)
    }

    /** Look up a lot by its number (case-insensitive) — used by scan/resolver flows. */
    export async function getByNumber(lotNumber: string, params: { collectionId: string } & { includeDeleted?: boolean }): Promise<AdminLot> {
      checkArgs("lots.admin.getByNumber(lotNumber, { collectionId, … })", arguments, true)
      const { collectionId, ...opts } = params
      const qs = opts.includeDeleted ? '?includeDeleted=true' : ''
      return request<AdminLot>(`${adminBase(collectionId)}/by-number/${encodeURIComponent(lotNumber)}${qs}`)
    }

    /** Update a lot. Re-resolves members if the selector changed (response then carries `diff`). */
    export async function update(lotId: string, params: { collectionId: string } & LotUpdateInput): Promise<AdminLot> {
      checkArgs("lots.admin.update(lotId, { collectionId, … })", arguments, true)
      const { collectionId, ...lot } = params
      return put<AdminLot>(`${adminBase(collectionId)}/${encodeURIComponent(lotId)}`, lot)
    }

    /**
     * Soft-delete a lot — recoverable, and frees its `lotNumber` for reuse. Distinct from
     * {@link archive}. Hidden from reads unless `{ includeDeleted: true }`; undo with {@link restore}.
     */
    export async function remove(lotId: string, params: { collectionId: string }): Promise<Deleted> {
      checkArgs("lots.admin.remove(lotId, { collectionId })", arguments, true)
      const { collectionId } = params
      return del<Deleted>(`${adminBase(collectionId)}/${encodeURIComponent(lotId)}`)
    }

    /** Archive a lot — a live lifecycle state (stays visible, keeps its number). Not a delete. */
    export async function archive(lotId: string, params: { collectionId: string }): Promise<{ success: boolean }> {
      checkArgs("lots.admin.archive(lotId, { collectionId })", arguments, true)
      const { collectionId } = params
      return post<{ success: boolean }>(`${adminBase(collectionId)}/${encodeURIComponent(lotId)}/archive`, {})
    }

    /** Restore a soft-deleted lot. Rejects (409) if a live lot now uses the same number. */
    export async function restore(lotId: string, params: { collectionId: string }): Promise<AdminLot> {
      checkArgs("lots.admin.restore(lotId, { collectionId })", arguments, true)
      const { collectionId } = params
      return post<AdminLot>(`${adminBase(collectionId)}/${encodeURIComponent(lotId)}/restore`, {})
    }

    /** Re-resolve members from the current selector; returns the lot + a member diff. */
    export async function resolve(params: { collectionId: string; lotId: string }): Promise<ResolveLotResult> {
      checkArgs("lots.admin.resolve({ collectionId, lotId })", arguments, false)
      const { collectionId, lotId } = params
      return post<ResolveLotResult>(`${adminBase(collectionId)}/${encodeURIComponent(lotId)}/resolve`, {})
    }

    /**
     * A lot's member products (summaries), a page at a time. `count` is how many members there are in all.
     *
     * @example
     * ```typescript
     * let page = await lots.admin.listProducts({ collectionId: 'coll_123', lotId, limit: 50 })
     * while (page.nextCursor) page = await lots.admin.listProducts({ collectionId: 'coll_123', lotId, limit: 50, cursor: page.nextCursor })
     * ```
     */
    export async function listProducts(params: { collectionId: string; lotId: string } & ListOptions): Promise<ListResult<LotProductSummary>> {
      checkArgs("lots.admin.listProducts({ collectionId, lotId, … })", arguments, false)
      const { collectionId, lotId, ...opts } = params
      return request<ListResult<LotProductSummary>>(`${adminBase(collectionId)}/${encodeURIComponent(lotId)}/products${pageQuery(opts)}`)
    }
  }

  /**
   * The admin functions or the public ones, by the `isAdmin` the host passed in:
   * `lots.adminIf(isAdmin).get(…)`. Always admin is `lots.admin.get(…)`; always public is
   * `lots.get(…)`. Only functions both have can be called through it. It makes no request.
   */
  export function adminIf(isAdmin: true): typeof admin
  export function adminIf(isAdmin: false): typeof lots
  export function adminIf(isAdmin: boolean): typeof admin | typeof lots
  export function adminIf(isAdmin: boolean): typeof admin | typeof lots {
    return pickAdmin('lots', isAdmin, admin, lots)
  }
}
