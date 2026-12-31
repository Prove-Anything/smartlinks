// src/api/payments.ts
// Payments — see docs/payments.md. A business connects ONE Stripe account (Studio → Payments) and every app
// takes money on it: no Stripe keys in apps. Pages use `payments.config` and `payments.createIntent` for
// in-page payments (Payment Element, Apple Pay, Google Pay); Studio and admin screens use `payments.admin`.
// Fixed-price sales use a hosted checkout instead: `shop.checkout`, `memberships`.
import { checkArgs } from "../args"
import { request, post, del } from '../http'
import { listQuery } from '../list'
import type { ListResult } from '../types/list'
import type {
  PaymentsPublicConfig,
  PaymentIntentInput,
  PaymentIntentResult,
  PaymentsStatus,
  PaymentsConnectInput,
  PaymentListOptions,
  PaymentRecord,
  PaymentSyncInput,
  PaymentSyncResult,
  PaymentDomainResult,
  PaymentMethodsResult,
  PaymentMethodChoices,
  PaymentMethodsChangeResult,
  PaymentSetupInput,
  PaymentSetupRequestInput,
} from '../types/payments'

const pub = (collectionId: string) => `/public/collection/${encodeURIComponent(collectionId)}/payments`
const adm = (collectionId: string) => `/admin/collection/${encodeURIComponent(collectionId)}/payments`

/**
 * Taking money on the business's one connected payment account: in-page payments for apps, and the account's
 * set-up and status for admin screens.
 */
export namespace payments {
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
  export async function config(params: { collectionId: string }): Promise<PaymentsPublicConfig> {
    checkArgs("payments.config({ collectionId })", arguments, false)
    const { collectionId } = params
    return request<PaymentsPublicConfig>(pub(collectionId))
  }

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
  export async function createIntent(params: { collectionId: string } & PaymentIntentInput): Promise<PaymentIntentResult> {
    checkArgs("payments.createIntent({ collectionId, … })", arguments, false)
    const { collectionId, ...input } = params
    return post<PaymentIntentResult>(`${pub(collectionId)}/intent`, input)
  }

  /**
   * The business's payments account: its status, connecting and disconnecting it, and the payments taken
   * (admin only).
   */
  export namespace admin {
    /**
     * The business's payments account: connected, can take payments, can pay out. Pass `appIds` to see
     * what SmartLinks takes from each.
     */
    export async function status(named: { collectionId: string } & { appIds?: string[] }): Promise<PaymentsStatus> {
    checkArgs("payments.admin.status({ collectionId, … })", arguments, false)
    const { collectionId, ...params } = named
      const q = params?.appIds?.length ? `?appIds=${encodeURIComponent(params.appIds.join(','))}` : ''
      return request<PaymentsStatus>(`${adm(collectionId)}${q}`)
    }

    /**
     * Stripe's page to connect (or finish connecting) the business's Stripe account. Send the person to
     * `url`. The account is made the first time; every app shares it.
     */
    export async function connect(params: { collectionId: string } & PaymentsConnectInput): Promise<{ url: string; expiresAt: string }> {
    checkArgs("payments.admin.connect({ collectionId, … })", arguments, false)
    const { collectionId, ...input } = params
      return post(`${adm(collectionId)}/connect`, input)
    }

    /**
     * Stop using the business's Stripe account. SmartLinks forgets it (apps can no longer take payments
     * until one is connected again); the Stripe account itself stays the business's own, with the
     * payments already in it. Connecting again makes a new account.
     */
    export async function disconnect(params: { collectionId: string }): Promise<{ connected: false; disconnectedAccountId: string | null }> {
    checkArgs("payments.admin.disconnect({ collectionId })", arguments, false)
    const { collectionId } = params
      return post(`${adm(collectionId)}/disconnect`, {})
    }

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
    export async function requestSetup(params: { collectionId: string } & PaymentSetupRequestInput): Promise<PaymentSetupInput> {
    checkArgs("payments.admin.requestSetup({ collectionId, … })", arguments, false)
    const { collectionId, ...input } = params
      return post<PaymentSetupInput>(`${adm(collectionId)}/setup-request`, input)
    }

    /** Cancel the waiting set-up request: its link stops working. → the request, or null when there was none. */
    export async function cancelSetupRequest(params: { collectionId: string }): Promise<PaymentSetupInput | null> {
    checkArgs("payments.admin.cancelSetupRequest({ collectionId })", arguments, false)
    const { collectionId } = params
      return del<PaymentSetupInput | null>(`${adm(collectionId)}/setup-request`)
    }

    /**
     * An app's in-page payments on the business's account, newest first (for reconciling): 100 a page
     * unless you say, at most 500. Follow `nextCursor` for the rest.
     */
    export async function intents(named: { collectionId: string } & PaymentListOptions): Promise<ListResult<PaymentRecord>> {
    checkArgs("payments.admin.intents({ collectionId, … })", arguments, false)
    const { collectionId, ...params } = named
      return request<ListResult<PaymentRecord>>(`${adm(collectionId)}/intents${listQuery({ appId: params.appId, from: params.from, limit: params.limit, cursor: params.cursor })}`)
    }

    /**
     * Bring the app's payment records up to date from Stripe (payments made before payment records
     * existed, or whose events never arrived). One Stripe page per call; call again with `next` while
     * `hasMore`. The records are app records of type `payment`: read them with `app.records.list`.
     */
    export async function sync(params: { collectionId: string } & PaymentSyncInput): Promise<PaymentSyncResult> {
    checkArgs("payments.admin.sync({ collectionId, … })", arguments, false)
    const { collectionId, ...input } = params
      return post(`${adm(collectionId)}/sync`, input)
    }

    /**
     * Every way to pay in the business's own Stripe settings: on, off or still switching on, and whether
     * the business may change it. Also on `status().methods`.
     */
    export async function methods(params: { collectionId: string }): Promise<PaymentMethodsResult> {
    checkArgs("payments.admin.methods({ collectionId })", arguments, false)
    const { collectionId } = params
      return request<PaymentMethodsResult>(`${adm(collectionId)}/methods`)
    }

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
    export async function setMethods(params: { collectionId: string; methods: PaymentMethodChoices }): Promise<PaymentMethodsChangeResult> {
    checkArgs("payments.admin.setMethods({ collectionId, methods })", arguments, false)
    const { collectionId, methods } = params
      return post<PaymentMethodsChangeResult>(`${adm(collectionId)}/methods`, { methods })
    }

    /** Let Apple Pay and Google Pay run on a site's own domain (smartlinks.app needs nothing). */
    export async function registerDomain(params: { collectionId: string; domain: string }): Promise<PaymentDomainResult> {
    checkArgs("payments.admin.registerDomain({ collectionId, domain })", arguments, false)
    const { collectionId, domain } = params
      return post<PaymentDomainResult>(`${adm(collectionId)}/domains`, { domain })
    }
  }
}
