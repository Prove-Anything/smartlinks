// src/api/memberships.ts
// Memberships — see docs/memberships.md. A site's join page and "my membership" use the public calls (signed in
// to join or manage); the Memberships app and Studio use `memberships.admin`. Prices and "paid" are never
// taken from the browser: Stripe's webhook makes the membership, and the platform applies what it grants
// (the member's `level` and user groups).
import { request, post, put, patch, del } from '../http'
import { describeRecurring } from '../utils/money'
import type { StandardQuery, QueryResult, QueryDescription } from '../types/query'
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
  SubscriptionListParams,
  SubscriptionGrantInput,
  SubscriptionUpdate,
  SubscriptionPage,
  PlanGrants,
} from '../types/memberships'

const pub = (collectionId: string) => `/public/collection/${encodeURIComponent(collectionId)}/memberships`
const adm = (collectionId: string) => `/admin/collection/${encodeURIComponent(collectionId)}/memberships`

function qs(params?: Record<string, any>): string {
  if (!params) return ''
  const parts: string[] = []
  for (const [k, v] of Object.entries(params)) {
    if (v === undefined || v === null || v === '') continue
    parts.push(`${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`)
  }
  return parts.length ? `?${parts.join('&')}` : ''
}

export namespace memberships {
  /** Plans open to new members, each with its prices (monthly, yearly, one-off). */
  export async function plans(collectionId: string): Promise<PublicPlan[]> {
    return request<PublicPlan[]>(`${pub(collectionId)}/plans`)
  }

  /**
   * Join a plan: Stripe's checkout page for the chosen price. Send them to `checkoutUrl`. Signed in only (a
   * membership belongs to an account). The membership exists once Stripe confirms the payment.
   *
   * @example
   * ```typescript
   * const plans = await memberships.plans(collectionId)
   * const yearly = plans[0].prices.find((p) => p.interval === 'year')
   * const { checkoutUrl } = await memberships.start(collectionId, {
   *   priceId: yearly.id,
   *   successUrl: `${location.origin}/welcome`,
   *   cancelUrl: `${location.origin}/join`,
   * })
   * location.href = checkoutUrl
   * ```
   * @throws `SIGN_IN_REQUIRED`, `ALREADY_MEMBER`, `NOT_FOUND` (closed plan or price), `PAYMENTS_NOT_READY`, `INVALID_INPUT`
   */
  export async function start(collectionId: string, input: SubscriptionStartInput): Promise<SubscriptionStartResult> {
    return post<SubscriptionStartResult>(`${pub(collectionId)}/start`, input)
  }

  /** The signed-in member's memberships, newest first (ended ones too: check `live`). */
  export async function mine(collectionId: string): Promise<MySubscription[]> {
    return request<MySubscription[]>(`${pub(collectionId)}/mine`)
  }

  /**
   * Cancel: it ends at the end of the paid period, and access stays until then. A one-off plan or a staff
   * grant ends now. Undo with `resume` before the period ends.
   */
  export async function cancel(collectionId: string, subscriptionId: string): Promise<MySubscription> {
    return post<MySubscription>(`${pub(collectionId)}/${encodeURIComponent(subscriptionId)}/cancel`, {})
  }

  /** Undo a cancel before the period ends. @throws `NOT_CANCELLING` */
  export async function resume(collectionId: string, subscriptionId: string): Promise<MySubscription> {
    return post<MySubscription>(`${pub(collectionId)}/${encodeURIComponent(subscriptionId)}/resume`, {})
  }

  /**
   * Move to another plan's price. Up (a higher-ranked or dearer plan): at once, charging the difference.
   * Down: from the next renewal (`pendingPriceId` until then). @throws `CANNOT_CHANGE`, `NOT_FOUND`
   */
  export async function change(collectionId: string, subscriptionId: string, priceId: string): Promise<MySubscription> {
    return post<MySubscription>(`${pub(collectionId)}/${encodeURIComponent(subscriptionId)}/change`, { priceId })
  }

