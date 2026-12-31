// src/api/loyalty.ts
import { checkArgs } from "../args"
import { pickAdmin } from "../adminIf"
import { request, post, put, del } from "../http"
import type {
  AdminLoyaltyScheme,
  LoyaltyScheme,
  LoyaltyMember,
  LoyaltyTransaction,
  AdminLoyaltyEarningRule,
  LoyaltyEarningRule,
  LoyaltySchemeWithMembership,
  LoyaltyTransactionResult,
  LoyaltySchemeInput,
  LoyaltySchemeUpdateInput,
  LoyaltyEarningRuleInput,
  LoyaltyEarningRuleUpdateInput,
  RecordLoyaltyTransactionInput,
} from "../types/loyalty"
import type { ListResult, ListOptions } from "../types/list"
import { listQuery } from "../list"
import type { Deleted } from "../types/common"

/** Loyalty schemes: points, the rules that earn them, and members' balances. */
export namespace loyalty {

  // ── Public ────────────────────────────────────────────────────────────────────

  /**
   * List active schemes for a collection, a page at a time. No authentication required. Page with
   * `limit` (50 unless you say) and `cursor`.
   *
   * @example
   * ```typescript
   * let page = await loyalty.list({ collectionId: 'coll_123', limit: 50 })
   * while (page.nextCursor) page = await loyalty.list({ collectionId: 'coll_123', limit: 50, cursor: page.nextCursor })
   * ```
   */
  export async function list(params: { collectionId: string } & ListOptions): Promise<ListResult<LoyaltyScheme>> {
    checkArgs("loyalty.list({ collectionId, … })", arguments, false)
    const { collectionId, ...options } = params
    return request<ListResult<LoyaltyScheme>>(
      `/public/collection/${encodeURIComponent(collectionId)}/loyaltyScheme${listQuery(options)}`
    )
  }

  /**
   * Get a single active scheme. No authentication required.
   */
  export async function get(schemeId: string, params: { collectionId: string }
  ): Promise<LoyaltyScheme> {
    checkArgs("loyalty.get(schemeId, { collectionId })", arguments, true)
    const { collectionId } = params
    return request<LoyaltyScheme>(
      `/public/collection/${encodeURIComponent(collectionId)}/loyaltyScheme/${encodeURIComponent(schemeId)}`
    )
  }

  /**
   * List active earning rules for a scheme — useful for showing "how to earn"
   * in a loyalty UI. No authentication required. A page at a time: page with `limit` (50 unless you
   * say) and `cursor`.
   *
   * @example
   * ```typescript
   * let page = await loyalty.listEarningRules({ collectionId: 'coll_123', schemeId, limit: 50 })
   * while (page.nextCursor) page = await loyalty.listEarningRules({ collectionId: 'coll_123', schemeId, limit: 50, cursor: page.nextCursor })
   * ```
   */
  export async function listEarningRules(params: { collectionId: string; schemeId: string } & ListOptions
  ): Promise<ListResult<LoyaltyEarningRule>> {
    checkArgs("loyalty.listEarningRules({ collectionId, schemeId, … })", arguments, false)
    const { collectionId, schemeId, ...options } = params
    return request<ListResult<LoyaltyEarningRule>>(
      `/public/collection/${encodeURIComponent(collectionId)}/loyaltyScheme/${encodeURIComponent(schemeId)}/earningRule${listQuery(options)}`
    )
  }

  /**
   * Get all active schemes with the caller's membership embedded in each.
   *
   * This is the primary entry point for a loyalty widget — one call gives
   * you everything needed to render a user's loyalty status across all
   * programs in a collection.
   *
   * - Authenticated: `member` is populated with balance + lifetimePoints
   *   (or null if not yet enrolled in that scheme)
   * - Unauthenticated: `member` is null on all schemes
   *
   * A page at a time: page with `limit` (50 unless you say) and `cursor`.
   *
   * @example
   * ```typescript
   * let page = await loyalty.listMine({ collectionId: 'coll_123' })
   * for (const scheme of page.items) console.log(scheme.name, scheme.member?.balance ?? 0)
   * while (page.nextCursor) page = await loyalty.listMine({ collectionId: 'coll_123', cursor: page.nextCursor })
   * ```
   */
  export async function listMine(params: { collectionId: string } & ListOptions
  ): Promise<ListResult<LoyaltySchemeWithMembership>> {
    checkArgs("loyalty.listMine({ collectionId, … })", arguments, false)
    const { collectionId, ...options } = params
    return request<ListResult<LoyaltySchemeWithMembership>>(
      `/public/collection/${encodeURIComponent(collectionId)}/loyaltyScheme/me${listQuery(options)}`
    )
  }

