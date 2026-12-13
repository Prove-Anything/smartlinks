// src/api/loyalty.ts
import { checkArgs } from "../args"
import { request, post, patch, del } from "../http"
import type {
  LoyaltyScheme,
  LoyaltyMember,
  LoyaltyTransaction,
  LoyaltyEarningRule,
  LoyaltySchemeWithMembership,
  LoyaltyTransactionResult,
  CreateLoyaltySchemeBody,
  UpdateLoyaltySchemeBody,
  CreateLoyaltyEarningRuleBody,
  UpdateLoyaltyEarningRuleBody,
  RecordLoyaltyTransactionBody,
} from "../types/loyalty"
import type { ListResult, ListOptions } from "../types/list"
import { listQuery } from "../list"
import type { Deleted } from "../types/common"

export namespace loyalty {

  // ── Admin — Schemes ───────────────────────────────────────────────────────────

  /**
   * The collection's loyalty schemes (admin), a page at a time. Page with `limit` (50 unless you
   * say) and `cursor`. Pass `includeDeleted: true` to include deleted schemes.
   *
   * @example
   * ```typescript
   * let page = await loyalty.list({ collectionId: 'coll_123', limit: 50 })
   * while (page.nextCursor) page = await loyalty.list({ collectionId: 'coll_123', limit: 50, cursor: page.nextCursor })
   * ```
   */
  export async function list(named: { collectionId: string } & (ListOptions & { includeDeleted?: boolean })
  ): Promise<ListResult<LoyaltyScheme>> {
    checkArgs("loyalty.list({ collectionId, … })", arguments, false)
    const { collectionId, ...params } = named
    return request<ListResult<LoyaltyScheme>>(
      `/admin/collection/${encodeURIComponent(collectionId)}/loyaltyScheme${listQuery(params)}`
    )
  }

  export async function get(schemeId: string, params: { collectionId: string }
  ): Promise<LoyaltyScheme> {
    checkArgs("loyalty.get(schemeId, { collectionId })", arguments, true)
    const { collectionId } = params
    return request<LoyaltyScheme>(
      `/admin/collection/${encodeURIComponent(collectionId)}/loyaltyScheme/${encodeURIComponent(schemeId)}`
    )
  }

  export async function create(params: { collectionId: string } & CreateLoyaltySchemeBody
  ): Promise<LoyaltyScheme> {
    checkArgs("loyalty.create({ collectionId, … })", arguments, false)
    const { collectionId, ...body } = params
    return post<LoyaltyScheme>(
      `/admin/collection/${encodeURIComponent(collectionId)}/loyaltyScheme`,
      body
    )
  }

  export async function update(schemeId: string, params: { collectionId: string } & UpdateLoyaltySchemeBody
  ): Promise<LoyaltyScheme> {
    checkArgs("loyalty.update(schemeId, { collectionId, … })", arguments, true)
    const { collectionId, ...body } = params
    return patch<LoyaltyScheme>(
      `/admin/collection/${encodeURIComponent(collectionId)}/loyaltyScheme/${encodeURIComponent(schemeId)}`,
      body
    )
  }

