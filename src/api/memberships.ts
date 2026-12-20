// src/api/memberships.ts
// Memberships — see docs/memberships.md. A site's join page and "my membership" use the public calls (signed in
// to join or manage); the Memberships app and Studio use `memberships.admin`. Prices and "paid" are never
// taken from the browser: Stripe's webhook makes the membership, and the platform applies what it grants
// (the member's `level` and user groups).
import { checkArgs, SdkRenamedCallError } from "../args"
import { request, post, put, patch, del } from '../http'
import { describeRecurring } from '../utils/money'
import type {
  PublicPlan,
  MySubscription,
  SubscriptionStartInput,
  SubscriptionStartResult,
  PlanWithPrices,
  Plan,
  PlanInput,
  PlanUpdate,
  PlanPrice,
  PlanPriceInput,
  PlanSubscription,
  SubscriptionListOptions,
  SubscriptionGrantInput,
  SubscriptionUpdate,
  PlanGrants,
  RenewalOffer,
  SubscriptionRenewInput,
  SubscriptionExtendInput,
} from '../types/memberships'
import type { ListResult, ListOptions } from '../types/list'
import type { StandardQuery, QueryResult, QueryDescription } from '../types/query'
import { listQuery } from '../list'
import type { Deleted } from "../types/common"
import { pickAdmin } from "../adminIf"

const pub = (collectionId: string) => `/public/collection/${encodeURIComponent(collectionId)}/memberships`
const adm = (collectionId: string) => `/admin/collection/${encodeURIComponent(collectionId)}/memberships`

/** Paid memberships: the plans a business offers, joining and leaving one, and the staff side. */
export namespace memberships {
  /**
   * Plans open to new members, each with its prices (monthly, yearly, one-off), a page at a time. Page
   * with `limit` (50 unless you say) and `cursor`.
   *
   * @example
   * ```typescript
   * let page = await memberships.plans({ collectionId, limit: 50 })
   * page.items.map((p) => p.prices.map((price) => memberships.describePrice(price)))
   * while (page.nextCursor) page = await memberships.plans({ collectionId, limit: 50, cursor: page.nextCursor })
   * ```
   */
  export async function plans(params: { collectionId: string } & ListOptions): Promise<ListResult<PublicPlan>> {
    checkArgs("memberships.plans({ collectionId, … })", arguments, false)
    const { collectionId, ...options } = params
    return request<ListResult<PublicPlan>>(`${pub(collectionId)}/plans${listQuery(options)}`)
  }

  /**
   * Join a plan: Stripe's checkout page for the chosen price. Send them to `checkoutUrl`. Signed in only (a
   * membership belongs to an account). The membership exists once Stripe confirms the payment.
   *
   * @example
   * ```typescript
   * const { items: plans } = await memberships.plans({ collectionId })
   * const yearly = plans[0].prices.find((p) => p.interval === 'year')
   * const { checkoutUrl } = await memberships.start({
   *   collectionId,
   *   priceId: yearly.id,
   *   successUrl: `${location.origin}/welcome`,
   *   cancelUrl: `${location.origin}/join`,
   * })
   * location.href = checkoutUrl
   * ```
   * @throws `SIGN_IN_REQUIRED`, `ALREADY_MEMBER`, `NOT_FOUND` (closed plan or price), `PAYMENTS_NOT_READY`, `INVALID_INPUT`
   */
  export async function start(params: { collectionId: string } & SubscriptionStartInput): Promise<SubscriptionStartResult> {
    checkArgs("memberships.start({ collectionId, … })", arguments, false)
    const { collectionId, ...input } = params
    return post<SubscriptionStartResult>(`${pub(collectionId)}/start`, input)
  }

  /**
   * The signed-in member's memberships, newest first (ended ones too: check `live`), a page at a time.
   * Page with `limit` (50 unless you say) and `cursor`.
   *
   * @example
   * ```typescript
   * let page = await memberships.mine({ collectionId })
   * const current = page.items.find((s) => s.live)
   * while (page.nextCursor) page = await memberships.mine({ collectionId, cursor: page.nextCursor })
   * ```
   */
  export async function mine(params: { collectionId: string } & ListOptions): Promise<ListResult<MySubscription>> {
    checkArgs("memberships.mine({ collectionId, … })", arguments, false)
    const { collectionId, ...options } = params
    return request<ListResult<MySubscription>>(`${pub(collectionId)}/mine${listQuery(options)}`)
  }

