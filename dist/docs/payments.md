# Payments

A business connects **one** Stripe account, once, in **Studio → Payments** (Stripe Connect: Stripe's own
set-up pages, no keys to copy). Every app then takes money on that account through SmartLinks. Apps never
hold Stripe keys.

- **The business is the merchant of record**: its name on the card statement, its refunds and disputes, its
  Stripe dashboard. SmartLinks never holds the money. SmartLinks may take a small fee per app (often none).
- **Money is in minor units** (pence, cents): `500` is £5.00.
- **Two ways to take a payment:**
  - **Hosted checkout** for fixed prices the server knows: `shop.checkout` (docs/shop.md), memberships.
    The server prices it and only Stripe's webhook marks it paid.
  - **In-page payment** for pay-what-you-want moments (a donation, a tip): `payments.createIntent`, confirmed
    in the page with Stripe.js (Payment Element, Apple Pay, Google Pay). The browser chooses the amount, so
    don't use it for a fixed price.
- **Say so in your manifest**: `"requires": ["payments"]`, or `{ "need": "payments", "optional": true, "why":
  "to charge for tickets" }` when your app can also run free (docs/app-manifest.md, `requires`). Studio →
  Payments then lists your app with what SmartLinks takes from it (`payments.admin.status(...).apps`), and the
  business's readiness list tells them to connect Stripe when they haven't.

## In-page payment (React)

```typescript
import { payments } from '@proveanything/smartlinks'
import { loadStripe } from '@stripe/stripe-js'
import { Elements, PaymentElement, useStripe, useElements } from '@stripe/react-stripe-js'

const cfg = await payments.config({ collectionId })
if (!cfg.ready) {
  // The business hasn't connected Stripe yet: say so, and point admins to Studio → Payments.
}

// The account id matters: the payment is made on the BUSINESS's account, not SmartLinks'.
const stripePromise = loadStripe(cfg.publishableKey!, { stripeAccount: cfg.accountId! })

const pi = await payments.createIntent({
  collectionId,
  appId: 'tap-to-donate',
  amount: 500,             // £5.00
  currency: 'GBP',
  email: donorEmail,       // Stripe's receipt
  reference: campaignId,   // yours, kept on the payment
  metadata: { proofId },   // yours, up to 15 values
})

// <Elements stripe={stripePromise} options={{ clientSecret: pi.clientSecret }}>
//   <PaymentElement /> … await stripe.confirmPayment({ elements, redirect: 'if_required' })
```

`createIntent` refuses with:

| errorCode | When |
|---|---|
| `PAYMENTS_NOT_READY` (409) | The business hasn't connected Stripe, or hasn't finished Stripe's set-up. |
| `APP_NOT_INSTALLED` (404) | The app isn't switched on in this collection. |
| `INVALID_INPUT` (400) | Amount not a whole number of minor units (30 to 5,000,000), or currency not a 3-letter code. |
| `PAYMENT_REFUSED` (400) | Stripe refused it; `errorText` is Stripe's own words (for example below its minimum). |
| `PAYMENTS_NOT_CONFIGURED` (503) | This server has no Stripe platform keys yet. |

### Apple Pay and Google Pay

Nothing to do in the page. Stripe shows wallets only on web addresses registered on the business's own
account, and SmartLinks registers each one the first time a payment page there reads its config
(`GET /public/collection/:id/payments`): smartlinks.app and the business's own site and connected domains.
A form inside a frame should name the page around it too (`?pageHosts=www.brand.com`, from
`location.ancestorOrigins`), since Stripe needs both.

They also show only when the business's own Stripe settings have them on (see Ways to pay below), and only
on a device that has them (Safari with Apple Wallet; Chrome or Android signed in with a card in Google Pay).
`payments.admin.status` says both: `wallets` (`{ applePay: { state: 'on' | 'off' | 'pending', canChange } }`)
and `walletDomains` (each address and whether Apple Pay is active there). Registering an address by hand still works, for a page
on a website SmartLinks doesn't know about:

```typescript
await payments.admin.registerDomain({ collectionId, domain: 'donate.example.org' })  // → { applePay: 'active', … }
```

### Ways to pay

Which methods payers see (cards, Apple Pay, Google Pay, Link, Klarna, PayPal…) is a setting on the business's
own Stripe account. The person running your app's admin often isn't the one who connected Stripe, so don't
send them to Stripe's dashboard: read and switch the setting from SmartLinks.

```typescript
const { methods } = await payments.admin.methods({ collectionId })
// [{ id: 'google_pay', name: 'Google Pay', state: 'off', canChange: true, choice: 'default', needs: 'card' }, …]

// The admin ticks "Offer Google Pay" in your app: switch it on in Stripe too.
const r = await payments.admin.setMethods({ collectionId, google_pay: 'on' })
for (const m of r.notChanged) showProblem(`${m.name}: ${m.reason}`)
```

