import type { PublicPlan, MySubscription, SubscriptionStartInput, SubscriptionStartResult, PlanWithPrices, Plan, PlanInput, PlanUpdate, PlanPrice, PlanPriceInput, PlanSubscription, SubscriptionListOptions, SubscriptionGrantInput, PlanGrants, RenewalOffer, SubscriptionRenewInput, SubscriptionExtendInput } from '../types/memberships.js';
import type { ListResult, ListOptions } from '../types/list.js';
import type { Deleted } from "../types/common.js";
export declare namespace memberships {
    /**
     * Plans open to new members, each with its prices (monthly, yearly, one-off), a page at a time. Page
     * with `limit` (50 unless you say) and `cursor`.
     *
     * @example
     * ```typescript
     * let page = await memberships.plans(collectionId, { limit: 50 })
     * page.items.map((p) => p.prices.map((price) => memberships.describePrice(price)))
     * while (page.nextCursor) page = await memberships.plans(collectionId, { limit: 50, cursor: page.nextCursor })
     * ```
     */
    function plans(collectionId: string, options?: ListOptions): Promise<ListResult<PublicPlan>>;
    /**
     * Join a plan: Stripe's checkout page for the chosen price. Send them to `checkoutUrl`. Signed in only (a
     * membership belongs to an account). The membership exists once Stripe confirms the payment.
     *
     * @example
     * ```typescript
     * const { items: plans } = await memberships.plans(collectionId)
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
    function start(collectionId: string, input: SubscriptionStartInput): Promise<SubscriptionStartResult>;
    /**
     * The signed-in member's memberships, newest first (ended ones too: check `live`), a page at a time.
     * Page with `limit` (50 unless you say) and `cursor`.
     *
     * @example
     * ```typescript
     * let page = await memberships.mine(collectionId)
     * const current = page.items.find((s) => s.live)
     * while (page.nextCursor) page = await memberships.mine(collectionId, { cursor: page.nextCursor })
     * ```
     */
    function mine(collectionId: string, options?: ListOptions): Promise<ListResult<MySubscription>>;
    /**
     * Cancel: it ends at the end of the paid period, and access stays until then. A one-off plan or a staff
     * grant ends now. Undo with `resume` before the period ends.
     */
    function cancel(collectionId: string, subscriptionId: string): Promise<MySubscription>;
    /** Undo a cancel before the period ends. @throws `NOT_CANCELLING` */
    function resume(collectionId: string, subscriptionId: string): Promise<MySubscription>;
    /**
     * Move to another plan's price. Up (a higher-ranked or dearer plan): at once, charging the difference.
     * Down: from the next renewal (`pendingPriceId` until then). @throws `CANNOT_CHANGE`, `NOT_FOUND`
     */
    function change(collectionId: string, subscriptionId: string, priceId: string): Promise<MySubscription>;
    /**
     * What renewing a year paid once (a `fixed` plan) costs now and runs to, or `null` when it can't be
     * renewed (it renews by itself, is a one-off, or ended too long ago). For the manage page's Renew button.
     */
    function renewal(collectionId: string, subscriptionId: string): Promise<RenewalOffer | null>;
    /**
     * Renew a year paid once: Stripe's checkout for the next term at the full price. Send them to
     * `checkoutUrl`. It continues the same membership: early, the term is added to the current end (nothing
     * is lost); after the end, within the plan's grace, it starts again. The membership is renewed once
     * Stripe confirms the payment (`subscription.renewed`).
     *
     * @example
     * ```typescript
     * const offer = await memberships.renewal(collectionId, sub.id)
     * if (offer) {
     *   const { checkoutUrl } = await memberships.renew(collectionId, sub.id, { successUrl: `${location.origin}/welcome` })
     *   location.href = checkoutUrl
     * }
     * ```
     * @throws `RENEWS_ITSELF`, `NOT_RENEWABLE` (a one-off), `RENEWAL_CLOSED`, `NOTHING_TO_RENEW`, `NO_RENEWAL_PRICE`, `PAYMENTS_NOT_READY`
     */
    function renew(collectionId: string, subscriptionId: string, input?: SubscriptionRenewInput): Promise<SubscriptionStartResult>;
    /** Stripe's page for the member's card, invoices and cancelling. Send them to `url`. @throws `NO_BILLING` */
    function billingLink(collectionId: string, subscriptionId: string, returnUrl: string): Promise<{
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
         * const { items, nextCursor } = await memberships.admin.listPlans(collectionId, { active: true })
         * ```
         */
        function listPlans(collectionId: string, params?: ListOptions & {
            active?: boolean;
        }): Promise<ListResult<PlanWithPrices>>;
        /** A plan with its prices and how many live members it has. */
        function getPlan(collectionId: string, planId: string): Promise<PlanWithPrices>;
        /** @throws `INVALID_INPUT` */
        function createPlan(collectionId: string, input: PlanInput): Promise<Plan>;
        /**
         * Change a plan. Its term can't change once it has prices. Changed grants reach members when their
         * membership next changes, or at once with `reapply`. @throws `PLAN_HAS_PRICES`
         */
        function updatePlan(collectionId: string, planId: string, changes: PlanUpdate): Promise<Plan>;
        /** Only a plan nobody has held; otherwise close it to new members (`active: false`). @throws `PLAN_HAS_MEMBERS` */
        function removePlan(collectionId: string, planId: string): Promise<Deleted>;
        /** Set a plan's price for a currency and billing period (one each): replaces it if there is one. */
        function setPrice(collectionId: string, planId: string, input: PlanPriceInput): Promise<PlanPrice>;
        function updatePrice(collectionId: string, priceId: string, changes: Partial<PlanPriceInput>): Promise<PlanPrice>;
        /** A price nobody pays. One that members pay is kept: close it with `active: false`. @throws `PRICE_IN_USE` */
        function removePrice(collectionId: string, priceId: string): Promise<Deleted>;
        /**
         * Subscriptions (who is on which plan), newest first, with each one's plan, a page at a time. `count` is how many match in all.
         *
         * @example
         * ```typescript
         * let page = await memberships.admin.list(collectionId, { live: true, limit: 50 })
         * page.items // PlanSubscription[]
         * while (page.nextCursor) page = await memberships.admin.list(collectionId, { live: true, limit: 50, cursor: page.nextCursor })
         * ```
         */
        function list(collectionId: string, params?: SubscriptionListOptions): Promise<ListResult<PlanSubscription>>;
        function get(collectionId: string, subscriptionId: string): Promise<PlanSubscription>;
        /** Give someone a plan without payment (free, honorary, paid in cash). Its grants apply at once. */
        function grant(collectionId: string, input: SubscriptionGrantInput): Promise<PlanSubscription>;
        /** Cancel at the end of the paid period (default), or now with `atPeriodEnd: false`. */
        function cancel(collectionId: string, subscriptionId: string, opts?: {
            atPeriodEnd?: boolean;
        }): Promise<PlanSubscription>;
        function resume(collectionId: string, subscriptionId: string): Promise<PlanSubscription>;
        function change(collectionId: string, subscriptionId: string, priceId: string): Promise<PlanSubscription>;
        /** End now. A paid one is stopped in Stripe at once (no refund is made here). */
        function end(collectionId: string, subscriptionId: string): Promise<PlanSubscription>;
        /**
         * Renew one paid another way (cash at the desk, a transfer, an imported member): one more term of its
         * plan, or to `endsAt`. Not for one that renews by card. `subscription.renewed` goes out.
         * @throws `RENEWS_ITSELF`, `NOTHING_TO_RENEW`, `INVALID_INPUT`
         */
        function extend(collectionId: string, subscriptionId: string, input?: SubscriptionExtendInput): Promise<PlanSubscription>;
        /** Re-apply what the plan grants now (after the plan's grants were changed). */
        function reapply(collectionId: string, subscriptionId: string): Promise<{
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