  /**
   * Cancel: it ends at the end of the paid period, and access stays until then. A one-off plan or a staff
   * grant ends now. Undo with `resume` before the period ends.
   */
  export async function cancel(subscriptionId: string, params: { collectionId: string }): Promise<MySubscription> {
    checkArgs("memberships.cancel(subscriptionId, { collectionId })", arguments, true)
    const { collectionId } = params
    return post<MySubscription>(`${pub(collectionId)}/${encodeURIComponent(subscriptionId)}/cancel`, {})
  }

  /** Undo a cancel before the period ends. @throws `NOT_CANCELLING` */
  export async function resume(subscriptionId: string, params: { collectionId: string }): Promise<MySubscription> {
    checkArgs("memberships.resume(subscriptionId, { collectionId })", arguments, true)
    const { collectionId } = params
    return post<MySubscription>(`${pub(collectionId)}/${encodeURIComponent(subscriptionId)}/resume`, {})
  }

  /**
   * Move to another plan's price. Up (a higher-ranked or dearer plan): at once, charging the difference.
   * Down: from the next renewal (`pendingPriceId` until then). @throws `CANNOT_CHANGE`, `NOT_FOUND`
   */
  export async function change(subscriptionId: string, params: { collectionId: string; priceId: string }): Promise<MySubscription> {
    checkArgs("memberships.change(subscriptionId, { collectionId, priceId })", arguments, true)
    const { collectionId, priceId } = params
    return post<MySubscription>(`${pub(collectionId)}/${encodeURIComponent(subscriptionId)}/change`, { priceId })
  }

  /**
   * What renewing a year paid once (a `fixed` plan) costs now and runs to, or `null` when it can't be
   * renewed (it renews by itself, is a one-off, or ended too long ago). For the manage page's Renew button.
   */
  export async function renewal(subscriptionId: string, params: { collectionId: string }): Promise<RenewalOffer | null> {
    checkArgs("memberships.renewal(subscriptionId, { collectionId })", arguments, true)
    const { collectionId } = params
    return request<RenewalOffer | null>(`${pub(collectionId)}/${encodeURIComponent(subscriptionId)}/renewal`)
  }

  /**
   * Renew a year paid once: Stripe's checkout for the next term at the full price. Send them to
   * `checkoutUrl`. It continues the same membership: early, the term is added to the current end (nothing
   * is lost); after the end, within the plan's grace, it starts again. The membership is renewed once
   * Stripe confirms the payment (`subscription.renewed`).
   *
   * @example
   * ```typescript
   * const offer = await memberships.renewal(sub.id, { collectionId })
   * if (offer) {
   *   const { checkoutUrl } = await memberships.renew(sub.id, { collectionId, successUrl: `${location.origin}/welcome` })
   *   location.href = checkoutUrl
   * }
   * ```
   * @throws `RENEWS_ITSELF`, `NOT_RENEWABLE` (a one-off), `RENEWAL_CLOSED`, `NOTHING_TO_RENEW`, `NO_RENEWAL_PRICE`, `PAYMENTS_NOT_READY`
   */
  export async function renew(subscriptionId: string, params: { collectionId: string } & SubscriptionRenewInput): Promise<SubscriptionStartResult> {
    checkArgs("memberships.renew(subscriptionId, { collectionId, … })", arguments, true)
    const { collectionId, ...input } = params
    return post<SubscriptionStartResult>(`${pub(collectionId)}/${encodeURIComponent(subscriptionId)}/renew`, input)
  }

  /** Stripe's page for the member's card, invoices and cancelling. Send them to `url`. @throws `NO_BILLING` */
  export async function billingLink(subscriptionId: string, params: { collectionId: string; returnUrl: string }): Promise<{ url: string }> {
    checkArgs("memberships.billingLink(subscriptionId, { collectionId, returnUrl })", arguments, true)
    const { collectionId, returnUrl } = params
    return post<{ url: string }>(`${pub(collectionId)}/${encodeURIComponent(subscriptionId)}/billing`, { returnUrl })
  }