  /**
   * Get the authenticated caller's membership (balance + lifetimePoints)
   * on a specific scheme. Requires authentication.
   */
  export async function getMine(schemeId: string, params: { collectionId: string }
  ): Promise<LoyaltyMember> {
    checkArgs("loyalty.getMine(schemeId, { collectionId })", arguments, true)
    const { collectionId } = params
    return request<LoyaltyMember>(
      `/public/collection/${encodeURIComponent(collectionId)}/loyaltyScheme/${encodeURIComponent(schemeId)}/member/me`
    )
  }

  /**
   * Get the authenticated caller's transaction history on a specific scheme.
   * Ordered newest first, a page at a time. Requires authentication.
   *
   * @example
   * ```typescript
   * let page = await loyalty.listMineHistory({ collectionId: 'coll_123', schemeId, limit: 20 })
   * while (page.nextCursor) page = await loyalty.listMineHistory({ collectionId: 'coll_123', schemeId, limit: 20, cursor: page.nextCursor })
   * ```
   */
  export async function listMineHistory(named: { collectionId: string; schemeId: string } & ListOptions
  ): Promise<ListResult<LoyaltyTransaction>> {
    checkArgs("loyalty.listMineHistory({ collectionId, schemeId, … })", arguments, false)
    const { collectionId, schemeId, ...params } = named
    return request<ListResult<LoyaltyTransaction>>(
      `/public/collection/${encodeURIComponent(collectionId)}/loyaltyScheme/${encodeURIComponent(schemeId)}/member/me/history${listQuery(params)}`
    )
  }

  /**
   * The calls that need an admin sign-in: the business's own view and actions (Studio, an app's admin
   * screens, server functions). They fail for anyone else.
   */
  export namespace admin {
    // ── Admin — Schemes ───────────────────────────────────────────────────────────

    /**
     * The collection's loyalty schemes (admin), a page at a time. Page with `limit` (50 unless you
     * say) and `cursor`. Pass `includeDeleted: true` to include deleted schemes.
     *
     * @example
     * ```typescript
     * let page = await loyalty.admin.list({ collectionId: 'coll_123', limit: 50 })
     * while (page.nextCursor) page = await loyalty.admin.list({ collectionId: 'coll_123', limit: 50, cursor: page.nextCursor })
     * ```
     */
    export async function list(named: { collectionId: string } & (ListOptions & { includeDeleted?: boolean })
    ): Promise<ListResult<AdminLoyaltyScheme>> {
      checkArgs("loyalty.admin.list({ collectionId, … })", arguments, false)
      const { collectionId, ...params } = named
      return request<ListResult<AdminLoyaltyScheme>>(
        `/admin/collection/${encodeURIComponent(collectionId)}/loyaltyScheme${listQuery(params)}`
      )
    }

    /** One loyalty scheme by id (admin only). */
    export async function get(schemeId: string, params: { collectionId: string }
    ): Promise<AdminLoyaltyScheme> {
      checkArgs("loyalty.admin.get(schemeId, { collectionId })", arguments, true)
      const { collectionId } = params
      return request<AdminLoyaltyScheme>(
        `/admin/collection/${encodeURIComponent(collectionId)}/loyaltyScheme/${encodeURIComponent(schemeId)}`
      )
    }

    /** Create a loyalty scheme (admin only). */
    export async function create(params: { collectionId: string } & LoyaltySchemeInput
    ): Promise<AdminLoyaltyScheme> {
      checkArgs("loyalty.admin.create({ collectionId, … })", arguments, false)
      const { collectionId, ...body } = params
      return post<AdminLoyaltyScheme>(
        `/admin/collection/${encodeURIComponent(collectionId)}/loyaltyScheme`,
        body
      )
    }

    /**
     * Change a loyalty scheme: only the fields given (admin only).
     *
     * **Merges:** `data`, `owner` and `admin` are each merged into the stored one, key by key (one level); a list inside them, such as `data.levels`, is replaced whole.
     */
    export async function update(schemeId: string, params: { collectionId: string } & LoyaltySchemeUpdateInput
    ): Promise<AdminLoyaltyScheme> {
      checkArgs("loyalty.admin.update(schemeId, { collectionId, … })", arguments, true)
      const { collectionId, ...body } = params
      return put<AdminLoyaltyScheme>(
        `/admin/collection/${encodeURIComponent(collectionId)}/loyaltyScheme/${encodeURIComponent(schemeId)}`,
        body
      )
    }

