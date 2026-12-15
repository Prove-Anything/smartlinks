// src/api/shop.ts
// Basic commerce — see docs/shop.md. A shop front (any page, any site) uses the public calls; the Shop app and
// Studio use `shop.admin`. Prices, totals and "paid" are never taken from the browser: the server prices the
// basket, and only Stripe's webhook marks an order paid.
import { request, post, put, patch, del, getBaseURL } from '../http'
import { formatMinor } from '../utils/money'
import type {
  ShopPublicConfig,
  ShopProduct,
  ShopProductsParams,
  ShopProductList,
  ShopProductPage,
  ShopOrderRequestInput,
  ShopReceipt,
  ShopReceiptDetailsInput,
  ShopCheckoutInput,
  ShopCheckoutResult,
  ShopRestoredBasket,
  ShopShippingRate,
  ShopBuyerOrder,
  ShopPage,
  ShopSettingsView,
  ShopSettingsPatch,
  ShopConnectStatus,
  ShopImportSaleInput,
  ShopImportSaleResult,
  ShopPrice,
  ShopPriceInput,
  ShopPriceUpdate,
  ShopPriceListParams,
  ShopAdminOrder,
  ShopOrderListParams,
  ShopShipInput,
  ShopRefundInput,
  ShopDiscountQuote,
  ShopDiscountCode,
  ShopDiscountCodeInput,
  ShopDiscountCodeUpdate,
  ShopDiscountListParams,
  ShopOrderExportParams,
  ShopOrderExport,
  ShopStockLevel,
  ShopNotifyResult,
  ShopSummary,
} from '../types/shop'

const pub = (collectionId: string) => `/public/collection/${encodeURIComponent(collectionId)}/shop`
const adm = (collectionId: string) => `/admin/collection/${encodeURIComponent(collectionId)}/shop`

function qs(params?: Record<string, any>): string {
  if (!params) return ''
  const parts: string[] = []
  for (const [k, v] of Object.entries(params)) {
    if (v === undefined || v === null || v === '') continue
    parts.push(`${encodeURIComponent(k)}=${encodeURIComponent(Array.isArray(v) ? v.join(',') : String(v))}`)
  }
  return parts.length ? `?${parts.join('&')}` : ''
}

export namespace shop {
  /**
   * What a shop front shows: currency, the seller's details (UK law: shown before paying), shipping rates,
   * policies, and `ready` (false until the shop can take payments).
   */
  export async function config(collectionId: string): Promise<ShopPublicConfig> {
    return request<ShopPublicConfig>(`${pub(collectionId)}/config`)
  }

  /**
   * What is for sale, in the shop's currency, with stock (`inStock`, `available`) and whether the buyer must
   * sign in first (`needsSignIn`: a proof or access goes to an account).
   *
   * Browsing: `categories` are the shop's categories (with how many products each has); filter with `category`,
   * search with `q`, order with `sort` (`'featured'`, the seller's order, by default).
   *
   * @example
   * ```typescript
   * const { items, categories } = await shop.products(collectionId, { category: 'gifts', q: 'lavender', sort: 'price-low' })
   * items.map((p) => `${p.name}: ${formatMoney(p.amount, p.currency)}${p.inStock ? '' : ' (sold out)'}`)
   * ```
   */
  export async function products(collectionId: string, params?: ShopProductsParams): Promise<ShopProductList> {
    return request(`${pub(collectionId)}/products${qs({ productIds: params?.productIds, category: params?.category, q: params?.q, sort: params?.sort })}`)
  }

  /**
   * A product's own page: its name, full description, all its pictures, and the options a buyer chooses from
   * (each with its price and stock). Put one in the basket as `{ productId, variantId }`.
   *
   * @example
   * ```typescript
   * const { product, options } = await shop.product(collectionId, 'farm-tee')
   * // options: [{ variantId: 'S', variantName: 'Small', amount: 1500, inStock: true }, …]
   * ```
   * @throws `NOT_FOR_SALE` (404) when it isn't on sale
   */
  export async function product(collectionId: string, productId: string): Promise<ShopProductPage> {
    return request<ShopProductPage>(`${pub(collectionId)}/products/${encodeURIComponent(productId)}`)
  }

