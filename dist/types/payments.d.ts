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
    /** The connected Stripe account's business name, when Stripe has one. */
    name?: string | null;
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
    /**
     * The apps here that take money on this account, with what SmartLinks takes from each: installed apps
     * whose manifest `requires` payments, and the Shop when the plan has it. Required ones first.
     */
    apps?: PaymentsApp[];
    /** The latest request for someone else to set up payments (`payments.admin.requestSetup`), if any. */
    setupRequest?: PaymentSetupRequest | null;
    /**
     * Whether the business's own Stripe settings show Apple Pay / Google Pay / Link at all (its default
     * payment method configuration). Null when Stripe couldn't be asked.
     */
    wallets?: {
        applePay: PaymentWalletSetting | null;
        googlePay: PaymentWalletSetting | null;
        link: PaymentWalletSetting | null;
    } | null;
    /** Every way to pay in the business's own Stripe settings (null: Stripe didn't answer). Switch them with `payments.admin.setMethods`. */
    methods?: PaymentMethodSetting[] | null;
    /** Web addresses registered for Apple Pay / Google Pay on the business's account (done automatically by payment pages). */
    walletDomains?: PaymentWalletDomain[];
}
/**
 * One wallet in the business's Stripe settings. `pending` = switched on, Stripe still enabling it.
 * `canChange` false = SmartLinks' platform settings decide (Stripe → Connect → Payment methods).
 */
export interface PaymentWalletSetting {
    state: 'on' | 'off' | 'pending';
    canChange: boolean;
}
/**
 * One way to pay in the business's own Stripe settings (cards, Apple Pay, Google Pay, Link, Klarna…).
 * `id` is Stripe's name for it; every method Stripe offers the account is listed.
 */
export interface PaymentMethodSetting {
    /** Stripe's name: `card`, `apple_pay`, `google_pay`, `link`, `klarna`… */
    id: string;
    /** Friendly name: "Google Pay". */
    name: string;
    /** Whether payers see it. `pending` = switched on, Stripe still enabling it. */
    state: 'on' | 'off' | 'pending';
    /** false = SmartLinks' platform settings decide it for every business; the business's choice doesn't count. */
    canChange: boolean;
    /** The business's own choice; `default` follows SmartLinks' platform default. */
    choice: 'on' | 'off' | 'default';
    /** Apple Pay and Google Pay show inside the card form, so they need cards on. */
    needs?: 'card';
}
/** The business's choice for some ways to pay, by Stripe name: `{ google_pay: 'on' }`. */
export type PaymentMethodChoices = Record<string, 'on' | 'off' | 'default'>;
export interface PaymentMethodsResult {
    /** Stripe's settings object the choices are kept on (null: Stripe hasn't made one yet). */
    configurationId: string | null;
    methods: PaymentMethodSetting[];
}
export interface PaymentMethodsChangeResult extends PaymentMethodsResult {
    /** Methods that didn't end up as asked, and why (a method SmartLinks' settings decide, or one Stripe won't switch on yet). */
    notChanged: Array<{
        id: string;
        name: string;
        state: 'on' | 'off' | 'pending';
        reason: string;
    }>;
}
/** An app that takes money on the business's account (manifest `requires: ["payments"]`). */
export interface PaymentsApp {
    appId: string;
    name: string;
    /** It can also run free (`why` says what payments are for). */
    optional: boolean;
    why?: string;
    /** A core app (the Shop), counted because the plan has it. */
    core?: boolean;
    bps: number;
    percent: number;
}
/** A web address registered for wallets on the business's Stripe account. */
export interface PaymentWalletDomain {
    host: string;
    /** Stripe's status: `active` when Apple Pay works there. */
    applePay: string;
    googlePay: string;
    /** Stripe's reason, when it isn't active. */
    error?: string;
    at: string;
    /** Registered by an admin rather than by a payment page. */
    byHand?: boolean;
}
/**
 * A request for someone outside Studio (the finance team, the client) to connect the business's Stripe
 * account. They get an email from SmartLinks with a link that works for 7 days and needs no login.
 *
 * status: `pending` (waiting), `expired`, `done` (connected; `stripeAccountName` is the account they chose),
 * `cancelled` (by an admin, a newer request, or payments set up another way), `reported` (the person said
 * they weren't expecting it).
 */
export interface PaymentSetupRequest {
    id: string;
    email: string;
    name: string | null;
    note: string | null;
    sentByEmail: string | null;
    sentByName: string | null;
    sentAt: string;
    expiresAt: string;
    status: 'pending' | 'expired' | 'done' | 'cancelled' | 'reported';
    /** When they first went on to Stripe. */
    startedAt: string | null;
    finishedAt: string | null;
    stripeAccountName: string | null;
}
export interface PaymentSetupRequestInput {
    /** Who will set up payments. */
    email: string;
    /** Their name, for the email's greeting. */
    name?: string;
    /** A short note shown in the email and on the set-up page (up to 500 characters). */
    note?: string;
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
export interface PaymentSyncInput {
    /** Only this app's payments. */
    appId?: string;
    /** Only payments made on or after this date (ISO). */
    since?: string;
    /** Where to carry on: the `next` of the last call. */
    after?: string;
}
export interface PaymentSyncResult {
    /** The app payments found on this page. */
    checked: number;
    /** Payment records written (new or brought up to date). */
    saved: number;
    hasMore: boolean;
    next: string | null;
}
/** A payment record's status (`record.status`), kept by SmartLinks from Stripe. */
export type AppPaymentStatus = 'paid' | 'partially_refunded' | 'refunded' | 'disputed' | 'dispute_lost';
/**
 * `data` of a payment record: an app record of type `payment` (visibility admin, customId = the Stripe
 * payment id), one per in-page payment, written by SmartLinks from Stripe — never by the payer's browser.
 * Amounts are in minor units (pence).
 */
export interface AppPaymentRecordData {
    paymentIntentId: string;
    amount: number;
    currency: string;
    amountRefunded: number;
    /** What SmartLinks took (the app's fee), minor units. */
    fee: number;
    email: string | null;
    reference: string | null;
    /** The app's own metadata from `createIntent`. */
    metadata: Record<string, string>;
    paidAt: string;
    refundedAt: string | null;
    dispute?: {
        status: string;
        reason: string | null;
        amount: number | null;
        at: string;
    };
}
export interface PaymentDomainResult {
    domain: string;
    /** Stripe's status for Apple Pay on the domain: 'active', 'inactive', … */
    applePay: string;
    googlePay: string;
}
