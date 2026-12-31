import type { ListOptions, DateRange } from './list.js';
/** `recurring` renews until cancelled; `fixed` is one payment that lasts `length`, then ends. */
export type PlanTerm = 'recurring' | 'fixed';
export interface PlanLength {
    unit: 'month' | 'year';
    count: number;
}
/** What a live subscription to the plan gives. `rank`: when someone holds two plans, the highest sets the level. */
export interface PlanGrants {
    level?: string;
    /** User group ids the member joins (members-only content, screens). */
    groups?: string[];
    rank?: number;
}
/** Products sent each period (a wine club's quarterly case). */
export interface PlanIncludes {
    items?: Array<{
        productId: string;
        variantId?: string;
        quantity: number;
    }>;
}
/**
 * How a plan renews. A `recurring` plan renews by card (`mode: 'auto'`) and takes only `renewsOn`. A `fixed`
 * plan (a year paid once) doesn't renew by itself: members are invited to renew (`subscription.expiring`)
 * and pay again with `memberships.renew`, which continues the same membership.
 */
export interface PlanRenewal {
    /** `auto`: recurring. `invite`: a fixed plan members renew (the default). `none`: a one-off (a season). */
    mode: 'auto' | 'invite' | 'none';
    /** One renewal date for everyone (a club year from 1 April). A fixed plan with one lasts a year. */
    renewsOn: {
        month: number;
        day: number;
    } | null;
    /** Fixed: days before the end to send `subscription.expiring` ([30, 7]). */
    remindDays?: number[];
    /** Fixed: days after the end that renewing still continues the same membership (30). */
    graceDays?: number;
    /** Fixed with `renewsOn`: `part` pays for the whole months left to the date (a part month counts), `full` the full price. */
    firstTerm?: 'part' | 'full';
    /** Fixed with `renewsOn`: joining with fewer whole months left runs on to the following date, at the full price (0: off). */
    lateJoinMonths?: number;
}
/** What a plan's renewal settings take (only what you give is stored; the rest keep their defaults). */
export interface PlanRenewalInput {
    mode?: 'invite' | 'none';
    renewsOn?: {
        month: number;
        day: number;
    } | null;
    remindDays?: number[];
    graceDays?: number;
    firstTerm?: 'part' | 'full';
    lateJoinMonths?: number;
}
/** A plan as the business manages it. */
export interface Plan {
    id: string;
    collectionId: string;
    name: string;
    description: string | null;
    image: string | null;
    term: PlanTerm;
    length: PlanLength | null;
    grants: PlanGrants;
    includes: PlanIncludes;
    /** How it renews, with every default filled in. */
    renewal: PlanRenewal;
    /** Open to new members. */
    active: boolean;
    sort: number;
    metadata: Record<string, any>;
    createdAt: string;
    updatedAt: string;
}
export interface PlanInput {
    name: string;
    description?: string | null;
    image?: string | null;
    term?: PlanTerm;
    /** Required for a `fixed` plan. */
    length?: PlanLength;
    grants?: PlanGrants;
    includes?: PlanIncludes;
    /** How it renews: see `PlanRenewal`. A renewal date (`renewsOn`) on a fixed plan needs `length` of one year. */
    renewal?: PlanRenewalInput | null;
    active?: boolean;
    sort?: number;
    metadata?: Record<string, any>;
}
export type PlanUpdate = Partial<PlanInput>;
/** One of a plan's prices: a currency and a billing period (`interval` null = paid once, for a fixed plan). */
export interface PlanPrice {
    id: string;
    planId: string;
    currency: string;
    amount: number;
    compareAtAmount: number | null;
    /** `month` or `year`, every `intervalCount` of them (every 3 months = month, 3). Null for a fixed plan. */
    interval: 'month' | 'year' | null;
    intervalCount: number;
    /** Free days before the first payment (recurring plans only). */
    trialDays: number | null;
    active: boolean;
    sort: number;
}
export interface PlanPriceInput {
    /** Defaults to the shop's currency. */
    currency?: string;
    amount: number;
    compareAtAmount?: number | null;
    /** Required for a recurring plan; not allowed for a fixed one. */
    interval?: 'month' | 'year';
    intervalCount?: number;
    trialDays?: number | null;
    active?: boolean;
    sort?: number;
}
/** A plan with its prices, as the admin lists it. */
export interface PlanWithPrices extends Plan {
    prices: PlanPrice[];
    /** Live members (on `admin.getPlan`). */
    members?: number;
}
/**
 * What joining today costs and runs to, when it isn't simply the price and the plan's length (a plan with a
 * renewal date for everyone). Show it before joining, as UK subscription rules ask.
 * - fixed: `amount` charged now (the part year) and `endsAt`
 * - recurring: billed from `billedFrom`, Stripe charging a prorated amount up to it now
 */
export interface PlanFirstTerm {
    amount?: number;
    endsAt?: string;
    billedFrom?: string;
    prorated?: boolean;
}
/** A plan as a join page shows it: no private fields. */
export interface PublicPlan {
    id: string;
    name: string;
    description: string | null;
    image: string | null;
    term: PlanTerm;
    length: PlanLength | null;
    level: string | null;
    renewal: Pick<PlanRenewal, 'mode' | 'renewsOn'> | null;
    /** `firstTerm` only when joining today differs from the price and length. A recurring plan on a renewal date has no free trial. */
    prices: Array<Pick<PlanPrice, 'id' | 'currency' | 'amount' | 'compareAtAmount' | 'interval' | 'intervalCount' | 'trialDays'> & {
        firstTerm?: PlanFirstTerm;
    }>;
}
/**
 * - `trialing`    in a free trial
 * - `active`      paid up
 * - `past_due`    a payment failed and Stripe is retrying; access is kept meanwhile, for up to 30 days
 * - `unpaid`      the payment failed for good, or for longer than 30 days: no access; paying the open
 *                 invoice (the billing page) makes it active again
 * - `cancelling`  ends at the end of the paid period; access is kept until then
 * - `ended`
 */