- `id` is Stripe's name, and every method Stripe offers the account is listed, so new ones need no SDK change.
- `state`: `on`, `off`, or `pending` (switched on, Stripe still enabling it: it shows to payers once Stripe has finished).
- `canChange: false`: SmartLinks' own settings decide that method for every business; the business's choice
  doesn't count. `choice` is the business's own (`default` follows SmartLinks' default).
- Turning Apple Pay or Google Pay on turns cards on too (they show inside the card form).
- `notChanged` lists methods that didn't end up as asked, with a reason to show. A method Stripe refuses
  outright fails with `PAYMENT_METHOD_REFUSED` and Stripe's reason.
- Turning a method off affects every app on the business's account: an app that stops offering a method
  should hide it in its own form rather than switch it off here.

## Admin: the business's account

```typescript
const s = await payments.admin.status({ collectionId, appIds: ['tap-to-donate', 'shop'] })
// { connected, chargesEnabled, payoutsEnabled, detailsSubmitted, fees: [{ appId, percent }],
//   apps: [{ appId, name, optional, why?, percent }] }  every app here that declares payments

const { url } = await payments.admin.connect({
  collectionId,
  returnUrl: location.href,   // back here when done (or stopped): read status again
  refreshUrl: location.href,  // the link ran out: make another
})
location.href = url
```

`shop.admin.connect` does the same thing: there is one account per business, whichever app connects it.

```typescript
await payments.admin.disconnect({ collectionId })  // → { connected: false, disconnectedAccountId }
```

Disconnecting stops every app taking payments until an account is connected again. SmartLinks forgets the
account; the Stripe account stays the business's own, with its payments. Connecting again makes a new one.

### Asking someone else to set it up

Often the person with the business's Stripe login isn't the one in Studio: the finance team, or the client
a business was built for. Email them a link instead of giving them a login:

```typescript
await payments.admin.requestSetup({ collectionId, email: 'finance@example.org', name: 'Sam', note: 'For the donations page' })
// status(…).setupRequest → { email, status: 'pending' | 'expired' | 'done' | 'cancelled' | 'reported', stripeAccountName, … }
await payments.admin.cancelSetupRequest({ collectionId })   // the link stops working
```

SmartLinks sends the email. Its link opens a SmartLinks page that only starts Stripe's set-up for this
business, with no login. It works for 7 days, and a new request replaces it. It can't be used once payments
are set up, and `requestSetup` is refused then (409 `ALREADY_CONNECTED`): disconnect first. The admin who
sent it is emailed when it's done, naming the Stripe account now taking the money, or if the person says
they weren't expecting it (which cancels it).

### Reconciling an app's payments

```typescript
let page = await payments.admin.intents({ collectionId, appId: 'tap-to-donate', from: '2026-12-01' })
// page.items: [{ id, amount, status: 'succeeded', created, email, metadata }]  (100 a page unless you give limit, at most 500)
while (page.nextCursor) page = await payments.admin.intents({ collectionId, appId: 'tap-to-donate', from: '2026-12-01', cursor: page.nextCursor })
```

### Payment records: what Stripe says happened

SmartLinks keeps every in-page payment's true state for you, from Stripe's own events, never from the
payer's browser: one **app record of type `payment`** per payment, in your app (visibility admin,
`customId` = the Stripe payment id). Its `status` follows the money:

| status | meaning |
|---|---|
| `paid` | taken |
| `partially_refunded` / `refunded` | refunded in part / in full (from Stripe's dashboard or anywhere else) |
| `disputed` / `dispute_lost` | the payer's bank is disputing it / the dispute was lost (a won dispute goes back to `paid`) |

```typescript
import { app, type AppPaymentRecordData } from '@proveanything/smartlinks'

const page = await app.records.admin.list({ collectionId, appId: 'tap-to-donate', recordType: 'payment' })
for (const r of page.data) {
  const p = r.data as AppPaymentRecordData   // amounts in pence: p.amount, p.amountRefunded, p.fee
  console.log(r.status, p.paymentIntentId, p.amount - p.amountRefunded, p.metadata.campaignId)
}
// one payment: { recordType: 'payment', customId: paymentIntentId }
```

Keep `paymentIntentId` (from `createIntent`) on your own record (a donation, a ticket) and read its status
from the payment record. A payment with no record of yours (the page closed before you saved it) still has
its payment record: show it, so nothing is missed. Totals should use `amount - amountRefunded`.

Payments made before payment records existed, or whose events never arrived, are brought in with:

```typescript
let r = await payments.admin.sync({ collectionId, appId: 'tap-to-donate' })   // → { checked, saved, hasMore, next }
while (r.hasMore) r = await payments.admin.sync({ collectionId, appId: 'tap-to-donate', after: r.next! })
```