  /**
   * Format a plan price for people, in the page's language unless `locale` says otherwise:
   * "£15 a month", "15 € pro Monat", "40 € tous les 3 mois", "99 € una tantum".
   */
  export function describePrice(p: { amount: number; currency: string; interval: 'month' | 'year' | null; intervalCount?: number }, locale?: string): string {
    return describeRecurring(p, locale)
  }

  /** The business's side: plans, prices and members (collection admins). Payments use the shop's Stripe set-up. */
  export namespace admin {
    /**
     * The collection's plans with their prices, a page at a time. `active: true` for only the ones open to
     * new members.
     *
     * @example
     * ```typescript
     * const { items, nextCursor } = await memberships.admin.listPlans({ collectionId, active: true })
     * ```
     */
    export async function listPlans(named: { collectionId: string } & (ListOptions & { active?: boolean })): Promise<ListResult<PlanWithPrices>> {
    checkArgs("memberships.admin.listPlans({ collectionId, … })", arguments, false)
    const { collectionId, ...params } = named
      return request(`${adm(collectionId)}/plans${listQuery(params)}`)
    }

    /** A plan with its prices and how many live members it has. */
    export async function getPlan(planId: string, params: { collectionId: string }): Promise<PlanWithPrices> {
    checkArgs("memberships.admin.getPlan(planId, { collectionId })", arguments, true)
    const { collectionId } = params
      return request<PlanWithPrices>(`${adm(collectionId)}/plans/${encodeURIComponent(planId)}`)
    }

    /** @throws `INVALID_INPUT` */
    /** Create a membership plan (admin only). */
    export async function createPlan(params: { collectionId: string } & PlanInput): Promise<Plan> {
    checkArgs("memberships.admin.createPlan({ collectionId, … })", arguments, false)
    const { collectionId, ...input } = params
      return post<Plan>(`${adm(collectionId)}/plans`, input)
    }

    /**
     * Change a plan. Its term can't change once it has prices. Changed grants reach members when their
     * membership next changes, or at once with `reapply`. @throws `PLAN_HAS_PRICES`
     */
    export async function updatePlan(planId: string, params: { collectionId: string } & PlanUpdate): Promise<Plan> {
    checkArgs("memberships.admin.updatePlan(planId, { collectionId, … })", arguments, true)
    const { collectionId, ...changes } = params
      return patch<Plan>(`${adm(collectionId)}/plans/${encodeURIComponent(planId)}`, changes)
    }

    /** Only a plan nobody has held; otherwise close it to new members (`active: false`). @throws `PLAN_HAS_MEMBERS` */
    export async function removePlan(planId: string, params: { collectionId: string }): Promise<Deleted> {
    checkArgs("memberships.admin.removePlan(planId, { collectionId })", arguments, true)
    const { collectionId } = params
      return del<Deleted>(`${adm(collectionId)}/plans/${encodeURIComponent(planId)}`)
    }

    /** Set a plan's price for a currency and billing period (one each): replaces it if there is one. */
    export async function setPrice(planId: string, params: { collectionId: string } & PlanPriceInput): Promise<PlanPrice> {
    checkArgs("memberships.admin.setPrice(planId, { collectionId, … })", arguments, true)
    const { collectionId, ...input } = params
      return put<PlanPrice>(`${adm(collectionId)}/plans/${encodeURIComponent(planId)}/prices`, input)
    }

    /** Change one of a plan's prices: only the fields given (admin only). */
    export async function updatePrice(priceId: string, params: { collectionId: string } & Partial<PlanPriceInput>): Promise<PlanPrice> {
    checkArgs("memberships.admin.updatePrice(priceId, { collectionId, … })", arguments, true)
    const { collectionId, ...changes } = params
      return patch<PlanPrice>(`${adm(collectionId)}/prices/${encodeURIComponent(priceId)}`, changes)
    }

    /** A price nobody pays. One that members pay is kept: close it with `active: false`. @throws `PRICE_IN_USE` */
    export async function removePrice(priceId: string, params: { collectionId: string }): Promise<Deleted> {
    checkArgs("memberships.admin.removePrice(priceId, { collectionId })", arguments, true)
    const { collectionId } = params
      return del<Deleted>(`${adm(collectionId)}/prices/${encodeURIComponent(priceId)}`)
    }

