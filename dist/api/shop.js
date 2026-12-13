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
// src/api/shop.ts
// Basic commerce — see docs/shop.md. A shop front (any page, any site) uses the public calls; the Shop app and
// Studio use `shop.admin`. Prices, totals and "paid" are never taken from the browser: the server prices the
// basket, and only Stripe's webhook marks an order paid.
import { checkArgs } from "../args.js";
import { request, post, put, patch, del } from '../http.js';
import { formatMinor } from '../utils/money.js';
import { listQuery } from '../list.js';
const pub = (collectionId) => `/public/collection/${encodeURIComponent(collectionId)}/shop`;
const adm = (collectionId) => `/admin/collection/${encodeURIComponent(collectionId)}/shop`;
export var shop;
(function (shop) {
    /**
     * What a shop front shows: currency, the seller's details (UK law: shown before paying), shipping rates,
     * policies, and `ready` (false until the shop can take payments).
     */
    async function config(params) {
        checkArgs("shop.config({ collectionId })", arguments, false);
        const { collectionId } = params;
        return request(`${pub(collectionId)}/config`);
    }
    shop.config = config;
    /**
     * What is for sale, in the shop's currency, with stock (`inStock`, `available`) and whether the buyer must
     * sign in first (`needsSignIn`: a proof or access goes to an account). A page at a time: page with
     * `limit` (50 unless you say) and `cursor`. The shop's `currency` comes beside the list. Pass
     * `productIds` for just those products.
     *
     * @example
     * ```typescript
     * let page = await shop.products({ collectionId, limit: 50 })
     * page.items.map((p) => `${p.name}: ${formatMoney(p.amount, p.currency)}${p.inStock ? '' : ' (sold out)'}`)
     * while (page.nextCursor) page = await shop.products({ collectionId, limit: 50, cursor: page.nextCursor })
     * ```
     */
    async function products(named) {
        var _a;
        checkArgs("shop.products({ collectionId, … })", arguments, false);
        const { collectionId } = named, params = __rest(named
        // productIds goes as one comma list, as it always has.
        , ["collectionId"]);
        // productIds goes as one comma list, as it always has.
        return request(`${pub(collectionId)}/products${listQuery(Object.assign(Object.assign({}, params), { productIds: (_a = params === null || params === void 0 ? void 0 : params.productIds) === null || _a === void 0 ? void 0 : _a.join(',') }))}`);
    }
    shop.products = products;
    /**
     * Start paying: the server prices the basket, holds the stock and returns Stripe's checkout page. Send the
     * buyer to `checkoutUrl`. Signed-in buyers' orders are theirs (`shop.myOrders`).
     *
     * @example
     * ```typescript
     * const { checkoutUrl } = await shop.checkout({
     *   collectionId,
     *   lines: [{ productId: 'soap', quantity: 2 }],
     *   shippingRateId: 'std',
     *   successUrl: `${location.origin}/thanks`,   // ?session_id= is added
     *   cancelUrl: `${location.origin}/basket`,
     * })
     * location.href = checkoutUrl
     * ```
     * @throws `SHOP_NOT_READY`, `NOT_FOR_SALE`, `OUT_OF_STOCK`, `SHIPPING_REQUIRED`, `SIGN_IN_REQUIRED`,
     *   `DIGITAL_CONSENT_REQUIRED`, `INVALID_INPUT` (e.g. a return page on another site), `PAYMENT_UNAVAILABLE` (nothing was charged)
     */
    async function checkout(params) {
        checkArgs("shop.checkout({ collectionId, … })", arguments, false);
        const { collectionId } = params, input = __rest(params, ["collectionId"]);
        return post(`${pub(collectionId)}/checkout`, input);
    }
    shop.checkout = checkout;
    /**
     * The thank-you page: the order a Stripe checkout paid for, from the `session_id` on the success URL.
     * Its `status` is `pending-payment` for a moment while the payment is confirmed: check again shortly.
     * `downloads` has links for bought files once it's paid.
     */
    async function orderBySession(sessionId, params) {
        checkArgs("shop.orderBySession(sessionId, { collectionId })", arguments, true);
        const { collectionId } = params;
        return request(`${pub(collectionId)}/orders/by-session/${encodeURIComponent(sessionId)}`);
    }
    shop.orderBySession = orderBySession;
    /**
     * The signed-in buyer's orders, newest first, with their download links, a page at a time. `count` is how
     * many they have in all.
     *
     * @example
     * ```typescript
     * let page = await shop.myOrders({ collectionId, limit: 20 })
     * page.items // ShopBuyerOrder[]
     * if (page.nextCursor) page = await shop.myOrders({ collectionId, limit: 20, cursor: page.nextCursor })
     * ```
     * @throws `SIGN_IN_REQUIRED`
     */
    async function myOrders(named) {
        checkArgs("shop.myOrders({ collectionId, … })", arguments, false);
        const { collectionId } = named, params = __rest(named, ["collectionId"]);
        return request(`${pub(collectionId)}/orders/mine${listQuery(params)}`);
    }
    shop.myOrders = myOrders;
    /**
     * Format minor units as money, in the page's language unless `locale` says otherwise:
     * `formatMoney(1299, 'EUR')` → "€12.99" in English, "12,99 €" in German. Zero-decimal currencies
     * (JPY, KRW) are whole units: `formatMoney(1299, 'JPY')` → "¥1,299".
     */
    function formatMoney(amount, currency, locale) {
        return formatMinor(amount, currency, locale);
    }
    shop.formatMoney = formatMoney;
    /** The seller's side: settings, Stripe, prices and orders (collection admins). */
    let admin;
    (function (admin) {
        /** The settings, what's still needed to take payments (`readiness`), and what SmartLinks takes (`fee`, read-only). */
        async function settings(params) {
            checkArgs("shop.admin.settings({ collectionId })", arguments, false);
            const { collectionId } = params;
            return request(`${adm(collectionId)}/settings`);
        }
        admin.settings = settings;
        /** Change settings: merged into what's stored; `shipping.rates` is replaced as a whole. */
        async function updateSettings(params) {
            checkArgs("shop.admin.updateSettings({ collectionId, … })", arguments, false);
            const { collectionId } = params, patch = __rest(params, ["collectionId"]);
            return put(`${adm(collectionId)}/settings`, patch);
        }
        admin.updateSettings = updateSettings;
        /**
         * Connect the seller's Stripe account (a new one, set up on Stripe's own pages). Send the seller to `url`;
         * Stripe brings them back to `returnUrl` (done or not: check `connectStatus`) or `refreshUrl` (the link ran out).
         */
        async function connect(params) {
            checkArgs("shop.admin.connect({ collectionId, … })", arguments, false);
            const { collectionId } = params, input = __rest(params, ["collectionId"]);
            return post(`${adm(collectionId)}/connect`, input);
        }
        admin.connect = connect;
        /** Whether Stripe is connected, and whether it can take payments and pay out yet. */
        async function connectStatus(params) {
            checkArgs("shop.admin.connectStatus({ collectionId })", arguments, false);
            const { collectionId } = params;
            return request(`${adm(collectionId)}/connect/status`);
        }
        admin.connectStatus = connectStatus;
        /**
         * The shop's prices, a page at a time. Filter by product, currency, app, or whether it is on sale
         * (`active`). `count` is how many match in all.
         *
         * @example
         * ```typescript
         * const { items, nextCursor, count } = await shop.admin.listPrices({ collectionId, productId: 'soap', active: true })
         * ```
         */
        async function listPrices(named) {
            checkArgs("shop.admin.listPrices({ collectionId, … })", arguments, false);
            const { collectionId } = named, params = __rest(named, ["collectionId"]);
            return request(`${adm(collectionId)}/prices${listQuery(params)}`);
        }
        admin.listPrices = listPrices;
        /**
         * Put a product (or variant) on sale, or change its price in that currency (one price per product per
         * currency). @throws `INVALID_INPUT`, `APP_NOT_INSTALLED`
         */
        async function setPrice(params) {
            checkArgs("shop.admin.setPrice({ collectionId, … })", arguments, false);
            const { collectionId } = params, input = __rest(params, ["collectionId"]);
            return post(`${adm(collectionId)}/prices`, input);
        }
        admin.setPrice = setPrice;
        async function updatePrice(priceId, params) {
            checkArgs("shop.admin.updatePrice(priceId, { collectionId, … })", arguments, true);
            const { collectionId } = params, changes = __rest(params, ["collectionId"]);
            return patch(`${adm(collectionId)}/prices/${encodeURIComponent(priceId)}`, changes);
        }
        admin.updatePrice = updatePrice;
        /** Take it off sale for good (or set `active: false` to pause). */
        async function removePrice(priceId, params) {
            checkArgs("shop.admin.removePrice(priceId, { collectionId })", arguments, true);
            const { collectionId } = params;
            return del(`${adm(collectionId)}/prices/${encodeURIComponent(priceId)}`);
        }
        admin.removePrice = removePrice;
        /**
         * Shop orders, newest first, a page at a time. Unpaid and expired checkouts are left out unless asked
         * for. `count` is how many match in all.
         *
         * @example
         * ```typescript
         * let page = await shop.admin.listOrders({ collectionId, status: 'paid', limit: 50 })
         * page.items // ShopAdminOrder[]
         * while (page.nextCursor) page = await shop.admin.listOrders({ collectionId, status: 'paid', limit: 50, cursor: page.nextCursor })
         * ```
         */
        async function listOrders(named) {
            checkArgs("shop.admin.listOrders({ collectionId, … })", arguments, false);
            const { collectionId } = named, params = __rest(named, ["collectionId"]);
            return request(`${adm(collectionId)}/orders${listQuery(params)}`);
        }
        admin.listOrders = listOrders;
        async function getOrder(orderId, params) {
            checkArgs("shop.admin.getOrder(orderId, { collectionId })", arguments, true);
            const { collectionId } = params;
            return request(`${adm(collectionId)}/orders/${encodeURIComponent(orderId)}`);
        }
        admin.getOrder = getOrder;
        /**
         * Send some or all of what's left, with tracking. The held stock leaves; the buyer's "shipped" email
         * goes out if the shop has one. @throws `NOT_SHIPPABLE`, `NOTHING_TO_SHIP`
         */
        async function ship(orderId, params) {
            checkArgs("shop.admin.ship(orderId, { collectionId, … })", arguments, true);
            const { collectionId } = params, input = __rest(params, ["collectionId"]);
            return post(`${adm(collectionId)}/orders/${encodeURIComponent(orderId)}/ship`, input);
        }
        admin.ship = ship;
        /**
         * Refund through Stripe: lines, shipping, a goodwill amount, or everything left. Unsent stock goes back;
         * digital delivery is withdrawn. @throws `NOT_REFUNDABLE`, `NOTHING_TO_REFUND`
         */
        async function refund(orderId, params) {
            checkArgs("shop.admin.refund(orderId, { collectionId, … })", arguments, true);
            const { collectionId } = params, input = __rest(params, ["collectionId"]);
            return post(`${adm(collectionId)}/orders/${encodeURIComponent(orderId)}/refund`, input);
        }
        admin.refund = refund;
        /** An app that delivers a line itself (`deliveryConfig.kind: 'app'`) says it's done. */
        async function markDelivered(itemId, params) {
            checkArgs("shop.admin.markDelivered(itemId, { collectionId, orderId, … })", arguments, true);
            const { collectionId, orderId } = params, input = __rest(params, ["collectionId", "orderId"]);
            return post(`${adm(collectionId)}/orders/${encodeURIComponent(orderId)}/lines/${encodeURIComponent(itemId)}/delivered`, input);
        }
        admin.markDelivered = markDelivered;
        /** Cancel a checkout that hasn't been paid (its stock is released). @throws `NOT_PENDING` */
        async function cancelCheckout(orderId, params) {
            checkArgs("shop.admin.cancelCheckout(orderId, { collectionId })", arguments, true);
            const { collectionId } = params;
            return post(`${adm(collectionId)}/orders/${encodeURIComponent(orderId)}/expire`, {});
        }
        admin.cancelCheckout = cancelCheckout;
    })(admin = shop.admin || (shop.admin = {}));
})(shop || (shop = {}));