  export async function remove(schemeId: string, params: { collectionId: string }
  ): Promise<Deleted> {
    checkArgs("loyalty.remove(schemeId, { collectionId })", arguments, true)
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
   * let page = await loyalty.listEarningRules({ collectionId: 'coll_123', schemeId, limit: 50 })
   * while (page.nextCursor) page = await loyalty.listEarningRules({ collectionId: 'coll_123', schemeId, limit: 50, cursor: page.nextCursor })
   * ```
   */
  export async function listEarningRules(params: { collectionId: string; schemeId: string } & ListOptions
  ): Promise<ListResult<LoyaltyEarningRule>> {
    checkArgs("loyalty.listEarningRules({ collectionId, schemeId, … })", arguments, false)
    const { collectionId, schemeId, ...options } = params
    return request<ListResult<LoyaltyEarningRule>>(
      `/admin/collection/${encodeURIComponent(collectionId)}/loyaltyScheme/${encodeURIComponent(schemeId)}/earningRule${listQuery(options)}`
    )
  }

  export async function getEarningRule(ruleId: string, params: { collectionId: string; schemeId: string }
  ): Promise<LoyaltyEarningRule> {
    checkArgs("loyalty.getEarningRule(ruleId, { collectionId, schemeId })", arguments, true)
    const { collectionId, schemeId } = params
    return request<LoyaltyEarningRule>(
      `/admin/collection/${encodeURIComponent(collectionId)}/loyaltyScheme/${encodeURIComponent(schemeId)}/earningRule/${encodeURIComponent(ruleId)}`
    )
  }

  export async function createEarningRule(params: { collectionId: string; schemeId: string } & CreateLoyaltyEarningRuleBody
  ): Promise<LoyaltyEarningRule> {
    checkArgs("loyalty.createEarningRule({ collectionId, schemeId, … })", arguments, false)
    const { collectionId, schemeId, ...body } = params
    return post<LoyaltyEarningRule>(
      `/admin/collection/${encodeURIComponent(collectionId)}/loyaltyScheme/${encodeURIComponent(schemeId)}/earningRule`,
      body
    )
  }

  export async function updateEarningRule(ruleId: string, params: { collectionId: string; schemeId: string } & UpdateLoyaltyEarningRuleBody
  ): Promise<LoyaltyEarningRule> {
    checkArgs("loyalty.updateEarningRule(ruleId, { collectionId, schemeId, … })", arguments, true)
    const { collectionId, schemeId, ...body } = params
    return patch<LoyaltyEarningRule>(
      `/admin/collection/${encodeURIComponent(collectionId)}/loyaltyScheme/${encodeURIComponent(schemeId)}/earningRule/${encodeURIComponent(ruleId)}`,
      body
    )
  }

  export async function removeEarningRule(ruleId: string, params: { collectionId: string; schemeId: string }
  ): Promise<Deleted> {
    checkArgs("loyalty.removeEarningRule(ruleId, { collectionId, schemeId })", arguments, true)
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
   * let page = await loyalty.listMembers({ collectionId: 'coll_123', schemeId, limit: 100 })
   * while (page.nextCursor) page = await loyalty.listMembers({ collectionId: 'coll_123', schemeId, limit: 100, cursor: page.nextCursor })
   * ```
   */
  export async function listMembers(named: { collectionId: string; schemeId: string } & ListOptions
  ): Promise<ListResult<LoyaltyMember>> {
    checkArgs("loyalty.listMembers({ collectionId, schemeId, … })", arguments, false)
    const { collectionId, schemeId, ...params } = named
    return request<ListResult<LoyaltyMember>>(
      `/admin/collection/${encodeURIComponent(collectionId)}/loyaltyScheme/${encodeURIComponent(schemeId)}/member${listQuery(params)}`
    )
  }

  export async function getMember(contactId: string, params: { collectionId: string; schemeId: string }
  ): Promise<LoyaltyMember> {
    checkArgs("loyalty.getMember(contactId, { collectionId, schemeId })", arguments, true)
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
  export async function recordTransaction(contactId: string, params: { collectionId: string; schemeId: string } & RecordLoyaltyTransactionBody
  ): Promise<LoyaltyTransactionResult> {
    checkArgs("loyalty.recordTransaction(contactId, { collectionId, schemeId, … })", arguments, true)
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
   * const { items, nextCursor } = await loyalty.listMemberHistory({ collectionId: 'coll_123', schemeId, contactId, limit: 50 })
   * ```
   */
  export async function listMemberHistory(named: { collectionId: string; schemeId: string; contactId: string } & ListOptions
  ): Promise<ListResult<LoyaltyTransaction>> {
    checkArgs("loyalty.listMemberHistory({ collectionId, schemeId, contactId, … })", arguments, false)
    const { collectionId, schemeId, contactId, ...params } = named
    return request<ListResult<LoyaltyTransaction>>(
      `/admin/collection/${encodeURIComponent(collectionId)}/loyaltyScheme/${encodeURIComponent(schemeId)}/member/${encodeURIComponent(contactId)}/history${listQuery(params)}`
    )
  }

  // ── Public ────────────────────────────────────────────────────────────────────

  /**
   * List active schemes for a collection, a page at a time. No authentication required. Page with
   * `limit` (50 unless you say) and `cursor`.
   *
   * @example
   * ```typescript
   * let page = await loyalty.publicList({ collectionId: 'coll_123', limit: 50 })
   * while (page.nextCursor) page = await loyalty.publicList({ collectionId: 'coll_123', limit: 50, cursor: page.nextCursor })
   * ```
   */
  export async function publicList(params: { collectionId: string } & ListOptions): Promise<ListResult<LoyaltyScheme>> {
    checkArgs("loyalty.publicList({ collectionId, … })", arguments, false)
    const { collectionId, ...options } = params
    return request<ListResult<LoyaltyScheme>>(
      `/public/collection/${encodeURIComponent(collectionId)}/loyaltyScheme${listQuery(options)}`
    )
  }

  /**
   * Get a single active scheme. No authentication required.
   */
  export async function publicGet(schemeId: string, params: { collectionId: string }
  ): Promise<LoyaltyScheme> {
    checkArgs("loyalty.publicGet(schemeId, { collectionId })", arguments, true)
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
   * let page = await loyalty.publicListEarningRules({ collectionId: 'coll_123', schemeId, limit: 50 })
   * while (page.nextCursor) page = await loyalty.publicListEarningRules({ collectionId: 'coll_123', schemeId, limit: 50, cursor: page.nextCursor })
   * ```
   */
  export async function publicListEarningRules(params: { collectionId: string; schemeId: string } & ListOptions
  ): Promise<ListResult<LoyaltyEarningRule>> {
    checkArgs("loyalty.publicListEarningRules({ collectionId, schemeId, … })", arguments, false)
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
   * let page = await loyalty.publicListMine({ collectionId: 'coll_123' })
   * for (const scheme of page.items) console.log(scheme.name, scheme.member?.balance ?? 0)
   * while (page.nextCursor) page = await loyalty.publicListMine({ collectionId: 'coll_123', cursor: page.nextCursor })
   * ```
   */
  export async function publicListMine(params: { collectionId: string } & ListOptions
  ): Promise<ListResult<LoyaltySchemeWithMembership>> {
    checkArgs("loyalty.publicListMine({ collectionId, … })", arguments, false)
    const { collectionId, ...options } = params
    return request<ListResult<LoyaltySchemeWithMembership>>(
      `/public/collection/${encodeURIComponent(collectionId)}/loyaltyScheme/me${listQuery(options)}`
    )
  }

  /**
   * Get the authenticated caller's membership (balance + lifetimePoints)
   * on a specific scheme. Requires authentication.
   */
  export async function publicGetMine(schemeId: string, params: { collectionId: string }
  ): Promise<LoyaltyMember> {
    checkArgs("loyalty.publicGetMine(schemeId, { collectionId })", arguments, true)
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
   * let page = await loyalty.publicListMineHistory({ collectionId: 'coll_123', schemeId, limit: 20 })
   * while (page.nextCursor) page = await loyalty.publicListMineHistory({ collectionId: 'coll_123', schemeId, limit: 20, cursor: page.nextCursor })
   * ```
   */
  export async function publicListMineHistory(named: { collectionId: string; schemeId: string } & ListOptions
  ): Promise<ListResult<LoyaltyTransaction>> {
    checkArgs("loyalty.publicListMineHistory({ collectionId, schemeId, … })", arguments, false)
    const { collectionId, schemeId, ...params } = named
    return request<ListResult<LoyaltyTransaction>>(
      `/public/collection/${encodeURIComponent(collectionId)}/loyaltyScheme/${encodeURIComponent(schemeId)}/member/me/history${listQuery(params)}`
    )
  }
}