    /**
     * Subscriptions (who is on which plan), newest first, with each one's plan, a page at a time. `count` is how many match in all.
     *
     * @example
     * ```typescript
     * let page = await memberships.admin.list({ collectionId, live: true, limit: 50 })
     * page.items // PlanSubscription[]
     * while (page.nextCursor) page = await memberships.admin.list({ collectionId, live: true, limit: 50, cursor: page.nextCursor })
     * ```
     */
    export async function list(named: { collectionId: string } & SubscriptionListOptions): Promise<ListResult<PlanSubscription>> {
    checkArgs("memberships.admin.list({ collectionId, … })", arguments, false)
    const { collectionId, ...params } = named
      return request(`${adm(collectionId)}/subscriptions${listQuery(params)}`)
    }

    /**
     * The standard query on subscriptions: filter, sort, page, count and total in one call
     * (docs/standard-query.md).
     * POST /admin/collection/:collectionId/memberships/subscriptions/query
     *
     * Fields: id, contactId, companyId, userId, planId, priceId, source (`"stripe"` or `"manual"`),
     * status (trialing, active, past_due, unpaid, cancelling, ended), currentPeriodStart,
     * currentPeriodEnd, endsAt, endedAt, cancelReason, cancelledBy, createdAt, updatedAt. Follows a
     * subscription to its `contact` and its `company`.
     *
     * ```typescript
     * // Members by plan
     * await memberships.admin.query({
     *   collectionId,
     *   where: { status: { in: ['trialing', 'active', 'past_due', 'cancelling'] } },
     *   groupBy: ['planId'], aggregates: { members: { count: true } },
     * })
     * // The memberships one company holds
     * await memberships.admin.query({ collectionId, where: { companyId }, expand: { contact: ['firstName', 'lastName'] } })
     * ```
     */
    export async function query(params: { collectionId: string } & StandardQuery): Promise<QueryResult> {
      checkArgs("memberships.admin.query({ collectionId, … })", arguments, false)
      const { collectionId, ...body } = params
      return post<QueryResult>(`${adm(collectionId)}/subscriptions/query`, body)
    }

    /**
     * What a subscriptions query can use: its fields, what each can filter, sort, group or total, and its links.
     * GET /admin/collection/:collectionId/memberships/subscriptions/query
     */
    export async function queryFields(params: { collectionId: string }): Promise<QueryDescription> {
      checkArgs("memberships.admin.queryFields({ collectionId })", arguments, false)
      const { collectionId } = params
      return request<QueryDescription>(`${adm(collectionId)}/subscriptions/query`)
    }

    /** One membership by its subscription id (admin only). */
    export async function get(subscriptionId: string, params: { collectionId: string }): Promise<PlanSubscription> {
    checkArgs("memberships.admin.get(subscriptionId, { collectionId })", arguments, true)
    const { collectionId } = params
      return request<PlanSubscription>(`${adm(collectionId)}/subscriptions/${encodeURIComponent(subscriptionId)}`)
    }

    /** Give someone a plan without payment (free, honorary, paid in cash). Its grants apply at once. */
    export async function grant(params: { collectionId: string } & SubscriptionGrantInput): Promise<PlanSubscription> {
    checkArgs("memberships.admin.grant({ collectionId, … })", arguments, false)
    const { collectionId, ...input } = params
      return post<PlanSubscription>(`${adm(collectionId)}/subscriptions`, input)
    }

    /**
     * Say which company holds a subscription (docs/companies.md): `companyId` names one, `null` takes it
     * off. Nothing else about a subscription changes here: its plan, dates and status have their own calls.
     * PATCH /admin/collection/:collectionId/memberships/subscriptions/:subscriptionId
     */
    export async function update(subscriptionId: string, params: { collectionId: string } & SubscriptionUpdate): Promise<PlanSubscription> {
      checkArgs("memberships.admin.update(subscriptionId, { collectionId, companyId })", arguments, true)
      const { collectionId, ...body } = params
      return patch<PlanSubscription>(`${adm(collectionId)}/subscriptions/${encodeURIComponent(subscriptionId)}`, body)
    }