  /** Stripe's page for the member's card, invoices and cancelling. Send them to `url`. @throws `NO_BILLING` */
  export async function billingLink(collectionId: string, subscriptionId: string, returnUrl: string): Promise<{ url: string }> {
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
    export async function listPlans(collectionId: string, params?: { active?: boolean; limit?: number; offset?: number }): Promise<SubscriptionPage<PlanWithPrices>> {
      return request(`${adm(collectionId)}/plans${qs(params)}`)
    }

    /** A plan with its prices and how many live members it has. */
    export async function getPlan(collectionId: string, planId: string): Promise<PlanWithPrices> {
      return request<PlanWithPrices>(`${adm(collectionId)}/plans/${encodeURIComponent(planId)}`)
    }

    /** @throws `INVALID_INPUT` */
    export async function createPlan(collectionId: string, input: PlanInput): Promise<Plan> {
      return post<Plan>(`${adm(collectionId)}/plans`, input)
    }

    /**
     * Change a plan. Its term can't change once it has prices. Changed grants reach members when their
     * membership next changes, or at once with `reapply`. @throws `PLAN_HAS_PRICES`
     */
    export async function updatePlan(collectionId: string, planId: string, changes: PlanUpdate): Promise<Plan> {
      return patch<Plan>(`${adm(collectionId)}/plans/${encodeURIComponent(planId)}`, changes)
    }

    /** Only a plan nobody has held; otherwise close it to new members (`active: false`). @throws `PLAN_HAS_MEMBERS` */
    export async function removePlan(collectionId: string, planId: string): Promise<{ ok: true }> {
      return del(`${adm(collectionId)}/plans/${encodeURIComponent(planId)}`)
    }

    /** Set a plan's price for a currency and billing period (one each): replaces it if there is one. */
    export async function setPrice(collectionId: string, planId: string, input: PlanPriceInput): Promise<PlanPrice> {
      return put<PlanPrice>(`${adm(collectionId)}/plans/${encodeURIComponent(planId)}/prices`, input)
    }

    export async function updatePrice(collectionId: string, priceId: string, changes: Partial<PlanPriceInput>): Promise<PlanPrice> {
      return patch<PlanPrice>(`${adm(collectionId)}/prices/${encodeURIComponent(priceId)}`, changes)
    }

    /** A price nobody pays. One that members pay is kept: close it with `active: false`. @throws `PRICE_IN_USE` */
    export async function removePrice(collectionId: string, priceId: string): Promise<{ ok: true }> {
      return del(`${adm(collectionId)}/prices/${encodeURIComponent(priceId)}`)
    }

    /** Subscriptions (who is on which plan), newest first, with each one's plan. */
    export async function list(collectionId: string, params?: SubscriptionListParams): Promise<SubscriptionPage<PlanSubscription>> {
      return request(`${adm(collectionId)}/subscriptions${qs(params)}`)
    }

    export async function get(collectionId: string, subscriptionId: string): Promise<PlanSubscription> {
      return request<PlanSubscription>(`${adm(collectionId)}/subscriptions/${encodeURIComponent(subscriptionId)}`)
    }

    /**
     * The standard query on subscriptions: filter, sort, page, count and total in one call, with links to
     * the plan, the contact and the company that holds it.
     * POST /admin/collection/:collectionId/memberships/subscriptions/query
     *
     * ```typescript
     * await memberships.admin.query(collectionId, { where: { companyId: { eq: companyId }, status: { in: [active, trialing] } }, count: true })
     * ```
     */
    export async function query(collectionId: string, body: StandardQuery): Promise<QueryResult> {
      return post<QueryResult>(`${adm(collectionId)}/subscriptions/query`, body)
    }

    /**
     * What a subscriptions query can use: its fields, what each can filter, sort, group or total, and its links.
     * GET /admin/collection/:collectionId/memberships/subscriptions/query
     */
    export async function queryFields(collectionId: string): Promise<QueryDescription> {
      return request<QueryDescription>(`${adm(collectionId)}/subscriptions/query`)
    }

    /**
     * Say which company holds a subscription (docs/companies.md): `companyId` names one, `null` takes it
     * off. Nothing else about a subscription changes here.
     * PATCH /admin/collection/:collectionId/memberships/subscriptions/:subscriptionId
     */
    export async function update(collectionId: string, subscriptionId: string, body: SubscriptionUpdate): Promise<PlanSubscription> {
      return patch<PlanSubscription>(`${adm(collectionId)}/subscriptions/${encodeURIComponent(subscriptionId)}`, body)
    }

    /** Give someone a plan without payment (free, honorary, paid in cash). Its grants apply at once. */
    export async function grant(collectionId: string, input: SubscriptionGrantInput): Promise<PlanSubscription> {
      return post<PlanSubscription>(`${adm(collectionId)}/subscriptions`, input)
    }

    /** Cancel at the end of the paid period (default), or now with `atPeriodEnd: false`. */
    export async function cancel(collectionId: string, subscriptionId: string, opts: { atPeriodEnd?: boolean } = {}): Promise<PlanSubscription> {
      return post<PlanSubscription>(`${adm(collectionId)}/subscriptions/${encodeURIComponent(subscriptionId)}/cancel`, opts)
    }

    export async function resume(collectionId: string, subscriptionId: string): Promise<PlanSubscription> {
      return post<PlanSubscription>(`${adm(collectionId)}/subscriptions/${encodeURIComponent(subscriptionId)}/resume`, {})
    }

    export async function change(collectionId: string, subscriptionId: string, priceId: string): Promise<PlanSubscription> {
      return post<PlanSubscription>(`${adm(collectionId)}/subscriptions/${encodeURIComponent(subscriptionId)}/change`, { priceId })
    }

    /** End now. A paid one is stopped in Stripe at once (no refund is made here). */
    export async function end(collectionId: string, subscriptionId: string): Promise<PlanSubscription> {
      return post<PlanSubscription>(`${adm(collectionId)}/subscriptions/${encodeURIComponent(subscriptionId)}/end`, {})
    }

    /** Re-apply what the plan grants now (after the plan's grants were changed). */
    export async function reapply(collectionId: string, subscriptionId: string): Promise<{ level?: string | null; groups: string[] }> {
      return post(`${adm(collectionId)}/subscriptions/${encodeURIComponent(subscriptionId)}/reapply`, {})
    }
  }
}

export type { PlanGrants }