export type SubscriptionStatus = 'trialing' | 'active' | 'past_due' | 'unpaid' | 'cancelling' | 'ended';
/** `stripe`: paid. `manual`: granted by staff (free, honorary, paid another way). */
export type SubscriptionSource = 'stripe' | 'manual';
export interface PlanSubscription {
    id: string;
    collectionId: string;
    contactId: string | null;
    /** The company that holds it, for a company membership: a company's id (docs/companies.md). */
    companyId: string | null;
    userId: string | null;
    planId: string;
    priceId: string | null;
    source: SubscriptionSource;
    status: SubscriptionStatus;
    /** trialing, active, past_due or cancelling: the plan's grants apply. */
    live: boolean;
    currentPeriodStart: string | null;
    currentPeriodEnd: string | null;
    /** When it ends (a fixed plan, a grant with an end, a cancelled one). */
    endsAt: string | null;
    endedAt: string | null;
    cancelReason: 'member' | 'staff' | 'payment_failed' | 'expired' | string | null;
    cancelledBy: string | null;
    /** A downgrade waiting for the next renewal. */
    pendingPriceId: string | null;
    metadata: Record<string, any>;
    createdAt: string;
    updatedAt: string;
    plan?: {
        id: string;
        name: string;
        grants: PlanGrants;
        term: PlanTerm;
    };
}
/** A member's own subscription, as `memberships.mine` returns it. */
export interface MySubscription {
    id: string;
    planId: string;
    priceId: string | null;
    status: SubscriptionStatus;
    live: boolean;
    source: SubscriptionSource;
    currentPeriodEnd: string | null;
    endsAt: string | null;
    pendingPriceId: string | null;
    plan: {
        id: string;
        name: string;
        level: string | null;
        term: PlanTerm;
    } | null;
}
/** What renewing a fixed-term membership costs now and runs to (`memberships.renewal`). */
export interface RenewalOffer {
    price: {
        id: string;
        amount: number;
        currency: string;
        display: string;
    };
    endsAt: string;
}
export interface SubscriptionRenewInput {
    /** Renew onto another fixed plan's one-off price (it must be open). Default: their own. */
    priceId?: string;
    /** https, on your site. Default: the shop's. */
    successUrl?: string;
    cancelUrl?: string;
}
/** Staff renew one paid another way: one more term of its plan, or to `endsAt`. */
export interface SubscriptionExtendInput {
    /** ISO date after the current end. Needed for a plan with no fixed term. */
    endsAt?: string;
    note?: string;
}
export interface SubscriptionStartInput {
    priceId: string;
    /** Where Stripe sends them after paying, and if they turn back. https, on your site. Default: the shop's. */
    successUrl?: string;
    cancelUrl?: string;
}
export interface SubscriptionStartResult {
    checkoutUrl: string;
    sessionId: string;
}
/**
 * What `ctx.sl.memberships.list` takes in a server function (it pages by `limit` and `offset`). In the
 * browser, `memberships.admin.list` takes `SubscriptionListOptions`.
 */
export interface SubscriptionListFilters {
    status?: SubscriptionStatus;
    /** Only live ones (trialing, active, past_due, cancelling). */
    live?: boolean;
    planId?: string;
    contactId?: string;
    companyId?: string;
    userId?: string;
    endsAfter?: string;
    endsBefore?: string;
    limit?: number;
    offset?: number;
}
/** `memberships.admin.list` options: the filters, plus `limit` and `cursor`. */
export interface SubscriptionListOptions extends ListOptions {
    status?: SubscriptionStatus;
    /** Only live ones (trialing, active, past_due, cancelling). */
    live?: boolean;
    planId?: string;
    contactId?: string;
    /** Only those a company holds (a company's id). */
    companyId?: string;
    userId?: string;
    /** When it ends, as a range: `endsAt: { lte: inThirtyDays }` is "ending in the next 30 days". */
    endsAt?: DateRange;
}
/** `memberships.admin.update`: the one thing staff change on a subscription here is the company that holds it. */
export interface SubscriptionUpdate {
    /** A company's id, or `null` for none. */
    companyId: string | null;
}
/** Staff give someone a plan, no payment. */
export interface SubscriptionGrantInput {
    planId: string;
    contactId?: string;
    /** The company that holds it. Left out, it is the contact's primary company at this moment. */
    companyId?: string;
    userId?: string;
    /** ISO date; never ends if left out. */
    endsAt?: string;
    note?: string;
}
/**
 * What `ctx.sl.memberships.list` returns in a server function. In the browser, `memberships.admin.list`
 * and `memberships.admin.listPlans` return `ListResult<T>`.
 */
export interface SubscriptionPage<T> {
    items: T[];
    total: number;
    limit: number;
    offset: number;
}
/** Someone's live memberships and the level they give (server functions: `ctx.sl.memberships.memberOf`). */
export interface MembershipStatus {
    member: boolean;
    level: string | null;
    subscriptions: PlanSubscription[];
}