    /**
     * Cancel at the end of the paid period: access stays until then, and `resume` undoes it. A staff grant or a
     * one-off plan has no period to run out, so it ends now. To end a paid membership now, use `end`.
     */
    export async function cancel(subscriptionId: string, params: { collectionId: string }): Promise<PlanSubscription> {
    checkArgs("memberships.admin.cancel(subscriptionId, { collectionId })", arguments, true)
    if ((params as { atPeriodEnd?: unknown }).atPeriodEnd !== undefined) {
      throw new SdkRenamedCallError('memberships.admin.cancel', 'memberships.admin.cancel before 3.0.0-alpha.19', '`atPeriodEnd` is gone: `cancel` always ends at the period end, and `memberships.admin.end(subscriptionId, { collectionId })` ends now.')
    }
    const { collectionId } = params
      return post<PlanSubscription>(`${adm(collectionId)}/subscriptions/${encodeURIComponent(subscriptionId)}/cancel`, {})
    }

    /** Undo a cancellation that hasn't taken effect yet, so the membership carries on (admin only). */
    export async function resume(subscriptionId: string, params: { collectionId: string }): Promise<PlanSubscription> {
    checkArgs("memberships.admin.resume(subscriptionId, { collectionId })", arguments, true)
    const { collectionId } = params
      return post<PlanSubscription>(`${adm(collectionId)}/subscriptions/${encodeURIComponent(subscriptionId)}/resume`, {})
    }

    /** Move a membership to another plan's price (admin only). */
    export async function change(subscriptionId: string, params: { collectionId: string; priceId: string }): Promise<PlanSubscription> {
    checkArgs("memberships.admin.change(subscriptionId, { collectionId, priceId })", arguments, true)
    const { collectionId, priceId } = params
      return post<PlanSubscription>(`${adm(collectionId)}/subscriptions/${encodeURIComponent(subscriptionId)}/change`, { priceId })
    }

    /** End now. A paid one is stopped in Stripe at once (no refund is made here). */
    export async function end(subscriptionId: string, params: { collectionId: string }): Promise<PlanSubscription> {
    checkArgs("memberships.admin.end(subscriptionId, { collectionId })", arguments, true)
    const { collectionId } = params
      return post<PlanSubscription>(`${adm(collectionId)}/subscriptions/${encodeURIComponent(subscriptionId)}/end`, {})
    }

    /**
     * Renew one paid another way (cash at the desk, a transfer, an imported member): one more term of its
     * plan, or to `endsAt`. Not for one that renews by card. `subscription.renewed` goes out.
     * @throws `RENEWS_ITSELF`, `NOTHING_TO_RENEW`, `INVALID_INPUT`
     */
    export async function extend(subscriptionId: string, params: { collectionId: string } & SubscriptionExtendInput): Promise<PlanSubscription> {
    checkArgs("memberships.admin.extend(subscriptionId, { collectionId, … })", arguments, true)
    const { collectionId, ...input } = params
      return post<PlanSubscription>(`${adm(collectionId)}/subscriptions/${encodeURIComponent(subscriptionId)}/extend`, input)
    }

    /** Re-apply what the plan grants now (after the plan's grants were changed). */
    export async function reapply(subscriptionId: string, params: { collectionId: string }): Promise<{ level?: string | null; groups: string[] }> {
    checkArgs("memberships.admin.reapply(subscriptionId, { collectionId })", arguments, true)
    const { collectionId } = params
      return post(`${adm(collectionId)}/subscriptions/${encodeURIComponent(subscriptionId)}/reapply`, {})
    }
  }

  /**
   * The admin functions or the public ones, by the `isAdmin` the host passed in:
   * `memberships.adminIf(isAdmin).get(…)`. Always admin is `memberships.admin.get(…)`; always public is
   * `memberships.get(…)`. Only functions both have can be called through it. It makes no request.
   */
  export function adminIf(isAdmin: true): typeof admin
  export function adminIf(isAdmin: false): typeof memberships
  export function adminIf(isAdmin: boolean): typeof admin | typeof memberships
  export function adminIf(isAdmin: boolean): typeof admin | typeof memberships {
    return pickAdmin('memberships', isAdmin, admin, memberships)
  }
}

export type { PlanGrants }