  /**
   * Start paying: the server prices the basket, holds the stock and returns Stripe's checkout page. Send the
   * buyer to `checkoutUrl`. Signed-in buyers' orders are theirs (`shop.myOrders`).
   *
   * @example
   * ```typescript
   * const { checkoutUrl } = await shop.checkout(collectionId, {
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
   *   the `DISCOUNT_*` codes of `checkDiscount`, `DISCOUNT_CHANGED`, and for a free order `EMAIL_REQUIRED`, `ADDRESS_REQUIRED`
   */
  export async function checkout(collectionId: string, input: ShopCheckoutInput): Promise<ShopCheckoutResult> {
    return post<ShopCheckoutResult>(`${pub(collectionId)}/checkout`, input)
  }

  /**
   * The basket's "Apply": what a discount code takes off this basket, before paying. Nothing is held; the
   * checkout checks the code again. Pass `email` (or have the buyer signed in) for a once-per-customer code.
   *
   * @example
   * ```typescript
   * try {
   *   const q = await shop.checkDiscount(collectionId, { code: 'SUMMER10', lines, shippingRateId: 'std' })
   *   show(`${q.code}: ${shop.formatMoney(q.discount, q.currency)} off`)       // then checkout({ ..., discountCode: q.code })
   * } catch (e) {
   *   show(e.errorText)   // "This code has ended.", "Spend a little more to use this code."…
   * }
   * ```
   * @throws `DISCOUNT_NOT_FOUND`, `DISCOUNT_NOT_STARTED`, `DISCOUNT_ENDED`, `DISCOUNT_USED_UP`, `DISCOUNT_ALREADY_USED`,
   *   `DISCOUNT_EMAIL_REQUIRED`, `DISCOUNT_MIN_SPEND` (`details.minSpend`), `DISCOUNT_NOT_APPLICABLE`
   */
  /**
   * "Tell me when it's back": on something sold out (a product, or one of its options), the buyer leaves their
   * email; when the shop has it again they get one email (the Shop's "Back in stock" email, on `stock.back`).
   * Asking again while waiting changes nothing. `pageUrl` (the page they're on, on the site's own addresses) is
   * the link in the email.
   *
   * @example
   * ```typescript
   * const r = await shop.notifyWhenBack(collectionId, 'farm-tee', { variantId: 'M', email, pageUrl: location.href })
   * if (r.inStock) refresh() // it came back meanwhile
   * ```
   * @throws `EMAIL_REQUIRED`, `OPTION_REQUIRED` (a product sold in options needs `variantId`), `NOT_FOR_SALE`
   */
  export async function notifyWhenBack(collectionId: string, productId: string, input: { variantId?: string | null; email?: string; pageUrl?: string }): Promise<ShopNotifyResult> {
    return post<ShopNotifyResult>(`${pub(collectionId)}/products/${encodeURIComponent(productId)}/notify`, input)
  }

  export async function checkDiscount(collectionId: string, input: { code: string; lines: ShopCheckoutInput['lines']; shippingRateId?: string; shipTo?: string; email?: string }): Promise<ShopDiscountQuote> {
    return post<ShopDiscountQuote>(`${pub(collectionId)}/discount`, input)
  }

  /**
   * The thank-you page: the order a Stripe checkout paid for, from the `session_id` on the success URL.
   * Its `status` is `pending-payment` for a moment while the payment is confirmed: check again shortly.
   * `downloads` has links for bought files once it's paid.
   */
  export async function orderBySession(collectionId: string, sessionId: string): Promise<ShopBuyerOrder> {
    return request<ShopBuyerOrder>(`${pub(collectionId)}/orders/by-session/${encodeURIComponent(sessionId)}`)
  }

  /**
   * A guest's way back to their order: its number (as in their email) and the email they bought with.
   * → `{ orderId, key }` for `shop.order`. A wrong pair is `NOT_FOUND`, the same as no order; a few tries a minute.
   */
  export async function findOrder(collectionId: string, input: { reference: string; email: string }): Promise<{ orderId: string; key: string }> {
    return post(`${pub(collectionId)}/orders/find`, input)
  }

  /**
   * What an unfinished checkout held, from the "Finish your order" email's link (`restore` = the order id, `rkey`
   * = its key, on your `basketUrl`), to put back in the basket on any device. Good for 14 days.
   * @throws `NOT_FOUND` (a wrong key, or an order that was paid)
   */
  export async function restoreBasket(collectionId: string, orderId: string, key: string): Promise<ShopRestoredBasket> {
    return request<ShopRestoredBasket>(`${pub(collectionId)}/orders/${encodeURIComponent(orderId)}/basket${qs({ key })}`)
  }

