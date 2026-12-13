// src/api/shop.ts
// Basic commerce — see docs/shop.md. A shop front (any page, any site) uses the public calls; the Shop app and
// Studio use `shop.admin`. Prices, totals and "paid" are never taken from the browser: the server prices the
// basket, and only Stripe's webhook marks an order paid.
import { checkArgs } from "../args"
import { request, post, put, patch, del } from '../http'
import { formatMinor } from '../utils/money'
import type {
  ShopPublicConfig,
  ShopProduct,
  ShopCheckoutInput,
  ShopCheckoutResult,
  ShopBuyerOrder,
  ShopSettingsView,
  ShopSettingsPatch,
  ShopConnectStatus,
  ShopPrice,
  ShopPriceInput,
  ShopPriceUpdate,
  ShopPriceListParams,
  ShopAdminOrder,
  ShopOrderListParams,
  ShopShipInput,
  ShopRefundInput,
} from '../types/shop'
import type { ListResult, ListOptions } from '../types/list'
import { listQuery } from '../list'
import type { Deleted } from "../types/common"

const pub = (collectionId: string) => `/public/collection/${encodeURIComponent(collectionId)}/shop`
const adm = (collectionId: string) => `/admin/collection/${encodeURIComponent(collectionId)}/shop`

export namespace shop {
  /**
   * What a shop front shows: currency, the seller's details (UK law: shown before paying), shipping rates,
   * policies, and `ready` (false until the shop can take payments).
   */
  export async function config(params: { collectionId: string }): Promise<ShopPublicConfig> {
    checkArgs("shop.config({ collectionId })", arguments, false)
    const { collectionId } = params
    return request<ShopPublicConfig>(`${pub(collectionId)}/config`)
  }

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
  export async function products(named: { collectionId: string } & (ListOptions & { productIds?: string[] })): Promise<ListResult<ShopProduct> & { currency: string }> {
    checkArgs("shop.products({ collectionId, … })", arguments, false)
    const { collectionId, ...params } = named
    // productIds goes as one comma list, as it always has.
    return request(`${pub(collectionId)}/products${listQuery({ ...params, productIds: params?.productIds?.join(',') })}`)
  }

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
  export async function checkout(params: { collectionId: string } & ShopCheckoutInput): Promise<ShopCheckoutResult> {
    checkArgs("shop.checkout({ collectionId, … })", arguments, false)
    const { collectionId, ...input } = params
    return post<ShopCheckoutResult>(`${pub(collectionId)}/checkout`, input)
  }

  /**
   * The thank-you page: the order a Stripe checkout paid for, from the `session_id` on the success URL.
   * Its `status` is `pending-payment` for a moment while the payment is confirmed: check again shortly.
   * `downloads` has links for bought files once it's paid.
   */
  export async function orderBySession(sessionId: string, params: { collectionId: string }): Promise<ShopBuyerOrder> {
    checkArgs("shop.orderBySession(sessionId, { collectionId })", arguments, true)
    const { collectionId } = params
    return request<ShopBuyerOrder>(`${pub(collectionId)}/orders/by-session/${encodeURIComponent(sessionId)}`)
  }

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
  export async function myOrders(named: { collectionId: string } & ListOptions): Promise<ListResult<ShopBuyerOrder>> {
    checkArgs("shop.myOrders({ collectionId, … })", arguments, false)
    const { collectionId, ...params } = named
    return request(`${pub(collectionId)}/orders/mine${listQuery(params)}`)
  }

  /**
   * Format minor units as money, in the page's language unless `locale` says otherwise:
   * `formatMoney(1299, 'EUR')` → "€12.99" in English, "12,99 €" in German. Zero-decimal currencies
   * (JPY, KRW) are whole units: `formatMoney(1299, 'JPY')` → "¥1,299".
   */
  export function formatMoney(amount: number, currency: string, locale?: string): string {
    return formatMinor(amount, currency, locale)
  }

  /** The seller's side: settings, Stripe, prices and orders (collection admins). */
  export namespace admin {
    /** The settings, what's still needed to take payments (`readiness`), and what SmartLinks takes (`fee`, read-only). */
    export async function settings(params: { collectionId: string }): Promise<ShopSettingsView> {
    checkArgs("shop.admin.settings({ collectionId })", arguments, false)
    const { collectionId } = params
      return request<ShopSettingsView>(`${adm(collectionId)}/settings`)
    }

    /** Change settings: merged into what's stored; `shipping.rates` is replaced as a whole. */
    export async function updateSettings(params: { collectionId: string } & ShopSettingsPatch): Promise<ShopSettingsView> {
    checkArgs("shop.admin.updateSettings({ collectionId, … })", arguments, false)
    const { collectionId, ...patch } = params
      return put<ShopSettingsView>(`${adm(collectionId)}/settings`, patch)
    }

    /**
     * Connect the seller's Stripe account (a new one, set up on Stripe's own pages). Send the seller to `url`;
     * Stripe brings them back to `returnUrl` (done or not: check `connectStatus`) or `refreshUrl` (the link ran out).
     */
    export async function connect(params: { collectionId: string } & { returnUrl: string; refreshUrl: string }): Promise<{ url: string; expiresAt: string }> {
    checkArgs("shop.admin.connect({ collectionId, … })", arguments, false)
    const { collectionId, ...input } = params
      return post(`${adm(collectionId)}/connect`, input)
    }

