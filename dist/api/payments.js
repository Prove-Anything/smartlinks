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
// src/api/payments.ts
// Payments — see docs/payments.md. A business connects ONE Stripe account (Studio → Payments) and every app
// takes money on it: no Stripe keys in apps. Pages use `payments.config` and `payments.createIntent` for
// in-page payments (Payment Element, Apple Pay, Google Pay); Studio and admin screens use `payments.admin`.
// Fixed-price sales use a hosted checkout instead: `shop.checkout`, `memberships`.
import { checkArgs } from "../args.js";
import { request, post, del } from '../http.js';
import { listQuery } from '../list.js';
const pub = (collectionId) => `/public/collection/${encodeURIComponent(collectionId)}/payments`;
const adm = (collectionId) => `/admin/collection/${encodeURIComponent(collectionId)}/payments`;
/**
 * Taking money on the business's one connected payment account: in-page payments for apps, and the account's
 * set-up and status for admin screens.
 */
export var payments;
(function (payments) {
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
    async function config(params) {
        checkArgs("payments.config({ collectionId })", arguments, false);
        const { collectionId } = params;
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
     * const pi = await payments.createIntent({ collectionId, appId: 'tap-to-donate', amount: 500, currency: 'GBP', email })
     * const stripe = await loadStripe(pi.publishableKey, { stripeAccount: pi.accountId })
     * // <Elements stripe={stripe} options={{ clientSecret: pi.clientSecret }}> … stripe.confirmPayment(…)
     * ```
     */
    async function createIntent(params) {
        checkArgs("payments.createIntent({ collectionId, … })", arguments, false);
        const { collectionId } = params, input = __rest(params, ["collectionId"]);
        return post(`${pub(collectionId)}/intent`, input);
    }
    payments.createIntent = createIntent;
    /**
     * The business's payments account: its status, connecting and disconnecting it, and the payments taken
     * (admin only).
     */
    let admin;
    (function (admin) {
        /**
         * The business's payments account: connected, can take payments, can pay out. Pass `appIds` to see
         * what SmartLinks takes from each.
         */
        async function status(named) {
            var _a;
            checkArgs("payments.admin.status({ collectionId, … })", arguments, false);
            const { collectionId } = named, params = __rest(named, ["collectionId"]);
            const q = ((_a = params === null || params === void 0 ? void 0 : params.appIds) === null || _a === void 0 ? void 0 : _a.length) ? `?appIds=${encodeURIComponent(params.appIds.join(','))}` : '';
            return request(`${adm(collectionId)}${q}`);
        }
        admin.status = status;
        /**
         * Stripe's page to connect (or finish connecting) the business's Stripe account. Send the person to
         * `url`. The account is made the first time; every app shares it.
         */
        async function connect(params) {
            checkArgs("payments.admin.connect({ collectionId, … })", arguments, false);
            const { collectionId } = params, input = __rest(params, ["collectionId"]);
            return post(`${adm(collectionId)}/connect`, input);
        }
        admin.connect = connect;
        /**
         * Stop using the business's Stripe account. SmartLinks forgets it (apps can no longer take payments
         * until one is connected again); the Stripe account itself stays the business's own, with the
         * payments already in it. Connecting again makes a new account.
         */
        async function disconnect(params) {
            checkArgs("payments.admin.disconnect({ collectionId })", arguments, false);
            const { collectionId } = params;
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
         * await payments.admin.requestSetup({ collectionId, email: 'finance@example.org', name: 'Sam' })
         * ```
         */
        async function requestSetup(params) {
            checkArgs("payments.admin.requestSetup({ collectionId, … })", arguments, false);
            const { collectionId } = params, input = __rest(params, ["collectionId"]);
            return post(`${adm(collectionId)}/setup-request`, input);
        }
        admin.requestSetup = requestSetup;
        /** Cancel the waiting set-up request: its link stops working. → the request, or null when there was none. */
        async function cancelSetupRequest(params) {
            checkArgs("payments.admin.cancelSetupRequest({ collectionId })", arguments, false);
            const { collectionId } = params;
            return del(`${adm(collectionId)}/setup-request`);
        }
        admin.cancelSetupRequest = cancelSetupRequest;
        /**
         * An app's in-page payments on the business's account, newest first (for reconciling): 100 a page
         * unless you say, at most 500. Follow `nextCursor` for the rest.
         */
        async function intents(named) {
            checkArgs("payments.admin.intents({ collectionId, … })", arguments, false);
            const { collectionId } = named, params = __rest(named, ["collectionId"]);
            return request(`${adm(collectionId)}/intents${listQuery({ appId: params.appId, from: params.from, limit: params.limit, cursor: params.cursor })}`);
        }
        admin.intents = intents;
        /**
         * Bring the app's payment records up to date from Stripe (payments made before payment records
         * existed, or whose events never arrived). One Stripe page per call; call again with `next` while
         * `hasMore`. The records are app records of type `payment`: read them with `app.records.list`.
         */
        async function sync(params) {
            checkArgs("payments.admin.sync({ collectionId, … })", arguments, false);
            const { collectionId } = params, input = __rest(params, ["collectionId"]);
            return post(`${adm(collectionId)}/sync`, input);
        }
        admin.sync = sync;
        /**
         * Every way to pay in the business's own Stripe settings: on, off or still switching on, and whether
         * the business may change it. Also on `status().methods`.
         */
        async function methods(params) {
            checkArgs("payments.admin.methods({ collectionId })", arguments, false);
            const { collectionId } = params;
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
         * const r = await payments.admin.setMethods({ collectionId, google_pay: 'on' })
         * for (const m of r.notChanged) toast(`${m.name}: ${m.reason}`)
         * ```
         */
        async function setMethods(params) {
            checkArgs("payments.admin.setMethods({ collectionId, … })", arguments, false);
            const { collectionId } = params, choices = __rest(params, ["collectionId"]);
            return post(`${adm(collectionId)}/methods`, { methods: choices });
        }
        admin.setMethods = setMethods;
        /** Let Apple Pay and Google Pay run on a site's own domain (smartlinks.app needs nothing). */
        async function registerDomain(params) {
            checkArgs("payments.admin.registerDomain({ collectionId, domain })", arguments, false);
            const { collectionId, domain } = params;
            return post(`${adm(collectionId)}/domains`, { domain });
        }
        admin.registerDomain = registerDomain;
    })(admin = payments.admin || (payments.admin = {}));
})(payments || (payments = {}));
