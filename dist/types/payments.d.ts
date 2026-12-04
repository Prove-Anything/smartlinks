/** What a page needs before it shows a payment form. */
export interface PaymentsPublicConfig {
    /** True when the business has connected Stripe and this server can take payments. */
    ready: boolean;
    /** SmartLinks' Stripe publishable key: `loadStripe(publishableKey, { stripeAccount: accountId })`. */
    publishableKey: string | null;
    /** The business's connected Stripe account. */
    accountId: string | null;
}
export interface PaymentIntentInput {
    /** The app taking the payment. It must be installed and switched on in the collection. */
    appId: string;
    /** Minor units (pence, cents), a whole number: 500 = £5.00. */
    amount: number;
    /** Three-letter code: 'GBP'. */
    currency: string;
    /** Stripe emails its receipt here. */
    email?: string;
    /** Shown in the business's Stripe dashboard and on Stripe's receipt. */
    description?: string;
    /** Your own reference (a campaign, a ticket batch), kept on the payment as metadata.reference. */
    reference?: string;
    /** Up to 15 of your own values (strings or numbers), kept on the payment. `kind`, `collectionId`, `appId` and `reference` are ours. */
    metadata?: Record<string, string | number | boolean>;
    /** Card only (no Link, no other methods). Apple Pay and Google Pay are cards. */
    cardOnly?: boolean;
    /** The same key twice gives the same payment, not a second one. */
    idempotencyKey?: string;
}
export interface PaymentIntentResult {
    paymentIntentId: string;
    /** Pass to Stripe Elements (`elements({ clientSecret })`) or `stripe.confirmPayment`. */
    clientSecret: string;
    publishableKey: string;
    accountId: string;
    amount: number;
    currency: string;
    /** What SmartLinks takes from this payment for this app (minor units). Often 0. */
    fee: number;
}
/** The business's payments account, as Studio → Payments shows it. */
export interface PaymentsStatus {
    connected: boolean;
    accountId?: string;
    /** Stripe can take payments for this business. Null when this server can't ask Stripe. */
    chargesEnabled?: boolean | null;
    /** The business has given Stripe all it asked for. */
    detailsSubmitted?: boolean | null;
    /** Stripe can pay money out to the business's bank. */
    payoutsEnabled?: boolean | null;
    /** This server has SmartLinks' Stripe platform key. */
    platformReady: boolean;
    /** This server can give pages the publishable key (in-page payments). */
    publishableKeySet: boolean;
    /** What SmartLinks takes from each app asked about (`appIds`). */
    fees: Array<{
        appId: string;
        bps: number;
        percent: number;
    }>;
}
export interface PaymentsConnectInput {
    /** Where Stripe sends the person back when they finish (or stop): check `payments.admin.status`. */
    returnUrl: string;
    /** Where Stripe sends them if the link ran out: make a new link there. */
    refreshUrl: string;
    /** Two-letter country for a new account ('GB' unless you say). */
    country?: string;
}
/** One payment on the business's account. */
export interface PaymentRecord {
    id: string;
    amount: number;
    amountReceived: number;
    currency: string;
    /** Stripe's status: 'succeeded', 'requires_payment_method', 'processing', 'canceled', … */
    status: string;
    created: string;
    email: string | null;
    metadata: Record<string, string>;
}
export interface PaymentListParams {
    appId?: string;
    /** ISO date: only payments made since. */
    since?: string;
    /** Up to 500 (100 unless you say). */
    limit?: number;
    /** The `next` of the previous page. */
    after?: string;
}
export interface PaymentList {
    data: PaymentRecord[];
    hasMore: boolean;
    next: string | null;
}
export interface PaymentDomainResult {
    domain: string;
    /** Stripe's status for Apple Pay on the domain: 'active', 'inactive', … */
    applePay: string;
    googlePay: string;
}
