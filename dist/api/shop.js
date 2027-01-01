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
import { request, post, put, patch, del, getBaseURL } from '../http.js';
import { formatMinor } from '../utils/money.js';
import { listQuery } from '../list.js';
import { pickAdmin } from "../adminIf.js";
const pub = (collectionId) => `/public/collection/${encodeURIComponent(collectionId)}/shop`;
const adm = (collectionId) => `/admin/collection/${encodeURIComponent(collectionId)}/shop`;
/**
 * Selling: the shop's products and prices, the basket and checkout, and orders, discounts and stock for the
 * business.
 */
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
     * `limit` (50 unless you say) and `cursor`. The shop's `currency` and its `categories` (with how many
     * products each has) come beside the list. Pass `productIds` for just those products.
     *
     * Browsing: filter with `category`, search with `q`, order with `orderBy` (`amount`, `createdAt` or `name`;
     * the seller's own order when left out).
     *
     * @example
     * ```typescript
     * let page = await shop.products({ collectionId, category: 'gifts', q: 'lavender', orderBy: [{ amount: 'asc' }], limit: 50 })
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
     * A product's own page: its name, full description, all its pictures, and the options a buyer chooses from
     * (each with its price and stock). Put one in the basket as `{ productId, variantId }`.
     *
     * @example
     * ```typescript
     * const { product, options } = await shop.product('farm-tee', { collectionId })
     * // options: [{ variantId: 'S', variantName: 'Small', amount: 1500, inStock: true }, …]
     * ```
     * @throws `NOT_FOR_SALE` (404) when it isn't on sale
     */
    async function product(productId, params) {
        checkArgs("shop.product(productId, { collectionId })", arguments, true);
        const { collectionId } = params;
        return request(`${pub(collectionId)}/products/${encodeURIComponent(productId)}`);
    }
    shop.product = product;
    /**
     * "Tell me when it's back": on something sold out (a product, or one of its options), the buyer leaves their
     * email; when the shop has it again they get one email (the Shop's "Back in stock" email, on `stock.back`).
     * Asking again while waiting changes nothing. `pageUrl` (the page they're on, on the site's own addresses) is
     * the link in the email.
     *
     * @example
     * ```typescript
     * const r = await shop.notifyWhenBack('farm-tee', { collectionId, variantId: 'M', email, pageUrl: location.href })
     * if (r.inStock) refresh() // it came back meanwhile
     * ```
     * @throws `EMAIL_REQUIRED`, `OPTION_REQUIRED` (a product sold in options needs `variantId`), `NOT_FOR_SALE`
     */
    async function notifyWhenBack(productId, params) {
        checkArgs("shop.notifyWhenBack(productId, { collectionId, … })", arguments, true);
        const { collectionId } = params, input = __rest(params, ["collectionId"]);
        return post(`${pub(collectionId)}/products/${encodeURIComponent(productId)}/notify`, input);
    }
    shop.notifyWhenBack = notifyWhenBack;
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
     * With `discountCode`, a code that leaves nothing to pay makes a free order: it is confirmed at once,
     * `free` is true and `checkoutUrl` is your success page (`session_id=free_…`).
     *
     * @throws `SHOP_NOT_READY`, `NOT_FOR_SALE`, `OUT_OF_STOCK`, `SHIPPING_REQUIRED`, `SIGN_IN_REQUIRED`,
     *   `DIGITAL_CONSENT_REQUIRED`, `INVALID_INPUT` (e.g. a return page on another site), `PAYMENT_UNAVAILABLE` (nothing was charged),
     *   the `DISCOUNT_*` codes of `checkDiscount`, `DISCOUNT_CHANGED`, `NOT_DELIVERED_THERE`, and for a free order
     *   `EMAIL_REQUIRED`, `ADDRESS_REQUIRED`
     */
    async function checkout(params) {
        checkArgs("shop.checkout({ collectionId, … })", arguments, false);
        const { collectionId } = params, input = __rest(params, ["collectionId"]);
        return post(`${pub(collectionId)}/checkout`, input);
    }
    shop.checkout = checkout;
    /**
     * The basket's "Apply": what a discount code takes off this basket, before paying. Nothing is held; the
     * checkout checks the code again. Pass `email` (or have the buyer signed in) for a once-per-customer code.
     *
     * @example
     * ```typescript
     * try {
     *   const q = await shop.checkDiscount({ collectionId, code: 'SUMMER10', lines, shippingRateId: 'std' })
     *   show(`${q.code}: ${shop.formatMoney(q.discount, q.currency)} off`)       // then checkout({ …, discountCode: q.code })
     * } catch (e) {
     *   show(e.message)   // "This code has ended.", "Spend a little more to use this code."…
     * }
     * ```
     * @throws `DISCOUNT_NOT_FOUND`, `DISCOUNT_NOT_STARTED`, `DISCOUNT_ENDED`, `DISCOUNT_USED_UP`, `DISCOUNT_ALREADY_USED`,
     *   `DISCOUNT_EMAIL_REQUIRED`, `DISCOUNT_MIN_SPEND` (`details.minSpend`), `DISCOUNT_NOT_APPLICABLE`
     */
    async function checkDiscount(params) {
        checkArgs("shop.checkDiscount({ collectionId, code, lines, … })", arguments, false);
        const { collectionId } = params, input = __rest(params, ["collectionId"]);
        return post(`${pub(collectionId)}/discount`, input);
    }
    shop.checkDiscount = checkDiscount;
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
     * A guest's way back to their order: its number (as in their email) and the email they bought with.
     * → `{ orderId, key }` for `shop.getOrder`. A wrong pair is `NOT_FOUND`, the same as no order; a few tries a minute.
     */
    async function resolveOrder(params) {
        checkArgs("shop.resolveOrder({ collectionId, reference, email })", arguments, false);
        const { collectionId } = params, input = __rest(params, ["collectionId"]);
        return post(`${pub(collectionId)}/orders/find`, input);
    }
    shop.resolveOrder = resolveOrder;
    /**
     * What an unfinished checkout held, from the "Finish your order" email's link (`restore` = the order id, `rkey`
     * = its key, on your `basketUrl`), to put back in the basket on any device. Good for 14 days.
     * @throws `NOT_FOUND` (a wrong key, or an order that was paid)
     */
    async function restoreBasket(orderId, params) {
        checkArgs("shop.restoreBasket(orderId, { collectionId, key })", arguments, true);
        const { collectionId, key } = params;
        return request(`${pub(collectionId)}/orders/${encodeURIComponent(orderId)}/basket?key=${encodeURIComponent(key)}`);
    }
    shop.restoreBasket = restoreBasket;
    /**
     * The shop's product feed: the address Google Merchant Center (free Shopping listings), Meta Commerce Manager
     * (Facebook and Instagram shops) and Pinterest fetch on a schedule; `for` picks whose wording it uses. RSS with
     * Google's product fields: posted goods only, one item per product or option, price and "was" price, in stock or
     * not, GTIN, pictures, what the collection's apps know (brand, colour, size, material, specifications…), and a link
     * to each product's page (`ShopSettings.feed`). Empty until the shop can take money. Public, like the shop front.
     * It makes no request.
     *
     * ```ts
     * const url = shop.feedUrl({ collectionId }) // paste into Merchant Center: Products → Add products → File → Scheduled fetch
     * const meta = shop.feedUrl({ collectionId, for: 'meta' })
     * ```
     */
    function feedUrl(params) {
        checkArgs("shop.feedUrl({ collectionId, for })", arguments, false);
        const base = (getBaseURL() || 'https://smartlinks.app/api/v1').replace(/\/+$/, '');
        return `${base}${pub(params.collectionId)}/feed.xml${params.for && params.for !== 'google' ? `?for=${params.for}` : ''}`;
    }
    shop.feedUrl = feedUrl;
    /**
     * What a delivery option charges for a parcel, the server's own sum: `items` posted items, `weight` grams (each
     * posted `ShopProduct.weight` × quantity). → minor units, or null when it's too heavy for the option's bands (don't
     * offer it). Free delivery over a threshold is separate. It makes no request.
     */
    function shippingCharge(rate, parcel) {
        if (rate.bands && rate.bands.length) {
            const band = [...rate.bands].sort((a, b) => a.upTo - b.upTo).find((b) => parcel.weight <= b.upTo);
            return band ? band.amount : null;
        }
        return rate.amount + (rate.perItem || 0) * Math.max(0, parcel.items - 1);
    }
    shop.shippingCharge = shippingCharge;
    /**
     * The order's own page, for its buyer: the order with its downloads, and what they can ask for (`aftercare`).
     * Open it with its `key` (from the email's link or `resolveOrder`), or as its signed-in buyer without one.
     * The seller's view of an order is `shop.admin.getOrder`. @throws `NOT_FOUND`
     */
    async function getOrder(orderId, params) {
        checkArgs("shop.getOrder(orderId, { collectionId, key })", arguments, true);
        const { collectionId, key } = params;
        return request(`${pub(collectionId)}/orders/${encodeURIComponent(orderId)}${key ? `?key=${encodeURIComponent(key)}` : ''}`);
    }
    shop.getOrder = getOrder;
    /**
     * Ask the shop to cancel an order (nothing sent yet) or take something back (sent, within the return window).
     * It goes on the order for the team, who refund it; nothing is paid back by this call. Asking again is
     * `{ already: true }`. @throws `NOT_ALLOWED` (409, the reason in plain words), `NOT_FOUND`
     */
    async function requestChange(orderId, params) {
        checkArgs("shop.requestChange(orderId, { collectionId, … })", arguments, true);
        const { collectionId } = params, input = __rest(params, ["collectionId"]);
        return post(`${pub(collectionId)}/orders/${encodeURIComponent(orderId)}/requests`, input);
    }
    shop.requestChange = requestChange;
    /**
     * The order's receipt: a VAT receipt (each line's VAT, the seller's VAT number) when the seller is VAT-registered,
     * numbered in the shop's own sequence. With the order's `key`, or as its signed-in buyer. @throws `NOT_FOUND`
     */
    async function getReceipt(orderId, params) {
        checkArgs("shop.getReceipt(orderId, { collectionId, key })", arguments, true);
        const { collectionId, key } = params;
        return request(`${pub(collectionId)}/orders/${encodeURIComponent(orderId)}/receipt${key ? `?key=${encodeURIComponent(key)}` : ''}`);
    }
    shop.getReceipt = getReceipt;
    /**
     * A business buyer's name, address and VAT number on the receipt, for a full VAT invoice. Empty `name` and
     * `address` take them off. → the receipt. @throws `INVALID_INPUT`, `NOT_FOUND`
     */
    async function setReceiptDetails(orderId, params) {
        checkArgs("shop.setReceiptDetails(orderId, { collectionId, … })", arguments, true);
        const { collectionId } = params, input = __rest(params, ["collectionId"]);
        return put(`${pub(collectionId)}/orders/${encodeURIComponent(orderId)}/receipt`, input);
    }
    shop.setReceiptDetails = setReceiptDetails;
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
        /**
         * Change settings: merged into what's stored; `shipping.rates` is replaced as a whole.
         *
         * **Merges:** the settings you send are merged into the stored ones at every depth, so send only what changes. `shipping` is the exception: it is replaced whole (its `zones` are kept when you send `shipping` without them).
         */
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
        /** Change a price: only the fields given (admin only). */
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
         * Discount codes, a page at a time, with how many orders used each (`uses`) and how many checkouts are paying
         * with it now (`paying`). Filter with `active`, search the code with `q`.
         */
        async function listDiscounts(named) {
            checkArgs("shop.admin.listDiscounts({ collectionId, … })", arguments, false);
            const { collectionId } = named, params = __rest(named, ["collectionId"]);
            return request(`${adm(collectionId)}/discounts${listQuery(params)}`);
        }
        admin.listDiscounts = listDiscounts;
        /** One discount code by id (admin only). */
        async function getDiscount(discountId, params) {
            checkArgs("shop.admin.getDiscount(discountId, { collectionId })", arguments, true);
            const { collectionId } = params;
            return request(`${adm(collectionId)}/discounts/${encodeURIComponent(discountId)}`);
        }
        admin.getDiscount = getDiscount;
        /**
         * Make a discount code: a percentage or an amount off (in the shop's currency), and/or free delivery; with
         * an optional minimum spend, dates, use limit, once per customer, and products it is limited to.
         *
         * @example
         * ```typescript
         * await shop.admin.createDiscount({ collectionId, code: 'SUMMER10', percentOff: 10, endsAt: '2027-09-01', usageLimit: 100 })
         * await shop.admin.createDiscount({ collectionId, code: 'FREEPOST', freeDelivery: true, minSpend: 2000 })
         * ```
         * @throws `INVALID_INPUT`, `DISCOUNT_CODE_TAKEN`
         */
        async function createDiscount(params) {
            checkArgs("shop.admin.createDiscount({ collectionId, … })", arguments, false);
            const { collectionId } = params, input = __rest(params, ["collectionId"]);
            return post(`${adm(collectionId)}/discounts`, input);
        }
        admin.createDiscount = createDiscount;
        /** Change a code; `{ active: false }` switches it off at once. @throws `INVALID_INPUT`, `DISCOUNT_CODE_TAKEN` */
        async function updateDiscount(discountId, params) {
            checkArgs("shop.admin.updateDiscount(discountId, { collectionId, … })", arguments, true);
            const { collectionId } = params, changes = __rest(params, ["collectionId"]);
            return patch(`${adm(collectionId)}/discounts/${encodeURIComponent(discountId)}`, changes);
        }
        admin.updateDiscount = updateDiscount;
        /** Delete a code no order has used. @throws `DISCOUNT_IN_USE` (switch it off instead) */
        async function removeDiscount(discountId, params) {
            checkArgs("shop.admin.removeDiscount(discountId, { collectionId })", arguments, true);
            const { collectionId } = params;
            return del(`${adm(collectionId)}/discounts/${encodeURIComponent(discountId)}`);
        }
        admin.removeDiscount = removeDiscount;
        /**
         * Orders as a spreadsheet: one row per order (reference, date paid, customer, items, totals in pounds and
         * pence, discount, VAT, refunds, delivery address). Save `csv` as `filename`.
         *
         * @example
         * ```typescript
         * const file = await shop.admin.exportOrders({ collectionId, from: '2026-10-01', to: '2026-12-31' })
         * const url = URL.createObjectURL(new Blob([file.csv], { type: file.contentType }))
         * ```
         * @throws `INVALID_INPUT` (a date that isn't YYYY-MM-DD, or `from` after `to`)
         */
        async function exportOrders(params) {
            checkArgs("shop.admin.exportOrders({ collectionId, … })", arguments, false);
            const { collectionId } = params, query = __rest(params, ["collectionId"]);
            const q = new URLSearchParams();
            for (const [k, v] of Object.entries(Object.assign(Object.assign({}, query), { as: 'json' })))
                if (v !== undefined && v !== null && v !== '')
                    q.set(k, String(v));
            return request(`${adm(collectionId)}/orders/export?${q.toString()}`);
        }
        admin.exportOrders = exportOrders;
        /**
         * What would make the shop's marketplace listings better, before a marketplace says so: each problem with how
         * many products have it and up to 50 of them. `needed` ones get a listing refused. May take a minute on a large shop.
         *
         * @example
         * ```typescript
         * const { problems } = await shop.admin.checkFeed({ collectionId })
         * problems.filter((p) => p.needed).map((p) => `${p.key}: ${p.total}`) // ['image: 3']
         * ```
         */
        async function checkFeed(params) {
            checkArgs("shop.admin.checkFeed({ collectionId })", arguments, false);
            return request(`${adm(params.collectionId)}/feed/check`);
        }
        admin.checkFeed = checkFeed;
        /**
         * Sales at a glance: orders, sales, refunds, average order, items sold, every day's sales, the best sellers,
         * and how many orders still have something to post. The last 30 days unless `from` / `to` (days, both
         * included; at most 400).
         *
         * @example
         * ```typescript
         * const s = await shop.admin.summary({ collectionId })
         * `${s.orders} orders, ${shop.formatMoney(s.net, s.currency)} after refunds; ${s.toSend} to send`
         * ```
         * @throws `INVALID_INPUT` (a date that isn't YYYY-MM-DD, `from` after `to`, or more than 400 days)
         */
        async function summary(params) {
            checkArgs("shop.admin.summary({ collectionId, from, to })", arguments, false);
            const { collectionId, from, to } = params;
            const q = new URLSearchParams();
            if (from)
                q.set('from', from);
            if (to)
                q.set('to', to);
            const qs = q.toString();
            return request(`${adm(collectionId)}/summary${qs ? `?${qs}` : ''}`);
        }
        admin.summary = summary;
        /**
         * How many are left to sell of every product that tracks stock, with its low-stock level and how many buyers
         * are `waiting` for it to come back. A page at a time (`limit`, `cursor`).
         */
        async function listStockLevels(named) {
            checkArgs("shop.admin.listStockLevels({ collectionId, … })", arguments, false);
            const { collectionId } = named, params = __rest(named, ["collectionId"]);
            return request(`${adm(collectionId)}/stock${listQuery(params)}`);
        }
        admin.listStockLevels = listStockLevels;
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
        /** One shop order by id, as the business sees it (admin only). */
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
        /** A note on the order (`attention[index]`, such as a buyer's request) is dealt with: it stops asking for a look. */
        async function clearAttention(orderId, params) {
            checkArgs("shop.admin.clearAttention(orderId, { collectionId, index })", arguments, true);
            const { collectionId, index } = params;
            return post(`${adm(collectionId)}/orders/${encodeURIComponent(orderId)}/attention/${index}/resolve`, {});
        }
        admin.clearAttention = clearAttention;
        /** The order's receipt, as its buyer gets it (`shop.getReceipt`). @throws `NOT_FOUND` before it is paid */
        async function getReceipt(orderId, params) {
            checkArgs("shop.admin.getReceipt(orderId, { collectionId })", arguments, true);
            const { collectionId } = params;
            return request(`${adm(collectionId)}/orders/${encodeURIComponent(orderId)}/receipt`);
        }
        admin.getReceipt = getReceipt;
        /** Cancel a checkout that hasn't been paid (its stock is released). @throws `NOT_PENDING` */
        async function cancelCheckout(orderId, params) {
            checkArgs("shop.admin.cancelCheckout(orderId, { collectionId })", arguments, true);
            const { collectionId } = params;
            return post(`${adm(collectionId)}/orders/${encodeURIComponent(orderId)}/expire`, {});
        }
        admin.cancelCheckout = cancelCheckout;
        /**
         * Put imported products on sale: the sale side of a product import (moving a shop in). Call it after the
         * products exist, with what the old shop knew: price, "was" price, options, stock, weight. Options are found by
         * name or added as the product's variants; stock is SET to the count given (in the shop's stock place); running
         * it again updates. At most 200 products a call. Amounts are minor units (1299 for £12.99), weight is grams.
         */
        async function importSale(params) {
            checkArgs("shop.admin.importSale({ collectionId, items, … })", arguments, false);
            const { collectionId } = params, input = __rest(params, ["collectionId"]);
            return post(`${adm(collectionId)}/import`, input);
        }
        admin.importSale = importSale;
    })(admin = shop.admin || (shop.admin = {}));
    function adminIf(isAdmin) {
        return pickAdmin('shop', isAdmin, admin, shop);
    }
    shop.adminIf = adminIf;
})(shop || (shop = {}));
