// src/api/payments.ts
// Payments — see docs/payments.md. A business connects ONE Stripe account (Studio → Payments) and every app
// takes money on it: no Stripe keys in apps. Pages use `payments.config` and `payments.createIntent` for
// in-page payments (Payment Element, Apple Pay, Google Pay); Studio and admin screens use `payments.admin`.
// Fixed-price sales use a hosted checkout instead: `shop.checkout`, `memberships`.
import { request, post, del } from '../http.js';
const pub = (collectionId) => `/public/collection/${encodeURIComponent(collectionId)}/payments`;
const adm = (collectionId) => `/admin/collection/${encodeURIComponent(collectionId)}/payments`;
export var payments;
(function (payments) {
    /**
     * Can this business take payments, and what Stripe.js needs. `ready` is false until the business has
     * connected Stripe in Studio → Payments.
     *
     * @example
     * ```typescript
     * const cfg = await payments.config(collectionId)
     * if (cfg.ready) stripePromise = loadStripe(cfg.publishableKey!, { stripeAccount: cfg.accountId! })
     * ```
     */
    async function config(collectionId) {
        return request(pub(collectionId));
    }
    payments.config = config;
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
     * const pi = await payments.createIntent(collectionId, { appId: 'tap-to-donate', amount: 500, currency: 'GBP', email })
     * const stripe = await loadStripe(pi.publishableKey, { stripeAccount: pi.accountId })
     * // <Elements stripe={stripe} options={{ clientSecret: pi.clientSecret }}> … stripe.confirmPayment(…)
     * ```
     */
    async function createIntent(collectionId, input) {
        return post(`${pub(collectionId)}/intent`, input);
    }
    payments.createIntent = createIntent;
    let admin;
    (function (admin) {
        /**
         * The business's payments account: connected, can take payments, can pay out. Pass `appIds` to see
         * what SmartLinks takes from each.
         */
        async function status(collectionId, params) {
            var _a;
            const q = ((_a = params === null || params === void 0 ? void 0 : params.appIds) === null || _a === void 0 ? void 0 : _a.length) ? `?appIds=${encodeURIComponent(params.appIds.join(','))}` : '';
            return request(`${adm(collectionId)}${q}`);
        }
        admin.status = status;
        /**
         * Stripe's page to connect (or finish connecting) the business's Stripe account. Send the person to
         * `url`. The account is made the first time; every app shares it.
         */
        async function connect(collectionId, input) {
            return post(`${adm(collectionId)}/connect`, input);
        }
        admin.connect = connect;
        /**
         * Stop using the business's Stripe account. SmartLinks forgets it (apps can no longer take payments
         * until one is connected again); the Stripe account itself stays the business's own, with the
         * payments already in it. Connecting again makes a new account.
         */
        async function disconnect(collectionId) {
            return post(`${adm(collectionId)}/disconnect`, {});
        }
        admin.disconnect = disconnect;
        /**
         * Ask someone outside Studio (the finance team, the client a business was built for) to connect the
         * business's Stripe account. SmartLinks emails them a link to a page that starts Stripe's set-up: no
         * SmartLinks login, nothing else in reach. The link works for 7 days; a new request replaces it. The
         * admin who sent it is emailed when it's done (naming the Stripe account) or if the person wasn't
         * expecting it. Refused (409 ALREADY_CONNECTED) once payments are set up: disconnect first.
         *
         * @example
         * ```typescript
         * await payments.admin.requestSetup(collectionId, { email: 'finance@example.org', name: 'Sam' })
         * ```
         */
        async function requestSetup(collectionId, input) {
            return post(`${adm(collectionId)}/setup-request`, input);
        }
        admin.requestSetup = requestSetup;
        /** Cancel the waiting set-up request: its link stops working. → the request, or null when there was none. */
        async function cancelSetupRequest(collectionId) {
            return del(`${adm(collectionId)}/setup-request`);
        }
        admin.cancelSetupRequest = cancelSetupRequest;
        /** An app's in-page payments on the business's account, newest first (for reconciling). */
        async function intents(collectionId, params) {
            const q = new URLSearchParams();
            if (params === null || params === void 0 ? void 0 : params.appId)
                q.set('appId', params.appId);
            if (params === null || params === void 0 ? void 0 : params.since)
                q.set('since', params.since);
            if (params === null || params === void 0 ? void 0 : params.limit)
                q.set('limit', String(params.limit));
            if (params === null || params === void 0 ? void 0 : params.after)
                q.set('after', params.after);
            const s = q.toString();
            return request(`${adm(collectionId)}/intents${s ? `?${s}` : ''}`);
        }
        admin.intents = intents;
        /**
         * Bring the app's payment records up to date from Stripe (payments made before payment records
         * existed, or whose events never arrived). One Stripe page per call; call again with `next` while
         * `hasMore`. The records are app records of type `payment`: read them with `app.records.list`.
         */
        async function sync(collectionId, input = {}) {
            return post(`${adm(collectionId)}/sync`, input);
        }
        admin.sync = sync;
        /**
         * Every way to pay in the business's own Stripe settings: on, off or still switching on, and whether
         * the business may change it. Also on `status().methods`.
         */
        async function methods(collectionId) {
            return request(`${adm(collectionId)}/methods`);
        }
        admin.methods = methods;
        /**
         * Switch ways to pay on the business's Stripe account, from SmartLinks (nobody needs the business's
         * Stripe login). Use it when an app's admin offers a method: switch it on in Stripe too. Turning Apple
         * Pay or Google Pay on turns cards on as well. Check `notChanged`: Stripe can keep a method off (one
         * SmartLinks' settings decide, or one the account can't use yet), with the reason to show.
         *
         * @example
         * ```typescript
         * const r = await payments.admin.setMethods(collectionId, { google_pay: 'on' })
         * for (const m of r.notChanged) toast(`${m.name}: ${m.reason}`)
         * ```
         */
        async function setMethods(collectionId, choices) {
            return post(`${adm(collectionId)}/methods`, { methods: choices });
        }
        admin.setMethods = setMethods;
        /** Let Apple Pay and Google Pay run on a site's own domain (smartlinks.app needs nothing). */
        async function registerDomain(collectionId, domain) {
            return post(`${adm(collectionId)}/domains`, { domain });
        }
        admin.registerDomain = registerDomain;
    })(admin = payments.admin || (payments.admin = {}));
})(payments || (payments = {}));
