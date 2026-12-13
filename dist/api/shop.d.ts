import type { ShopPublicConfig, ShopProduct, ShopCheckoutInput, ShopCheckoutResult, ShopBuyerOrder, ShopSettingsView, ShopSettingsPatch, ShopConnectStatus, ShopPrice, ShopPriceInput, ShopPriceUpdate, ShopPriceListParams, ShopAdminOrder, ShopOrderListParams, ShopShipInput, ShopRefundInput } from '../types/shop.js';
import type { ListResult, ListOptions } from '../types/list.js';
import type { Deleted } from "../types/common.js";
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
    function products(named: {
        collectionId: string;
    } & (ListOptions & {
        productIds?: string[];
    })): Promise<ListResult<ShopProduct> & {
        currency: string;
    }>;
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
    function checkout(params: {
        collectionId: string;
    } & ShopCheckoutInput): Promise<ShopCheckoutResult>;
    /**
     * The thank-you page: the order a Stripe checkout paid for, from the `session_id` on the success URL.
     * Its `status` is `pending-payment` for a moment while the payment is confirmed: check again shortly.
     * `downloads` has links for bought files once it's paid.
     */
    function orderBySession(sessionId: string, params: {
        collectionId: string;
    }): Promise<ShopBuyerOrder>;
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
        /** Change settings: merged into what's stored; `shipping.rates` is replaced as a whole. */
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
        } & ShopPriceListParams): Promise<ListResult<ShopPrice>>;
        /**
         * Put a product (or variant) on sale, or change its price in that currency (one price per product per
         * currency). @throws `INVALID_INPUT`, `APP_NOT_INSTALLED`
         */
        function setPrice(params: {
            collectionId: string;
        } & ShopPriceInput): Promise<ShopPrice>;
        function updatePrice(priceId: string, params: {
            collectionId: string;
        } & ShopPriceUpdate): Promise<ShopPrice>;
        /** Take it off sale for good (or set `active: false` to pause). */
        function removePrice(priceId: string, params: {
            collectionId: string;
        }): Promise<Deleted>;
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
        } & ShopOrderListParams): Promise<ListResult<ShopAdminOrder>>;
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
        /** Cancel a checkout that hasn't been paid (its stock is released). @throws `NOT_PENDING` */
        function cancelCheckout(orderId: string, params: {
            collectionId: string;
        }): Promise<ShopAdminOrder>;
    }
}