    /** Delete a loyalty scheme (admin only). */
    export async function remove(schemeId: string, params: { collectionId: string }
    ): Promise<Deleted> {
      checkArgs("loyalty.admin.remove(schemeId, { collectionId })", arguments, true)
      const { collectionId } = params
      return del<Deleted>(
        `/admin/collection/${encodeURIComponent(collectionId)}/loyaltyScheme/${encodeURIComponent(schemeId)}`
      )
    }

    // ── Admin — Earning Rules ─────────────────────────────────────────────────────

    /**
     * A scheme's earning rules (admin), a page at a time. Page with `limit` (50 unless you say) and
     * `cursor`.
     *
     * @example
     * ```typescript
     * let page = await loyalty.admin.listEarningRules({ collectionId: 'coll_123', schemeId, limit: 50 })
     * while (page.nextCursor) page = await loyalty.admin.listEarningRules({ collectionId: 'coll_123', schemeId, limit: 50, cursor: page.nextCursor })
     * ```
     */
    export async function listEarningRules(params: { collectionId: string; schemeId: string } & ListOptions
    ): Promise<ListResult<AdminLoyaltyEarningRule>> {
      checkArgs("loyalty.admin.listEarningRules({ collectionId, schemeId, … })", arguments, false)
      const { collectionId, schemeId, ...options } = params
      return request<ListResult<AdminLoyaltyEarningRule>>(
        `/admin/collection/${encodeURIComponent(collectionId)}/loyaltyScheme/${encodeURIComponent(schemeId)}/earningRule${listQuery(options)}`
      )
    }

    /** One of a scheme's earning rules (admin only). */
    export async function getEarningRule(ruleId: string, params: { collectionId: string; schemeId: string }
    ): Promise<AdminLoyaltyEarningRule> {
      checkArgs("loyalty.admin.getEarningRule(ruleId, { collectionId, schemeId })", arguments, true)
      const { collectionId, schemeId } = params
      return request<AdminLoyaltyEarningRule>(
        `/admin/collection/${encodeURIComponent(collectionId)}/loyaltyScheme/${encodeURIComponent(schemeId)}/earningRule/${encodeURIComponent(ruleId)}`
      )
    }

    /** Add an earning rule to a scheme (admin only). */
    export async function createEarningRule(params: { collectionId: string; schemeId: string } & LoyaltyEarningRuleInput
    ): Promise<AdminLoyaltyEarningRule> {
      checkArgs("loyalty.admin.createEarningRule({ collectionId, schemeId, … })", arguments, false)
      const { collectionId, schemeId, ...body } = params
      return post<AdminLoyaltyEarningRule>(
        `/admin/collection/${encodeURIComponent(collectionId)}/loyaltyScheme/${encodeURIComponent(schemeId)}/earningRule`,
        body
      )
    }

    /**
     * Change an earning rule: only the fields given (admin only).
     *
     * **Merges:** `data` is merged into the stored one, key by key (one level). `conditions` is replaced whole.
     */
    export async function updateEarningRule(ruleId: string, params: { collectionId: string; schemeId: string } & LoyaltyEarningRuleUpdateInput
    ): Promise<AdminLoyaltyEarningRule> {
      checkArgs("loyalty.admin.updateEarningRule(ruleId, { collectionId, schemeId, … })", arguments, true)
      const { collectionId, schemeId, ...body } = params
      return put<AdminLoyaltyEarningRule>(
        `/admin/collection/${encodeURIComponent(collectionId)}/loyaltyScheme/${encodeURIComponent(schemeId)}/earningRule/${encodeURIComponent(ruleId)}`,
        body
      )
    }

    /** Delete an earning rule (admin only). */
    export async function removeEarningRule(ruleId: string, params: { collectionId: string; schemeId: string }
    ): Promise<Deleted> {
      checkArgs("loyalty.admin.removeEarningRule(ruleId, { collectionId, schemeId })", arguments, true)
      const { collectionId, schemeId } = params
      return del<Deleted>(
        `/admin/collection/${encodeURIComponent(collectionId)}/loyaltyScheme/${encodeURIComponent(schemeId)}/earningRule/${encodeURIComponent(ruleId)}`
      )
    }

