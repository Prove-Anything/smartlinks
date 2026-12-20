var __rest = (this && this.__rest) || function (s, e) {
    var t = {};
    for (var p in s) if (Object.prototype.hasOwnProperty.call(s, p) && e.indexOf(p) < 0)
        t[p] = s[p];
    if (s != null && typeof Object.getOwnPropertySymbols === "function")
        for (var i = 0, p = Object.getOwnPropertySymbols(s); i < p.length; i++) {
            if (e.indexOf(p[i]) < 0 && Object.prototype.propertyIsEnumerable.call(s, p[i]))
                t[p[i]] = s[p[i]];
        }
    return t;
};
// src/api/memberships.ts
// Memberships — see docs/memberships.md. A site's join page and "my membership" use the public calls (signed in
// to join or manage); the Memberships app and Studio use `memberships.admin`. Prices and "paid" are never
// taken from the browser: Stripe's webhook makes the membership, and the platform applies what it grants
// (the member's `level` and user groups).
import { checkArgs, SdkRenamedCallError } from "../args.js";
import { request, post, put, patch, del } from '../http.js';
import { describeRecurring } from '../utils/money.js';
import { listQuery } from '../list.js';
import { pickAdmin } from "../adminIf.js";
const pub = (collectionId) => `/public/collection/${encodeURIComponent(collectionId)}/memberships`;
const adm = (collectionId) => `/admin/collection/${encodeURIComponent(collectionId)}/memberships`;
/** Paid memberships: the plans a business offers, joining and leaving one, and the staff side. */
export var memberships;
(function (memberships) {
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
    async function plans(params) {
        checkArgs("memberships.plans({ collectionId, … })", arguments, false);
        const { collectionId } = params, options = __rest(params, ["collectionId"]);
        return request(`${pub(collectionId)}/plans${listQuery(options)}`);
    }
    memberships.plans = plans;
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
    async function start(params) {
        checkArgs("memberships.start({ collectionId, … })", arguments, false);
        const { collectionId } = params, input = __rest(params, ["collectionId"]);
        return post(`${pub(collectionId)}/start`, input);
    }
    memberships.start = start;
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
    async function mine(params) {
        checkArgs("memberships.mine({ collectionId, … })", arguments, false);
        const { collectionId } = params, options = __rest(params, ["collectionId"]);
        return request(`${pub(collectionId)}/mine${listQuery(options)}`);
    }
    memberships.mine = mine;
    /**
     * Cancel: it ends at the end of the paid period, and access stays until then. A one-off plan or a staff
     * grant ends now. Undo with `resume` before the period ends.
     */
    async function cancel(subscriptionId, params) {
        checkArgs("memberships.cancel(subscriptionId, { collectionId })", arguments, true);
        const { collectionId } = params;
        return post(`${pub(collectionId)}/${encodeURIComponent(subscriptionId)}/cancel`, {});
    }
    memberships.cancel = cancel;
    /** Undo a cancel before the period ends. @throws `NOT_CANCELLING` */
    async function resume(subscriptionId, params) {
        checkArgs("memberships.resume(subscriptionId, { collectionId })", arguments, true);
        const { collectionId } = params;
        return post(`${pub(collectionId)}/${encodeURIComponent(subscriptionId)}/resume`, {});
    }
    memberships.resume = resume;
    /**
     * Move to another plan's price. Up (a higher-ranked or dearer plan): at once, charging the difference.
     * Down: from the next renewal (`pendingPriceId` until then). @throws `CANNOT_CHANGE`, `NOT_FOUND`
     */
    async function change(subscriptionId, params) {
        checkArgs("memberships.change(subscriptionId, { collectionId, priceId })", arguments, true);
        const { collectionId, priceId } = params;
        return post(`${pub(collectionId)}/${encodeURIComponent(subscriptionId)}/change`, { priceId });
    }
    memberships.change = change;
    /**
     * What renewing a year paid once (a `fixed` plan) costs now and runs to, or `null` when it can't be
     * renewed (it renews by itself, is a one-off, or ended too long ago). For the manage page's Renew button.
     */
    async function renewal(subscriptionId, params) {
        checkArgs("memberships.renewal(subscriptionId, { collectionId })", arguments, true);
        const { collectionId } = params;
        return request(`${pub(collectionId)}/${encodeURIComponent(subscriptionId)}/renewal`);
    }
    memberships.renewal = renewal;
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
    async function renew(subscriptionId, params) {
        checkArgs("memberships.renew(subscriptionId, { collectionId, … })", arguments, true);
        const { collectionId } = params, input = __rest(params, ["collectionId"]);
        return post(`${pub(collectionId)}/${encodeURIComponent(subscriptionId)}/renew`, input);
    }
    memberships.renew = renew;
    /** Stripe's page for the member's card, invoices and cancelling. Send them to `url`. @throws `NO_BILLING` */
    async function billingLink(subscriptionId, params) {
        checkArgs("memberships.billingLink(subscriptionId, { collectionId, returnUrl })", arguments, true);
        const { collectionId, returnUrl } = params;
        return post(`${pub(collectionId)}/${encodeURIComponent(subscriptionId)}/billing`, { returnUrl });
    }
    memberships.billingLink = billingLink;
    /**
     * Format a plan price for people, in the page's language unless `locale` says otherwise:
     * "£15 a month", "15 € pro Monat", "40 € tous les 3 mois", "99 € una tantum".
     */
    function describePrice(p, locale) {
        return describeRecurring(p, locale);
    }
    memberships.describePrice = describePrice;
    /** The business's side: plans, prices and members (collection admins). Payments use the shop's Stripe set-up. */
    let admin;
    (function (admin) {
        /**
         * The collection's plans with their prices, a page at a time. `active: true` for only the ones open to
         * new members.
         *
         * @example
         * ```typescript
         * const { items, nextCursor } = await memberships.admin.listPlans({ collectionId, active: true })
         * ```
         */
        async function listPlans(named) {
            checkArgs("memberships.admin.listPlans({ collectionId, … })", arguments, false);
            const { collectionId } = named, params = __rest(named, ["collectionId"]);
            return request(`${adm(collectionId)}/plans${listQuery(params)}`);
        }
        admin.listPlans = listPlans;
        /** A plan with its prices and how many live members it has. */
        async function getPlan(planId, params) {
            checkArgs("memberships.admin.getPlan(planId, { collectionId })", arguments, true);
            const { collectionId } = params;
            return request(`${adm(collectionId)}/plans/${encodeURIComponent(planId)}`);
        }
        admin.getPlan = getPlan;
        /** @throws `INVALID_INPUT` */
        /** Create a membership plan (admin only). */
        async function createPlan(params) {
            checkArgs("memberships.admin.createPlan({ collectionId, … })", arguments, false);
            const { collectionId } = params, input = __rest(params, ["collectionId"]);
            return post(`${adm(collectionId)}/plans`, input);
        }
        admin.createPlan = createPlan;
        /**
         * Change a plan. Its term can't change once it has prices. Changed grants reach members when their
         * membership next changes, or at once with `reapply`. @throws `PLAN_HAS_PRICES`
         */
        async function updatePlan(planId, params) {
            checkArgs("memberships.admin.updatePlan(planId, { collectionId, … })", arguments, true);
            const { collectionId } = params, changes = __rest(params, ["collectionId"]);
            return patch(`${adm(collectionId)}/plans/${encodeURIComponent(planId)}`, changes);
        }
        admin.updatePlan = updatePlan;
        /** Only a plan nobody has held; otherwise close it to new members (`active: false`). @throws `PLAN_HAS_MEMBERS` */
        async function removePlan(planId, params) {
            checkArgs("memberships.admin.removePlan(planId, { collectionId })", arguments, true);
            const { collectionId } = params;
            return del(`${adm(collectionId)}/plans/${encodeURIComponent(planId)}`);
        }
        admin.removePlan = removePlan;
        /** Set a plan's price for a currency and billing period (one each): replaces it if there is one. */
        async function setPrice(planId, params) {
            checkArgs("memberships.admin.setPrice(planId, { collectionId, … })", arguments, true);
            const { collectionId } = params, input = __rest(params, ["collectionId"]);
            return put(`${adm(collectionId)}/plans/${encodeURIComponent(planId)}/prices`, input);
        }
        admin.setPrice = setPrice;
        /** Change one of a plan's prices: only the fields given (admin only). */
        async function updatePrice(priceId, params) {
            checkArgs("memberships.admin.updatePrice(priceId, { collectionId, … })", arguments, true);
            const { collectionId } = params, changes = __rest(params, ["collectionId"]);
            return patch(`${adm(collectionId)}/prices/${encodeURIComponent(priceId)}`, changes);
        }
        admin.updatePrice = updatePrice;
        /** A price nobody pays. One that members pay is kept: close it with `active: false`. @throws `PRICE_IN_USE` */
        async function removePrice(priceId, params) {
            checkArgs("memberships.admin.removePrice(priceId, { collectionId })", arguments, true);
            const { collectionId } = params;
            return del(`${adm(collectionId)}/prices/${encodeURIComponent(priceId)}`);
        }
        admin.removePrice = removePrice;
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
        async function list(named) {
            checkArgs("memberships.admin.list({ collectionId, … })", arguments, false);
            const { collectionId } = named, params = __rest(named, ["collectionId"]);
            return request(`${adm(collectionId)}/subscriptions${listQuery(params)}`);
        }
        admin.list = list;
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
        async function query(params) {
            checkArgs("memberships.admin.query({ collectionId, … })", arguments, false);
            const { collectionId } = params, body = __rest(params, ["collectionId"]);
            return post(`${adm(collectionId)}/subscriptions/query`, body);
        }
        admin.query = query;
        /**
         * What a subscriptions query can use: its fields, what each can filter, sort, group or total, and its links.
         * GET /admin/collection/:collectionId/memberships/subscriptions/query
         */
        async function queryFields(params) {
            checkArgs("memberships.admin.queryFields({ collectionId })", arguments, false);
            const { collectionId } = params;
            return request(`${adm(collectionId)}/subscriptions/query`);
        }
        admin.queryFields = queryFields;
        /** One membership by its subscription id (admin only). */
        async function get(subscriptionId, params) {
            checkArgs("memberships.admin.get(subscriptionId, { collectionId })", arguments, true);
            const { collectionId } = params;
            return request(`${adm(collectionId)}/subscriptions/${encodeURIComponent(subscriptionId)}`);
        }
        admin.get = get;
        /** Give someone a plan without payment (free, honorary, paid in cash). Its grants apply at once. */
        async function grant(params) {
            checkArgs("memberships.admin.grant({ collectionId, … })", arguments, false);
            const { collectionId } = params, input = __rest(params, ["collectionId"]);
            return post(`${adm(collectionId)}/subscriptions`, input);
        }
        admin.grant = grant;
        /**
         * Say which company holds a subscription (docs/companies.md): `companyId` names one, `null` takes it
         * off. Nothing else about a subscription changes here: its plan, dates and status have their own calls.
         * PATCH /admin/collection/:collectionId/memberships/subscriptions/:subscriptionId
         */
        async function update(subscriptionId, params) {
            checkArgs("memberships.admin.update(subscriptionId, { collectionId, companyId })", arguments, true);
            const { collectionId } = params, body = __rest(params, ["collectionId"]);
            return patch(`${adm(collectionId)}/subscriptions/${encodeURIComponent(subscriptionId)}`, body);
        }
        admin.update = update;
        /**
         * Cancel at the end of the paid period: access stays until then, and `resume` undoes it. A staff grant or a
         * one-off plan has no period to run out, so it ends now. To end a paid membership now, use `end`.
         */
        async function cancel(subscriptionId, params) {
            checkArgs("memberships.admin.cancel(subscriptionId, { collectionId })", arguments, true);
            if (params.atPeriodEnd !== undefined) {
                throw new SdkRenamedCallError('memberships.admin.cancel', 'memberships.admin.cancel before 3.0.0-alpha.19', '`atPeriodEnd` is gone: `cancel` always ends at the period end, and `memberships.admin.end(subscriptionId, { collectionId })` ends now.');
            }
            const { collectionId } = params;
            return post(`${adm(collectionId)}/subscriptions/${encodeURIComponent(subscriptionId)}/cancel`, {});
        }
        admin.cancel = cancel;
        /** Undo a cancellation that hasn't taken effect yet, so the membership carries on (admin only). */
        async function resume(subscriptionId, params) {
            checkArgs("memberships.admin.resume(subscriptionId, { collectionId })", arguments, true);
            const { collectionId } = params;
            return post(`${adm(collectionId)}/subscriptions/${encodeURIComponent(subscriptionId)}/resume`, {});
        }
        admin.resume = resume;
        /** Move a membership to another plan's price (admin only). */
        async function change(subscriptionId, params) {
            checkArgs("memberships.admin.change(subscriptionId, { collectionId, priceId })", arguments, true);
            const { collectionId, priceId } = params;
            return post(`${adm(collectionId)}/subscriptions/${encodeURIComponent(subscriptionId)}/change`, { priceId });
        }
        admin.change = change;
        /** End now. A paid one is stopped in Stripe at once (no refund is made here). */
        async function end(subscriptionId, params) {
            checkArgs("memberships.admin.end(subscriptionId, { collectionId })", arguments, true);
            const { collectionId } = params;
            return post(`${adm(collectionId)}/subscriptions/${encodeURIComponent(subscriptionId)}/end`, {});
        }
        admin.end = end;
        /**
         * Renew one paid another way (cash at the desk, a transfer, an imported member): one more term of its
         * plan, or to `endsAt`. Not for one that renews by card. `subscription.renewed` goes out.
         * @throws `RENEWS_ITSELF`, `NOTHING_TO_RENEW`, `INVALID_INPUT`
         */
        async function extend(subscriptionId, params) {
            checkArgs("memberships.admin.extend(subscriptionId, { collectionId, … })", arguments, true);
            const { collectionId } = params, input = __rest(params, ["collectionId"]);
            return post(`${adm(collectionId)}/subscriptions/${encodeURIComponent(subscriptionId)}/extend`, input);
        }
        admin.extend = extend;
        /** Re-apply what the plan grants now (after the plan's grants were changed). */
        async function reapply(subscriptionId, params) {
            checkArgs("memberships.admin.reapply(subscriptionId, { collectionId })", arguments, true);
            const { collectionId } = params;
            return post(`${adm(collectionId)}/subscriptions/${encodeURIComponent(subscriptionId)}/reapply`, {});
        }
        admin.reapply = reapply;
    })(admin = memberships.admin || (memberships.admin = {}));
    function adminIf(isAdmin) {
        return pickAdmin('memberships', isAdmin, admin, memberships);
    }
    memberships.adminIf = adminIf;
})(memberships || (memberships = {}));