  /**
   * The shop's product feed: the address Google Merchant Center (free Shopping listings) and Meta Commerce
   * Manager (Facebook and Instagram shops) fetch on a schedule. RSS with Google's product fields: posted goods only,
   * one item per product or option, price and "was" price, in stock or not, GTIN, the main picture, and a link to
   * each product's page (`ShopSettings.feed`). Empty until the shop can take money. Public, like the shop front.
   *
   * ```ts
   * const url = shop.feedUrl(collectionId) // paste into Merchant Center: Products → Add products → File → Scheduled fetch
   * ```
   */
  export function feedUrl(collectionId: string): string {
    const base = (getBaseURL() || 'https://smartlinks.app/api/v1').replace(/\/+$/, '')
    return `${base}${pub(collectionId)}/feed.xml`
  }

  /**
   * What a delivery option charges for a parcel, the server's own sum: `items` posted items, `weight` grams (each
   * posted `ShopProduct.weight` × quantity). → minor units, or null when it's too heavy for the option's bands (don't
   * offer it). Free delivery over a threshold is separate.
   */
  export function shippingCharge(rate: ShopShippingRate, parcel: { items: number; weight: number }): number | null {
    if (rate.bands && rate.bands.length) {
      const band = [...rate.bands].sort((a, b) => a.upTo - b.upTo).find((b) => parcel.weight <= b.upTo)
      return band ? band.amount : null
    }
    return rate.amount + (rate.perItem || 0) * Math.max(0, parcel.items - 1)
  }

  /**
   * The order's own page: the order with its downloads, and what the buyer can ask for (`aftercare`). Open it with
   * its `key` (from the email's link or `findOrder`), or as its signed-in buyer without one. @throws `NOT_FOUND`
   */
  export async function order(collectionId: string, orderId: string, key?: string): Promise<ShopBuyerOrder> {
    return request<ShopBuyerOrder>(`${pub(collectionId)}/orders/${encodeURIComponent(orderId)}${qs({ key })}`)
  }

  /**
   * Ask the shop to cancel an order (nothing sent yet) or take something back (sent, within the return window).
   * It goes on the order for the team, who refund it; nothing is paid back by this call. Asking again is
   * `{ already: true }`. @throws `NOT_ALLOWED` (409, the reason in plain words), `NOT_FOUND`
   */
  export async function requestChange(collectionId: string, orderId: string, input: ShopOrderRequestInput): Promise<{ asked: true; already?: true; order: ShopBuyerOrder }> {
    return post(`${pub(collectionId)}/orders/${encodeURIComponent(orderId)}/requests`, input)
  }

  /**
   * The order's receipt: a VAT receipt (each line's VAT, the seller's VAT number) when the seller is VAT-registered,
   * numbered in the shop's own sequence. With the order's `key`, or as its signed-in buyer. @throws `NOT_FOUND`
   */
  export async function receipt(collectionId: string, orderId: string, key?: string): Promise<ShopReceipt> {
    return request<ShopReceipt>(`${pub(collectionId)}/orders/${encodeURIComponent(orderId)}/receipt${qs({ key })}`)
  }

  /**
   * A business buyer's name, address and VAT number on the receipt, for a full VAT invoice. Empty `name` and
   * `address` take them off. → the receipt. @throws `INVALID_INPUT`, `NOT_FOUND`
   */
  export async function setReceiptDetails(collectionId: string, orderId: string, input: ShopReceiptDetailsInput): Promise<ShopReceipt> {
    return put<ShopReceipt>(`${pub(collectionId)}/orders/${encodeURIComponent(orderId)}/receipt`, input)
  }

