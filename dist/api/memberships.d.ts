import type { PublicPlan, MySubscription, SubscriptionStartInput, SubscriptionStartResult, PlanWithPrices, Plan, PlanInput, PlanUpdate, PlanPrice, PlanPriceInput, PlanSubscription, SubscriptionListOptions, SubscriptionGrantInput, SubscriptionUpdate, PlanGrants, RenewalOffer, SubscriptionRenewInput, SubscriptionExtendInput } from '../types/memberships.js';
import type { ListResult, ListOptions } from '../types/list.js';
import type { StandardQuery, QueryResult, QueryDescription } from '../types/query.js';
import type { Deleted } from "../types/common.js";
/** Paid memberships: the plans a business offers, joining and leaving one, and the staff side. */
export declare namespace memberships {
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
    function plans(params: {
        collectionId: string;
    } & ListOptions): Promise<ListResult<PublicPlan>>;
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
    function start(params: {
        collectionId: string;
    } & SubscriptionStartInput): Promise<SubscriptionStartResult>;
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
    function mine(params: {
        collectionId: string;
    } & ListOptions): Promise<ListResult<MySubscription>>;
    /**
     * Cancel: it ends at the end of the paid period, and access stays until then. A one-off plan or a staff
     * grant ends now. Undo with `resume` before the period ends.
     */
    function cancel(subscriptionId: string, params: {
        collectionId: string;
    }): Promise<MySubscription>;
    /** Undo a cancel before the period ends. @throws `NOT_CANCELLING` */
    function resume(subscriptionId: string, params: {
        collectionId: string;
    }): Promise<MySubscription>;
    /**
     * Move to another plan's price. Up (a higher-ranked or dearer plan): at once, charging the difference.
     * Down: from the next renewal (`pendingPriceId` until then). @throws `CANNOT_CHANGE`, `NOT_FOUND`
     */
    function change(subscriptionId: string, params: {
        collectionId: string;
        priceId: string;
    }): Promise<MySubscription>;
    /**
     * What renewing a year paid once (a `fixed` plan) costs now and runs to, or `null` when it can't be
     * renewed (it renews by itself, is a one-off, or ended too long ago). For the manage page's Renew button.
     */
    function renewal(subscriptionId: string, params: {
        collectionId: string;
    }): Promise<RenewalOffer | null>;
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
    function renew(subscriptionId: string, params: {
        collectionId: string;
    } & SubscriptionRenewInput): Promise<SubscriptionStartResult>;
    /** Stripe's page for the member's card, invoices and cancelling. Send them to `url`. @throws `NO_BILLING` */
    function billingLink(subscriptionId: string, params: {
        collectionId: string;
        returnUrl: string;
    }): Promise<{
        url: string;
    }>;
    /**
     * Format a plan price for people, in the page's language unless `locale` says otherwise:
     * "£15 a month", "15 € pro Monat", "40 € tous les 3 mois", "99 € una tantum".
     */
    function describePrice(p: {
        amount: number;
        currency: string;
        interval: 'month' | 'year' | null;
        intervalCount?: number;
    }, locale?: string): string;
    /** The business's side: plans, prices and members (collection admins). Payments use the shop's Stripe set-up. */
    namespace admin {
        /**
         * The collection's plans with their prices, a page at a time. `active: true` for only the ones open to
         * new members.
         *
         * @example
         * ```typescript
         * const { items, nextCursor } = await memberships.admin.listPlans({ collectionId, active: true })
         * ```
         */
        function listPlans(named: {
            collectionId: string;
        } & (ListOptions & {
            active?: boolean;
        })): Promise<ListResult<PlanWithPrices>>;
        /** A plan with its prices and how many live members it has. */
        function getPlan(planId: string, params: {
            collectionId: string;
        }): Promise<PlanWithPrices>;
        /** @throws `INVALID_INPUT` */
        /** Create a membership plan (admin only). */
        function createPlan(params: {
            collectionId: string;
        } & PlanInput): Promise<Plan>;
        /**
         * Change a plan. Its term can't change once it has prices. Changed grants reach members when their
         * membership next changes, or at once with `reapply`. @throws `PLAN_HAS_PRICES`
         */
        function updatePlan(planId: string, params: {
            collectionId: string;
        } & PlanUpdate): Promise<Plan>;
        /** Only a plan nobody has held; otherwise close it to new members (`active: false`). @throws `PLAN_HAS_MEMBERS` */
        function removePlan(planId: string, params: {
            collectionId: string;
        }): Promise<Deleted>;
        /** Set a plan's price for a currency and billing period (one each): replaces it if there is one. */
        function setPrice(planId: string, params: {
            collectionId: string;
        } & PlanPriceInput): Promise<PlanPrice>;
        /** Change one of a plan's prices: only the fields given (admin only). */
        function updatePrice(priceId: string, params: {
            collectionId: string;
        } & Partial<PlanPriceInput>): Promise<PlanPrice>;
        /** A price nobody pays. One that members pay is kept: close it with `active: false`. @throws `PRICE_IN_USE` */
        function removePrice(priceId: string, params: {
            collectionId: string;
        }): Promise<Deleted>;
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
        function list(named: {
            collectionId: string;
        } & SubscriptionListOptions): Promise<ListResult<PlanSubscription>>;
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
        function query(params: {
            collectionId: string;
        } & StandardQuery): Promise<QueryResult>;
        /**
         * What a subscriptions query can use: its fields, what each can filter, sort, group or total, and its links.
         * GET /admin/collection/:collectionId/memberships/subscriptions/query
         */
        function queryFields(params: {
            collectionId: string;
        }): Promise<QueryDescription>;
        /** One membership by its subscription id (admin only). */
        function get(subscriptionId: string, params: {
            collectionId: string;
        }): Promise<PlanSubscription>;
        /** Give someone a plan without payment (free, honorary, paid in cash). Its grants apply at once. */
        function grant(params: {
            collectionId: string;
        } & SubscriptionGrantInput): Promise<PlanSubscription>;
        /**
         * Say which company holds a subscription (docs/companies.md): `companyId` names one, `null` takes it
         * off. Nothing else about a subscription changes here: its plan, dates and status have their own calls.
         * PATCH /admin/collection/:collectionId/memberships/subscriptions/:subscriptionId
         */
        function update(subscriptionId: string, params: {
            collectionId: string;
        } & SubscriptionUpdate): Promise<PlanSubscription>;
        /**
         * Cancel at the end of the paid period: access stays until then, and `resume` undoes it. A staff grant or a
         * one-off plan has no period to run out, so it ends now. To end a paid membership now, use `end`.
         */
        function cancel(subscriptionId: string, params: {
            collectionId: string;
        }): Promise<PlanSubscription>;
        /** Undo a cancellation that hasn't taken effect yet, so the membership carries on (admin only). */
        function resume(subscriptionId: string, params: {
            collectionId: string;
        }): Promise<PlanSubscription>;
        /** Move a membership to another plan's price (admin only). */
        function change(subscriptionId: string, params: {
            collectionId: string;
            priceId: string;
        }): Promise<PlanSubscription>;
        /** End now. A paid one is stopped in Stripe at once (no refund is made here). */
        function end(subscriptionId: string, params: {
            collectionId: string;
        }): Promise<PlanSubscription>;
        /**
         * Renew one paid another way (cash at the desk, a transfer, an imported member): one more term of its
         * plan, or to `endsAt`. Not for one that renews by card. `subscription.renewed` goes out.
         * @throws `RENEWS_ITSELF`, `NOTHING_TO_RENEW`, `INVALID_INPUT`
         */
        function extend(subscriptionId: string, params: {
            collectionId: string;
        } & SubscriptionExtendInput): Promise<PlanSubscription>;
        /** Re-apply what the plan grants now (after the plan's grants were changed). */
        function reapply(subscriptionId: string, params: {
            collectionId: string;
        }): Promise<{
            level?: string | null;
            groups: string[];
        }>;
    }
    /**
     * The admin functions or the public ones, by the `isAdmin` the host passed in:
     * `memberships.adminIf(isAdmin).get(…)`. Always admin is `memberships.admin.get(…)`; always public is
     * `memberships.get(…)`. Only functions both have can be called through it. It makes no request.
     */
    function adminIf(isAdmin: true): typeof admin;
    function adminIf(isAdmin: false): typeof memberships;
    function adminIf(isAdmin: boolean): typeof admin | typeof memberships;
}
export type { PlanGrants };