    // ── Admin — Members ───────────────────────────────────────────────────────────

    /**
     * A scheme's members (admin), a page at a time (default 50, at most 200).
     *
     * @example
     * ```typescript
     * let page = await loyalty.admin.listMembers({ collectionId: 'coll_123', schemeId, limit: 100 })
     * while (page.nextCursor) page = await loyalty.admin.listMembers({ collectionId: 'coll_123', schemeId, limit: 100, cursor: page.nextCursor })
     * ```
     */
    export async function listMembers(named: { collectionId: string; schemeId: string } & ListOptions
    ): Promise<ListResult<LoyaltyMember>> {
      checkArgs("loyalty.admin.listMembers({ collectionId, schemeId, … })", arguments, false)
      const { collectionId, schemeId, ...params } = named
      return request<ListResult<LoyaltyMember>>(
        `/admin/collection/${encodeURIComponent(collectionId)}/loyaltyScheme/${encodeURIComponent(schemeId)}/member${listQuery(params)}`
      )
    }

    /** One contact's membership of a scheme, with their balance (admin only). */
    export async function getMember(contactId: string, params: { collectionId: string; schemeId: string }
    ): Promise<LoyaltyMember> {
      checkArgs("loyalty.admin.getMember(contactId, { collectionId, schemeId })", arguments, true)
      const { collectionId, schemeId } = params
      return request<LoyaltyMember>(
        `/admin/collection/${encodeURIComponent(collectionId)}/loyaltyScheme/${encodeURIComponent(schemeId)}/member/${encodeURIComponent(contactId)}`
      )
    }

    // ── Admin — Transactions ──────────────────────────────────────────────────────

    /**
     * Manually award or deduct points for a contact.
     *
     * - `points` must be a non-zero integer
     * - Positive = award, negative = deduct
     * - Deducting below zero returns HTTP 422 `INSUFFICIENT_BALANCE`
     * - Supply `idempotencyKey` to safely retry without double-crediting
     *
     * Points earned via interaction events are awarded automatically by the
     * server — this endpoint is for manual adjustments and admin overrides.
     */
    export async function recordTransaction(contactId: string, params: { collectionId: string; schemeId: string } & RecordLoyaltyTransactionInput
    ): Promise<LoyaltyTransactionResult> {
      checkArgs("loyalty.admin.recordTransaction(contactId, { collectionId, schemeId, … })", arguments, true)
      const { collectionId, schemeId, ...body } = params
      return post<LoyaltyTransactionResult>(
        `/admin/collection/${encodeURIComponent(collectionId)}/loyaltyScheme/${encodeURIComponent(schemeId)}/member/${encodeURIComponent(contactId)}/transaction`,
        body
      )
    }

    /**
     * One member's points transactions (admin), newest first, a page at a time.
     *
     * @example
     * ```typescript
     * const { items, nextCursor } = await loyalty.admin.listMemberHistory({ collectionId: 'coll_123', schemeId, contactId, limit: 50 })
     * ```
     */
    export async function listMemberHistory(named: { collectionId: string; schemeId: string; contactId: string } & ListOptions
    ): Promise<ListResult<LoyaltyTransaction>> {
      checkArgs("loyalty.admin.listMemberHistory({ collectionId, schemeId, contactId, … })", arguments, false)
      const { collectionId, schemeId, contactId, ...params } = named
      return request<ListResult<LoyaltyTransaction>>(
        `/admin/collection/${encodeURIComponent(collectionId)}/loyaltyScheme/${encodeURIComponent(schemeId)}/member/${encodeURIComponent(contactId)}/history${listQuery(params)}`
      )
    }
  }

  /**
   * The admin functions or the public ones, by the `isAdmin` the host passed in:
   * `loyalty.adminIf(isAdmin).get(…)`. Always admin is `loyalty.admin.get(…)`; always public is
   * `loyalty.get(…)`. Only functions both have can be called through it. It makes no request.
   */
  export function adminIf(isAdmin: true): typeof admin
  export function adminIf(isAdmin: false): typeof loyalty
  export function adminIf(isAdmin: boolean): typeof admin | typeof loyalty
  export function adminIf(isAdmin: boolean): typeof admin | typeof loyalty {
    return pickAdmin('loyalty', isAdmin, admin, loyalty)
  }
}
