import type { ListResult } from '../types/list.js';
import type { PaymentsPublicConfig, PaymentIntentInput, PaymentIntentResult, PaymentsStatus, PaymentsConnectInput, PaymentListOptions, PaymentRecord, PaymentSyncInput, PaymentSyncResult, PaymentDomainResult, PaymentMethodsResult, PaymentMethodChoices, PaymentMethodsChangeResult, PaymentSetupInput, PaymentSetupRequestInput } from '../types/payments.js';
/**
 * Taking money on the business's one connected payment account: in-page payments for apps, and the account's
 * set-up and status for admin screens.
 */
export declare namespace payments {
    /**
     * Can this business take payments, and what Stripe.js needs. `ready` is false until the business has
     * connected Stripe in Studio → Payments.
     *
     * @example
     * ```typescript
     * const cfg = await payments.config({ collectionId })
     * if (cfg.ready) stripePromise = loadStripe(cfg.publishableKey!, { stripeAccount: cfg.accountId! })
     * ```
     */
    function config(params: {
        collectionId: string;
    }): Promise<PaymentsPublicConfig>;
    /**
     * Start an in-page payment on the business's account. Confirm it in the page with Stripe.js, using the
     * returned publishable key AND account id (`loadStripe(publishableKey, { stripeAccount: accountId })`).
     * `amount` is in minor units (500 = £5.00). The app must be installed in the collection.
     *
     * The browser decides the amount, so use this for pay-what-you-want (donations, tips). For a fixed price
     * use a hosted checkout (`shop.checkout`), where the server prices it.
     *
     * @example
     * ```typescript
     * const pi = await payments.createIntent({ collectionId, appId: 'tap-to-donate', amount: 500, currency: 'GBP', email })
     * const stripe = await loadStripe(pi.publishableKey, { stripeAccount: pi.accountId })
     * // <Elements stripe={stripe} options={{ clientSecret: pi.clientSecret }}> … stripe.confirmPayment(…)
     * ```
     */
    function createIntent(params: {
        collectionId: string;
    } & PaymentIntentInput): Promise<PaymentIntentResult>;
    /**
     * The business's payments account: its status, connecting and disconnecting it, and the payments taken
     * (admin only).
     */
    namespace admin {
        /**
         * The business's payments account: connected, can take payments, can pay out. Pass `appIds` to see
         * what SmartLinks takes from each.
         */
        function status(named: {
            collectionId: string;
        } & {
            appIds?: string[];
        }): Promise<PaymentsStatus>;
        /**
         * Stripe's page to connect (or finish connecting) the business's Stripe account. Send the person to
         * `url`. The account is made the first time; every app shares it.
         */
        function connect(params: {
            collectionId: string;
        } & PaymentsConnectInput): Promise<{
            url: string;
            expiresAt: string;
        }>;
        /**
         * Stop using the business's Stripe account. SmartLinks forgets it (apps can no longer take payments
         * until one is connected again); the Stripe account itself stays the business's own, with the
         * payments already in it. Connecting again makes a new account.
         */
        function disconnect(params: {
            collectionId: string;
        }): Promise<{
            connected: false;
            disconnectedAccountId: string | null;
        }>;
        /**
         * Ask someone outside Studio (the finance team, the client a business was built for) to connect the
         * business's Stripe account. SmartLinks emails them a link to a page that starts Stripe's set-up: no
         * SmartLinks login, nothing else in reach. The link works for 7 days; a new request replaces it. The
         * admin who sent it is emailed when it's done (naming the Stripe account) or if the person wasn't
         * expecting it. Refused (409 ALREADY_CONNECTED) once payments are set up: disconnect first.
         *
         * @example
         * ```typescript
         * await payments.admin.requestSetup({ collectionId, email: 'finance@example.org', name: 'Sam' })
         * ```
         */
        function requestSetup(params: {
            collectionId: string;
        } & PaymentSetupRequestInput): Promise<PaymentSetupInput>;
        /** Cancel the waiting set-up request: its link stops working. → the request, or null when there was none. */
        function cancelSetupRequest(params: {
            collectionId: string;
        }): Promise<PaymentSetupInput | null>;
        /**
         * An app's in-page payments on the business's account, newest first (for reconciling): 100 a page
         * unless you say, at most 500. Follow `nextCursor` for the rest.
         */
        function intents(named: {
            collectionId: string;
        } & PaymentListOptions): Promise<ListResult<PaymentRecord>>;
        /**
         * Bring the app's payment records up to date from Stripe (payments made before payment records
         * existed, or whose events never arrived). One Stripe page per call; call again with `next` while
         * `hasMore`. The records are app records of type `payment`: read them with `app.records.list`.
         */
        function sync(params: {
            collectionId: string;
        } & PaymentSyncInput): Promise<PaymentSyncResult>;
        /**
         * Every way to pay in the business's own Stripe settings: on, off or still switching on, and whether
         * the business may change it. Also on `status().methods`.
         */
        function methods(params: {
            collectionId: string;
        }): Promise<PaymentMethodsResult>;
        /**
         * Switch ways to pay on the business's Stripe account, from SmartLinks (nobody needs the business's
         * Stripe login). Use it when an app's admin offers a method: switch it on in Stripe too. Turning Apple
         * Pay or Google Pay on turns cards on as well. Check `notChanged`: Stripe can keep a method off (one
         * SmartLinks' settings decide, or one the account can't use yet), with the reason to show.
         *
         * @example
         * ```typescript
         * const r = await payments.admin.setMethods({ collectionId, methods: { google_pay: 'on' } })
         * for (const m of r.notChanged) toast(`${m.name}: ${m.reason}`)
         * ```
         */
        function setMethods(params: {
            collectionId: string;
            methods: PaymentMethodChoices;
        }): Promise<PaymentMethodsChangeResult>;
        /** Let Apple Pay and Google Pay run on a site's own domain (smartlinks.app needs nothing). */
        function registerDomain(params: {
            collectionId: string;
            domain: string;
        }): Promise<PaymentDomainResult>;
    }
}