  /** The signed-in buyer's orders, newest first, with their download links. @throws `SIGN_IN_REQUIRED` */
  export async function myOrders(collectionId: string, params?: { limit?: number; offset?: number }): Promise<ShopPage<ShopBuyerOrder>> {
    return request(`${pub(collectionId)}/orders/mine${qs(params)}`)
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
    export async function settings(collectionId: string): Promise<ShopSettingsView> {
      return request<ShopSettingsView>(`${adm(collectionId)}/settings`)
    }

    /** Change settings: merged into what's stored; `shipping.rates` is replaced as a whole. */
    export async function updateSettings(collectionId: string, patch: ShopSettingsPatch): Promise<ShopSettingsView> {
      return put<ShopSettingsView>(`${adm(collectionId)}/settings`, patch)
    }

    /**
     * Connect the seller's Stripe account (a new one, set up on Stripe's own pages). Send the seller to `url`;
     * Stripe brings them back to `returnUrl` (done or not: check `connectStatus`) or `refreshUrl` (the link ran out).
     */
    export async function connect(collectionId: string, input: { returnUrl: string; refreshUrl: string }): Promise<{ url: string; expiresAt: string }> {
      return post(`${adm(collectionId)}/connect`, input)
    }

    /** Whether Stripe is connected, and whether it can take payments and pay out yet. */
    export async function connectStatus(collectionId: string): Promise<ShopConnectStatus> {
      return request<ShopConnectStatus>(`${adm(collectionId)}/connect/status`)
    }

    export async function listPrices(collectionId: string, params?: ShopPriceListParams): Promise<ShopPage<ShopPrice>> {
      return request(`${adm(collectionId)}/prices${qs(params)}`)
    }

    /**
     * Put a product (or variant) on sale, or change its price in that currency (one price per product per
     * currency). @throws `INVALID_INPUT`, `APP_NOT_INSTALLED`
     */
    export async function setPrice(collectionId: string, input: ShopPriceInput): Promise<ShopPrice> {
      return post<ShopPrice>(`${adm(collectionId)}/prices`, input)
    }

    export async function updatePrice(collectionId: string, priceId: string, changes: ShopPriceUpdate): Promise<ShopPrice> {
      return patch<ShopPrice>(`${adm(collectionId)}/prices/${encodeURIComponent(priceId)}`, changes)
    }

    /** Take it off sale for good (or set `active: false` to pause). */
    export async function removePrice(collectionId: string, priceId: string): Promise<{ deleted: true }> {
      return del(`${adm(collectionId)}/prices/${encodeURIComponent(priceId)}`)
    }

    /** Discount codes, with how many orders used each (`uses`) and how many checkouts are paying with it now (`paying`). */
    export async function listDiscounts(collectionId: string, params?: ShopDiscountListParams): Promise<ShopPage<ShopDiscountCode>> {
      return request(`${adm(collectionId)}/discounts${qs(params)}`)
    }

    export async function getDiscount(collectionId: string, discountId: string): Promise<ShopDiscountCode> {
      return request<ShopDiscountCode>(`${adm(collectionId)}/discounts/${encodeURIComponent(discountId)}`)
    }

    /**
     * Make a discount code: a percentage or an amount off (in the shop's currency), and/or free delivery; with
     * an optional minimum spend, dates, use limit, once per customer, and products it is limited to.
     *
     * @example
     * ```typescript
     * await shop.admin.createDiscount(collectionId, { code: 'SUMMER10', percentOff: 10, endsAt: '2027-09-01', usageLimit: 100 })
     * await shop.admin.createDiscount(collectionId, { code: 'FREEPOST', freeDelivery: true, minSpend: 2000 })
     * ```
     * @throws `INVALID_INPUT`, `DISCOUNT_CODE_TAKEN`
     */
    export async function createDiscount(collectionId: string, input: ShopDiscountCodeInput): Promise<ShopDiscountCode> {
      return post<ShopDiscountCode>(`${adm(collectionId)}/discounts`, input)
    }

    /** Change a code; `{ active: false }` switches it off at once. @throws `INVALID_INPUT`, `DISCOUNT_CODE_TAKEN` */
    export async function updateDiscount(collectionId: string, discountId: string, changes: ShopDiscountCodeUpdate): Promise<ShopDiscountCode> {
      return patch<ShopDiscountCode>(`${adm(collectionId)}/discounts/${encodeURIComponent(discountId)}`, changes)
    }

    /** Delete a code no order has used. @throws `DISCOUNT_IN_USE` (switch it off instead) */
    export async function removeDiscount(collectionId: string, discountId: string): Promise<{ deleted: true }> {
      return del(`${adm(collectionId)}/discounts/${encodeURIComponent(discountId)}`)
    }

    /** Shop orders, newest first. Unpaid and expired checkouts are left out unless asked for. */
    export async function listOrders(collectionId: string, params?: ShopOrderListParams): Promise<ShopPage<ShopAdminOrder>> {
      return request(`${adm(collectionId)}/orders${qs(params)}`)
    }

    /**
     * Orders as a spreadsheet: one row per order (reference, date paid, customer, items, totals in pounds and
     * pence, discount, VAT, refunds, delivery address). Save `csv` as `filename`.
     *
     * @example
     * ```typescript
     * const file = await shop.admin.exportOrders(collectionId, { from: '2026-10-01', to: '2026-12-31' })
     * const url = URL.createObjectURL(new Blob([file.csv], { type: file.contentType }))
     * ```
     * @throws `INVALID_INPUT` (a date that isn't YYYY-MM-DD, or `from` after `to`)
     */
    export async function exportOrders(collectionId: string, params?: ShopOrderExportParams): Promise<ShopOrderExport> {
      return request<ShopOrderExport>(`${adm(collectionId)}/orders/export${qs({ ...(params || {}), as: 'json' })}`)
    }

    /**
     * Sales at a glance: orders, sales, refunds, average order, items sold, every day's sales, the best sellers,
     * and how many orders still have something to post. The last 30 days unless `from` / `to` (days, both
     * included; at most 400).
     *
     * @example
     * ```typescript
     * const s = await shop.admin.summary(collectionId)
     * `${s.orders} orders, ${shop.formatMoney(s.net, s.currency)} after refunds; ${s.toSend} to send`
     * ```
     * @throws `INVALID_INPUT` (a date that isn't YYYY-MM-DD, `from` after `to`, or more than 400 days)
     */
    export async function summary(collectionId: string, params?: { from?: string; to?: string }): Promise<ShopSummary> {
      return request<ShopSummary>(`${adm(collectionId)}/summary${qs(params || {})}`)
    }

    /** How many are left to sell of every product that tracks stock, with its low-stock level (and `waiting`). */
    export async function stockLevels(collectionId: string): Promise<{ items: ShopStockLevel[] }> {
      return request<{ items: ShopStockLevel[] }>(`${adm(collectionId)}/stock`)
    }

    /**
     * Put imported products on sale: the sale side of a product import (moving a shop in). Call it after the
     * products exist, with what the old shop knew: price, "was" price, options, stock, weight. Options are found by
     * name or added as the product's variants; stock is SET to the count given (in the shop's stock place); running
     * it again updates. At most 200 products a call. Amounts are minor units (1299 for £12.99), weight is grams.
     */
    export async function importSale(collectionId: string, input: ShopImportSaleInput): Promise<ShopImportSaleResult> {
      return post<ShopImportSaleResult>(`${adm(collectionId)}/import`, input)
    }

    export async function getOrder(collectionId: string, orderId: string): Promise<ShopAdminOrder> {
      return request<ShopAdminOrder>(`${adm(collectionId)}/orders/${encodeURIComponent(orderId)}`)
    }

    /**
     * Send some or all of what's left, with tracking. The held stock leaves; the buyer's "shipped" email
     * goes out if the shop has one. @throws `NOT_SHIPPABLE`, `NOTHING_TO_SHIP`
     */
    export async function ship(collectionId: string, orderId: string, input: ShopShipInput = {}): Promise<ShopAdminOrder> {
      return post<ShopAdminOrder>(`${adm(collectionId)}/orders/${encodeURIComponent(orderId)}/ship`, input)
    }

    /**
     * Refund through Stripe: lines, shipping, a goodwill amount, or everything left. Unsent stock goes back;
     * digital delivery is withdrawn. @throws `NOT_REFUNDABLE`, `NOTHING_TO_REFUND`
     */
    export async function refund(collectionId: string, orderId: string, input: ShopRefundInput = {}): Promise<ShopAdminOrder> {
      return post<ShopAdminOrder>(`${adm(collectionId)}/orders/${encodeURIComponent(orderId)}/refund`, input)
    }

    /** An app that delivers a line itself (`deliveryConfig.kind: 'app'`) says it's done. */
    export async function markDelivered(collectionId: string, orderId: string, itemId: string, input: { note?: string; reference?: string } = {}): Promise<ShopAdminOrder> {
      return post<ShopAdminOrder>(`${adm(collectionId)}/orders/${encodeURIComponent(orderId)}/lines/${encodeURIComponent(itemId)}/delivered`, input)
    }

    /** A note on the order (`attention[index]`, such as a buyer's request) is dealt with: it stops asking for a look. */
    export async function resolveAttention(collectionId: string, orderId: string, index: number): Promise<ShopAdminOrder> {
      return post<ShopAdminOrder>(`${adm(collectionId)}/orders/${encodeURIComponent(orderId)}/attention/${index}/resolve`, {})
    }

    /** The order's receipt, as its buyer gets it (`shop.receipt`). @throws `NOT_FOUND` before it is paid */
    export async function receipt(collectionId: string, orderId: string): Promise<ShopReceipt> {
      return request<ShopReceipt>(`${adm(collectionId)}/orders/${encodeURIComponent(orderId)}/receipt`)
    }

    /** Cancel a checkout that hasn't been paid (its stock is released). @throws `NOT_PENDING` */
    export async function cancelCheckout(collectionId: string, orderId: string): Promise<ShopAdminOrder> {
      return post<ShopAdminOrder>(`${adm(collectionId)}/orders/${encodeURIComponent(orderId)}/expire`, {})
    }
  }
}
