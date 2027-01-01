import type { ShopPublicConfig, ShopProductsOptions, ShopProductList, ShopProductPage, ShopOrderRequestInput, ShopReceipt, ShopReceiptDetailsInput, ShopCheckoutInput, ShopCheckoutResult, ShopRestoredBasket, ShopShippingRate, ShopBuyerOrder, ShopSettingsView, ShopSettingsPatch, ShopConnectStatus, ShopPrice, ShopPriceInput, ShopPriceUpdate, ShopPriceListOptions, ShopAdminOrder, ShopOrderListOptions, ShopShipInput, ShopRefundInput, ShopDiscountQuote, ShopDiscountCode, ShopDiscountCodeInput, ShopDiscountCodeUpdate, ShopDiscountListOptions, ShopOrderExportOptions, ShopOrderExport, ShopStockLevel, ShopImportSaleInput, ShopImportSaleResult, ShopNotifyResult, ShopFeedCheck, ShopSummary } from '../types/shop.js';
import type { ListResult, ListOptions } from '../types/list.js';
import type { Deleted } from "../types/common.js";
/**
 * Selling: the shop's products and prices, the basket and checkout, and orders, discounts and stock for the
 * business.
 */
export declare namespace shop {
    /**
     * What a shop front shows: currency, the seller's details (UK law: shown before paying), shipping rates,
     * policies, and `ready` (false until the shop can take payments).
     */
    function config(params: {
        collectionId: string;
    }): Promise<ShopPublicConfig>;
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
    function products(named: {
        collectionId: string;
    } & ShopProductsOptions): Promise<ShopProductList>;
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
    function product(productId: string, params: {
        collectionId: string;
    }): Promise<ShopProductPage>;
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
    function notifyWhenBack(productId: string, params: {
        collectionId: string;
        variantId?: string | null;
        email?: string;
        pageUrl?: string;
    }): Promise<ShopNotifyResult>;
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
    function checkout(params: {
        collectionId: string;
    } & ShopCheckoutInput): Promise<ShopCheckoutResult>;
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
    function checkDiscount(params: {
        collectionId: string;
        code: string;
        lines: ShopCheckoutInput['lines'];
        shippingRateId?: string;
        shipTo?: string;
        email?: string;
    }): Promise<ShopDiscountQuote>;
    /**
     * The thank-you page: the order a Stripe checkout paid for, from the `session_id` on the success URL.
     * Its `status` is `pending-payment` for a moment while the payment is confirmed: check again shortly.
     * `downloads` has links for bought files once it's paid.
     */
    function orderBySession(sessionId: string, params: {
        collectionId: string;
    }): Promise<ShopBuyerOrder>;
    /**
     * A guest's way back to their order: its number (as in their email) and the email they bought with.
     * → `{ orderId, key }` for `shop.getOrder`. A wrong pair is `NOT_FOUND`, the same as no order; a few tries a minute.
     */
    function resolveOrder(params: {
        collectionId: string;
        reference: string;
        email: string;
    }): Promise<{
        orderId: string;
        key: string;
    }>;
    /**
     * What an unfinished checkout held, from the "Finish your order" email's link (`restore` = the order id, `rkey`
     * = its key, on your `basketUrl`), to put back in the basket on any device. Good for 14 days.
     * @throws `NOT_FOUND` (a wrong key, or an order that was paid)
     */
    function restoreBasket(orderId: string, params: {
        collectionId: string;
        key: string;
    }): Promise<ShopRestoredBasket>;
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
    function feedUrl(params: {
        collectionId: string;
        for?: 'google' | 'meta' | 'pinterest';
    }): string;
    /**
     * What a delivery option charges for a parcel, the server's own sum: `items` posted items, `weight` grams (each
     * posted `ShopProduct.weight` × quantity). → minor units, or null when it's too heavy for the option's bands (don't
     * offer it). Free delivery over a threshold is separate. It makes no request.
     */
    function shippingCharge(rate: ShopShippingRate, parcel: {
        items: number;
        weight: number;
    }): number | null;
    /**
     * The order's own page, for its buyer: the order with its downloads, and what they can ask for (`aftercare`).
     * Open it with its `key` (from the email's link or `resolveOrder`), or as its signed-in buyer without one.
     * The seller's view of an order is `shop.admin.getOrder`. @throws `NOT_FOUND`
     */
    function getOrder(orderId: string, params: {
        collectionId: string;
        key?: string;
    }): Promise<ShopBuyerOrder>;
    /**
     * Ask the shop to cancel an order (nothing sent yet) or take something back (sent, within the return window).
     * It goes on the order for the team, who refund it; nothing is paid back by this call. Asking again is
     * `{ already: true }`. @throws `NOT_ALLOWED` (409, the reason in plain words), `NOT_FOUND`
     */
    function requestChange(orderId: string, params: {
        collectionId: string;
    } & ShopOrderRequestInput): Promise<{
        asked: true;
        already?: true;
        order: ShopBuyerOrder;
    }>;
    /**
     * The order's receipt: a VAT receipt (each line's VAT, the seller's VAT number) when the seller is VAT-registered,
     * numbered in the shop's own sequence. With the order's `key`, or as its signed-in buyer. @throws `NOT_FOUND`
     */
    function getReceipt(orderId: string, params: {
        collectionId: string;
        key?: string;
    }): Promise<ShopReceipt>;
    /**
     * A business buyer's name, address and VAT number on the receipt, for a full VAT invoice. Empty `name` and
     * `address` take them off. → the receipt. @throws `INVALID_INPUT`, `NOT_FOUND`
     */
    function setReceiptDetails(orderId: string, params: {
        collectionId: string;
    } & ShopReceiptDetailsInput): Promise<ShopReceipt>;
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
    function myOrders(named: {
        collectionId: string;
    } & ListOptions): Promise<ListResult<ShopBuyerOrder>>;
    /**
     * Format minor units as money, in the page's language unless `locale` says otherwise:
     * `formatMoney(1299, 'EUR')` → "€12.99" in English, "12,99 €" in German. Zero-decimal currencies
     * (JPY, KRW) are whole units: `formatMoney(1299, 'JPY')` → "¥1,299".
     */
    function formatMoney(amount: number, currency: string, locale?: string): string;
    /** The seller's side: settings, Stripe, prices and orders (collection admins). */
    namespace admin {
        /** The settings, what's still needed to take payments (`readiness`), and what SmartLinks takes (`fee`, read-only). */
        function settings(params: {
            collectionId: string;
        }): Promise<ShopSettingsView>;
        /**
         * Change settings: merged into what's stored; `shipping.rates` is replaced as a whole.
         *
         * **Merges:** the settings you send are merged into the stored ones at every depth, so send only what changes. `shipping` is the exception: it is replaced whole (its `zones` are kept when you send `shipping` without them).
         */
        function updateSettings(params: {
            collectionId: string;
        } & ShopSettingsPatch): Promise<ShopSettingsView>;
        /**
         * Connect the seller's Stripe account (a new one, set up on Stripe's own pages). Send the seller to `url`;
         * Stripe brings them back to `returnUrl` (done or not: check `connectStatus`) or `refreshUrl` (the link ran out).
         */
        function connect(params: {
            collectionId: string;
        } & {
            returnUrl: string;
            refreshUrl: string;
        }): Promise<{
            url: string;
            expiresAt: string;
        }>;
        /** Whether Stripe is connected, and whether it can take payments and pay out yet. */
        function connectStatus(params: {
            collectionId: string;
        }): Promise<ShopConnectStatus>;
        /**
         * The shop's prices, a page at a time. Filter by product, currency, app, or whether it is on sale
         * (`active`). `count` is how many match in all.
         *
         * @example
         * ```typescript
         * const { items, nextCursor, count } = await shop.admin.listPrices({ collectionId, productId: 'soap', active: true })
         * ```
         */
        function listPrices(named: {
            collectionId: string;
        } & ShopPriceListOptions): Promise<ListResult<ShopPrice>>;
        /**
         * Put a product (or variant) on sale, or change its price in that currency (one price per product per
         * currency). @throws `INVALID_INPUT`, `APP_NOT_INSTALLED`
         */
        function setPrice(params: {
            collectionId: string;
        } & ShopPriceInput): Promise<ShopPrice>;
        /** Change a price: only the fields given (admin only). */
        function updatePrice(priceId: string, params: {
            collectionId: string;
        } & ShopPriceUpdate): Promise<ShopPrice>;
        /** Take it off sale for good (or set `active: false` to pause). */
        function removePrice(priceId: string, params: {
            collectionId: string;
        }): Promise<Deleted>;
        /**
         * Discount codes, a page at a time, with how many orders used each (`uses`) and how many checkouts are paying
         * with it now (`paying`). Filter with `active`, search the code with `q`.
         */
        function listDiscounts(named: {
            collectionId: string;
        } & ShopDiscountListOptions): Promise<ListResult<ShopDiscountCode>>;
        /** One discount code by id (admin only). */
        function getDiscount(discountId: string, params: {
            collectionId: string;
        }): Promise<ShopDiscountCode>;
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
        function createDiscount(params: {
            collectionId: string;
        } & ShopDiscountCodeInput): Promise<ShopDiscountCode>;
        /** Change a code; `{ active: false }` switches it off at once. @throws `INVALID_INPUT`, `DISCOUNT_CODE_TAKEN` */
        function updateDiscount(discountId: string, params: {
            collectionId: string;
        } & ShopDiscountCodeUpdate): Promise<ShopDiscountCode>;
        /** Delete a code no order has used. @throws `DISCOUNT_IN_USE` (switch it off instead) */
        function removeDiscount(discountId: string, params: {
            collectionId: string;
        }): Promise<Deleted>;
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
        function exportOrders(params: {
            collectionId: string;
        } & ShopOrderExportOptions): Promise<ShopOrderExport>;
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
        function checkFeed(params: {
            collectionId: string;
        }): Promise<ShopFeedCheck>;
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
        function summary(params: {
            collectionId: string;
            from?: string;
            to?: string;
        }): Promise<ShopSummary>;
        /**
         * How many are left to sell of every product that tracks stock, with its low-stock level and how many buyers
         * are `waiting` for it to come back. A page at a time (`limit`, `cursor`).
         */
        function listStockLevels(named: {
            collectionId: string;
        } & ListOptions): Promise<ListResult<ShopStockLevel>>;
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
        function listOrders(named: {
            collectionId: string;
        } & ShopOrderListOptions): Promise<ListResult<ShopAdminOrder>>;
        /** One shop order by id, as the business sees it (admin only). */
        function getOrder(orderId: string, params: {
            collectionId: string;
        }): Promise<ShopAdminOrder>;
        /**
         * Send some or all of what's left, with tracking. The held stock leaves; the buyer's "shipped" email
         * goes out if the shop has one. @throws `NOT_SHIPPABLE`, `NOTHING_TO_SHIP`
         */
        function ship(orderId: string, params: {
            collectionId: string;
        } & ShopShipInput): Promise<ShopAdminOrder>;
        /**
         * Refund through Stripe: lines, shipping, a goodwill amount, or everything left. Unsent stock goes back;
         * digital delivery is withdrawn. @throws `NOT_REFUNDABLE`, `NOTHING_TO_REFUND`
         */
        function refund(orderId: string, params: {
            collectionId: string;
        } & ShopRefundInput): Promise<ShopAdminOrder>;
        /** An app that delivers a line itself (`deliveryConfig.kind: 'app'`) says it's done. */
        function markDelivered(itemId: string, params: {
            collectionId: string;
            orderId: string;
        } & {
            note?: string;
            reference?: string;
        }): Promise<ShopAdminOrder>;
        /** A note on the order (`attention[index]`, such as a buyer's request) is dealt with: it stops asking for a look. */
        function clearAttention(orderId: string, params: {
            collectionId: string;
            index: number;
        }): Promise<ShopAdminOrder>;
        /** The order's receipt, as its buyer gets it (`shop.getReceipt`). @throws `NOT_FOUND` before it is paid */
        function getReceipt(orderId: string, params: {
            collectionId: string;
        }): Promise<ShopReceipt>;
        /** Cancel a checkout that hasn't been paid (its stock is released). @throws `NOT_PENDING` */
        function cancelCheckout(orderId: string, params: {
            collectionId: string;
        }): Promise<ShopAdminOrder>;
        /**
         * Put imported products on sale: the sale side of a product import (moving a shop in). Call it after the
         * products exist, with what the old shop knew: price, "was" price, options, stock, weight. Options are found by
         * name or added as the product's variants; stock is SET to the count given (in the shop's stock place); running
         * it again updates. At most 200 products a call. Amounts are minor units (1299 for £12.99), weight is grams.
         */
        function importSale(params: {
            collectionId: string;
        } & ShopImportSaleInput): Promise<ShopImportSaleResult>;
    }
    /**
     * The admin functions or the public ones, by the `isAdmin` the host passed in: `shop.adminIf(isAdmin).getOrder(…)`.
     * Always admin is `shop.admin.getOrder(…)`; always public is `shop.getOrder(…)`. Only functions both have can be
     * called through it (`getOrder`, `getReceipt`). It makes no request.
     */
    function adminIf(isAdmin: true): typeof admin;
    function adminIf(isAdmin: false): typeof shop;
    function adminIf(isAdmin: boolean): typeof admin | typeof shop;
}