    /** Whether Stripe is connected, and whether it can take payments and pay out yet. */
    export async function connectStatus(params: { collectionId: string }): Promise<ShopConnectStatus> {
    checkArgs("shop.admin.connectStatus({ collectionId })", arguments, false)
    const { collectionId } = params
      return request<ShopConnectStatus>(`${adm(collectionId)}/connect/status`)
    }

    /**
     * The shop's prices, a page at a time. Filter by product, currency, app, or whether it is on sale
     * (`active`). `count` is how many match in all.
     *
     * @example
     * ```typescript
     * const { items, nextCursor, count } = await shop.admin.listPrices({ collectionId, productId: 'soap', active: true })
     * ```
     */
    export async function listPrices(named: { collectionId: string } & ShopPriceListParams): Promise<ListResult<ShopPrice>> {
    checkArgs("shop.admin.listPrices({ collectionId, … })", arguments, false)
    const { collectionId, ...params } = named
      return request(`${adm(collectionId)}/prices${listQuery(params)}`)
    }

    /**
     * Put a product (or variant) on sale, or change its price in that currency (one price per product per
     * currency). @throws `INVALID_INPUT`, `APP_NOT_INSTALLED`
     */
    export async function setPrice(params: { collectionId: string } & ShopPriceInput): Promise<ShopPrice> {
    checkArgs("shop.admin.setPrice({ collectionId, … })", arguments, false)
    const { collectionId, ...input } = params
      return post<ShopPrice>(`${adm(collectionId)}/prices`, input)
    }

    export async function updatePrice(priceId: string, params: { collectionId: string } & ShopPriceUpdate): Promise<ShopPrice> {
    checkArgs("shop.admin.updatePrice(priceId, { collectionId, … })", arguments, true)
    const { collectionId, ...changes } = params
      return patch<ShopPrice>(`${adm(collectionId)}/prices/${encodeURIComponent(priceId)}`, changes)
    }

    /** Take it off sale for good (or set `active: false` to pause). */
    export async function removePrice(priceId: string, params: { collectionId: string }): Promise<Deleted> {
    checkArgs("shop.admin.removePrice(priceId, { collectionId })", arguments, true)
    const { collectionId } = params
      return del<Deleted>(`${adm(collectionId)}/prices/${encodeURIComponent(priceId)}`)
    }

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
    export async function listOrders(named: { collectionId: string } & ShopOrderListParams): Promise<ListResult<ShopAdminOrder>> {
    checkArgs("shop.admin.listOrders({ collectionId, … })", arguments, false)
    const { collectionId, ...params } = named
      return request(`${adm(collectionId)}/orders${listQuery(params)}`)
    }

    export async function getOrder(orderId: string, params: { collectionId: string }): Promise<ShopAdminOrder> {
    checkArgs("shop.admin.getOrder(orderId, { collectionId })", arguments, true)
    const { collectionId } = params
      return request<ShopAdminOrder>(`${adm(collectionId)}/orders/${encodeURIComponent(orderId)}`)
    }

    /**
     * Send some or all of what's left, with tracking. The held stock leaves; the buyer's "shipped" email
     * goes out if the shop has one. @throws `NOT_SHIPPABLE`, `NOTHING_TO_SHIP`
     */
    export async function ship(orderId: string, params: { collectionId: string } & ShopShipInput): Promise<ShopAdminOrder> {
    checkArgs("shop.admin.ship(orderId, { collectionId, … })", arguments, true)
    const { collectionId, ...input } = params
      return post<ShopAdminOrder>(`${adm(collectionId)}/orders/${encodeURIComponent(orderId)}/ship`, input)
    }

    /**
     * Refund through Stripe: lines, shipping, a goodwill amount, or everything left. Unsent stock goes back;
     * digital delivery is withdrawn. @throws `NOT_REFUNDABLE`, `NOTHING_TO_REFUND`
     */
    export async function refund(orderId: string, params: { collectionId: string } & ShopRefundInput): Promise<ShopAdminOrder> {
    checkArgs("shop.admin.refund(orderId, { collectionId, … })", arguments, true)
    const { collectionId, ...input } = params
      return post<ShopAdminOrder>(`${adm(collectionId)}/orders/${encodeURIComponent(orderId)}/refund`, input)
    }

    /** An app that delivers a line itself (`deliveryConfig.kind: 'app'`) says it's done. */
    export async function markDelivered(itemId: string, params: { collectionId: string; orderId: string } & { note?: string; reference?: string }): Promise<ShopAdminOrder> {
    checkArgs("shop.admin.markDelivered(itemId, { collectionId, orderId, … })", arguments, true)
    const { collectionId, orderId, ...input } = params
      return post<ShopAdminOrder>(`${adm(collectionId)}/orders/${encodeURIComponent(orderId)}/lines/${encodeURIComponent(itemId)}/delivered`, input)
    }

    /** Cancel a checkout that hasn't been paid (its stock is released). @throws `NOT_PENDING` */
    export async function cancelCheckout(orderId: string, params: { collectionId: string }): Promise<ShopAdminOrder> {
    checkArgs("shop.admin.cancelCheckout(orderId, { collectionId })", arguments, true)
    const { collectionId } = params
      return post<ShopAdminOrder>(`${adm(collectionId)}/orders/${encodeURIComponent(orderId)}/expire`, {})
    }
  }
}
